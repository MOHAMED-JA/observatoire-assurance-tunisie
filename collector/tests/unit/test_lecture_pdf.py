"""Lecture d'une page de PDF glyphe par glyphe : lignes, sens d'écriture, habillage du Journal officiel, texte posé par
un scanner. Les pages sont fabriquées (DEMO-TEST) sur les cas rencontrés dans les PDF du CGA et du Journal officiel."""

from __future__ import annotations

from types import SimpleNamespace
from typing import Any

import pytest

from oat import textes

HAUTEUR = 800


def ligne(y: float, *mots: tuple[str, float], taille: float = 10, boite: float = 8) -> list[dict[str, Any]]:
    """Glyphes d'une ligne écrite à la hauteur `y` : (mot, bord gauche). L'arabe est dessiné de droite à gauche.
    `boite` : hauteur annoncée par la police au-dessus de la ligne, fausse dans certains PDF."""
    out: list[dict[str, Any]] = []
    for mot, x in mots:
        dessin = mot[::-1] if textes.AR_CHAR.search(mot) else mot
        for i, ch in enumerate(dessin):
            gauche = x + 5 * i
            out.append({"text": ch, "x0": gauche, "x1": gauche + 5, "size": taille, "upright": True,
                        "matrix": (taille, 0, 0, taille, gauche, y), "y1": y + boite, "top": HAUTEUR - y - boite})
    return out


def lire(*lignes: list[dict[str, Any]], largeur: float = 600) -> list[str]:
    return textes.page_lines(SimpleNamespace(chars=[c for ln in lignes for c in ln], width=largeur, height=HAUTEUR))


def test_nombre_d_une_autre_police_garde_sa_place() -> None:
    # « بالفصل 205 من المجلة » : le nombre, en caractères latins, annonce une boîte deux fois plus haute que l'arabe
    arabe = ligne(700, ("بالفصل ", 300), (" من المجلة", 225))
    nombre = ligne(700, ("205", 280), boite=20)
    autre = ligne(680, ("تطبق الأحكام المنصوص عليها", 200))
    assert lire(arabe, nombre, autre) == ["بالفصل 205 من المجلة", "تطبق الأحكام المنصوص عليها"]


def test_mots_arabes_dans_une_ligne_francaise() -> None:
    page = [ligne(720, ("Les abréviations utilisées dans la présente loi", 50)),
            ligne(700, ("8. Arrêt : ", 50), ("التوقف", 105)),
            ligne(680, ("Le fonds « ", 50), ("صندوق ضمان ضحايا حوادث المرور", 105),
                  (" » est financé par une taxe", 260))]
    assert lire(*page)[1:] == ["8. Arrêt : التوقف",
                               "Le fonds « صندوق ضمان ضحايا حوادث المرور » est financé par une taxe"]


def test_ligne_de_chiffres_suit_le_sens_de_la_page() -> None:
    page = [ligne(720, ("حرر بتونس في غرة جانفي من سنة", 200)), ligne(700, (".2019", 200))]
    assert lire(*page)[1] == "2019."


def test_habillage_du_journal_officiel() -> None:
    corps = [ligne(700 - 14 * i, (f"Article {i} – Le présent texte est publié au Journal officiel.", 50), taille=9)
             for i in range(1, 9)]
    bandeau = ligne(740, ("décrets et arrêtés", 200), taille=24)
    pied = ligne(40, ("Page 3138 Journal Officiel de la République Tunisienne — 29 décembre 2015 N° 104", 50), taille=8)
    lues = lire(bandeau, *corps, pied)
    assert len(lues) == 8 and lues[0].startswith("Article 1") and lues[-1].startswith("Article 8")
    # « lois » en petits caractères, ou au milieu de la page, reste du texte
    assert "lois" in lire(ligne(740, ("lois", 200), taille=9), *corps)


@pytest.mark.parametrize(("ext", "attendu"), [
    (textes.Extraction("fr", lisible=False, motif="scan", pages=3), True),
    (textes.Extraction("fr", lisible=False, motif="chiffres", pages=3), False),
    (textes.Extraction("fr", couche=True, pages=3), True),
    (textes.Extraction("fr", motif="partiel", pages=3), True),
    (textes.Extraction("fr", motif="partiel", pages=120), False),  # loi de finances aux tableaux en images
    (textes.Extraction("fr", pages=3), False),
])
def test_quels_textes_relire_par_ocr(ext: textes.Extraction, attendu: bool) -> None:
    assert textes._to_ocr(ext, 60) is attendu


def test_langue_du_document() -> None:
    reglement = "ترتيب عدد 1 لسنة 2099 يتعلق بالتقارير" * 6
    annexe = "Annexe : état des placements de la société d'assurance. " * 40
    assert textes.langue_document(reglement + annexe) == "fr"  # l'annexe est plus longue que le règlement
    assert textes.langue_document(reglement + annexe, "ترتيب عدد 1 لسنة 2099") == "ar"
    assert textes.langue_document(annexe, "ترتيب عدد 1 لسنة 2099") == "fr"  # intitulé arabe d'un document en français


def _pdf(contenu: str) -> bytes:
    """PDF d'une page de 200 × 200 couverte par une image, avec le contenu donné."""
    flux = f"q 200 0 0 200 0 0 cm /Im1 Do Q {contenu}".encode()
    objets = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
              b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R"
              b" /Resources << /Font << /F1 5 0 R >> /XObject << /Im1 6 0 R >> >> >>",
              b"<< /Length %d >>\nstream\n%s\nendstream" % (len(flux), flux),
              b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
              b"<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8"
              b" /Length 1 >>\nstream\n\xff\nendstream"]
    out, positions = b"%PDF-1.4\n", []
    for n, o in enumerate(objets, 1):
        positions.append(len(out))
        out += b"%d 0 obj\n%s\nendobj\n" % (n, o)
    xref = len(out)
    out += b"xref\n0 7\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % p for p in positions)
    return out + b"trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF" % xref


def test_texte_invisible_pose_par_un_scanner() -> None:
    phrases = "".join(f"1 0 0 1 10 {190 - 9 * i} Tm (Article {i} - Le present texte est applicable a la societe) Tj "
                      for i in range(1, 9))
    scanner = textes.extract_pdf(_pdf(f"BT /F1 6 Tf 3 Tr {phrases}ET"))
    assert scanner.lisible and scanner.couche and scanner.motif == "ocr"
    visible = textes.extract_pdf(_pdf(f"BT /F1 6 Tf 0 Tr {phrases}ET"))  # image de fond sous un vrai texte
    assert visible.lisible and not visible.couche and visible.motif is None
    assert [b.num for b in visible.blocs if b.t == "a"] == [str(i) for i in range(1, 9)]


def test_textes_modificatifs_en_arabe() -> None:
    def cites(x: str) -> list[str]:
        return [f"{m['type']}-{m['annee']}-{m['numero']}" for m in textes.amendments([textes.Bloc("p", x)], "ar")]

    assert cites("القانون عدد 95 لسنة 1999 كما تم تنقيحه بالقانون عدد 36 لسنة 2019") == ["loi-2019-36"]
    assert cites("ألغي وعوض بالأمر عدد 257 لسنة 2002") == ["decret-2002-257"]
    # ce texte remplace un décret plus ancien : ce décret ne le modifie pas
    assert cites("يلغي هذا الأمر الحكومي ويعوض الأمر عدد 23 لسنة 2000 المتعلق بضبط شروط التسيير") == []


def test_alif_glisse_sous_la_lettre_precedente() -> None:
    # « قرار » : la police dessine l'alif sous le premier ر, dont le bord gauche est plus à gauche que le sien
    def glyphe(ch: str, gauche: float, droite: float) -> dict[str, Any]:
        return {**ligne(700, (ch, gauche))[0], "x1": droite}
    page = [glyphe("ر", 502.9, 509.8), glyphe("ا", 509.8, 512.7), glyphe("ر", 509.3, 516.2), glyphe("ق", 516.2, 519.9)]
    assert lire(page) == ["قرار"]


@pytest.mark.parametrize(("signe", "largeur"), [((408.9, 411.3), "large"), ((407.0, 407.0), "nulle"),
                                                ((406.8, 406.8), "nulle, au bord gauche de la lettre")])
def test_chadda_suit_sa_lettre(signe: tuple[float, float], largeur: str) -> None:
    # « عامّة » : la chadda est posée sur le م (407 à 413), quel que soit l'endroit où la police la dessine
    lettres = [("ة", 401, 407), ("ا", 413, 417), ("ع", 417, 423), ("م", 407, 413)]
    page = [{**ligne(700, (ch, g))[0], "x1": d} for ch, g, d in lettres]
    page.insert(1, {**ligne(700, ("ّ", signe[0]))[0], "x1": signe[1]})
    assert lire(page) == ["عامّة"], largeur


def test_police_qui_perd_des_lettres() -> None:
    sain = "تطبق أحكام هذا الفصل على العقود المبرمة في البلاد التونسية من تاريخ نشر القانون " * 60
    assert textes.arabic_quality(sain) is None
    assert textes.arabic_quality(sain.replace("في", "ي").replace("من", "م")) == "police"
    etire = sain + "أحكممام الفصممل مممن قممانون الماليممة مممن مممادة " * 2  # trait d'étirement rendu par un م
    assert textes.arabic_quality(etire) == "police"


def test_double_voyelle_dessinee_avec_un_second_alif() -> None:
    assert lire(ligne(400, ("أساساا", 300), ("القطاع", 360))) == ["القطاع أساساً"]
