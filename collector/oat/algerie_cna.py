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
from dataclasses import dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from oat import config
from oat.http import PoliteClient
from oat.secteur import layout_pages
from oat.sources import StructureChanged

CNA_NOTES = "https://cna.dz/notes-de-conjoncture/"
REFERENCE_PATH = config.DATA_DIR / "reference" / "algerie_cna.json"
POSTES = ("dommages", "personnes", "takaful", "marche_direct", "acceptations", "re_takaful", "total")

_T4 = re.compile(r"NC[-_](?:T4[-_](20\d{2})|(20\d{2})[-_]T4)(?:-\d+)?\.pdf$", re.I)
_DATE = re.compile(r"31/12/+ ?(20\d{2})")
_NUM = re.compile(r"^-?\d{1,3}(?: \d{3})*$")
_TOL = Decimal(5)  # dinars : arrondis de la note


@dataclass
class Exercice:
    annee: int
    page: int
    valeurs: dict[str, Decimal] = field(default_factory=dict)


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


def _tokens(line: str) -> list[str]:
    return [t.strip() for t in re.split(r"\s{2,}", line.strip()) if t.strip()]


def _numbers(line: str) -> list[Decimal]:
    out: list[Decimal] = []
    for t in _tokens(line):
        if not _NUM.match(t):
            continue
        groups = t.split(" ")
        if len(groups) > 5 and len(groups) % 2 == 0:  # deux montants collés par une seule espace
            half = len(groups) // 2
            out += [Decimal("".join(groups[:half])), Decimal("".join(groups[half:]))]
        else:
            out.append(Decimal(t.replace(" ", "")))
    return out


def _text(line: str) -> str:
    return " ".join(t for t in _tokens(line) if not _NUM.match(t) and not re.match(r"^-?[\d,]+\s*%?$", t))


def _section(text: str) -> str | None:
    f = _fold(text).strip()
    if f in ("assurance conventionnelle", "assurance takaful", "reassurance"):
        return f.split()[-1]
    return None


def parse_note(pages: list[str]) -> tuple[Exercice, Exercice]:
    """Tableau 1 : (exercice précédent, exercice de la note)."""
    for i, page in enumerate(pages):
        lines = page.splitlines()
        start = next((k for k, ln in enumerate(lines) if re.search(r"PRODUCTION DU (?:MARCH|SECTEUR)", ln, re.I)
                      and "..." not in ln and "TRIMESTRE" not in ln.upper()), None)
        if start is None:
            continue
        rows = lines[start:]
        if i + 1 < len(pages):  # le tableau peut déborder sur la page suivante
            rows += pages[i + 1].splitlines()
        header = next((ln for ln in rows[:15] if len(_DATE.findall(ln)) == 2), None)
        if header is None:
            continue
        years = [int(y) for y in _DATE.findall(header)]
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
            if len(nums) < 2:
                continue
            label = _text(ln)
            for adj in (k - 1, k + 1):
                if 0 <= adj < len(rows) and not _numbers(rows[adj]):
                    t = _text(rows[adj])
                    if t and not _section(t) and "conseil national" not in _fold(t):
                        label = f"{t} {label}" if adj < k else f"{label} {t}"
            f = _fold(label)
            amounts = [nums[1], nums[3]] if with_counts and len(nums) >= 4 else nums[:2]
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
            for ex, v in zip(order, amounts, strict=True):
                ex.valeurs.setdefault(key, v)
            if key == "total":
                break
        for ex in (prev_ex, cur_ex):
            _check(ex)
        return prev_ex, cur_ex
    raise StructureChanged("cna_algerie", "tableau 1 « Production du marché des assurances » introuvable")


def _check(ex: Exercice) -> None:
    v = ex.valeurs
    missing = [k for k in ("dommages", "personnes", "acceptations", "total") if k not in v]
    if missing:
        raise StructureChanged("cna_algerie", f"{ex.annee} : postes absents {missing}")
    direct = v["dommages"] + v["personnes"] + v.get("takaful", Decimal(0))
    if "marche_direct" in v and abs(v["marche_direct"] - direct) > _TOL:
        raise StructureChanged("cna_algerie", f"{ex.annee} : marché direct {v['marche_direct']} ≠ {direct}")
    v.setdefault("marche_direct", direct)
    total = v["marche_direct"] + v["acceptations"] + v.get("re_takaful", Decimal(0))
    if abs(v["total"] - total) > _TOL:
        raise StructureChanged("cna_algerie", f"{ex.annee} : total {v['total']} ≠ {total}")


def merge(notes: list[tuple[int, str, tuple[Exercice, Exercice]]]) -> dict[int, dict[str, Any]]:
    """Notes dans l'ordre des exercices : un exercice repris révisé par la note suivante prend la valeur révisée."""
    out: dict[int, dict[str, Any]] = {}
    for note_year, url, (prev_ex, cur_ex) in sorted(notes):
        for ex, statut in ((cur_ex, "note de l'exercice"), (prev_ex, "révisé par la note suivante")):
            if ex.annee in out and out[ex.annee]["note"] > note_year:
                continue
            out[ex.annee] = {"valeurs_da": {k: str(ex.valeurs[k]) for k in POSTES if k in ex.valeurs},
                             "note": note_year, "statut": statut, "url": url, "page": ex.page}
    return dict(sorted(out.items()))


def refresh(client: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None,
            depuis: int = 2015) -> dict[str, Any]:
    notes_page = client.fetch(CNA_NOTES).text()
    read = []
    for year, url in t4_notes(notes_page).items():
        if year < depuis:
            continue
        cached = cache_dir / url.rsplit("/", 1)[-1] if cache_dir else None
        content = cached.read_bytes() if cached and cached.exists() else client.fetch(url).content
        read.append((year, url, parse_note(layout_pages(content))))
    ref = {
        "source": "Conseil National des Assurances (Algérie), notes de conjoncture du quatrième trimestre",
        "unite": "dinars algériens (DA)",
        "methode": ("Tableau 1 « Production du marché des assurances au 31/12 » de la note du 4e trimestre. "
                    "Un exercice publié dans deux notes prend la valeur de la plus récente (révisée). Sommes "
                    "contrôlées : marché direct = dommages + personnes + Takaful ; total = direct + acceptations "
                    "internationales + Ré-Takaful."),
        "verifie_le": datetime.now(UTC).date().isoformat(),
        "valeurs": {str(y): v for y, v in merge(read).items()},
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
                               "revise": v["statut"].startswith("révisé")}
        if y in pibs:
            md = Decimal(pibs[y]["valeur_md"])
            row["pib_md"] = float(md)
            row["pib_source"] = {"edition": pibs[y]["edition"], "url": pibs[y]["url"], "page": pibs[y]["page"]}
            row["penetration"] = float(round(Decimal(row["total"]) / (md * 1_000_000) * 100, 2))
        annees.append(row)
    out: dict[str, Any] = {"source": ref["source"], "unite": ref["unite"], "methode": ref["methode"],
                           "verifie_le": ref["verifie_le"], "annees": annees}
    if pib:
        out["pib_source"] = pib["source"]
    return out
