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
