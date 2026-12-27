"""PIB nominal de la Tunisie (INS, « Les comptes de la Nation », base 2015).

Tableau « LES EMPLOIS DU PIB NOMINAL (aux prix courants) », ligne « Produit Intérieur Brut (p.m) », en millions
de dinars. Chaque édition couvre cinq ou six exercices ; pour un exercice, l'édition la plus récente l'emporte
(chiffres révisés). Seules les éditions en base 2015 sont lues : les anciennes (base 1997) donnent un PIB d'un
autre niveau et ne se raccordent pas.

Le résultat est un fichier de référence vérifié (data/reference/pib_ins.json), relu à chaque export : l'INS
publie une édition par an, une lecture quotidienne n'apporterait rien."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

from oat import config
from oat.http import PoliteClient
from oat.secteur import layout_pages
from oat.sources import StructureChanged

# Éditions en base 2015, de la plus ancienne à la plus récente (une édition plus récente révise les précédentes).
EDITIONS: list[tuple[str, str]] = [
    ("Comptes nationaux 2015-2020 (base 2015)",
     "https://ins.tn/sites/default/files-ftp1/files/publication/pdf/comptes%20nationaux%202020.pdf"),
    ("Comptes nationaux 2017-2021, édition 2023",
     "https://www.ins.tn/sites/default/files/publication/pdf/comptes%20nationaux%202017-2021_2.pdf"),
    ("Comptes nationaux 2019-2023",
     "https://ins.tn/sites/default/files-ftp3/files/publication/pdf/Rapport_CNAT%202019_2023.pdf"),
    ("Comptes nationaux 2020-2024, édition 2025",
     "https://www.ins.tn/sites/default/files-ftp3/files/publication/pdf/Rapport_CNAT_2020_2024.pdf"),
    ("Comptes nationaux 2021-2025, édition 2026",
     "https://www.ins.tn/sites/default/files-ftp3/files/publication/pdf/Rapport_CNAT_2021_2025.pdf"),
]

REFERENCE_PATH = config.DATA_DIR / "reference" / "pib_ins.json"

_TITLE = re.compile(r"EMPLOIS\s+DU\s+PIB\s+NOMINAL\s*\(aux\s+prix\s+courants\)", re.I)
_YEARS = re.compile(r"^\s*((?:(?:19|20)\d{2}\**\s+){2,}(?:19|20)\d{2}\**)\s*$")
_PIB = re.compile(r"^\s*Produit\s+Int[ée]rieur\s+Brut\s*\(p\.?m\.?\)\s+(.*)$", re.I)
_NUM = re.compile(r"-?\d{1,3}(?:[ \u00a0\u202f]\d{3})*,\d+")


@dataclass(frozen=True)
class Pib:
    annee: int
    valeur_md: Decimal
    statut: str  # « definitif », « semi-definitif » (une étoile), « provisoire » (deux étoiles)
    page: int


def _statut(stars: int) -> str:
    return {0: "definitif", 1: "semi-definitif"}.get(stars, "provisoire")


def parse_pib(pages: list[str]) -> list[Pib]:
    """Premier tableau du PIB nominal aux prix courants (pas celui des variations en %), hors sommaire."""
    for i, page in enumerate(pages):
        lines = page.splitlines()
        for k, line in enumerate(lines):
            if not _TITLE.search(line) or "..." in line or "variation" in line.lower():
                continue
            years: list[tuple[int, int]] | None = None
            for nxt in lines[k + 1:k + 30]:
                if _TITLE.search(nxt):
                    break
                m = _YEARS.match(nxt)
                if m and years is None:
                    years = [(int(t.rstrip("*")), t.count("*")) for t in m.group(1).split()]
                    continue
                p = _PIB.match(nxt)
                if p and years:
                    nums = [Decimal(n.replace(" ", "").replace("\u00a0", "").replace("\u202f", "").replace(",", "."))
                            for n in _NUM.findall(p.group(1))]
                    if len(nums) != len(years):
                        raise StructureChanged("ins_pib", f"page {i + 1} : {len(years)} années, {len(nums)} montants")
                    if any(n < 10_000 for n in nums):  # tableau des variations en %, pas des montants
                        break
                    return [Pib(y, n, _statut(s), i + 1) for (y, s), n in zip(years, nums, strict=True)]
    raise StructureChanged("ins_pib", "tableau « Les emplois du PIB nominal (aux prix courants) » introuvable")


def merge(editions: list[tuple[str, str, list[Pib]]]) -> dict[int, dict[str, Any]]:
    """Exercice par exercice, la valeur de l'édition la plus récente (les éditions sont données dans l'ordre)."""
    out: dict[int, dict[str, Any]] = {}
    for label, url, rows in editions:
        for r in rows:
            out[r.annee] = {"valeur_md": str(r.valeur_md), "statut": r.statut, "edition": label, "url": url,
                            "page": r.page}
    return dict(sorted(out.items()))


def refresh(client: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None) -> dict[str, Any]:
    """Télécharge chaque édition (10 s entre deux requêtes), lit le tableau et réécrit le fichier de référence."""
    read: list[tuple[str, str, list[Pib]]] = []
    for label, url in EDITIONS:
        cached = cache_dir / url.rsplit("/", 1)[-1] if cache_dir else None
        content = cached.read_bytes() if cached and cached.exists() else client.fetch(url).content
        read.append((label, url, parse_pib(layout_pages(content))))
    ref = {
        "source": "Institut National de la Statistique (INS), « Les comptes de la Nation », base 2015",
        "unite": "millions de dinars, prix courants",
        "methode": ("Ligne « Produit Intérieur Brut (p.m) » du tableau « Les emplois du PIB nominal (aux prix "
                    "courants) ». Pour un exercice, l'édition la plus récente l'emporte. Une étoile : chiffre "
                    "semi-définitif ; deux étoiles : provisoire (notation de l'INS)."),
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
        if not (2000 <= int(y) <= 2100 and Decimal(v["valeur_md"]) > 10_000 and v["url"].startswith("https://")):
            raise ValueError(f"PIB de référence incohérent pour {y}")
    return ref


def penetration(primes_md: list[dict[str, Any]], ref: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Primes émises (FTUSA, millions de dinars) / PIB nominal (INS), en %, exercices présents des deux côtés."""
    if not ref:
        return []
    out = []
    for p in primes_md:
        pib = ref["valeurs"].get(str(p["annee"]))
        if not pib:
            continue
        pct = Decimal(p["valeur"]) / Decimal(pib["valeur_md"]) * 100
        out.append({"annee": p["annee"], "valeur": str(pct.quantize(Decimal("0.01"))),
                    "primes_md": p["valeur"], "primes_url": p["url"], "primes_page": p["page"],
                    "pib_md": pib["valeur_md"], "pib_statut": pib["statut"], "pib_url": pib["url"],
                    "pib_page": pib["page"]})
    return out
