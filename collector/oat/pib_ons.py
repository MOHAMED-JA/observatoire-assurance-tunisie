"""PIB nominal de l'Algérie (ONS, comptes économiques, base 2001), pour le taux de pénétration de l'assurance.

Deux publications de l'Office National des Statistiques (www.ons.dz) :
- « Les comptes économiques, base 2001 » : tableau « Évolution du PIB (en valeurs courantes) suivant les deux bases
  de 2001 à 2022 », ligne « PIB base 2001 », en milliards de DA ;
- « Les comptes économiques de 2021 à 2024 » : tableau « Produit Intérieur Brut et ses emplois », ligne « Produit
  Intérieur Brut », en millions de DA.
Pour un exercice, la publication la plus récente l'emporte (chiffres révisés). Résultat : fichier de référence vérifié
data/reference/pib_ons.json, relu à chaque export.

Le site de l'ONS n'envoie pas son certificat intermédiaire (Sectigo DV R36) : le certificat public est fourni au client
(oat/certs), la chaîne est vérifiée jusqu'à la racine du système."""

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

INTERMEDIAIRE = Path(__file__).parent / "certs" / "sectigo-dv-r36.pem"
REFERENCE_PATH = config.DATA_DIR / "reference" / "pib_ons.json"
FMI_PATH = config.DATA_DIR / "reference" / "pib_fmi.json"  # complément tenu à la main (voir load_complet)

# (libellé, adresse, titre du tableau, ligne lue, unité en millions de DA), de la plus ancienne à la plus récente
EDITIONS: list[tuple[str, str, str, str, Decimal]] = [
    ("Comptes économiques, base 2001 (série 2001-2022)", "https://www.ons.dz/IMG/pdf/Compte_Economique_Base_2001.pdf",
     r"Evolution du PIB \(en valeurs courantes\) suivant les deux bases", r"PIB base 2001", Decimal(1000)),
    ("Comptes économiques de 2021 à 2024", "https://www.ons.dz/IMG/pdf/comptes_econoniques__2021_2024.pdf",
     r"Produit Int.rieur Brut et ses emplois", r"Produit Int.rieur Brut", Decimal(1)),
]

_YEARS = re.compile(r"\b(20\d{2})\b")
_NUM = re.compile(r"-?\d{1,3}(?: \d{3})*(?:,\d+)?")


@dataclass(frozen=True)
class Pib:
    annee: int
    valeur_md: Decimal  # millions de DA
    page: int


def _numbers(text: str) -> list[Decimal]:
    return [Decimal(m.replace(" ", "").replace(",", ".")) for m in re.findall(r"(?<![\d,])" + _NUM.pattern, text)
            if m.strip()]


def parse_pib(pages: list[str], title: str, row: str, unit: Decimal) -> list[Pib]:
    """Valeurs d'un tableau : chaque ligne d'années est suivie (à quelques lignes) de la ligne `row` correspondante."""
    out: dict[int, Pib] = {}
    for i, page in enumerate(pages):
        lines = page.splitlines()
        for k, ln in enumerate(lines):
            if not re.search(title, ln, re.I) or "..." in ln:
                continue
            years: list[int] = []
            for j in range(k + 1, min(k + 40, len(lines))):
                cur = lines[j]
                found = [int(y) for y in _YEARS.findall(cur)]
                if len(found) >= 2 and not _numbers(re.sub(r"\b20\d{2}\b", "", cur)):
                    years = found
                    continue
                label = re.split(r"\s{2,}", cur.strip())[0]
                if years and re.fullmatch(row, label, re.I):
                    vals = _numbers(cur[len(cur) - len(cur.lstrip()) + len(label):])
                    if len(vals) != len(years):
                        detail = f"page {i + 1} : {len(vals)} valeurs pour {len(years)} années"
                        raise StructureChanged("ons_pib", detail)
                    for y, v in zip(years, vals, strict=True):
                        out[y] = Pib(y, v * unit, i + 1)
                    years = []
            if out:
                break
        if out:
            break
    if not out:
        raise StructureChanged("ons_pib", f"tableau « {title} » introuvable")
    for p in out.values():
        if not Decimal(1_000_000) < p.valeur_md < Decimal(1_000_000_000):  # entre 1 000 et 1 000 000 milliards de DA
            raise StructureChanged("ons_pib", f"PIB {p.annee} invraisemblable : {p.valeur_md}")
    return sorted(out.values(), key=lambda p: p.annee)


def merge(editions: list[tuple[str, str, list[Pib]]]) -> dict[int, dict[str, Any]]:
    out: dict[int, dict[str, Any]] = {}
    for label, url, rows in editions:  # de la plus ancienne à la plus récente : la dernière l'emporte
        for p in rows:
            v = p.valeur_md
            out[p.annee] = {"valeur_md": str(int(v)) if v == v.to_integral_value() else str(v),
                            "edition": label, "url": url, "page": p.page}
    return dict(sorted(out.items()))


def client() -> PoliteClient:
    return PoliteClient(extra_ca=INTERMEDIAIRE.read_text("ascii"))


def refresh(http: PoliteClient, path: Path = REFERENCE_PATH, cache_dir: Path | None = None) -> dict[str, Any]:
    read: list[tuple[str, str, list[Pib]]] = []
    for label, url, title, row, unit in EDITIONS:
        cached = cache_dir / url.rsplit("/", 1)[-1] if cache_dir else None
        content = cached.read_bytes() if cached and cached.exists() else http.fetch(url).content
        read.append((label, url, parse_pib(layout_pages(content), title, row, unit)))
    ref = {
        "source": "Office National des Statistiques (Algérie), comptes économiques, base 2001",
        "unite": "millions de DA, prix courants",
        "methode": ("PIB base 2001 du tableau « Évolution du PIB (en valeurs courantes) suivant les deux bases » "
                    "(2001-2022, en milliards de DA) puis ligne « Produit Intérieur Brut » du tableau « Produit "
                    "Intérieur Brut et ses emplois » des comptes 2021-2024 (en millions de DA). La publication la plus "
                    "récente l'emporte."),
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
        if not v["url"].startswith("https://www.ons.dz/") or not 1_000_000 < Decimal(v["valeur_md"]) < 1_000_000_000:
            raise ValueError(f"PIB ONS incohérent pour {y}")
    return ref


def load_complet(path: Path = REFERENCE_PATH, fmi_path: Path = FMI_PATH) -> dict[str, Any] | None:
    """PIB de l'ONS, complété par celui du FMI pour les seuls exercices que l'ONS n'a pas publiés (`organisme` : FMI).

    Le FMI n'est retenu que si ses valeurs des exercices communs (`recoupement_ons`) égalent celles de l'ONS, arrondies
    au milliard de DA : même base, même définition."""
    ref = load(path)
    if ref is None or not fmi_path.exists():
        return ref
    fmi: dict[str, Any] = json.loads(fmi_path.read_text("utf-8"))
    for y, v in fmi["recoupement_ons"].items():
        ons = ref["valeurs"].get(y)
        if ons is None or abs(Decimal(ons["valeur_md"]) - Decimal(v)) > 500:
            return ref  # l'ONS a révisé sa série : le chiffre du FMI n'est plus comparable
    for y, v in fmi["valeurs"].items():
        if not v["url"].startswith("https://www.imf.org/") or not 1_000_000 < Decimal(v["valeur_md"]) < 1_000_000_000:
            raise ValueError(f"PIB FMI incohérent pour {y}")
    ajout = {y: {**v, "page": None, "organisme": "FMI"} for y, v in fmi["valeurs"].items() if y not in ref["valeurs"]}
    return {**ref, "valeurs": {**ref["valeurs"], **ajout}}
