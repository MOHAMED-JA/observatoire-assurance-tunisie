"""Lecture des états financiers NCT 26 publiés au CMF (textes réels extraits par pdftotext -layout)."""

from decimal import Decimal
from pathlib import Path

import pytest

from oat.etats_financiers import (
    POSTES_BASE,
    POSTES_COMPLEMENTAIRES,
    RATIOS,
    Block,
    complete,
    extract,
    ratio_parts,
    respaced,
    split_lines,
)

EF = Path(__file__).resolve().parents[1] / "fixtures" / "cmf" / "ef"


def read(name: str) -> str:
    return (EF / f"{name}.txt").read_text("utf-8")


def test_star_2024_full_statements() -> None:
    e = extract(read("star_efd311224"))
    assert e.exercice == 2024 and e.unite == 1 and e.problems == []
    v = e.values
    assert v["TA"] == Decimal("1571835370")
    assert v["CP"] == Decimal("400084737") and v["RN"] == Decimal("29813006")
    assert v["PLAC"] == Decimal("1112770497") and v["PT"] == Decimal("981457298")
    assert v["PA"] == Decimal("428865079") and v["RT"] == Decimal("14305796")
    assert e.pages["TA"] == 2 and e.pages["PA"] == 4
    # disponibilités : colonne nette (brut 28 180 945 − dépréciation 488 125)
    assert v["DISP"] == Decimal("27692820") and complete(v)


def test_unit_inferred_when_not_printed() -> None:
    e = extract(read("comar_efd311225"))
    assert e.problems == [] and "unité déduite de l'ordre de grandeur du bilan" in e.notes
    assert e.values["RN"] == Decimal("82150543")


def test_signes_moins_detaches_comar_2025() -> None:
    # « -    150 304 859 » mais « 10 134 930 » : la reprise de provisions diminue la charge de sinistres
    v = extract(read("comar_efd311225")).values
    assert v["CS"] - v["CSV"] == Decimal("139734078")          # 140 169 929 - 435 851, état technique non-vie
    assert v["CSV"] == Decimal("4436228")                      # 3 163 019 + 1 273 210 (à l'arrondi)
    assert v["PA"] == Decimal("280674521")                     # 271 762 810 + 8 911 710 (à l'arrondi)
    assert v["CSNN"] == Decimal("140518366") and v["CSVN"] == Decimal("4436228")
    assert v["RTNV"] == Decimal("72204915") and v["RTV"] == Decimal("5587039")


def test_merged_columns_are_split() -> None:
    # « 500 000 148 258 747 » : amortissement et net collés par un seul espace
    e = extract(read("bh_assurance_efd311224"))
    assert e.values["PLAC"] == Decimal("358971526") and e.problems == []


def test_life_insurer_six_column_balance_sheet() -> None:
    e = extract(read("attijari_assurance_fd311225"))
    assert e.problems == [] and e.values["TA"] == Decimal("1023451730")
    assert e.values["PA"] == e.values["CA"] == Decimal("168582816")


def test_angle_bracket_negatives() -> None:
    # UIB 2025 imprime les négatifs entre chevrons « <5 504 008> » : perte de l'exercice, capitaux propres cohérents
    text = read("uib_assurances_fd311225")
    e = extract(text)
    assert e.problems == []
    assert e.values["RN"] == Decimal("-5504008") and e.values["CP"] == Decimal("24162006")
    # DEMO-TEST : chevrons effacés, les pertes deviennent des gains et les capitaux propres ne se recoupent plus
    bad = extract(text.replace("<", "").replace(">", ""))
    assert bad.problems and "capitaux propres" in bad.problems[0]


def test_net_of_reinsurance_premiums_and_claims() -> None:
    # colonne « opérations nettes » : retenue seulement si brut ± cessions = net
    v = extract(read("bh_assurance_efd311225")).values
    assert (v["PANN"], v["CSNN"]) == (Decimal("92950314"), Decimal("80422924"))
    assert (v["PAVN"], v["CSVN"]) == (Decimal("62912194"), Decimal("58828879"))
    assert v["PAVN"] < v["PAV"] and v["CSVN"] < v["CSV"]
    assert_formules(v)
    # spécialiste vie : rien de net en non-vie (pas d'état technique non-vie)
    v = extract(read("hayett_assurances_efd311225")).values
    assert "PANN" not in v and v["PAVN"] == Decimal("133080536")


def test_zero_header_takes_sum_of_sub_items() -> None:
    # DEMO-TEST : en-tête « CHV1 » imprimé « 0 » au-dessus de sous-postes chiffrés (cas réel : STAR 2022)
    lines = split_lines(
        "CHV1  Charge de sinistres                    0\n"
        "CHV11 Montants payés              14 234 412    -1 780 037    12 454 375    12 585 371\n"
        "CHV12 Variation des provisions     2 330 161    -1 354 798       975 362     6 287 211\n")
    b = Block("vie", lines, [t.end for t in lines[1].tokens])  # colonnes : brut, cessions, net N, net N-1
    assert b.value("CHV1", 0) == Decimal("16564573") and b.value("CHV1", 2) == Decimal("13429737")


def test_ratios_from_biat_2025() -> None:
    v = extract(read("biat_assurances_efd311225")).values
    parts = {r.code: ratio_parts(r, v) for r in RATIOS}
    roe = parts["roe"]
    assert roe is not None and roe[0] == v["RN"] and roe[1] == v["CP"]
    sp = parts["sp"]
    assert sp is not None and Decimal("0.5") < sp[0] / sp[1] < Decimal("1.2")
    assert ratio_parts(next(r for r in RATIOS if r.code == "roe"), {}) is None


def test_no_statement_gives_nothing() -> None:
    e = extract("Rapport du commissaire aux comptes\nAucun état chiffré.\n")
    assert e.values == {} and e.exercice is None


@pytest.mark.parametrize("raw,expected", [("1 234 567", "1234567"), ("(12 500)", "-12500"), ("1.234.567", "1234567")])
def test_numbers(raw: str, expected: str) -> None:
    lines = split_lines(f"   AC1 Actifs incorporels      {raw}\n")
    assert lines[0].tokens[0].value == Decimal(expected)


def test_balance_total_recomputed_when_not_printed() -> None:
    # BH Assurance 2025 : aucune ligne « total » ; AC1 à AC7 = CP + PA1 à PA7 = 611 172 463 DT (rapport du
    # commissaire aux comptes : « total bilan de 611 172 463 DT »)
    e = extract(read("bh_assurance_efd311225"))
    assert e.values["TA"] == Decimal("611172463") and e.problems == []
    assert any("recalculé" in n for n in e.notes)
    # frais : la ligne de chiffres sous CHV44 est le sous-total de CHV4, pas le montant de CHV5 (vide)
    assert e.values["FG"] == Decimal("50633753")


def test_amount_printed_above_its_label() -> None:
    # Lloyd Vie 2025 : « 35 006 » au-dessus de PRNT2, « 10 297 » au-dessus de CHNT3
    e = extract(read("lloyd_vie_efd311225"))
    assert e.values["RNT"] == Decimal("24709")
    # « 1 373 879 184 202 564 » : amortissements et net collés sur la ligne « Total »
    assert e.values["TA"] == Decimal("184202564") and e.problems == []


def test_spaced_letters_in_total_label() -> None:
    # Hayett 2025 : « TOTAL DES C APITAUX PROPRES ET DU PASSIF », unité absente déduite du bilan
    e = extract(read("hayett_assurances_efd311225"))
    assert e.values["TA"] == Decimal("631233004") and e.unite == 1


def test_semestre_bna_2026_read_with_the_semester_column() -> None:
    # états intermédiaires au 30/06/2026 : colonnes 30/06/2026, 30/06/2025, 31/12/2025
    e = extract(read("bna_assurances_efi30062026"), fin="30/06")
    assert e.exercice == 2026 and e.unite == 1 and e.problems == []
    assert e.values["CA"] == Decimal("99917715") and e.values["RN"] == Decimal("8482386")
    assert e.values["TA"] == Decimal("679320211")
    # lu comme un exercice, le document serait daté de la colonne de comparaison (31/12/2025)
    assert extract(read("bna_assurances_efi30062026")).exercice == 2025


def test_semestre_star_2026_repeated_code_and_split_codes() -> None:
    # deux lignes CP5 (résultat en instance d'affectation et résultat reporté) : toutes les lignes entre CP1 et
    # le total sont sommées, retenues car égales au total imprimé ; codes coupés (« CHNV1 » puis « 1 ») et
    # marques de signe sur leur propre ligne (« .+ », « /- ») : la charge de sinistres est complète
    e = extract(read("star_efi_30062026"), fin="30/06")
    assert e.exercice == 2026 and e.problems == []
    assert e.values["CP"] == Decimal("449837057")
    # CHNV1 162 006 763 + CHNV2 −371 535 + CHV1 11 166 102 + CHV2 14 042 107
    assert e.values["CS"] == Decimal("186843437")
    assert any("total imprimé" in n for n in e.notes)


# --- règles de lecture ajoutées pour les états semestriels (montants DEMO-TEST, mise en page des PDF réels)

def test_cp_region_total_includes_off_model_lines_and_detached_sign() -> None:
    # DEMO-TEST : rubriques « CPR- » et « CPTP- » hors modèle, signe moins détaché devant CP3
    rows = [
        " CP1-Capital social                                                         1 000 000         1 000 000",
        " CP2-Réserves et primes liées au capital                                       500 000           500 000",
        " CP3-Résultats reportés                                                -       300 000 -         200 000",
        " CPR-Réserve spéciale de réévaluation                                          200 000           200 000",
        " CPTP-Titres participatifs                                                     100 000           100 000",
        "",
        "Total capitaux propres avant résultat de l'exercice                          1 500 000         1 600 000",
        " CP6-Résultat de l'exercice                                                     90 000            80 000",
    ]
    b = Block("passif", split_lines("\n".join(rows)), [85, 103])
    rx = r"total.{0,30}capitaux propres avant (le )?resultat"
    assert "signe" in (b.cp_region_total(rx, 0, Decimal(1500000)) or "")   # signe de CP3 rétabli
    assert b.cp_region_total(rx, 0, Decimal(2100000)) == "rubriques hors modèle ou répétées incluses"
    assert b.cp_region_total(rx, 0, Decimal(1234567)) is None            # aucune combinaison : refus


def test_split_code_completed_by_digit_line() -> None:
    # DEMO-TEST : « CHNV1 » en en-tête, puis « CHNV1 » suivi d'un « 1 » seul sous la ligne de montants
    rows = ["CHNV1", "        sinistres", "CHNV1", "        Montants payés       -    155 240 490", "1"]
    codes = [ln.code for ln in split_lines("\n".join(rows)) if ln.code]
    assert codes == ["CHNV1", "CHNV11"]


def test_respaced_rejoins_misplaced_spaces() -> None:
    # DEMO-TEST : couche texte aux espaces mal placés ; deux espaces séparent les colonnes
    line = "AC12   Concessions        8666 184           47 50 528         3915 656     - 15 808 633"
    assert respaced(line) == ("AC12   Concessions        8 666 184           4 750 528         3 915 656      "
                              "-15 808 633")


def test_typographic_minus_signs_are_read_as_negative() -> None:
    # DEMO-TEST : trait d'union U+2010 et trait d'union conditionnel U+00AD utilisés comme signe moins
    lines = split_lines("CP5 Résultats reportés      ‐13 380 630     ­16 562 831")
    assert [str(t.value) for t in lines[0].tokens] == ["-13380630", "-16562831"]


def test_repeated_cp_detail_lines_are_not_double_counted() -> None:
    # DEMO-TEST : « CP5 » suivi de deux « CP5 » de détail dont la somme lui est égale
    rows = [
        "     CP1 Capital social                                 45 000 000      45 000 000",
        "     CP2 Réserves                                       13 250 000       5 750 000",
        "     CP5 Résultats reportés                            -13 380 630     -16 562 831",
        "    CP5 Résultats reportés                             -13 076 316     -16 258 517",
        "    CP5 Effets des modifications comptables               -304 314        -304 314",
        "Total CP Av Résultat Exercice                           44 869 370      34 187 169",
    ]
    b = Block("passif", split_lines("\n".join(rows)), [66, 82])
    rx = r"total.{0,30}(capitaux propres|cp) av(ant|\.)? (le )?resultat"
    assert b.cp_region_total(rx, 0, Decimal(44869370)) is not None


def test_notes_page_is_not_taken_for_the_balance_sheet() -> None:
    # DEMO-TEST : page de notes (détail des créances AC61 à AC63 et sa ligne « TOTAL ») sans les états
    rows = ["AC61 Créances nées d'opérations d'assurance directe",
      "AC611 Primes acquises et non émises                19 406 645                       19 406 645     22 011 767",
      "AC612 Créances nées d’opérations                  162 588 348       60 329 480      102 258 869    98 384 204",
            "AC62 Créances nées d’opérations de réassurance",
      "Cédants                                             3 014 704         884 227        2 130 478      2 772 565",
            "AC63 Autres Créances",
      "Personnel                                           1 062 357          52 995        1 009 362      1 194 489",
      "                                       TOTAL       21 152 367        7 786 533      13 365 834     12 911 703"]
    e = extract("Bilan exprimé en dinars au 31/12/2023\f" + "\n".join(rows))
    assert "TA" not in e.values


def test_cash_and_other_debts_read_from_the_balance_sheet() -> None:
    # AC71 (avoirs en banque, CCP, chèques et caisse) ; PA6 sans montant sur sa ligne : somme de PA61 à PA64
    e = extract(read("bh_assurance_efd311224"))
    assert e.problems == []
    assert e.values["DISP"] == Decimal("6963177")
    assert e.values["DCT"] == Decimal("29345692")      # = sous-total imprimé sous PA64
    liq = next(r for r in RATIOS if r.code == "liquidite")
    num, den = ratio_parts(liq, e.values) or (Decimal(0), Decimal(1))
    assert (num, den) == (Decimal("6963177"), Decimal("29345692"))


def test_complementary_items_are_dropped_not_quarantined() -> None:
    text = read("bh_assurance_efd311224")
    # disponibilités imprimées négatives (découvert) : non retenues, le reste du document reste publié
    neg = text.replace("6 963 177                    6 963 177", "(6 963 177)                  (6 963 177)")
    e = extract(neg)
    assert "DISP" not in e.values and e.problems == [] and "PLAC" in e.values
    assert any("disponibilités (AC71)" in n for n in e.notes)
    # total imprimé du groupe PA6 différent de la somme de ses rubriques : autres dettes non retenues
    printed = " PA6 Autres Dettes" + " " * 63 + "99 999 999    24 210 858"
    bad = text.replace(" PA6 Autres Dettes", printed)
    e = extract(bad)
    assert "DCT" not in e.values and e.problems == [] and "DISP" in e.values
    assert any("rubriques de PA6" in n for n in e.notes)


def assert_formules(v: dict[str, Decimal]) -> None:
    """Postes du choix de la formule : placements bruts au moins égaux aux nets, produits avant charges."""
    assert v["PLACB"] >= v["PLAC"] and v["PPLAC"] - v["CPLAC"] >= v["RPLAC"] and "PBV" in v and "PBVN" in v


def test_complete_ignores_complementary_items() -> None:
    base = {k: Decimal(1) for k in POSTES_BASE}
    assert complete(base) and not complete({k: v for k, v in base.items() if k != "TA"})
    assert {"DISP", "DCT", "RTNV", "RTV", "CRE", "ACE", "AIB", "ACEB", "IS", "RAI", "PM", "PMC", "PAV", "CAV", "CSV",
            "PAVN", "CSVN", "PANN", "CSNN", "PLACB", "PPLAC", "CPLAC", "PBV",
            "PBVN", "CAP", "ACQ", "ADM", "COMR", "SREA", "CDI", "CRR", "DRR", "PSAP", "PIMM", "PLIE", "PACT", "POBL",
            "PAUT"} == POSTES_COMPLEMENTAIRES and not POSTES_COMPLEMENTAIRES & POSTES_BASE


def test_technical_result_split_life_non_life() -> None:
    # multibranche : RTNV + RTV = résultat technique de l'état de résultat
    for name, nv, vie in (("comar_efd311225", "72204915", "5587039"), ("star_efd311224", "-133141", "14438937")):
        e = extract(read(name))
        v = e.values
        assert (v["RTNV"], v["RTV"]) == (Decimal(nv), Decimal(vie)) and v["RTNV"] + v["RTV"] == v["RT"]
        assert e.pages["RTNV"] == 4 and e.pages["RTV"] == 5
    # spécialiste vie : pas d'état technique non-vie, donc pas de RTNV (ni zéro inventé)
    e = extract(read("hayett_assurances_efd311225"))
    assert "RTNV" not in e.values and e.values["RTV"] == e.values["RT"] == Decimal("15041401")


def test_split_results_are_complementary() -> None:
    # une société vie seule n'a pas de RTNV : sa lecture reste complète
    e = extract(read("hayett_assurances_efd311225"))
    assert complete(e.values)


def test_takaful_surplus_statements() -> None:
    # états de surplus ou déficit des fonds des adhérents (Zitouna Takaful 2025) : PRG/CHG (général) et
    # PRF/CHF (familial) donnent primes et sinistres ; le surplus du fonds n'est pas un résultat technique
    v = extract(read("zitouna_takaful_efd311225")).values
    assert (v["PA"], v["CA"], v["CS"]) == (Decimal("154713197"), Decimal("157187631"), Decimal("116983242"))
    assert (v["PANN"], v["CSNN"]) == (Decimal("81792917"), Decimal("49122255"))
    assert (v["PAV"], v["CSV"], v["PAVN"]) == (Decimal("61694762"), Decimal("65982853"), Decimal("59894881"))
    assert "RT" not in v and "RTNV" not in v and v["TA"] == Decimal("487208108")


def test_takaful_rejected_when_net_does_not_reconcile() -> None:
    # DEMO-TEST : cessions imprimées mais net égal au brut (cas réel : At-Takafulia 2023) → rien de retenu
    text = ("Etat de surplus ou déficit du fonds Takaful Général\n"
            "PRG1  Primes acquises                     1 000 000      100 000       900 000      800 000\n"
            "PRG11 Primes émises et acceptées          1 000 000      100 000       900 000      800 000\n"
            "CHG1  Charge de sinistres                  -600 000      -60 000      -540 000     -500 000\n"
            "CHG11 Montants payés                       -600 000      -60 000      -540 000     -500 000\n"
            "\f"
            "Etat de surplus ou déficit du fonds Takaful Familial\n"
            "PRF1  Primes                              5 000 000      200 000     4 800 000    4 000 000\n"
            "PRF11 Primes émises et acceptées          5 000 000      200 000     4 800 000    4 000 000\n"
            "PRF2  Produits de placements                300 000            0       300 000      250 000\n"
            "CHF1  Charge de sinistres                -1 335 941      166 125    -1 335 941     -440 856\n"
            "CHF11 Montants payés                       -749 932      166 125      -749 932     -215 589\n"
            "CHF5  Autres charges techniques             -61 674            0       -61 674      -66 569\n")
    e = extract(text)
    assert "PA" not in e.values and "CS" not in e.values
    assert any("CHF1" in n for n in e.notes)


def test_amounts_between_the_two_halves_of_a_split_label() -> None:
    # DEMO-TEST : libellé coupé, montants imprimés entre ses deux moitiés (cas réel : At-Takafulia 2024)
    lines = split_lines(
        "PRG1  Primes acquises                                       -            -            -            -\n"
        "PRG11 Primes émises et acceptées        40 397 795   -6 253 614   34 144 181   33 494 742\n"
        "PRG12 Variation de la provision pour primes\n"
        "                                        -1 076 145       82 211     -993 934     -632 244\n"
        "non acquises\n"
        "PRG2  Produits de placements                     -            -            -            -\n")
    b = Block("takaful_general", lines, [t.end for t in lines[1].tokens])
    assert b.value("PRG12", 0) == Decimal("-1076145")
    assert b.value("PRG1", 0) == Decimal("39321650")


def test_sous_poste_tres_decale_et_libelle_aux_lettres_espacees() -> None:
    # CARTE Vie 2025 : PA320 imprimé à 25 espaces de la marge, perdu auparavant
    lignes = split_lines(" " * 25 + "PA320         Provision d'assurance vie      377 156 771,544   327 857 591,613\n"
                         + " " * 25 + "Total PA 1    12 000   11 000\n")
    assert lignes[0].code == "PA320" and lignes[1].code is None
