"""Lecture des rapports annuels de la FTUSA (DEMO-TEST : textes construits sur le modèle des rapports réels)."""

from decimal import Decimal

from oat import secteur
from oat.referentiel import company_key

NAMES = ["Assurances BIAT", "COMAR", "MAGHREBIA", "GAT", "ASTREE", "LLOYD", "MAE", "G/CTAMA", "BH Assurances"]
VALUES = [279_570_915, 270_631_794, 268_629_716, 259_771_391, 253_411_100, 216_433_741, 209_496_752, 207_098_344,
          199_622_813]
STAR = 431_209_545


def fmt(n: int) -> str:
    return f"{n:,}".replace(",", " ")


def page(total: int, first_name: str = "") -> str:
    lines = ["En 2024, le chiffre d’affaires global du secteur des assurances s’élève à 3 819,632 MD",
             "                    2022            2023            2024",
             f"     {first_name:<20}  {fmt(STAR - 1000)}   11,29   {fmt(STAR)}  11,29  10,89"]
    for i, (n, v) in enumerate(zip(NAMES, VALUES, strict=True), start=2):
        lines.append(f"     {i}. {n:<22} {fmt(v - 1000)}   7,32   {fmt(v)}   7,32  14,75")
    lines.append(f"                   {fmt(total - 10_000)}    100   {fmt(total)}     100  10,85")
    return "\n".join(lines)


TOTAL = STAR + sum(VALUES)
KEYS = {"STAR", "BIAT", "COMAR", "MAGHREBIA", "GAT", "ASTREE", "LLOYD TUNISIEN", "MAE", "CTAMA", "BH"}


def known(name: str) -> bool:
    return secteur.label_key(name, company_key) in KEYS


def test_label_key_ftusa_abbreviations() -> None:
    assert secteur.label_key("ASS. BIAT", company_key) == "BIAT"
    assert secteur.label_key("G/CTAMA", company_key) == "CTAMA"
    assert secteur.label_key("ATTIJARI.ASSUR.", company_key) == "ATTIJARI"
    assert secteur.label_key("AMI", company_key) == "BNA"          # ancienne dénomination
    assert secteur.label_key("EL AMANA TAKAFUL", company_key) == "AL BARAKA"


def test_table_name_read_by_ocr_and_sums_checked() -> None:
    t = secteur.find_table(["intro", page(TOTAL)], 2024)
    assert t is not None and t.page == 2 and t.annees == [2022, 2023, 2024]
    assert t.rows[0].libelle is None and t.rows[1].rang == 2
    ocr = ["INTITULES T.C", "L. STAR 3862/0718 12,13 388 870 732", "2. Assurances BIAT 206 306270"]
    secteur.fill_names(t, ocr, known)
    assert (t.rows[0].rang, t.rows[0].libelle) == (1, "STAR")
    secteur.check(t)
    assert t.problems == [] or all("2022" in p for p in t.problems)
    assert t.columns[2024][0] == STAR and sum(t.columns[2024]) == TOTAL
    assert sum(t.columns[2023]) == TOTAL - 10_000


def test_unknown_ocr_name_keeps_year_out() -> None:
    t = secteur.find_table([page(TOTAL)], 2024)
    assert t is not None
    secteur.fill_names(t, ["L. XYZW 3862 12,13", "2. Assurances BIAT 206"], known)
    secteur.check(t)
    assert t.rows[0].libelle is None and not t.columns
    assert "rangs incomplets" in t.problems[0]


def test_sum_not_matching_total_is_rejected() -> None:
    t = secteur.find_table([page(TOTAL + 300_000, "1. STAR")], 2024)
    assert t is not None
    secteur.check(t)
    assert 2024 not in t.columns
    assert any(p.startswith("2024 : somme des sociétés") for p in t.problems)


def test_penetration_drops_typo() -> None:
    pages = ["A.1. Taux de pénétration : Le taux de pénétration de l’assurance tunisienne dans l’économie "
             "nationale (total des primes émises par rapport au\nproduit intérieur brut) est passé de 2,40% en 2022 "
             "et 2,45% en 2023 à 240 % en 2024.",
             "Le taux de pénétration de l’assurance tunisienne dans l’économie (total des primes émises par rapport "
             "au produit intérieur brut) est passé de 1,82 % en 2003 et 1,83 % en 2004 à 1,91 % en 2005."]
    assert secteur.penetration(pages[:1]) == {}          # « 240 % » : la phrase entière ne passe pas
    got = secteur.penetration(pages)
    assert got[2005] == (Decimal("1.91"), 2) and got[2003][0] == Decimal("1.82")


def test_densite_sentence_and_table() -> None:
    recent = ("La prime d’assurance moyenne par habitant est passée de 287 DT en 2023 (208 DT en assurance non vie "
              "et 79 DT\nen assurance vie) et de 320 DT en 2024 (223 DT en assurance non vie et 97 DT en assurance "
              "vie) à 354 DT en 2025\n(242 DT en assurance non vie et 112 DT en assurance vie).")
    old = ("Primes par habitant\nIntitulé        2003      2004      2005\nPopulation (en million)  9,835  9,889  "
           "10,000\nPrimes par habitant (en DT)   59,551    65,095    71,202")
    got = secteur.densite([recent, old])
    assert got[2025] == (Decimal("354"), 1) and got[2024][0] == Decimal("320")
    assert got[2003] == (Decimal("59.551"), 2)


def test_row_amounts_keep_small_values_but_not_percentages() -> None:
    row = secteur._split_row("     21. UIB Assurances      -    -     526     -    -   39 016 229   1,02    -")
    assert row is not None and row.libelle == "UIB Assurances" and row.montants == [526, 39_016_229]
    total = secteur._split_row("     TOTAL      1 177 905 088       100 1 285 468 774         100         9,13")
    assert total is not None and total.rang is None and total.montants == [1_177_905_088, 1_285_468_774]


def test_chiffre_affaires_sentence() -> None:
    text = ("En 2024, le chiffre d’affaires global du secteur des assurances (affaires directes et acceptations) "
            "s’élève à 3 819,632 MD\ncontre 3 445,888 MD en 2023 et 3 184,955 MD en 2022 soit un taux de croissance")
    got = secteur.chiffre_affaires(["x", text])
    assert got == {2024: (Decimal("3819.632"), 2), 2023: (Decimal("3445.888"), 2), 2022: (Decimal("3184.955"), 2)}
