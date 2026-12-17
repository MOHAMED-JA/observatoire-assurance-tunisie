"""États takaful publiés en arabe : conversion au modèle codé français (textes réels et lignes DEMO-TEST)."""

from decimal import Decimal
from pathlib import Path

from oat import etats_financiers, takaful_ar
from oat.takaful_ar import Row, code_of, convert_page, total_of

EF = Path(__file__).resolve().parents[1] / "fixtures" / "cmf" / "ef"


def test_codes_correct_and_misencoded_spellings() -> None:
    assert code_of("أصل 3 التوظيفات") == "AC3"
    assert code_of("خصم 3 المدخرات الفنية") == "PA3"
    assert code_of("خصى 3") == "PA3"                     # couche texte aux glyphes décalés
    assert code_of("مال ذاتي 6 النتيجة") == "CP6"
    assert code_of("أرعو 1 المساهمات المكتسبة") == "PRG1"
    assert code_of("أرعم 11") == "PRG11"                 # graphie de 2021
    assert code_of("أععو 1") == "CHG1"
    assert code_of("أرع 1") == "PRF1"
    assert code_of("أعع 2") == "CHF2"
    assert code_of("مصاريف عامة") is None


def test_total_labels() -> None:
    assert total_of("مجموع الأصول") == "Total de l'actif"
    assert total_of("مجموع األصول") == "Total de l'actif"   # article mal extrait
    assert total_of("مجموع الخصوم") is None


def test_columns_reversed_to_french_order() -> None:
    # DEMO-TEST : état technique, 4 colonnes imprimées de droite à gauche (net N-1, net, cessions, brut)
    rows = [Row("أرعو 1", [(20, "90"), (40, "80"), (60, "-20"), (80, "100")]),
            Row("أععو 1", [(20, "50"), (40, "45"), (60, "-5"), (80, "50")])]
    out = convert_page(rows, 4)
    first = out[0].split()
    assert first[0] == "PRG1" and first[-4:] == ["100", "-20", "80", "90"]


def test_subtotal_never_attached_to_a_header_without_amounts() -> None:
    # DEMO-TEST : un poste sans montant suivi d'un sous-total « مجموع » : le sous-total ne lui est pas attribué
    rows = [Row("أعع 2", []), Row("مجموع فرعي", [(20, "7"), (40, "7"), (60, "0"), (80, "7")]),
            Row("أعع 1", [(20, "1"), (40, "2"), (60, "0"), (80, "2")])]
    out = convert_page(rows, 4)
    chf2 = next(line for line in out if line.startswith("CHF2"))
    assert chf2.split()[-1] != "7"


def test_al_baraka_2022_read_from_arabic_statements() -> None:
    text = (EF / "al_baraka_takaful_efd311222.txt").read_text("utf-8")
    assert takaful_ar.is_arabic_statement(text)
    assert etats_financiers.extract(text).values == {}          # sans conversion : rien n'est lu
    ext = etats_financiers.extract(takaful_ar.convert(text))
    v = ext.values
    assert ext.exercice == 2022 and not ext.problems
    assert (v["TA"], v["CP"], v["RN"], v["PT"]) == (Decimal("138788175"), Decimal("18562671"),
                                                    Decimal("2642566"), Decimal("83472017"))
    assert (v["PA"], v["CA"], v["CS"]) == (Decimal("47525537"), Decimal("47158841"), Decimal("35416736"))
    assert "RTNV" not in v and "RT" not in v


def test_french_statements_are_not_taken_for_arabic() -> None:
    assert not takaful_ar.is_arabic_statement((EF / "zitouna_takaful_efd311225.txt").read_text("utf-8"))
