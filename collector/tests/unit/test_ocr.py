"""OCR : reconstitution des colonnes à partir des positions de Tesseract, contrôles renforcés des états
financiers lus par OCR, et lecture réelle d'une image si Tesseract est installé."""

from pathlib import Path

import pytest

from oat import ocr
from oat.etats_financiers import extract

EF = Path(__file__).resolve().parents[1] / "fixtures" / "cmf" / "ef"
HEAD = "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext"


def _tsv(words: list[tuple[int, int, int, int, str]]) -> str:
    """(ligne, gauche, haut, largeur, texte) → TSV de Tesseract (niveau 5 = mot)."""
    rows = [HEAD]
    for i, (line, left, top, width, text) in enumerate(words, start=1):
        rows.append(f"5\t1\t1\t1\t{line}\t{i}\t{left}\t{top}\t{width}\t30\t95\t{text}")
    return "\n".join(rows)


def test_layout_right_aligns_numbers_and_merges_digit_groups() -> None:
    cw = 32
    tsv = _tsv([
        (1, 64, 100, 90, "AC3t"), (1, 170, 100, 300, "Terrains"),
        (1, 1500, 100, 40, "5"), (1, 1560, 100, 100, "231"), (1, 1680, 100, 100, "189"),
        (2, 64, 160, 90, "AC12"), (2, 1640, 160, 140, "602"),
    ])
    lines = ocr.layout_from_tsv(tsv, cw).splitlines()
    assert lines[0].startswith("  AC31 ")                       # « t » lu pour « 1 » dans un code
    assert "5 231 189" in lines[0]                              # trois mots réunis en un montant
    # les deux montants finissent à la même colonne (bord droit à 1780 px)
    assert lines[0].rstrip().endswith("189") and len(lines[0].rstrip()) == len(lines[1].rstrip()) == round(1780 / cw)


def test_table_layout_joins_fragments_and_marks_unreadable_cells() -> None:
    # DEMO-TEST : bords de tableau « | », montant coupé en groupes irréguliers, case mal reconnue « -763969% »
    tsv = _tsv([
        (1, 0, 10, 220, "Primes"), (1, 240, 10, 220, "émises"),
        (1, 900, 10, 20, "|"), (1, 1000, 10, 96, "-97"), (1, 1110, 10, 190, "152357"),
        (1, 1500, 10, 250, "-763969%"),
        (1, 1900, 10, 96, "1.234.567"),
    ])
    line = ocr.table_layout_from_tsv(tsv, 32)
    assert "-97 152 357" in line and "#" in line and "1 234 567" in line and "|" not in line
    assert line.index("-97 152 357") < line.index("#") < line.index("1 234 567")


def test_annex_candidates_near_annex_titles() -> None:
    pages = ["Bilan " * 60] * 30 + [""] + ["Annexe 12 : résultat vie " * 10] + [""] + ["Annexe 14 " * 30] \
        + ["note " * 60] * 4 + ["", "fin " * 60]
    text = "\f".join(pages)
    # pages presque vides de la seconde moitié (31, 33, 39), les plus proches des annexes d'abord
    assert ocr.annex_candidates(text) == [31, 33, 39]
    assert ocr.annex_candidates(text, limit=2) == [31, 33]


def test_low_text_pages_and_merge() -> None:
    text = "BILAN\f" + "x" * 400 + "\fETAT DE RESULTAT\fnotes"
    assert ocr.low_text_pages(text) == [1, 3]
    merged = ocr.merge_pages(text, {1: "AC1 12"})
    assert merged.split("\f")[0] == "AC1 12" and merged.split("\f")[2] == "ETAT DE RESULTAT"


def test_guess_lang() -> None:
    assert ocr.guess_lang("يخضع النقل البحري والجوي للتأمين الوجوبي") == "ara"
    assert ocr.guess_lang("Circulaire relative au tarif d'assurance") == "fra"


def test_strict_mode_keeps_fully_controlled_statements() -> None:
    e = extract((EF / "star_efd311224.txt").read_text("utf-8"), strict=True)
    assert e.problems == [] and e.values


def test_strict_mode_rejects_statements_without_every_control() -> None:
    # états lisibles en temps normal, mais sans total du bilan imprimé : refusés s'ils venaient de l'OCR
    text = (EF / "bh_assurance_efd311224.txt").read_text("utf-8")
    assert extract(text).problems == []
    assert any(p.startswith("OCR :") for p in extract(text, strict=True).problems)


def _page(tmp_path: Path, colonnes: list[tuple[int, int]], cadre: bool = False) -> Path:
    """Page de 1000 × 1400 : des lignes de texte (traits noirs) dans chaque colonne (bord gauche, bord droit)."""
    from PIL import Image, ImageDraw

    im = Image.new("L", (1000, 1400), "white")
    d = ImageDraw.Draw(im)
    for g, r in colonnes:
        for y in range(210, 1200, 24):
            d.rectangle((g, y, r, y + 10), fill="black")
        if cadre:  # bord vertical d'un tableau, continu sur toute la hauteur
            d.rectangle((g - 6, 150, g + 60, 1250), fill="black")
    im.save(tmp_path / "p.png")
    return tmp_path / "p.png"


def test_page_du_journal_officiel_coupee_en_deux_colonnes(tmp_path: Path) -> None:
    page = _page(tmp_path, [(60, 470), (530, 940)])
    assert [f.name for f in ocr._colonnes(page, rtl=True)] == ["pd.png", "pg.png"]  # droite d'abord en arabe
    assert [f.name for f in ocr._colonnes(page, rtl=False)] == ["pg.png", "pd.png"]


def test_page_entiere_gardee(tmp_path: Path) -> None:
    for colonnes, cadre in (([(60, 940)], False),          # une seule colonne
                            ([(60, 470), (530, 600)], False),  # une marge de notes, pas une colonne
                            ([(60, 470), (530, 940)], True)):  # un tableau
        page = _page(tmp_path, colonnes, cadre)
        assert ocr._colonnes(page, rtl=True) == [page]


def test_pied_de_page_coupe_avec_la_page() -> None:
    assert ocr._PIED.search("عدد 44 الرائد الرسمي للجمه") and ocr._PIED.search("ورية التونسية 31 ماي 2019 صفحة 1720")
    assert not ocr._PIED.search("الفصل 4 – ينشر هذا القرار بالرائد الرسمي")


@pytest.mark.skipif(not ocr.available(), reason="Tesseract (fra, ara) non installé")
def test_real_ocr_of_a_rendered_page(tmp_path: Path) -> None:
    from PIL import Image, ImageDraw, ImageFont

    font = None
    for name in ("DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        try:
            font = ImageFont.truetype(name, 40)
            break
        except OSError:
            continue
    if font is None:
        pytest.skip("police DejaVu absente")
    im = Image.new("RGB", (1654, 2339), "white")
    ImageDraw.Draw(im).text((120, 200), "Article premier : le tarif de l'assurance est fixé par arrêté.",
                            fill="black", font=font)
    pdf = tmp_path / "scan.pdf"
    im.save(pdf, "PDF", resolution=200)
    pages, lang = ocr.text_pages(pdf.read_bytes(), "fra")
    assert lang == "fra" and "tarif" in " ".join(pages[0])
