"""Rubrique réglementaire : extraction des textes, repérage des documents, collecte, dédoublonnage et export.
Pages et PDF réels du CGA, de la FTUSA et de jibaya.tn enregistrés le 07/12/2026 ; seules les lignes de texte
écrites dans les tests de `structure` sont fabriquées (DEMO-TEST)."""

from __future__ import annotations

import json
from pathlib import Path

import httpx
import pytest

from oat import textes
from oat.alerts import Alerts
from oat.collect_periodic import PeriodicCollector
from oat.db import Store
from oat.export_reglementation import build_reglementation
from oat.sources import StructureChanged
from oat.sources import reglementation as rg
from tests.conftest import read_bytes

FIX = "reglementation/"


def _html(name: str) -> str:
    return read_bytes(FIX + name).decode("utf-8", errors="replace")


def _rub(fragment: str, langue: str) -> rg.Rubrique:
    return next(r for r in rg.RUBRIQUES if fragment in r.url and r.langue == langue)


# --- extraction -----------------------------------------------------------------------------------------------

def test_extract_french_pdf() -> None:
    ext = textes.extract_pdf(read_bytes(FIX + "8.2.2_assurance_incendie.pdf"))
    assert ext.langue == "fr" and ext.lisible and ext.motif is None and ext.pages == 2
    assert ext.nb_articles == 9
    arts = [b for b in ext.blocs if b.t == "a"]
    # article 29 de la loi de finances 1981, puis les articles 1 à 8 du décret d'application
    assert [a.num for a in arts] == ["29", "1", "2", "3", "4", "5", "6", "7", "8"]
    assert "incendie" in ext.plain().lower()


def test_extract_arabic_pdf() -> None:
    ext = textes.extract_pdf(read_bytes(FIX + "Traite_de_Nomination-types_des_agents_d_assurance_AR.pdf"))
    assert ext.langue == "ar" and ext.lisible
    assert "التأمين" in ext.plain().replace("ّ", "")


def test_arabic_pdf_with_swapped_glyphs_is_refused() -> None:
    # police mal encodée : « على » rendu « عمى », « الهيئة » rendu « الييئة » ; le texte n'est pas repris
    ext = textes.extract_pdf(read_bytes(FIX + "reglement_2015-1.pdf"))
    assert not ext.lisible and ext.motif == "police" and ext.blocs == []


def test_quality_gates() -> None:
    assert textes.year_plausibility("لسنة 1992 و لسنة 2991") == 0.5
    assert textes.year_plausibility("بدون تاريخ") is None
    assert textes.arabic_quality("قصير") is None
    assert textes.arabic_quality(" ".join(["عمى الشركة"] * 60)) == "police"
    assert textes.arabic_quality(" ".join(["ع ل ى"] * 120)) == "police"
    assert textes.arabic_quality(" ".join(["على الشركة أن تقدم التصريح"] * 20)) is None
    assert textes.detect_lang("Le contrat d'assurance") == "fr" and textes.detect_lang("عقد التأمين") == "ar"


def test_strip_repeated_headers_and_page_numbers() -> None:
    words = ["premier", "deuxième", "troisième", "quatrième"]
    pages = [["Journal officiel", f"Le {w} alinéa.", f"- {i} -"] for i, w in enumerate(words, start=1)]
    assert textes.strip_repeated(pages) == [f"Le {w} alinéa." for w in words]


def test_strip_repeated_keeps_article_headings_at_page_top() -> None:
    # DEMO-TEST : chaque page commence par un article, comme dans le code des obligations et des contrats
    pages = [[f"Article {n}", f"Texte de l'article {n}.", "Journal officiel"] for n in (12, 20, 27, 110)]
    out = textes.strip_repeated(pages)
    assert [s for s in out if s.startswith("Article")] == ["Article 12", "Article 20", "Article 27", "Article 110"]
    assert "Journal officiel" not in out


def test_structure_french() -> None:
    lines = ["TITRE PREMIER", "Des contrats", "Article premier - Le contrat est conclu.", "Il est écrit.",
             "Article 2 : (Modifié par la loi n° 2008-8 du 13 février 2008) La prime est due.",
             "Art 53 LF 2013 sans séparateur reste dans l'article", "Art. 3 bis - Fin."]  # DEMO-TEST
    blocs = textes.structure([("line", s) for s in lines], "fr")
    assert [b.as_json() for b in blocs] == [
        {"t": "h", "x": "TITRE PREMIER — Des contrats", "n": 1},
        {"t": "a", "x": "Le contrat est conclu.\nIl est écrit.", "num": "1"},
        {"t": "a", "x": "(Modifié par la loi n° 2008-8 du 13 février 2008) La prime est due.\n"
                        "Art 53 LF 2013 sans séparateur reste dans l'article", "num": "2"},
        {"t": "a", "x": "Fin.", "num": "3 bis"},
    ]
    assert textes.amendments(blocs, "fr") == [{"type": "loi", "annee": 2008, "numero": 8}]
    assert textes.toc(blocs) == [{"i": 0, "n": 1, "x": "TITRE PREMIER — Des contrats"}]


def test_structure_arabic_ordinals() -> None:
    lines = ["الباب الأول", "الفصل الأوّل: نص.", "الفصل الحادي عشر - نص آخر.",
             "الفصل 12 - (نقح بالقانون عدد 37 لسنة 2005) نص."]  # DEMO-TEST
    blocs = textes.structure([("line", s) for s in lines], "ar")
    assert [(b.t, b.num) for b in blocs] == [("h", None), ("a", "1"), ("a", "11"), ("a", "12")]
    assert textes.amendments(blocs, "ar") == [{"type": "loi", "annee": 2005, "numero": 37}]


@pytest.mark.parametrize(("title", "langue", "cle"), [
    ("Décret n° 2002-1210 du 21 mai 2002 relatif aux assurances", "fr", "decret:2002:1210"),
    ("Loi n°92-24 du 9 mars 1992 portant promulgation du code des assurances", "fr", "loi:1992:24"),
    ("أمر عدد 1210 لسنة 2002 مؤرخ في 21 ماي 2002", "ar", "decret:2002:1210"),
    ("Arrêté du ministre des finances du 31 décembre 2015", "fr", "arrete:2015-12-31"),
    ("Circulaire n° 1/2019", "fr", "circulaire:2019:1"),
    ("Règlement n° 2 du 28 août 2019", "fr", "reglement:2019:2"),
    ("ترتيب عدد 01 لسنة 2021 مؤرخ في 11 فيفري 2022", "ar", "reglement:2021:1"),
    ("قرار من وزير المالية مؤرخ في 27 فيفري 2001", "ar", "arrete:2001-02-27"),
    ("مقرر اللجنة التونسية للتحاليل المالية عدد 2 لسنة 2017", "ar", "decision:2017:2"),
    ("Sans référence", "fr", None),
])
def test_parse_reference(title: str, langue: str, cle: str | None) -> None:
    assert textes.parse_reference(title, langue).cle == cle


def test_reference_ignores_visas() -> None:
    body = "Le ministre des finances,\nVu la loi n° 92-24 du 9 mars 1992,\nArrête :"
    assert textes.parse_reference("Arrêté du 31 décembre 2015", "fr", body).cle == "arrete:2015-12-31"


def test_detect_code() -> None:
    assert textes.detect_code("Code des assurances") == "assurances"
    assert textes.detect_code("مجلة التأمين") == "assurances"
    assert textes.detect_code("Code de l’IRPP et IS 2026") == "irpp_is"
    assert textes.detect_code("Loi n° 2015-26") is None


# --- repérage sur les sites -------------------------------------------------------------------------------------

def test_download_url() -> None:
    assert rg.download_url("https://drive.google.com/file/d/AbC-1_x/view?usp=sharing") == (
        "https://drive.usercontent.google.com/download?id=AbC-1_x&export=download&confirm=t")
    assert rg.download_url("https://www.cga.gov.tn/a/B.PDF") == "https://www.cga.gov.tn/a/B.PDF"
    assert rg.download_url("https://www.cga.gov.tn/index.php?id=29") is None


def test_parse_cga_pages() -> None:
    fr = rg.parse_cga(_html("cga_29.html"), _rub("id=29", "fr"))
    ar = rg.parse_cga(_html("cga_29_ar.html"), _rub("id=29", "ar"))
    assert len(fr) == 15 and len(ar) == 11
    inc = next(c for c in fr if c.url.endswith("8.2.2_assurance_incendie.pdf"))
    assert inc.titre == "Assurance incendie obligatoire" and inc.theme == "textes_application" and not inc.inline
    assert all(c.langue == "ar" and c.source_id == rg.SID_CGA for c in ar)


def test_parse_cga_stray_link_inside_a_title() -> None:
    """Page du CGA du 26/12/2026 : dans « Règlement CGA n°2-2022 », le mot « CGA » ouvre le règlement n° 1-2021."""
    pdf = "fileadmin/contenus/pdf/"
    html = (f'<title>CGA: Règlements</title><div id="content-left-column"><p class="bodytext">'
            f'<a href="{pdf}Reglement_02-2022.pdf">Règlement </a>'
            f'<a href="{pdf}Reglement_n1-2021_obligations_de_reporting-FR.pdf">CGA </a>'
            f'<a href="{pdf}Reglement_02-2022.pdf">n°2-2022 du 24 Juin 2022 </a></p>'
            f'<p><a href="{pdf}Arrete.pdf">Arrêté du 5 mars 2098</a> <a href="{pdf}ArreteArabe.pdf">Ar</a></p></div>')
    titres = {c.url.rsplit("/", 1)[-1]: c.titre for c in rg.parse_cga(html, _rub("id=29", "fr"))}
    assert titres["Reglement_02-2022.pdf"] == "Règlement CGA n°2-2022 du 24 Juin 2022"
    assert "2022" not in titres["Reglement_n1-2021_obligations_de_reporting-FR.pdf"]
    assert titres["ArreteArabe.pdf"].startswith("Arrêté du 5 mars 2098")  # « Ar » : le même texte en arabe


def test_parse_cga_without_content_raises() -> None:
    with pytest.raises(StructureChanged):
        rg.parse_cga("<html><body><p>maintenance</p></body></html>", _rub("id=29", "fr"))


def test_parse_ftusa_sections() -> None:
    fr = rg.parse_ftusa(_html("ftusa_cadre-institutionnel_les-decrets.html"), _rub("les-decrets", "fr"))
    ar = rg.parse_ftusa(_html("ftusa_ar_les-decrets.html"), _rub("les-decrets", "ar"))
    assert len(fr) == 12 and len(ar) == 10
    first = fr[0]
    assert first.inline and first.titre.startswith("Dispositions types des statuts")
    assert "#" in first.url and first.items and len(first.items) > 10
    blocs = textes.structure(first.items, "fr")
    assert any(b.t == "a" for b in blocs)
    assert ar[1].titre == "المجلس الوطني التأمين"


def test_parse_ftusa_title_suffix() -> None:
    soup_html = "<html><head><title>Les décrets - Ftusa - Ftusa</title></head><body></body></html>"
    from bs4 import BeautifulSoup
    assert rg._page_title(BeautifulSoup(soup_html, "lxml")) == "Les décrets"


def test_parse_jibaya_keeps_latest_code() -> None:
    out = rg.parse_jibaya(_html("jibaya_irpp.json"), "fr", "Code de l'IRPP et IS", "fiscalite")
    assert [(c.titre, c.url) for c in out] == [
        ("Code de l’IRPP et IS 2026", "https://jibaya.tn/wp-content/uploads/2026/03/Code_IRPP_IS_2026_fr.pdf")]
    assert out[0].date_source == "2026-09-29"
    with pytest.raises(StructureChanged):
        rg.parse_jibaya("{pas du json", "fr", "x", "fiscalite")
    with pytest.raises(StructureChanged):
        rg.parse_jibaya('{"code": "rest_no_route"}', "fr", "x", "fiscalite")


def test_parse_transport_keeps_followed_codes_only() -> None:
    fr = next(r for r in rg.RUBRIQUES if r.source_id == rg.SID_TRANSPORT and r.langue == "fr")
    ar = next(r for r in rg.RUBRIQUES if r.source_id == rg.SID_TRANSPORT and r.langue == "ar")
    out = rg.parse_transport(_html("transport_maritime_reglement_fr.html"), fr)
    assert [(c.titre, c.url, c.theme) for c in out] == [
        ("code de commerce Maritime", "https://www.transport.tn/uploads/Loi/commaritime.pdf", "maritime")]
    out = rg.parse_transport(_html("transport_maritime_reglement_ar.html"), ar)
    assert [(c.titre, c.url, c.langue) for c in out] == [
        ("مجلة التجارة البحرية", "https://www.transport.tn/uploads/Loi/commaritime_ar.pdf", "ar")]
    with pytest.raises(StructureChanged):
        rg.parse_transport("<html><body><p>maintenance</p></body></html>", fr)


def test_fixed_document_is_a_candidate_without_rubric_page(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    calls: list[str] = []
    pc = PeriodicCollector(store, make_client(_handler(calls)), Alerts())
    found, failures = pc._reg_candidates(rg.SID_BNA)
    assert failures == 0 and not calls  # aucune page de rubrique lue
    assert [(c.titre, c.theme, c.langue, c.url.startswith("http://www.bna.tn/")) for c in found] == [
        ("Code des obligations et des contrats", "droit_civil", "fr", True)]
    assert textes.detect_code(found[0].titre) == "obligations_contrats"


def test_fixed_documents_join_rubric_discovery(store: Store, make_client,  # type: ignore[no-untyped-def]
                                              monkeypatch: pytest.MonkeyPatch) -> None:
    """FTUSA : le document à adresse fixe (JORT du 08/01/2016) s'ajoute aux textes trouvés dans les rubriques."""
    monkeypatch.setattr(rg, "RUBRIQUES", [r for r in rg.RUBRIQUES if "les-decrets" in r.url])
    calls: list[str] = []
    pc = PeriodicCollector(store, make_client(_handler(calls)), Alerts())
    found, failures = pc._reg_candidates(rg.SID_FTUSA)
    assert failures == 0 and calls  # la rubrique est toujours lue
    assert found[0].url.endswith("/2016/02/ATTESTATION-DASSURANCE.pdf") and found[0].langue == "ar"
    assert len(found) > 1
    assert rg.DISPOSITIONS[found[0].url].num == "4"


def test_lf2016_fixed_on_jibaya_with_presentation_page() -> None:
    [(sid, url, langue, theme, titre)] = [d for d in rg.DOCUMENTS_FIXES if "Loi-de-Finances-2016" in d[1]]
    assert (sid, langue, theme) == (rg.SID_JIBAYA, "fr", "lois_finances")
    assert textes.parse_reference(titre, langue).cle == "loi:2015:53"
    assert rg.PAGES_FIXES[url] == "https://jibaya.tn/docs/loi-de-finances-2016/"
    assert rg.DISPOSITIONS[url].num == "56"


def test_export_marks_key_article(store: Store, tmp_path: Path) -> None:
    """Article signalé : position du bloc dans le texte publié ; numéro répété distingué par le début du texte."""
    url = "https://www.ftusanet.org/wp-content/uploads/2016/02/ATTESTATION-DASSURANCE.pdf"
    # DEMO-TEST : texte abrégé
    blocs = [{"t": "a", "num": "1", "x": "نص."}, {"t": "a", "num": "4", "x": "شهادة."},
             {"t": "a", "num": "4", "x": "(مكرر) :\nيتعين تقديم الوثائق."}, {"t": "a", "num": "4", "x": "ينشر."}]
    store.reg_upsert(url=url, source_id=rg.SID_FTUSA, page_url=url, theme="textes_application", langue="ar",
                     titre=dict((d[1], d[4]) for d in rg.DOCUMENTS_FIXES)[url], date_source=None, pages=2,
                     sha256="x", lisible=True, motif=None, contenu={"blocs": blocs, "modificatifs": []})
    other = "https://www.cga.gov.tn/autre.pdf"
    store.reg_upsert(url=other, source_id=rg.SID_CGA, page_url=other, theme="cga", langue="fr",
                     titre="Décret n° 2002-1210 du 21 mai 2002", date_source=None, pages=1, sha256="y", lisible=True,
                     motif=None, contenu={"blocs": blocs[:1], "modificatifs": []})
    data = build_reglementation(store, tmp_path / "t")
    by = {d["versions"].get("ar", d["versions"].get("fr"))["url"]: d for d in data["documents"]}
    [disp] = by[url]["dispositions"]
    assert (disp["langue"], disp["num"], disp["bloc"]) == ("ar", "4", 2)
    assert disp["etiquette"] == {"fr": "4 bis", "ar": "4 مكرر"}
    assert "8 janvier 2016" in disp["publication"]["fr"] and "p. 64" in disp["publication"]["fr"]
    assert by[url]["cle"] == "arrete:2015-12-31"
    assert "dispositions" not in by[other]


def test_jort_lf2027_is_a_fixed_finance_law(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    calls: list[str] = []
    pc = PeriodicCollector(store, make_client(_handler(calls)), Alerts())
    found, failures = pc._reg_candidates(rg.SID_JORT_LAPRESSE)
    assert failures == 0 and calls == [rg.PRESSE_SITEMAP]  # plan des articles lu, aucun article de loi de finances
    assert [(c.theme, c.langue) for c in found] == [("lois_finances", "ar")]
    # l'année régie (2027) se lit dans l'intitulé, pas l'année du numéro de loi (2026)
    assert rg.lf_year(found[0].titre) == 2027


# DEMO-TEST : plan d'articles, article et textes fictifs
_SITEMAP = """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
<url><loc>https://www.lapresse.tn/2099/12/12/loi-de-finances-2099-telechargez-le-texte-integral/</loc>
<news:news><news:title><![CDATA[Loi de finances 2099 : téléchargez le texte intégral]]></news:title></news:news></url>
<url><loc>https://www.lapresse.tn/2099/12/12/meteo/</loc>
<news:news><news:title><![CDATA[Météo : temps doux]]></news:title></news:news></url>
<url><loc>https://www.lapresse.tn/2099/12/12/lfc/</loc>
<news:news><news:title><![CDATA[Loi de finances complémentaire 2099 adoptée]]></news:title></news:news></url>
</urlset>"""
_ARTICLE = """<html><body><article><p>Le texte est paru au JORT.</p>
<a href="/wp-content/uploads/2099/12/Journal-Arabe-1182099.pdf">Télécharger</a>
<a href="https://www.lapresse.tn/wp-content/uploads/2099/12/Journal-Arabe-1182099.pdf#page=2">PDF</a>
<a href="https://www.lapresse.tn/wp-content/uploads/2099/12/photo.jpg">Photo</a>
<a href="https://exemple.org/autre.pdf">Ailleurs</a></article></body></html>"""
_JORT_TXT = ("الجمعة 2 رجب 1521 – 11 ديسمبر 2098 السنة 241 عدد 118 قانون عدد 22 لسنة 2098 مؤرخ في 10 ديسمبر 2098 "
             "يتعلق بقانون المالية لسنة 2099.... 2950")


def test_presse_sitemap_article_and_jort_check() -> None:
    arts = rg.parse_presse_sitemap(_SITEMAP)
    assert [(u.rsplit("/", 2)[-2], y) for u, _, y in arts] == [("loi-de-finances-2099-telechargez-le-texte-integral",
                                                                 2099)]
    with pytest.raises(StructureChanged):
        rg.parse_presse_sitemap("<html><body>erreur</body></html>")
    found = rg.parse_presse_article(_ARTICLE, arts[0][0], 2099)
    assert [c.url for c in found] == ["https://www.lapresse.tn/wp-content/uploads/2099/12/Journal-Arabe-1182099.pdf"]
    assert (found[0].source_id, found[0].theme, found[0].langue, found[0].extra) == (
        rg.SID_JORT_LAPRESSE, "lois_finances", "ar", {"annee": 2099})
    assert rg.lf_year(found[0].titre) == 2099
    assert rg.jort_lf_year(_JORT_TXT) == 2099
    # cachet de dépôt légal en fin de numéro, sans en-tête lisible
    assert rg.jort_lf_year("نص " * 400 + "قانون عدد 3 لسنة 2098 مؤرخ في 1 ديسمبر 2098 يتعلق بقانون المالية لسنة 2099"
                           " تم إيداع هذا العدد من الرائد الرسمي للجمهورية التونسية") == 2099
    assert rg.jort_lf_year("مشروع قانون المالية لسنة 2099 : قراءة في أهم الإجراءات") is None  # pas un numéro du JORT
    assert rg.jort_lf_year("السنة 241 عدد 119 أمر حكومي يتعلق بضبط التعريفات") is None  # JORT sans loi de finances


def test_presse_lf_collected_only_if_jort(store: Store, make_client,  # type: ignore[no-untyped-def]
                                          monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(rg, "DOCUMENTS_FIXES", [])
    calls: list[str] = []
    texts = iter(["مقال صحفي حول قانون المالية لسنة 2099", _JORT_TXT])
    monkeypatch.setattr(textes, "extract_pdf", lambda content, use_ocr=False, titre="": textes.Extraction(
        langue="ar", blocs=[textes.Bloc("p", next(texts))]))
    alerts = Alerts()
    pc = PeriodicCollector(store, make_client(_handler(calls, presse=True)), alerts)
    pc.reglementation(max_docs=None, sids=(rg.SID_JORT_LAPRESSE,))
    assert not store.reg_rows()  # 1er passage : le PDF n'est pas un numéro du JORT, il est écarté
    pc.reglementation(max_docs=None, sids=(rg.SID_JORT_LAPRESSE,))
    rows = store.reg_rows()
    assert [(r["source_id"], r["theme"], r["url"].rsplit("/", 1)[-1]) for r in rows] == [
        (rg.SID_JORT_LAPRESSE, "lois_finances", "Journal-Arabe-1182099.pdf")]
    assert any("loi de finances 2099" in m for _, _, m in alerts.items)


def test_presse_sitemap_failure_keeps_fixed_copy(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    calls: list[str] = []
    alerts = Alerts()
    pc = PeriodicCollector(store, make_client(lambda r: (calls.append(str(r.url)), httpx.Response(503))[1]), alerts)
    found, failures = pc._reg_candidates(rg.SID_JORT_LAPRESSE)
    assert failures == 0 and len(found) == 1 and any("plan des articles" in m for _, _, m in alerts.items)


def test_article_header_with_amending_law() -> None:
    lines = ["Article 14 - Le navire est meuble.",  # DEMO-TEST
             "Article 15 (Modifié par la loi n° 2004-3 du 20 janvier 2004).- Celui qui construit un navire.",
             "Article 16 (Ajouté par la loi n° 2004-3 du 20 janvier 2004) : Tout acte est écrit.",
             "Article 17 (nouveau) (modifié par la loi n° 2005-80 du 9 août 2005).", "Le métayer est tenu."]
    blocs = textes.structure([("line", s) for s in lines], "fr")
    assert [(b.num, b.x) for b in blocs] == [("14", "Le navire est meuble."), ("15", "Celui qui construit un navire."),
                                            ("16", "Tout acte est écrit."), ("17", "Le métayer est tenu.")]
    assert [b.note for b in blocs] == [None, "Modifié par la loi n° 2004-3 du 20 janvier 2004",
                                       "Ajouté par la loi n° 2004-3 du 20 janvier 2004",
                                       "nouveau; modifié par la loi n° 2005-80 du 9 août 2005"]
    assert {(m["annee"], m["numero"]) for m in textes.amendments(blocs, "fr")} == {(2004, 3), (2005, 80)}


# --- collecte, base et export -------------------------------------------------------------------------------------

def _handler(calls: list[str], presse: bool = False) -> httpx.MockTransport | object:
    pdfs = {"8.2.2_assurance_incendie.pdf", "Traite_de_Nomination-types_des_agents_d_assurance_AR.pdf"}

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(str(request.url))
        host, path, q = request.url.host, request.url.path, request.url.query.decode()
        if host == "www.cga.gov.tn" and path == "/index.php" and "id=29" in q:
            name = "cga_29.html" if "L=0" in q else "cga_29_ar.html"
            return httpx.Response(200, content=read_bytes(FIX + name), headers={"content-type": "text/html"})
        if host == "www.cga.gov.tn" and path.rsplit("/", 1)[-1] in pdfs:
            return httpx.Response(200, content=read_bytes(FIX + path.rsplit("/", 1)[-1]),
                                  headers={"content-type": "application/pdf"})
        if host == "www.ftusanet.org" and "les-decrets" in httpx.URL(str(request.url)).path:
            name = "ftusa_ar_les-decrets.html" if "/ar/" in path else "ftusa_cadre-institutionnel_les-decrets.html"
            return httpx.Response(200, content=read_bytes(FIX + name), headers={"content-type": "text/html"})
        if host == "www.lapresse.tn" and path == "/news-sitemap.xml":
            xml = _SITEMAP if presse else _SITEMAP.split("<url>")[0] + "<url><loc>https://www.lapresse.tn/x/</loc>" \
                "<news:news><news:title>Météo</news:title></news:news></url></urlset>"
            return httpx.Response(200, content=xml.encode(), headers={"content-type": "application/xml"})
        if presse and host == "www.lapresse.tn" and path.endswith("-texte-integral/"):
            return httpx.Response(200, content=_ARTICLE.encode(), headers={"content-type": "text/html"})
        if presse and host == "www.lapresse.tn" and path.endswith(".pdf"):
            return httpx.Response(200, content=b"%PDF-1.4 DEMO-TEST", headers={"content-type": "application/pdf"})
        if host == "jibaya.tn":
            return httpx.Response(200, content=b"[]", headers={"content-type": "application/json"})
        return httpx.Response(404)
    return handler


def test_collect_dedup_and_export(store: Store, make_client, tmp_path: Path,  # type: ignore[no-untyped-def]
                                  monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(rg, "RUBRIQUES", [r for r in rg.RUBRIQUES if "id=29&" in r.url or "les-decrets" in r.url])
    monkeypatch.setattr(rg, "DOCUMENTS_FIXES", [])
    calls: list[str] = []
    alerts = Alerts()
    pc = PeriodicCollector(store, make_client(_handler(calls)), alerts)
    outs = pc.reglementation(max_docs=None)
    assert [o.statut for o in outs] == ["succes", "succes"] + ["rien_de_neuf"] * 5
    rows = store.reg_rows()
    by_url = {r["url"]: r for r in rows}
    inc = by_url["https://www.cga.gov.tn/fileadmin/contenus/pdf/8.2.2_assurance_incendie.pdf"]
    assert inc["lisible"] and inc["pages"] == 2 and inc["sha256"]
    assert len(inc["contenu"]["blocs"]) >= 9
    # PDF absents du faux site : listés avec leur lien, sans texte
    missing = [r for r in rows if r["source_id"] == rg.SID_CGA and not r["lisible"]]
    assert missing and all(r["motif"] == "erreur" and r["contenu"] is None for r in missing)
    # textes en ligne de la FTUSA : un document par section
    assert sum(1 for r in rows if r["source_id"] == rg.SID_FTUSA and "#" in r["url"]) == 22

    # second passage : rien de nouveau, aucun PDF retéléchargé
    n_pdf = sum(1 for c in calls if c.endswith(".pdf"))
    calls.clear()
    pc.reglementation(max_docs=None)
    assert sum(1 for c in calls if c.endswith(".pdf")) <= n_pdf
    assert not any(c.endswith("8.2.2_assurance_incendie.pdf") for c in calls)

    data = build_reglementation(store, tmp_path / "textes")
    assert data["documents"] and set(data) >= {"date_export", "themes", "documents", "codes_manquants", "nb_doublons"}
    # ni le code des assurances ni celui de l IRPP ne sont servis ici : tous les codes sont signalés manquants
    assert {c["code"] for c in data["codes_manquants"]} == {"assurances", "irpp_is", "obligations_contrats",
                                                            "commerce_maritime"}
    slugs = [d["slug"] for d in data["documents"]]
    assert len(slugs) == len(set(slugs))
    files = sorted(p.name for p in (tmp_path / "textes").iterdir())
    referenced = sorted(Path(v["fichier"]).name for d in data["documents"] for v in d["versions"].values()
                        if v["fichier"])
    assert files == referenced
    one = next(d for d in data["documents"] for v in d["versions"].values() if v["url"].endswith("incendie.pdf"))
    v = one["versions"]["fr"]
    blocs = json.loads((tmp_path / "textes" / Path(v["fichier"]).name).read_text("utf-8"))["blocs"]
    assert v["nb_articles"] == sum(1 for b in blocs if b["t"] == "a") == 9
    # un texte disparu de la page n'est plus exporté et son fichier est supprimé
    store.reg_mark_absent(rg.RUBRIQUES[0].url, keep=set())
    data2 = build_reglementation(store, tmp_path / "textes")
    assert len(data2["documents"]) < len(data["documents"])
    assert not (tmp_path / "textes" / Path(v["fichier"]).name).exists()


def test_dedup_keeps_most_recent_readable(store: Store, tmp_path: Path) -> None:
    """Un même décret publié par le CGA et la FTUSA : la version la plus à jour est gardée, l'autre listée."""
    blocs = [{"t": "a", "x": "Texte.", "num": "1"}]
    common = {"theme": "textes_application", "langue": "fr", "date_source": None, "pages": 1, "motif": None}
    store.reg_upsert(url="https://www.cga.gov.tn/a.pdf", source_id=rg.SID_CGA, page_url="https://www.cga.gov.tn/p",
                     titre="Décret n° 2002-1210 du 21 mai 2002", sha256="a", lisible=True,
                     contenu={"blocs": blocs, "modificatifs": []}, **common)
    store.reg_upsert(url="https://www.ftusanet.org/d/#x", source_id=rg.SID_FTUSA, page_url="https://www.ftusanet.org/d/",
                     titre="Décret n° 2002-1210 du 21 mai 2002", sha256="b", lisible=True,
                     contenu={"blocs": blocs * 2, "modificatifs": [{"type": "decret", "annee": 2010, "numero": 3}]},
                     **common)
    data = build_reglementation(store, tmp_path / "t")
    [doc] = data["documents"]
    assert doc["cle"] == "decret:2002:1210" and doc["type"] == "decret"
    assert doc["versions"]["fr"]["source_id"] == rg.SID_FTUSA
    assert doc["versions"]["fr"]["version"]["annee"] == 2010
    assert [(x["source_id"], x["raison"]) for x in doc["doublons"]] == [(rg.SID_CGA, "version_plus_ancienne")]
    assert data["nb_doublons"] == 1


def test_distinct_texts_citing_the_same_law_are_split(store: Store, tmp_path: Path) -> None:
    """DEMO-TEST : deux textes dont le corps cite la même loi ne sont pas des doublons l'un de l'autre."""
    base = {"source_id": rg.SID_CGA, "page_url": "https://www.cga.gov.tn/p", "theme": "circulaires", "langue": "fr",
            "date_source": None, "pages": 1, "motif": None, "lisible": True}
    visa = {"t": "p", "x": "Loi n° 92-24 du 9 mars 1992"}
    for k, corps in (("a", "Le tarif de l'assurance frontière des véhicules est révisé selon le tableau joint."),
                     ("b", "Le système de réduction et de majoration s'applique à la prime de responsabilité.")):
        store.reg_upsert(url=f"https://www.cga.gov.tn/{k}.pdf", titre=f"Document DEMO-TEST {k}", sha256=k,
                         contenu={"blocs": [visa, {"t": "a", "num": "1", "x": corps}], "modificatifs": []}, **base)
    docs = build_reglementation(store, tmp_path / "t")["documents"]
    assert sorted(d["slug"] for d in docs) == ["loi-1992-24-art1", "loi-1992-24-art1-texte2"]
    assert all(d["type"] == "autre" and d["annee"] is None and not d["doublons"] for d in docs)


FR = [f"Article {i} – L'entreprise d'assurance verse {137 * i} dinars au fonds dans un délai de {i + 11} jours."
      for i in range(1, 9)]
AR = [f"الفصل {i} – تدفع مؤسسة التأمين {137 * i} دينارا إلى الصندوق في أجل {i + 11} يوما." for i in range(1, 9)]


def _depose(store: Store, nom: str, langue: str, articles: list[str], titre: str = "Assurance",
            tete: str = "Loi n° 2018-24 du 9 mars 2018") -> None:
    corps = [{"t": "a", "num": a.split()[1], "x": a} for a in articles]
    store.reg_upsert(url=f"https://www.cga.gov.tn/{nom}.pdf", titre=titre, sha256=nom, langue=langue,
                     source_id=rg.SID_CGA, page_url="https://www.cga.gov.tn/p", theme="textes_application",
                     date_source=None, pages=1, motif=None, lisible=True,
                     contenu={"blocs": [{"t": "p", "x": tete}, *corps], "modificatifs": []})


def test_two_languages_of_a_text_share_one_page(store: Store, tmp_path: Path) -> None:
    """DEMO-TEST : la copie arabe commence à l'article 2, la française à l'article 1 ; mêmes montants, mêmes délais.
    Un seul texte, une seule page, et l'adresse publiée auparavant mène toujours à lui."""
    ar = "القانون عدد 24 لسنة 2018 المؤرخ في 9 مارس 2018"
    _depose(store, "fr", "fr", FR)
    _depose(store, "ar", "ar", AR[1:], tete=ar)
    _depose(store, "autre", "ar", ["الفصل 3 – ينظر المجلس في المطالب المعروضة عليه كل ثلاثة أشهر."] * 8, tete=ar)
    data = build_reglementation(store, tmp_path / "t")
    pages = {d["slug"]: sorted(v["url"].rsplit("/", 1)[-1] for v in d["versions"].values()) for d in data["documents"]}
    assert pages == {"loi-2018-24-art1": ["ar.pdf", "fr.pdf"], "loi-2018-24-art3": ["autre.pdf"]}
    assert data["anciennes_adresses"] == {}

    avant = {"documents": [{"slug": "loi-2018-24-art2", "doublons": [], "versions": {
        "ar": {"url": "https://www.cga.gov.tn/ar.pdf"}}}], "anciennes_adresses": {"texte-1": "loi-2018-24-art2"}}
    data = build_reglementation(store, tmp_path / "t", precedent=avant)
    assert data["anciennes_adresses"] == {"loi-2018-24-art2": "loi-2018-24-art1", "texte-1": "loi-2018-24-art1"}
    assert build_reglementation(store, tmp_path / "t", precedent=data)["anciennes_adresses"] == \
        data["anciennes_adresses"]  # gardées aux exports suivants


def test_same_file_behind_two_links_is_one_page(store: Store, tmp_path: Path) -> None:
    """DEMO-TEST : la source donne le même PDF sur sa page en français et sur sa page en arabe. Une seule page, les deux
    intitulés, et l'ancienne adresse mène à celle qui reste ; un autre fichier garde la sienne."""
    base = {"source_id": rg.SID_FTUSA, "page_url": "https://www.ftusanet.org/t/", "theme": "tarifs", "pages": 6,
            "date_source": None, "lisible": False, "motif": "scan", "contenu": None}
    for nom, langue, titre, sha in (("a", "fr", "Convention DEMO-TEST", "1"), ("b", "ar", "اتفاقية تجريبية", "1"),
                                    ("c", "fr", "Autre convention DEMO-TEST", "2")):
        store.reg_upsert(url=f"https://www.ftusanet.org/{nom}.pdf", titre=titre, sha256=sha, langue=langue, **base)
    avant = {"documents": [{"slug": "texte-b", "doublons": [],
                            "versions": {"ar": {"url": "https://www.ftusanet.org/b.pdf"}}}]}
    data = build_reglementation(store, tmp_path / "t", precedent=avant)
    un, autre = sorted(data["documents"], key=lambda d: d["titres"]["fr"], reverse=True)
    assert un["titres"] == {"fr": "Convention DEMO-TEST", "ar": "اتفاقية تجريبية"}
    assert set(un["versions"]) == {"fr", "ar"} and set(autre["versions"]) == {"fr"}
    assert data["anciennes_adresses"] == {"texte-b": un["slug"]}


def test_titles_are_filed_under_their_own_language(store: Store, tmp_path: Path) -> None:
    """Un intitulé français donné à un texte arabe reste un intitulé français."""
    _depose(store, "a", "ar", AR, titre="Loi DEMO-TEST sur les fonds")
    [doc] = build_reglementation(store, tmp_path / "t")["documents"]
    assert doc["titres"] == {"fr": "Loi DEMO-TEST sur les fonds"} and set(doc["versions"]) == {"ar"}


def test_an_address_never_changes_text(store: Store, tmp_path: Path) -> None:
    """Une adresse déjà publiée pour un texte n'est pas donnée à un autre."""
    _depose(store, "nouveau", "fr", FR)
    avant = {"documents": [{"slug": "loi-2018-24-art1", "doublons": [], "versions": {
        "fr": {"url": "https://www.cga.gov.tn/ancien.pdf"}}}]}
    [doc] = build_reglementation(store, tmp_path / "t", precedent=avant)["documents"]
    assert doc["slug"] != "loi-2018-24-art1"


def test_version_and_date_of_a_text(store: Store, tmp_path: Path) -> None:
    """DEMO-TEST : un texte ne peut pas être modifié par un texte plus ancien que lui ; un guide n'a pas l'année des
    lois qu'il cite ; la date lue en tête du document complète un intitulé qui n'a que le numéro."""
    cite = "Vu le code des assurances, modifié par la loi n° 2008-8 du 13 février 2008"
    _depose(store, "a", "fr", FR, titre="Décret n° 2018-7", tete=f"Décret n° 2018-7 du 5 mars 2018\n{cite}")
    _depose(store, "g", "fr", FR, titre="Guide pratique", tete=f"Guide des assurés.\n{cite}")
    for u in ("a", "g"):
        row = next(r for r in store.reg_rows() if r["url"].endswith(f"/{u}.pdf"))
        store.reg_upsert(**{k: row[k] for k in ("url", "source_id", "page_url", "theme", "langue", "titre",
                                                "date_source", "pages", "lisible", "motif")}, sha256=u + "2",
                         contenu={**row["contenu"], "modificatifs": [{"type": "loi", "annee": 2008, "numero": 8}]})
    docs = {d["type"]: d for d in build_reglementation(store, tmp_path / "t")["documents"]}
    decret, guide = docs["decret"], docs["autre"]
    assert decret["date"] == "2018-03-05" and decret["versions"]["fr"]["modificatifs"] == []
    assert decret["versions"]["fr"]["version"] == {"annee": 2018, "date": "2018-03-05", "base": "texte"}
    assert guide["versions"]["fr"]["version"]["annee"] is None


def test_replaced_document_is_archived_and_compared(store: Store, tmp_path: Path) -> None:
    """DEMO-TEST : un document modifié à la même adresse garde sa version précédente, comparée à la nouvelle."""
    def lire(sha: str, montant: str) -> None:
        store.reg_upsert(url="https://www.cga.gov.tn/r.pdf", source_id=rg.SID_CGA, page_url="https://www.cga.gov.tn/p",
                         theme="textes_application", langue="fr", titre="Décret n° 2002-1210 du 21 mai 2002",
                         date_source=None, sha256=sha, pages=1, lisible=True, motif=None,
                         contenu={"blocs": [{"t": "a", "num": "1", "x": f"L'amende est de {montant} dinars."},
                                            {"t": "a", "num": "2", "x": "Le ministre est chargé de l'exécution."}],
                                  "modificatifs": []})
    lire("a", "1000")
    assert "comparaisons" not in build_reglementation(store, tmp_path / "t")["documents"][0]
    lire("b", "5000")
    [doc] = build_reglementation(store, tmp_path / "t")["documents"]
    [c] = doc["comparaisons"]
    assert c["statuts"] == {"identique": 1, "modifie": 1} and c["ancienne"]["remplacee_le"]
    arts = json.loads((tmp_path / "t" / "comparaisons" / Path(c["fichier"]).name).read_text("utf-8"))["articles"]
    assert arts[0]["segments"] == [[0, "L'amende est de"], [-1, "1000"], [1, "5000"], [0, "dinars."]]


def test_notes_communes_and_body_references_are_not_merged(store: Store, tmp_path: Path) -> None:
    """Deux notes communes qui commentent la même loi, et deux textes reprenant des articles différents d'une même
    loi de finances, restent distincts ; un lien mort ne l'emporte pas sur une copie lue (titres réels)."""
    base = {"theme": "fiscalite", "langue": "fr", "date_source": None, "pages": 1, "sha256": "x"}
    blocs = {"blocs": [{"t": "p", "x": "Texte."}], "modificatifs": []}
    law = "de la loi n° 2007-70 du 27 décembre 2007 portant loi de finances pour l’année 2008"
    up = "https://jibaya.tn/wp-content/uploads/2024/02/"
    store.reg_upsert(url=up + "Note-commune-n-10-5.pdf", source_id=rg.SID_JIBAYA,
                     page_url="https://jibaya.tn/docs/a/", titre=f"Note Commune numéro 10 : Commentaire {law}",
                     lisible=True, motif=None, contenu=blocs, **base)
    store.reg_upsert(url=up + "Note-commune-n-02-5.pdf", source_id=rg.SID_JIBAYA,
                     page_url="https://jibaya.tn/docs/b/", titre=f"Note Commune numéro 2 : Commentaire {law}",
                     lisible=True, motif=None, contenu=blocs, **base)
    store.reg_upsert(url="http://www.impots.finances.gov.tn/documentation/notes_communes_fr/NC2008/nc10_2008_fr.pdf",
                     source_id=rg.SID_FTUSA, page_url="https://www.ftusanet.org/notes-communes/",
                     titre=f"Commentaire des dispositions de l’article 23 {law}", lisible=False, motif="erreur",
                     contenu=None, **base)
    for art, url in (("29", "https://www.cga.gov.tn/i.pdf"), ("30", "https://www.cga.gov.tn/t.pdf")):
        store.reg_upsert(url=url, source_id=rg.SID_CGA, page_url="https://www.cga.gov.tn/p", titre="Assurance",
                         lisible=True, motif=None, contenu={"blocs": [
                             {"t": "p", "x": "Loi n°80-88 du 31 décembre 1980 portant loi de Finances pour 1981."},
                             {"t": "a", "x": "Texte.", "num": art}], "modificatifs": []},
                         **{**base, "theme": "textes_application"})
    data = build_reglementation(store, tmp_path / "t")
    by = {d["slug"]: d for d in data["documents"]}
    assert set(by) == {"note-commune-10-loi-2007-70", "note-commune-2-loi-2007-70", "loi-1980-88-art29",
                       "loi-1980-88-art30"}
    nc10 = by["note-commune-10-loi-2007-70"]
    assert nc10["type"] == "note_commune" and nc10["numero"] == 10
    assert nc10["versions"]["fr"]["source_id"] == rg.SID_JIBAYA
    assert [x["raison"] for x in nc10["doublons"]] == ["lien_mort"]


def test_outdated_extraction_is_read_again_and_cached(store: Store, make_client, tmp_path: Path,  # type: ignore[no-untyped-def]
                                                      monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(rg, "RUBRIQUES", [r for r in rg.RUBRIQUES if "id=29&" in r.url])
    calls: list[str] = []
    pc = PeriodicCollector(store, make_client(_handler(calls)), Alerts())
    cache = tmp_path / "cache"
    pc.reglementation(max_docs=None, cache_dir=cache)
    url = "https://www.cga.gov.tn/fileadmin/contenus/pdf/8.2.2_assurance_incendie.pdf"
    # la copie porte l'empreinte de l'adresse : deux documents de même nom ne se remplacent pas
    assert [p.name[12:] for p in cache.glob("*assurance_incendie.pdf")] == ["-8.2.2_assurance_incendie.pdf"]
    store.conn.execute("UPDATE reg_textes SET extracteur=1, contenu=NULL WHERE url=?", (url,))
    store.conn.commit()
    calls.clear()
    pc.reglementation(max_docs=None)  # sans cache : le PDF est retéléchargé et relu
    assert url in calls
    row = next(r for r in store.reg_rows() if r["url"] == url)
    assert row["extracteur"] == textes.EXTRACTEUR and row["contenu"]["blocs"]
    assert rg.cache_name("https://drive.google.com/file/d/AbC/view") == "drive-AbC.pdf"


# --- lois de finances (DEMO-TEST : page construite sur le modèle de finances.gov.tn/fr/loi_finance) ---

FINANCES_PAGE = """<ul class="viewsLien">
""" + "".join(f"""<li><div class="wrpLien wrpDocList"><div class="theme">Loi des Finances | Loi de finances</div>
<div class="cntLien"><div class="ttr">{t}</div></div>
<div class="linkLien"><a href="{h}">Télécharger</a></div></div></li>""" for t, h in [
    ("Loi des finances pour l'année 2027 (Ar)", "/sites/default/files/2026-12/LF2027.pdf"),
    ("Loi des finances pour l'année 2026 (Ar)", "/sites/default/files/2026-01/115725.pdf"),
    ("Loi des finances pour l'année 2025(Ar)", "/sites/default/files/2024-12/LF2025.pdf"),
    ("Rapport CBMT 2024-2026", "/sites/default/files/2024-09/cbmt.pdf"),
    ("Loi de finances complémentaire pour l'année 2026", "/sites/default/files/2026-07/lfc.pdf"),
]) + "</ul>"



def test_lois_de_finances_les_deux_plus_recentes() -> None:
    rub = next(r for r in rg.RUBRIQUES if r.source_id == rg.SID_FINANCES)
    found = rg.parse_finances(FINANCES_PAGE, rub)
    assert [(c.langue, c.titre, c.url) for c in found] == [
        ("ar", "قانون المالية لسنة 2027", "https://www.finances.gov.tn/sites/default/files/2026-12/LF2027.pdf"),
        ("ar", "قانون المالية لسنة 2026", "https://www.finances.gov.tn/sites/default/files/2026-01/115725.pdf"),
    ]
    assert all(c.theme == "lois_finances" for c in found)


def test_page_des_lois_de_finances_changee() -> None:
    rub = next(r for r in rg.RUBRIQUES if r.source_id == rg.SID_FINANCES)
    with pytest.raises(StructureChanged):
        rg.parse_finances("<html><body><p>maintenance</p></body></html>", rub)


def _jibaya_doc(slug: str, title: str) -> dict[str, object]:
    return {"slug": slug, "title": {"rendered": title}, "link": f"https://jibaya.tn/docs/{slug}/",
            "modified": "2026-09-07T10:00:00", "content": {"rendered": f'<a href="https://jibaya.tn/{slug}.pdf">x</a>'}}


def test_jibaya_lois_de_finances_et_annee() -> None:
    payload = json.dumps([_jibaya_doc("loi-des-finances-2026-disponible-en-langue-arabe", "Loi des Finances 2026."),
                          _jibaya_doc("loi-de-finances-2025-disponible-seulement-en-arabe", "Loi de Finances 2025"),
                          _jibaya_doc("loi-de-finances-2024", "Loi de Finances 2024")])
    found = rg.parse_jibaya(payload, "fr", "loi de finances", "lois_finances")
    assert sorted(c.titre for c in found) == ["Loi de Finances 2025", "Loi des Finances 2026."]
    assert rg.lf_year("قانون المالية لسنة 2027") == 2027
    assert rg.lf_year("Loi de finances complémentaire pour l'année 2026") is None
