"""PIB nominal du Maroc (HCP, comptes nationaux des secteurs institutionnels, base 2014).

Note d'information annuelle du Haut-Commissariat au Plan (www.hcp.ma) : tableau « Quelques éléments du tableau des
comptes économiques intégrés », ligne « Produit intérieur brut », en millions de dirhams, prix courants. Chaque note
donne trois exercices ; pour un exercice, la note la plus récente l'emporte (chiffres révisés). Une étoile : chiffre
semi-définitif ; deux étoiles : provisoire.

Résultat : fichier de référence vérifié data/reference/pib_hcp.json, relu à chaque export (une note par an)."""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

from oat import config
from oat.http import PoliteClient
from oat.pib_ins import Pib, _statut, merge
from oat.secteur import layout_pages
from oat.sources import StructureChanged

# De la plus ancienne à la plus récente : (libellé, adresse du PDF).
EDITIONS: list[tuple[str, str]] = [
    ("Comptes nationaux des secteurs institutionnels 2025 (base 2014), note d'information",
     "https://www.hcp.ma/attachment/2936979/"),
]
REFERENCE_PATH = config.DATA_DIR / "reference" / "pib_hcp.json"

_TITLE = re.compile(r"comptes\s+.conomiques\s+int.gr.s\s*\(\s*en\s+millions\s+de\s+DH\s*\)", re.I)
_YEAR = re.compile(r"\b(20\d{2})(\**)(?=\s|$)")
_ROW = re.compile(r"^\s*Produit\s+int.rieur\s+brut\s+(\d.*)$", re.I)
_NUM = re.compile(r"\d{1,3}(?:[ \u00a0\u202f]\d{3})+")


def parse_pib(pages: list[str]) -> list[Pib]:
    for i, page in enumerate(pages):
        lines = page.splitlines()
        for k, line in enumerate(lines):
            if not _TITLE.search(line):
                continue
            years: list[tuple[int, int]] = []
            for nxt in lines[k + 1:k + 15]:
                found = [(int(y), len(s)) for y, s in _YEAR.findall(nxt)]
                if len(found) >= 2 and not years:
                    years = found
                    continue
                m = _ROW.match(nxt)
                if not m or not years:
                    continue
                nums = [Decimal(re.sub(r"\s", "", n)) for n in _NUM.findall(m.group(1))]
                if len(nums) != len(years):
                    raise StructureChanged("hcp_pib", f"page {i + 1} : {len(years)} années, {len(nums)} montants")
                if not all(500_000 < n < 10_000_000 for n in nums):
                    raise StructureChanged("hcp_pib", f"page {i + 1} : PIB invraisemblable")
                return [Pib(y, n, _statut(s), i + 1) for (y, s), n in zip(years, nums, strict=True)]
    raise StructureChanged("hcp_pib", "tableau des comptes économiques intégrés introuvable")


def refresh(client: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None) -> dict[str, Any]:
    read: list[tuple[str, str, list[Pib]]] = []
    for label, url in EDITIONS:
        cached = cache_dir / f"hcp-{url.rstrip('/').rsplit('/', 1)[-1]}.pdf" if cache_dir else None
        content = cached.read_bytes() if cached and cached.exists() else client.fetch(url).content
        read.append((label, url, parse_pib(layout_pages(content))))
    ref = {
        "source": "Haut-Commissariat au Plan (HCP, Maroc), comptes nationaux, base 2014",
        "unite": "millions de dirhams, prix courants",
        "methode": ("Ligne « Produit intérieur brut » du tableau des comptes économiques intégrés. La note la plus "
                    "récente l'emporte. Une étoile : semi-définitif ; deux étoiles : provisoire."),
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
        if not (2000 <= int(y) <= 2100 and Decimal(v["valeur_md"]) > 500_000
                and v["url"].startswith("https://www.hcp.ma/")):
            raise ValueError(f"PIB marocain de référence incohérent pour {y}")
    return ref


def public(ref: dict[str, Any] | None) -> dict[str, Any] | None:
    """Bloc `pib` de maroc.json : un montant par exercice (millions de dirhams), avec sa source."""
    if not ref:
        return None
    return {**{k: ref[k] for k in ("source", "unite", "methode", "verifie_le")},
            "annees": [{"annee": int(y), "valeur_mdh": int(Decimal(v["valeur_md"])), "statut": v["statut"],
                        "url": v["url"], "page": v["page"]} for y, v in sorted(ref["valeurs"].items())]}
