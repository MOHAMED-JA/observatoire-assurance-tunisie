"""Marché algérien des assurances d'après le Conseil National des Assurances (CNA, cna.dz).

Source : « Note de conjoncture » du quatrième trimestre (exercice complet), tableau 1 « Production du marché des
assurances au 31/12/AAAA » : chiffre d'affaires en dinars algériens (DA) de l'exercice et du précédent, par activité
(assurances de dommages, de personnes, Takaful, marché direct, acceptations internationales, total du marché).

Un exercice paraît dans deux notes (la sienne, puis celle de l'année suivante, révisée) : la note la plus récente
l'emporte. Une ligne n'est gardée que si les sommes se vérifient (direct = dommages + personnes + Takaful ;
total = direct + acceptations + Ré-Takaful), sinon la note est refusée."""

from __future__ import annotations

import json
import re
import unicodedata
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from oat import config, ocr
from oat.http import PoliteClient
from oat.secteur import layout_pages
from oat.sources import StructureChanged

CNA_NOTES = "https://cna.dz/notes-de-conjoncture/"
REFERENCE_PATH = config.DATA_DIR / "reference" / "algerie_cna.json"
LECTURES = 5
POSTES = ("dommages", "personnes", "takaful", "marche_direct", "acceptations", "re_takaful", "total")

_T4 = re.compile(r"NC[-_](?:T4[-_](20\d{2})|(20\d{2})[-_]T4)(?:-\d+)?\.pdf$", re.I)
_DATE = re.compile(r"31/12/+ ?(20\d{2})")
_TITLE = re.compile(r"PRODUCTION\s+DU\s+(?:MARCH\S*|SECTEUR)\s+DES\s+ASSURANCES", re.I)
_YEAR = re.compile(r"(?<![\d/])(20\d{2})(?![\d/])")
_TOL = Decimal(5)  # dinars : arrondis de la note
# Avant la note 2012, les notes T4 ne donnent que le 4e trimestre seul (tableau 1) et l'exercice entier en chiffres
# arrondis dans le texte ou dans un graphique : aucun tableau annuel complet à lire, elles ne sont pas reprises.
ANCIENNES = 2012


@dataclass
class Exercice:
    annee: int
    page: int
    valeurs: dict[str, Decimal] = field(default_factory=dict)
    erreur: str | None = None  # somme fausse ou poste absent : l'exercice n'est pas repris
    ocr: bool = False  # tableau relu par OCR (couche texte brouillée)


def _fold(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def t4_notes(html: str, base: str = CNA_NOTES) -> dict[int, str]:
    """Adresse de la note du 4e trimestre de chaque exercice (la dernière mise en ligne si plusieurs)."""
    out: dict[int, str] = {}
    for a in BeautifulSoup(html, "lxml").find_all("a", href=True):
        href = urljoin(base, str(a["href"]).strip()).replace("http://", "https://")
        m = _T4.search(href)
        if m:
            year = int(m.group(1) or m.group(2))
            out[year] = max(out.get(year, href), href)  # le chemin contient l'année/mois de mise en ligne
    return dict(sorted(out.items()))


def lire_liens(fetch: Callable[[str], str], url: str, liens: Callable[[str], dict[int, str]]) -> dict[int, str]:
    """Liens d'une page du CNA. Le site répond parfois (statut 200) par sa page d'accueil au lieu de la page demandée,
    environ une fois sur trois le 22/12/2026 : sans aucun lien, la page est redemandée, au rythme poli du client."""
    found: dict[int, str] = {}
    for _ in range(LECTURES):
        found = liens(fetch(url))
        if found:
            break
    return found


_GLUED = re.compile(r"^(.*[^\d\s])\s(\d{1,3}(?: \d{1,3})+)$")
_RUN = re.compile(r"^-?\d{1,3}(?: \d{1,3})*$")


def _tokens(line: str) -> list[str]:
    out: list[str] = []
    for t in re.split(r"\s{2,}", line.strip()):
        t = t.strip().rstrip(",")
        m = _GLUED.match(t)
        if m and re.search(r"[A-Za-z]{3}", m.group(1)) and not _DATE.search(t):  # « dommages 59 306 139 164 »
            out += [m.group(1), m.group(2)]
        elif t:
            out.append(t)
    return out


def _numbers(line: str) -> list[Decimal]:
    """Montants d'une ligne. Plusieurs montants séparés par une seule espace (« 59 306 139 164 64 854 197 613 ») :
    un groupe de moins de trois chiffres ouvre un nouveau montant ; une suite de plus de cinq groupes de trois
    chiffres, en nombre pair, est coupée en deux montants de même longueur."""
    out: list[Decimal] = []
    for t in _tokens(line):
        if not _RUN.match(t):
            continue
        groups = t.split(" ")
        segments: list[list[str]] = []
        for k, g in enumerate(groups):
            if k == 0 or len(g.lstrip("-")) < 3:
                segments.append([g])
            else:
                segments[-1].append(g)
        for seg in segments:
            if len(seg) > 5 and len(seg) % 2 == 0:
                half = len(seg) // 2
                out += [Decimal("".join(seg[:half])), Decimal("".join(seg[half:]))]
            else:
                out.append(Decimal("".join(seg)))
    return out


def _text(line: str) -> str:
    return " ".join(t for t in _tokens(line) if not _RUN.match(t) and not re.match(r"^-?[\d,]+\s*%?$", t))


def _section(text: str) -> str | None:
    f = _fold(text).strip()
    if f in ("assurance conventionnelle", "assurance takaful", "reassurance"):
        return f.split()[-1]
    return None


def parse_note(pages: list[str], partiel: bool = False) -> tuple[Exercice, Exercice]:
    """Tableau 1 : (exercice précédent, exercice de la note). Les notes jusqu'à 2014 donnent les montants en milliers
    de dinars (convertis en DA) et n'ont pas toujours les deux exercices complets : avec `partiel`, un exercice
    incomplet ou faux est marqué (`erreur`) au lieu de faire refuser la note, refusée seulement si aucun ne tient."""
    for i, page in enumerate(pages):
        lines = page.splitlines()
        start = next((k for k, ln in enumerate(lines) if _TITLE.search(ln)
                      and "..." not in ln and "TRIMESTRE" not in ln.upper()), None)
        if start is None:
            continue
        rows = lines[start:]
        if i + 1 < len(pages):  # le tableau peut déborder sur la page suivante
            rows += pages[i + 1].splitlines()
        header = next((ln for ln in rows[:15] if len(_DATE.findall(ln)) == 2), None)
        if header is not None:
            years = [int(y) for y in _DATE.findall(header)]
        else:  # notes 2012 : en-tête « 2012   2011 »
            header = next((ln for ln in rows[1:15] if len(_YEAR.findall(ln)) >= 2), None)
            if header is None:
                continue
            years = [int(y) for y in _YEAR.findall(header)[:2]]
        if years[0] == years[1]:
            continue
        unit = Decimal(1000) if any("milliers de" in _fold(ln) for ln in rows[:15]) else Decimal(1)
        with_counts = any("Nombre" in ln for ln in rows[:15])
        prev_ex, cur_ex = Exercice(min(years), i + 1), Exercice(max(years), i + 1)
        order = [prev_ex, cur_ex] if years[0] < years[1] else [cur_ex, prev_ex]
        section = ""  # les notes d'avant 2022 n'ont pas de rubriques : leur « Total » est celui du marché
        for k, ln in enumerate(rows):
            sec = _section(_text(ln)) if not _numbers(ln) else None
            if sec:
                section = sec
                continue
            nums = _numbers(ln)
            if not nums or (len(nums) < 2 and unit == 1):
                continue
            label = _text(ln)
            for adj in (k - 1, k + 1):
                if 0 <= adj < len(rows) and not _numbers(rows[adj]):
                    t = _text(rows[adj])
                    if t and not _section(t) and "conseil national" not in _fold(t):
                        label = f"{t} {label}" if adj < k else f"{label} {t}"
            own = _fold(_text(ln))
            f = own if own.startswith("total") else _fold(label)  # « TOTAL » suivi d'un titre de paragraphe
            amounts = [nums[1], nums[3]] if with_counts and len(nums) >= 4 else nums[:2]
            amounts = [a * unit for a in amounts]  # notes en milliers : une ligne à un seul montant = 1re colonne
            if "total marche" in f:
                key = "total"
            elif "marche direct" in f:
                key = "marche_direct"
            elif "acceptation" in f:
                key = "acceptations"
            elif "re-takaful" in f or "re takaful" in f:
                key = "re_takaful"
            elif "takaful" in f:
                continue  # Takaful général et familial : seul leur total est gardé
            elif "dommages" in f:
                key = "dommages"
            elif "personnes" in f:
                key = "personnes"
            elif f.startswith("total") or f.endswith("total") or " total" in f:
                if section == "conventionnelle":
                    continue
                key = "takaful" if section == "takaful" else "total"
            else:
                continue
            for ex, v in zip(order, amounts, strict=False):
                ex.valeurs.setdefault(key, v)
            if key == "total":
                break
        for ex in (prev_ex, cur_ex):
            ex.erreur = _check(ex)
        errors = [ex.erreur for ex in (prev_ex, cur_ex) if ex.erreur]
        if errors and (not partiel or len(errors) == 2):
            raise StructureChanged("cna_algerie", " ; ".join(errors))
        return prev_ex, cur_ex
    raise StructureChanged("cna_algerie", "tableau 1 « Production du marché des assurances » introuvable")


def _check(ex: Exercice) -> str | None:
    v = ex.valeurs
    missing = [k for k in ("dommages", "personnes", "acceptations", "total") if k not in v]
    if missing:
        return f"{ex.annee} : postes absents {missing}"
    direct = v["dommages"] + v["personnes"] + v.get("takaful", Decimal(0))
    if "marche_direct" in v and abs(v["marche_direct"] - direct) > _TOL:
        return f"{ex.annee} : marché direct {v['marche_direct']} ≠ {direct}"
    v.setdefault("marche_direct", direct)
    total = v["marche_direct"] + v["acceptations"] + v.get("re_takaful", Decimal(0))
    if abs(v["total"] - total) > _TOL:
        return f"{ex.annee} : total {v['total']} ≠ {total}"
    return None


BRANCHES = ("automobile", "ird", "agricole", "transport", "credit")
SINISTRES = ("dommages", "personnes", "takaful", "total")


@dataclass
class Detail:
    """Tableau secondaire d'une note (branches des dommages, sinistres réglés) pour un exercice."""
    annee: int
    page: int
    valeurs: dict[str, Decimal] = field(default_factory=dict)
    estime: bool = False  # la note signale des chiffres estimés ou incomplets


def _grids(pages: list[str], title: Any) -> Iterator[tuple[int, list[str], list[int], bool]]:
    """Pour chaque ligne de titre reconnue : (page, lignes depuis le titre, années dans l'ordre des colonnes,
    colonnes « Nombre / Montant »). Les années viennent de la première ligne à deux dates (ou deux années)."""
    for i, page in enumerate(pages):
        lines = page.splitlines()
        nxt = pages[i + 1].splitlines() if i + 1 < len(pages) else []
        for k, ln in enumerate(lines):
            if "..." in ln or _numbers(ln) or not title(_fold(ln)):
                continue
            rows = lines[k:] + nxt
            header = next((h for h in rows[:16] if len(_DATE.findall(h)) >= 2 or len(_YEAR.findall(h)) >= 2), None)
            if header is None:
                continue
            years = [int(y) for y in (_DATE.findall(header) or _YEAR.findall(header))[:2]]
            if years[0] == years[1]:
                continue
            counts = any("nombre" in _fold(h) for h in rows[:16])
            yield i + 1, rows, years, counts


def _row_label(rows: list[str], k: int) -> str:
    own = _fold(_text(rows[k]))
    if own:
        return own
    parts = [_fold(_text(rows[j])) for j in (k - 1, k + 1) if 0 <= j < len(rows) and not _numbers(rows[j])]
    return " ".join(p for p in parts if p)


def _read_grid(rows: list[str], years: list[int], counts: bool, page: int, key: Any,
               add: tuple[str, ...] = ()) -> list[Detail]:
    """Lignes du tableau jusqu'au « Total » : `key(libellé)` donne le poste ; les postes de `add` s'additionnent
    (Takaful général + familial), les autres gardent la première ligne trouvée (le poste avant ses sous-branches)."""
    out = [Detail(y, page) for y in years]
    for k, ln in enumerate(rows[1:], start=1):
        nums = _numbers(ln)
        if len(nums) < 2:
            continue
        label = _row_label(rows, k)
        poste = "total" if label.startswith("total") else key(label)
        if poste is None:
            continue
        amounts = [nums[1], nums[3]] if counts and len(nums) >= 4 else nums[:2]
        for d, v in zip(out, amounts, strict=True):
            if poste in add:
                d.valeurs[poste] = d.valeurs.get(poste, Decimal(0)) + v
            else:
                d.valeurs.setdefault(poste, v)
        if poste == "total":
            _mark_estimates(out, rows, k)
            break
    return out


def _mark_estimates(out: list[Detail], rows: list[str], k: int) -> None:
    """Exercice estimé : date marquée « 31/12/2017* » dans l'en-tête ; sinon, si un renvoi « * » du tableau (hors
    « Structure* ») mène à une note « *... estimé(e)s » dans les lignes qui suivent, les deux exercices."""
    starred = {int(y) for h in rows[:k] for y in re.findall(r"31/12/+ ?(20\d{2})\*", h)}
    if starred:
        for d in out:
            d.estime = d.annee in starred
        return
    marked = any("*" in r.replace("Structure*", "") for r in rows[:k + 1])
    footnote = any(r.strip().startswith("*") and re.search(r"estim|incomplet|manquant", _fold(r))
                   for r in rows[k + 1:k + 30])
    for d in out:
        d.estime = marked and footnote


def _branche(label: str) -> str | None:
    if "automobile" in label:
        return "automobile"
    if label == "ird" or label.startswith("ird ") or "incendie et risques divers" in label:
        return "ird"
    for b in ("agricole", "transport", "credit"):
        if b in label:
            return b
    return None


def _sinistre(label: str) -> str | None:
    if "marche direct" in label:  # notes 2015 et 2018 : le total s'appelle « Marché direct »
        return "total"
    for b in ("dommages", "personnes", "takaful"):
        if b in label:
            return b
    return None


def _tol(total: Decimal) -> Decimal:
    """Écart admis entre une somme et le total imprimé : 5 DA, ou un milliardième du total (arrondis des tableaux
    par branche : 11 DA d'écart sur 131,8 milliards dans la note 2019)."""
    return max(_TOL, abs(total) / Decimal(10) ** 9)


def _valid(details: list[Detail], parts: tuple[str, ...], minimum: Decimal) -> bool:
    for d in details:
        v = d.valeurs
        if any(p not in v for p in parts if p != "takaful") or "total" not in v or v["total"] < minimum:
            return False
        if abs(sum((v[p] for p in parts if p in v), Decimal(0)) - v["total"]) > _tol(v["total"]):
            return False
    return True


def parse_branches(pages: list[str]) -> dict[int, Detail]:
    """Production des assurances de dommages par branche (automobile, IRD, agricole, transport, crédit) : la somme
    des cinq branches doit égaler le total du tableau, sinon rien n'est gardé."""
    def title(f: str) -> bool:
        return bool(re.search(r"production (du secteur )?des assurances de dommages", f)) and "trimestre" not in f \
            and "selon" not in f and len(f.split()) <= 12
    for page, rows, years, counts in _grids(pages, title):
        details = _read_grid(rows, years, counts, page, _branche)
        if _valid(details, BRANCHES, Decimal(10) ** 9):
            return {d.annee: d for d in details}
    return {}


def parse_claims(pages: list[str]) -> dict[int, Detail]:
    """Sinistres réglés (« indemnisations ») du marché, en DA : dommages + personnes + Takaful = total. Un tableau
    en nombre de dossiers ou dans une autre unité (moins d'un milliard de DA au total) n'est pas retenu."""
    def title(f: str) -> bool:
        return bool(re.search(r"\b(sinistres regles|indemnisations)\b", f)) and "branche" not in f \
            and len(f.split()) <= 8  # intitulé de bloc, pas une phrase du commentaire
    for page, rows, years, counts in _grids(pages, title):
        details = _read_grid(rows, years, counts, page, _sinistre, add=("takaful",))
        if _valid(details, SINISTRES[:-1], Decimal(10) ** 9):
            return {d.annee: d for d in details}
    return {}


def merge(notes: list[tuple[int, str, tuple[Exercice, Exercice]]]) -> dict[int, dict[str, Any]]:
    """Notes dans l'ordre des exercices : un exercice repris révisé par la note suivante prend la valeur révisée."""
    out: dict[int, dict[str, Any]] = {}
    for note_year, url, (prev_ex, cur_ex) in sorted(notes):
        for ex, statut in ((cur_ex, "note de l'exercice"), (prev_ex, "révisé par la note suivante")):
            if ex.erreur:
                continue
            if ex.annee in out and out[ex.annee]["note"] > note_year:
                continue
            out[ex.annee] = {"valeurs_da": {k: str(ex.valeurs[k]) for k in POSTES if k in ex.valeurs},
                             "note": note_year, "statut": statut, "url": url, "page": ex.page,
                             **({"ocr": True} if ex.ocr else {})}
    return dict(sorted(out.items()))


def attach(merged: dict[int, dict[str, Any]],
           details: list[tuple[int, str, dict[int, Detail], dict[int, Detail]]]) -> dict[int, dict[str, Any]]:
    """Ajoute aux exercices les branches des dommages (de la note retenue pour le tableau 1, si leur total égale
    ses dommages) et les sinistres réglés (note la plus récente qui les donne)."""
    for note_year, url, branches, claims in sorted(details, key=lambda d: d[0]):
        for y, d in claims.items():
            if y in merged:
                merged[y]["sinistres_regles"] = {"valeurs_da": {k: str(v) for k, v in d.valeurs.items()},
                                                 "note": note_year, "url": url, "page": d.page, "estime": d.estime}
        for y, d in branches.items():
            row = merged.get(y)
            if row is None or row["note"] != note_year:
                continue
            if abs(d.valeurs["total"] - Decimal(row["valeurs_da"]["dommages"])) <= _tol(d.valeurs["total"]):
                row["branches"] = {"valeurs_da": {k: str(d.valeurs[k]) for k in BRANCHES},
                                   "page": d.page, "estime": d.estime}
    return merged


def _old_note(content: bytes) -> tuple[Exercice, Exercice]:
    """Note de 2012 à 2014 : tableau « Production du secteur des assurances au 31/12 » en milliers de dinars. Si sa
    couche texte est brouillée (note 2013 : caractères doublés), les pages qui citent le 31/12 sont relues par OCR."""
    pages = layout_pages(content)
    try:
        return parse_note(pages, partiel=True)
    except StructureChanged as first:
        if not ocr.available():
            raise
        wanted = [i + 1 for i, p in enumerate(pages) if "31/12" in p.replace(" ", "")]
        for p, txt in ocr.layout_pages(content, wanted).items():
            pages[p - 1] = txt
        try:
            prev_ex, cur_ex = parse_note(pages, partiel=True)
        except StructureChanged:
            raise first from None  # le motif utile est celui de la couche texte
        prev_ex.ocr = cur_ex.ocr = True
        return prev_ex, cur_ex


def a_relire(notes: dict[int, str], ref: dict[str, Any] | None) -> bool:
    """Vrai si la page des notes de conjoncture montre une note du 4e trimestre que le fichier de référence n'a pas
    lue : exercice plus récent, ou nouvelle version (autre adresse) de la note du dernier exercice."""
    if not notes:
        return False
    if not ref or not ref.get("valeurs"):
        return True
    dernier = max(int(y) for y in ref["valeurs"])
    recente = max(notes)
    return recente > dernier or (recente == dernier and notes[recente] != ref["valeurs"][str(dernier)]["url"])


def refresh(client: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None,
            depuis: int = ANCIENNES) -> dict[str, Any]:
    read = []
    ecartes: list[dict[str, Any]] = []
    details: list[tuple[int, str, dict[int, Detail], dict[int, Detail]]] = []
    notes = lire_liens(lambda u: client.fetch(u).text(), CNA_NOTES, t4_notes)
    if not notes:
        raise StructureChanged("cna_algerie", "aucune note du 4e trimestre sur la page des notes de conjoncture")
    for year, url in notes.items():
        if year < depuis:
            continue
        cached = cache_dir / url.rsplit("/", 1)[-1] if cache_dir else None
        content = cached.read_bytes() if cached and cached.exists() else client.fetch(url).content
        if year >= 2015:
            pages = layout_pages(content)
            read.append((year, url, parse_note(pages)))
            details.append((year, url, parse_branches(pages), parse_claims(pages)))
            continue
        try:
            note = _old_note(content)
        except StructureChanged as e:
            ecartes.append({"note": year, "url": url, "motif": str(e).split("structure modifiée : ", 1)[-1]})
            continue
        read.append((year, url, note))
        ecartes += [{"note": year, "url": url, "motif": ex.erreur} for ex in note if ex.erreur]
    if not read:
        raise StructureChanged("cna_algerie", "aucune note lisible")
    ref = {
        "source": "Conseil National des Assurances (Algérie), notes de conjoncture du quatrième trimestre",
        "unite": "dinars algériens (DA)",
        "methode": ("Tableau 1 « Production du marché des assurances au 31/12 » de la note du 4e trimestre. "
                    "Un exercice publié dans deux notes prend la valeur de la plus récente (révisée). Sommes "
                    "contrôlées : marché direct = dommages + personnes + Takaful ; total = direct + acceptations "
                    "internationales + Ré-Takaful. Notes 2012 à 2014 : tableau « Production du secteur des "
                    "assurances au 31/12 », en milliers de dinars convertis en DA ; la couche texte de la note 2013 "
                    "étant brouillée, sa page est relue par OCR et n'est gardée que si les sommes se vérifient. Un "
                    "exercice incomplet (sans les acceptations internationales) n'est pas repris. Notes depuis 2015 : "
                    "production des assurances de dommages par branche (automobile, IRD, agricole, transport, "
                    "crédit), gardée si les cinq branches font le total du tableau et que ce total égale les "
                    "dommages du tableau 1 de la même note ; sinistres réglés (indemnisations) du marché, gardés si "
                    "dommages + personnes + Takaful = total, la note la plus récente l'emportant."),
        "verifie_le": datetime.now(UTC).date().isoformat(),
        "valeurs": {str(y): v for y, v in attach(merge(read), details).items()},
        "exercices_ecartes": ecartes,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(ref, ensure_ascii=False, indent=1) + "\n", "utf-8")
    return ref


def load(path: Path = REFERENCE_PATH) -> dict[str, Any] | None:
    if not path.exists():
        return None
    ref: dict[str, Any] = json.loads(path.read_text("utf-8"))
    for y, v in ref["valeurs"].items():
        vals = {k: Decimal(x) for k, x in v["valeurs_da"].items()}
        ecart = vals["total"] - vals["marche_direct"] - vals["acceptations"] - vals.get("re_takaful", Decimal(0))
        if not v["url"].startswith("https://cna.dz/") or abs(ecart) > _TOL:
            raise ValueError(f"données CNA incohérentes pour {y}")
        if "branches" in v:
            br = sum((Decimal(x) for x in v["branches"]["valeurs_da"].values()), Decimal(0))
            if abs(br - vals["dommages"]) > _tol(vals["dommages"]):
                raise ValueError(f"branches CNA incohérentes pour {y}")
        if "sinistres_regles" in v:
            sr = {k: Decimal(x) for k, x in v["sinistres_regles"]["valeurs_da"].items()}
            if abs(sum((sr[k] for k in SINISTRES[:-1] if k in sr), Decimal(0)) - sr["total"]) > _tol(sr["total"]):
                raise ValueError(f"sinistres CNA incohérents pour {y}")
    return ref


def public(ref: dict[str, Any] | None, pib: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Bloc « algerie » de maroc.json : montants en DA (entiers), note et page d'origine de chaque exercice ; avec le
    PIB de l'ONS (fichier pib_ons.json), PIB en millions de DA, sa source, et pénétration = total / PIB en %."""
    if not ref:
        return None
    pibs = (pib or {}).get("valeurs", {})
    annees = []
    for y, v in ref["valeurs"].items():
        row: dict[str, Any] = {"annee": int(y), **{k: int(Decimal(x)) for k, x in v["valeurs_da"].items()},
                               "note": v["note"], "url": v["url"], "page": v["page"],
                               "revise": v["statut"].startswith("révisé"), **({"ocr": True} if v.get("ocr") else {})}
        if "branches" in v:
            row["branches"] = {k: int(Decimal(x)) for k, x in v["branches"]["valeurs_da"].items()}
            row["branches_page"] = v["branches"]["page"]
            row["branches_estime"] = v["branches"]["estime"]
        if "sinistres_regles" in v:
            sr = v["sinistres_regles"]
            row["sinistres_regles"] = {k: int(Decimal(x)) for k, x in sr["valeurs_da"].items()}
            row["sinistres_source"] = {"note": sr["note"], "url": sr["url"], "page": sr["page"], "estime": sr["estime"]}
        if y in pibs:
            md = Decimal(pibs[y]["valeur_md"])
            row["pib_md"] = float(md)
            row["pib_source"] = {"edition": pibs[y]["edition"], "url": pibs[y]["url"], "page": pibs[y]["page"],
                                 **({"organisme": pibs[y]["organisme"]} if "organisme" in pibs[y] else {})}
            row["penetration"] = float(round(Decimal(row["total"]) / (md * 1_000_000) * 100, 2))
        annees.append(row)
    out: dict[str, Any] = {"source": ref["source"], "unite": ref["unite"], "methode": ref["methode"],
                           "verifie_le": ref["verifie_le"], "annees": annees}
    if pib:
        out["pib_source"] = pib["source"]
    return out
