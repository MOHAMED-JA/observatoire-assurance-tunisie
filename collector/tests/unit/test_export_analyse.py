"""Export de l'analyse : taux de croissance (exercice N-1), ratios de structure et totaux du secteur."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from oat.db import Store
from oat.export_analyse import build_analysis
from oat.referentiel import ef_indicator_def

# DEMO-TEST : montants fictifs (en dinars), uniquement pour vérifier les calculs
NOMS = {"A": "ALPHA DEMO", "B": "BETA DEMO", "C": "GAMMA DEMO", "D": "DELTA DEMO"}
DEMO = {
    "A": {"2024": {"CA": 100, "PA": 90, "CS": 60, "PT": 200, "CP": 50},
          "2025": {"CA": 110, "PA": 100, "CS": 70, "PT": 220, "CP": 55}},
    "B": {"2025": {"CA": 300, "PA": 280, "CS": 140, "PT": 450, "CP": 200}},
    "C": {"2024": {"CA": 50, "PA": 50, "CS": 40, "PT": 90, "CP": 40},
          "2025": {"CA": 40, "PA": 45, "CS": 30, "PT": 100, "CP": 42}},
    "D": {"2024": {"CA": 80, "PA": 80, "CS": 50, "PT": 150, "CP": 60},
          "2025": {"CA": 100, "PA": 95, "CS": 60, "PT": 160, "CP": 70}},
}


def _load(store: Store) -> dict[str, int]:
    ids: dict[str, int] = {}
    for nom, years in DEMO.items():
        cid = ids[nom] = store.ensure_company(NOMS[nom])
        for year, postes in years.items():
            for k, v in postes.items():
                store.upsert_observation(
                    indicator_id=store.ensure_indicator_def(ef_indicator_def(k)), company_id=cid, periode=year,
                    debut=date(int(year), 1, 1), fin=date(int(year), 12, 31), valeur=Decimal(v),
                    source_id="cmf_etats", url_document=f"https://demo.test/{nom}_{year}.pdf", hash_brut="x",
                    raw_document_id=None, page=1, date_publication=f"{year}-06-01", run_id=None)
    return ids


def test_growth_structure_and_sector_totals(store: Store) -> None:
    ids = _load(store)
    assert len(set(ids.values())) == 4
    data = build_analysis(store)
    by = {s["company_id"]: {e["annee"]: e for e in s["exercices"]} for s in data["societes"]}
    a25 = by[ids["A"]][2025]
    assert a25["ratios"]["croissance"] == "0.1000"                   # 110 / 100 − 1
    assert a25["postes"]["CA_1"]["valeur"] == "100"
    assert a25["ratios"]["taux_marge"] == "0.3000"                   # (100 − 70) / 100
    assert a25["ratios"]["taux_primes"] == "0.5000"                  # 110 / 220
    assert a25["ratios"]["pt_primes"] == "2.0000"
    assert a25["ratios"]["pt_cp"] == "4.0000"                        # 220 / 55
    assert by[ids["A"]][2024]["ratios"]["croissance"] is None        # 2023 non lu
    assert by[ids["B"]][2025]["ratios"]["croissance"] is None        # 2024 non lu
    m25 = next(m for m in data["marche"] if m["annee"] == 2025)
    # secteur : sociétés lues les deux années (A, C, D) → (110 + 40 + 100) / (100 + 50 + 80) − 1
    assert m25["secteur"]["croissance"]["societes"] == sorted([ids["A"], ids["C"], ids["D"]])
    assert Decimal(m25["secteur"]["croissance"]["valeur"]) == (Decimal(250) / 230 - 1).quantize(Decimal("0.0001"))
    assert m25["postes_secteur"]["CA"]["valeur"] == "550" and len(m25["postes_secteur"]["CA"]["societes"]) == 4
    assert "RN" not in m25["postes_secteur"]                         # poste absent partout : pas de total
    assert {r["code"] for r in data["ratios"]} >= {"croissance", "taux_marge", "taux_primes", "pt_primes", "pt_cp"}
    assert data["postes"]["CA_1"]["fr"].startswith("Primes émises de l'exercice précédent")
