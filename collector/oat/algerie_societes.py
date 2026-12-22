"""Production des sociétés d'assurances algériennes d'après « L'assurance algérienne en chiffres » (CNA, cna.dz).

Le rapport annuel du Conseil National des Assurances classe les sociétés d'assurances de dommages et de personnes par
production (primes émises + primes acceptées, en millions de DA), sous forme de fiches (2023 et suivants) ou de
tableau (2022), puis publie un graphique des parts de marché. Le lecteur prend chaque production avec le nom de
société le plus proche dans sa fiche (appariement optimal : une valeur par société), puis recalcule les parts.

Contrôle : chaque part recalculée doit retrouver, à 0,1 point près, la part que le CNA publie pour la même société
dans le graphique qui suit ; une seule société en désaccord, une valeur sans nom ou un nom inconnu, et la section
(dommages ou personnes) de l'édition est écartée avec son motif. Rien n'est corrigé à la main."""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

from oat import config
from oat.acaps import bbox_words
from oat.algerie_cna import lire_liens
from oat.http import FetchError, PoliteClient
from oat.secteur import layout_pages
from oat.sources import StructureChanged

ANALYSE = "https://cna.dz/chiffres/analyse-de-marche/"
REFERENCE_PATH = config.DATA_DIR / "reference" / "algerie_societes.json"
TOLERANCE = Decimal("0.1")  # point de part de marché

# Mot repère de chaque société dans les fiches et le graphique, et nom affiché. Les coquilles des rapports
# (« L'AKGERIENNE VIE », « DMTF ») sont admises ; un nom absent de cette liste n'est jamais deviné.
DOMMAGES: dict[str, tuple[str, str]] = {
    "SAA": (r"SAA", "SAA"), "CAAT": (r"CAAT", "CAAT"), "CASH": (r"CASH", "CASH"), "CAAR": (r"CAAR", "CAAR"),
    "CNMA": (r"CNMA", "CNMA"), "CIAR": (r"CIAR", "CIAR"), "ALLIANCE": (r"ALLIANCE", "Alliance Assurances"),
    "TRUST": (r"TRUST", "Trust Algeria"), "SALAMA": (r"SALAMA", "Salama Assurances"), "GIG": (r"GIG", "GIG Algeria"),
    "GAM": (r"GAM\W?", "GAM"), "AXA": (r"AXA(-DOMMAGES?)?", "AXA Dommage Algérie"),
    "CAGEX": (r"CAGEX", "CAGEX"), "SGCI": (r"SGCI", "SGCI"),
    "EDGT": (r"G[EÉ]N[EÉ]RAL|TAKAFUL", "El Djazaïr General Takaful"),
}
PERSONNES: dict[str, tuple[str, str]] = {
    "ALGVIE": (r"L.A[LK]G[RÉE]+RIENNE", "L'Algérienne Vie"), "CARDIF": (r"CARDIF", "Cardif El Djazaïr"),
    "AXA": (r"AXA", "AXA Vie Algérie"), "AMANA": (r"AMANA", "Amana"), "CAARAMA": (r"CAARAMA", "Caarama"),
    "TALA": (r"TALA", "Tala"), "MACIR": (r"MACIR", "Macir Vie"), "MUTUALISTE": (r"MUTUALISTE", "Le Mutualiste"),
    "DMFT": (r"(EL-)?MOUTAHIDA|DMTF|FAMILY", "El Djazaïr El Moutahida Family Takaful"),
}
SECTIONS = {"dommages": DOMMAGES, "personnes": PERSONNES}

Word = tuple[float, float, float, float, str]


@dataclass(frozen=True)
class Section:
    page: int          # page des productions (1 = première)
    page_parts: int    # page du graphique des parts
    production: dict[str, int]       # clé -> millions de DA
    parts_publiees: dict[str, Decimal]


def _fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("’", "'"))
    return " ".join("".join(c for c in s if not unicodedata.combining(c)).lower().split())


def editions(html: str, base: str = ANALYSE) -> dict[int, str]:
    """Éditions de « L'assurance algérienne en chiffres » listées sur la page « Analyse du marché » : année -> URL."""
    out: dict[int, str] = {}
    for href in re.findall(r'href="([^"]+\.pdf)"', html):
        m = re.search(r"assurance-?alg[eé]rienne-?en-?chiffres-?(20\d\d)", _fold(href).replace(" ", ""))
        if m:
            out[int(m.group(1))] = urljoin(base, href.replace("http://", "https://"))
    return dict(sorted(out.items()))


def _clean(ws: list[Word]) -> list[Word]:
    """« :15 » collé au deux-points (« Production :15 595 ») : le nombre seul, décalé d'un caractère."""
    out = []
    for a, b, c, d, w in ws:
        w = unicodedata.normalize("NFC", w)
        if re.fullmatch(r":\d+", w):
            out.append((a + (c - a) / len(w), b, c, d, w[1:]))
        else:
            out.append((a, b, c, d, w))
    return out


def _numbers(ws: list[Word]) -> list[tuple[float, float, int, Word]]:
    """Nombres avec espace des milliers regroupés : (x du centre, y, valeur, premier mot)."""
    ws = sorted(ws, key=lambda w: (round(w[1]), w[0]))
    out = []
    i = 0
    while i < len(ws):
        w = ws[i]
        if re.fullmatch(r"\d{1,6}", w[4]):
            g = [w]
            j = i + 1
            while (j < len(ws) and len(g[0][4]) <= 3 and abs(ws[j][1] - g[-1][1]) < 2
                   and 0 <= ws[j][0] - g[-1][2] < 7 and re.fullmatch(r"\d{3}", ws[j][4])):
                g.append(ws[j])
                j += 1
            out.append(((g[0][0] + g[-1][2]) / 2, g[0][1], int("".join(x[4] for x in g)), g[0]))
            i = j
        else:
            i += 1
    return out


def _values(ws: list[Word]) -> tuple[list[tuple[float, float, int]], int]:
    """Productions de la page et sens du nom : +1 sous la valeur (fiches « Production : N »), -1 au-dessus (tableau
    « Primes émises N rang », seul le premier nombre après « émises » étant la valeur)."""
    lab = [w for w in ws if w[4] == "Production"]
    emises = [w for w in ws if w[4] == "émises"]
    groups = _numbers(ws)
    res = []
    for x, y, v, first in groups:
        if any(abs(w[1] - y) < 3 and 0 < first[0] - w[2] < 40 for w in lab):
            res.append((x, y, v))
            continue
        for w in emises:
            after = [g for g in groups if abs(g[1] - w[1]) < 3 and g[3][0] > w[2]]
            if after and min(after, key=lambda g: g[3][0])[3] is first and first[0] - w[2] < 80:
                res.append((x, y, v))
    return res, (1 if len(lab) >= len(emises) else -1)


def _anchors(ws: list[Word], noms: dict[str, tuple[str, str]]) -> list[tuple[float, float, str]]:
    out = []
    for w in ws:
        for k, (rx, _) in noms.items():
            if re.fullmatch(rx, w[4].strip(",.")):
                out.append(((w[0] + w[2]) / 2, w[1], k))
    return out


def match(items: list[tuple[float, float, Any]], names: list[tuple[float, float, str]],
          ok: Any) -> dict[str, Any]:
    """Appariement optimal valeurs-noms : le plus grand nombre de paires, puis la plus petite distance totale
    (écart vertical + 0,3 × écart horizontal) ; une société ne reçoit qu'une valeur. `ok(dx, dy)` borne les paires.
    Programmation dynamique sur les sociétés (quinze au plus par section)."""
    keys = sorted({k for _, _, k in names})
    cost: list[list[float | None]] = []
    for ix, iy, _ in items:
        row: list[float | None] = []
        for k in keys:
            ds = [abs(ny - iy) + 0.3 * abs(nx - ix) for nx, ny, nk in names if nk == k and ok(nx - ix, ny - iy)]
            row.append(min(ds) if ds else None)
        cost.append(row)
    best: dict[int, tuple[int, float, list[int]]] = {0: (0, 0.0, [])}
    for row in cost:
        nxt: dict[int, tuple[int, float, list[int]]] = {}
        for mask, (n, c, path) in best.items():
            for j, d in enumerate([*row, None]):
                if j < len(keys) and (d is None or mask >> j & 1):
                    continue
                cand = (n + 1, c + d, [*path, j]) if j < len(keys) and d is not None else (n, c, [*path, -1])
                m2 = mask | (1 << j) if j < len(keys) else mask
                cur = nxt.get(m2)
                if cur is None or (cand[0], -cand[1]) > (cur[0], -cur[1]):
                    nxt[m2] = cand
        best = nxt
    _, _, path = max(best.values(), key=lambda t: (t[0], -t[1]))
    return {keys[j]: items[i][2] for i, j in enumerate(path) if j >= 0}


def _pages(pages: list[str], section: str) -> tuple[int, int]:
    titre = re.compile(rf"classement des societes d.assurances? de {section}")
    prod = next((i for i, p in enumerate(pages) if titre.search(_fold(p))
                 and re.search(r"production ?: ?\d|primes emises +\d", _fold(p))), None)
    if prod is None:
        raise StructureChanged("cna_societes", f"{section} : page de classement par production introuvable")
    parts = next((j for j in range(prod, min(prod + 3, len(pages)))
                  if re.search(r"parts? de marche des|composition du portefeuille", _fold(pages[j]))), None)
    if parts is None:
        raise StructureChanged("cna_societes", f"{section} : graphique des parts de marché introuvable")
    return prod, parts


def parse_section(content: bytes, pages: list[str], section: str) -> Section:
    noms = SECTIONS[section]
    prod, parts = _pages(pages, section)
    ws = _clean(bbox_words(content, prod + 1))
    vals, sens = _values(ws)
    production = match(vals, _anchors(ws, noms), lambda dx, dy: abs(dx) < 130 and 3 < dy * sens < 90)
    if len(production) != len(vals):
        raise StructureChanged("cna_societes", f"{section} : {len(vals) - len(production)} production(s) sans nom")
    if len(production) < 5:
        raise StructureChanged("cna_societes", f"{section} : {len(production)} société(s) seulement")
    pw = _clean(bbox_words(content, parts + 1))
    top = min((w[1] for w in pw if _fold(w[4]).startswith("parts") or w[4] in ("COMPOSITION", "PART")), default=0.0)
    if parts == prod:  # graphique sur la page des fiches (personnes 2023) : seulement sous son titre
        pw = [w for w in pw if w[1] > top]
    stop = min((w[1] for w in pw if w[4] == "BRANCHE"), default=1e9)
    pcts = [((w[0] + w[2]) / 2, w[1], Decimal(w[4].rstrip("%").replace(",", ".")))
            for w in pw if re.fullmatch(r"\d{1,2},\d%?", w[4]) and w[1] < stop]
    # étiquette du graphique : la part sous le nom, ou à sa droite sur la même ligne
    publiees = match(pcts, [a for a in _anchors(pw, noms) if a[1] < stop],
                     lambda dx, dy: (abs(dx) < 60 and 3 < -dy < 30) or (abs(dy) < 3 and 0 < -dx < 70))
    return Section(prod + 1, parts + 1, production, publiees)


def check(sec: Section, noms: dict[str, tuple[str, str]] | None = None) -> str | None:
    """Motif de rejet, ou None si chaque part recalculée retrouve la part publiée (±0,1 point). Les sociétés y
    sont nommées comme sur le site si `noms` est donné."""
    total = sum(sec.production.values())
    ecarts = []
    for k, v in sec.production.items():
        nom = noms[k][1] if noms else k
        if k not in sec.parts_publiees:
            return f"part publiée introuvable pour {nom}"
        calc = Decimal(v) * 100 / total
        if abs(calc - sec.parts_publiees[k]) > TOLERANCE:
            ecarts.append(f"{nom} : {v} M DA, soit {calc:.1f} %, part publiée {sec.parts_publiees[k]} %")
    return "parts publiées incompatibles avec les productions (" + " ; ".join(ecarts) + ")" if ecarts else None


def parse_edition(content: bytes) -> tuple[dict[str, Section], dict[str, str]]:
    """Sections gardées et motifs des sections écartées."""
    pages = layout_pages(content)
    ok: dict[str, Section] = {}
    rejet: dict[str, str] = {}
    for section in SECTIONS:
        try:
            sec = parse_section(content, pages, section)
        except StructureChanged as e:
            rejet[section] = str(e).split("structure modifiée : ", 1)[-1]
            continue
        motif = check(sec, SECTIONS[section])
        if motif:
            rejet[section] = motif
        else:
            ok[section] = sec
    return ok, rejet


def a_relire(eds: dict[int, str], ref: dict[str, Any] | None) -> bool:
    """Vrai si la page « Analyse du marché » liste une édition que le fichier de référence n'a ni lue ni écartée,
    ou une autre adresse pour une édition déjà vue."""
    if not eds:
        return False
    if not ref:
        return True
    vues = {int(a): ex["url"] for a, ex in ref["exercices"].items()}
    vues.update({e["annee"]: e["url"] for e in ref["ecartes"]})
    return any(vues.get(a) != u for a, u in eds.items())


def refresh(client: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None) -> dict[str, Any]:
    eds = lire_liens(lambda u: client.fetch(u).text(), ANALYSE, editions)
    if not eds:
        raise StructureChanged("cna_societes", "aucune édition de « L'assurance algérienne en chiffres » listée")
    exercices: dict[str, Any] = {}
    ecartes: list[dict[str, Any]] = []
    for annee, url in eds.items():
        cached = cache_dir / url.rsplit("/", 1)[-1] if cache_dir else None
        try:
            content = cached.read_bytes() if cached and cached.exists() else client.fetch(url).content
        except FetchError:
            ecartes.append({"annee": annee, "url": url, "section": None, "motif": "document inaccessible"})
            continue
        if not content.startswith(b"%PDF"):
            ecartes.append({"annee": annee, "url": url, "section": None, "motif": "document illisible (pas un PDF)"})
            continue
        ok, rejet = parse_edition(content)
        ecartes += [{"annee": annee, "url": url, "section": s, "motif": m} for s, m in rejet.items()]
        if ok:
            exercices[str(annee)] = {"url": url, **{s: {
                "page": sec.page, "page_parts": sec.page_parts,
                "societes": [{"cle": k, "nom": SECTIONS[s][k][1], "production_mda": v,
                              "part_publiee": str(sec.parts_publiees[k])}
                             for k, v in sorted(sec.production.items(), key=lambda kv: -kv[1])]}
                for s, sec in ok.items()}}
    if not exercices:
        raise StructureChanged("cna_societes", "aucune section lisible et contrôlée")
    ref = {
        "source": "Conseil National des Assurances (Algérie), « L'assurance algérienne en chiffres »",
        "unite": "millions de dinars algériens (M DA)",
        "methode": ("Classement des sociétés d'assurances de dommages et de personnes par production (primes émises "
                    "+ primes acceptées). Chaque production est rattachée au nom de société le plus proche dans sa "
                    "fiche ; les parts recalculées doivent retrouver à 0,1 point près les parts du graphique publié "
                    "par le CNA, sinon la section de l'édition est écartée avec son motif. Parts, HHI et part des "
                    "trois premiers : calculés par l'observatoire."),
        "verifie_le": datetime.now(UTC).date().isoformat(),
        "exercices": exercices,
        "ecartes": ecartes,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(ref, ensure_ascii=False, indent=1) + "\n", "utf-8")
    return ref


def load(path: Path = REFERENCE_PATH) -> dict[str, Any] | None:
    if not path.exists():
        return None
    ref: dict[str, Any] = json.loads(path.read_text("utf-8"))
    for annee, ex in ref["exercices"].items():
        if not ex["url"].startswith("https://cna.dz/"):
            raise ValueError(f"source CNA inattendue pour {annee}")
        for s in SECTIONS:
            if s in ex:
                sec = Section(ex[s]["page"], ex[s]["page_parts"],
                              {r["cle"]: r["production_mda"] for r in ex[s]["societes"]},
                              {r["cle"]: Decimal(r["part_publiee"]) for r in ex[s]["societes"]})
                if check(sec):
                    raise ValueError(f"parts CNA incohérentes pour {annee} ({s})")
    return ref


def public(ref: dict[str, Any] | None) -> dict[str, Any] | None:
    """Bloc « algerie_societes » de maroc.json : productions (M DA), parts recalculées, HHI et part des trois
    premiers par section et par exercice, avec la page d'origine ; sections écartées et leur motif."""
    if not ref:
        return None
    annees = []
    for annee, ex in sorted(ref["exercices"].items()):
        row: dict[str, Any] = {"annee": int(annee), "url": ex["url"]}
        for s in SECTIONS:
            if s not in ex:
                continue
            soc = ex[s]["societes"]
            total = sum(r["production_mda"] for r in soc)
            parts = [Decimal(r["production_mda"]) * 100 / total for r in soc]
            row[s] = {
                "page": ex[s]["page"], "page_parts": ex[s]["page_parts"], "total_mda": total, "nb": len(soc),
                "hhi": round(sum((p * p for p in parts), Decimal(0))),
                "cr3": float(round(sum(sorted(parts)[-3:], Decimal(0)), 1)),
                "societes": [{"nom": r["nom"], "production_mda": r["production_mda"], "part": float(round(p, 2)),
                              "part_publiee": float(r["part_publiee"])} for r, p in zip(soc, parts, strict=True)],
            }
        annees.append(row)
    return {"source": ref["source"], "unite": ref["unite"], "methode": ref["methode"],
            "verifie_le": ref["verifie_le"], "annees": annees, "ecartes": ref["ecartes"]}
