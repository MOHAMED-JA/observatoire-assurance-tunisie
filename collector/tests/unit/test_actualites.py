"""Actualités de la FTUSA et du CGA, sur des extraits réels des deux sites (23/12/2026)."""

import io
from datetime import date
from pathlib import Path

import httpx
import pytest
from PIL import Image

from oat import config
from oat.alerts import Alerts
from oat.collect_periodic import PeriodicCollector
from oat.export import build_actualites
from oat.sources import StructureChanged
from oat.sources import actualites as ac

FIX = Path(__file__).parents[1] / "fixtures" / "actualites"


def page(nom: str) -> str:
    return (FIX / nom).read_text(encoding="utf-8")


def test_ftusa_liste():
    a = ac.parse_ftusa_list(page("ftusa_liste.html"))
    assert len(a) == 9
    assert a[0].date == date(2026, 12, 23)
    assert a[0].titre.startswith("La FTUSA, le CNI et la Douane scellent")
    assert a[0].titre.endswith("l’attestation d’assurance transport")  # date répétée retirée
    assert a[0].image and a[0].image.endswith(".jpeg")
    assert a[1].titre.startswith("Lancement d’une Licence")  # lettres grasses d'Unicode ramenées à du texte


def test_ftusa_article():
    extrait, photo = ac.parse_ftusa_article(page("ftusa_article.html"))
    assert extrait and extrait.startswith("Une convention tripartite") and len(extrait) <= ac.EXTRAIT_MAX + 2
    assert photo and photo.endswith("ftusa_convention1-scaled.jpeg")


def test_cga_carrousel_et_liste():
    a = ac.parse_cga_list(page("cga_carrousel.html"))
    assert (a[0].cle, a[0].date) == ("489", date(2026, 12, 8))
    assert a[0].titre == "Avis de consultation N° 14/2026 pour désignation d’un consultant (ERP)"
    assert ac.est_avis(a[0].titre)
    b = ac.parse_cga_list(page("cga_liste.html"))
    assert (b[1].cle, b[1].date, b[1].image) == ("467", date(2025, 12, 12), None)  # date de l'événement
    assert b[1].titre.startswith("Signature d’un accord de coopération tuniso-algérien")
    assert not ac.est_avis(b[1].titre)


def test_cga_arabe_relie_par_numero():
    ar = {x.cle: x.titre for x in ac.parse_cga_list(page("cga_carrousel_ar.html"))}
    assert ac.langue(ar["489"]) == "ar"


def test_cga_fiche():
    _, photo = ac.parse_cga_article(page("cga_fiche.html"))
    assert photo == "https://www.cga.gov.tn/uploads/pics/consultation_14-2026.png"


def test_structure_changee():
    for f in (ac.parse_ftusa_list, ac.parse_cga_list, ac.parse_cga_article):
        with pytest.raises(StructureChanged):
            f("<html></html>")


def test_dates_et_extraits():
    assert ac.lire_date("08 Fév 2024") == date(2024, 2, 8)
    assert ac.lire_date("Tunis, le 1er juillet 2025") == date(2025, 7, 1)
    assert ac.lire_date("19 Août 2025") == date(2025, 8, 19)
    assert ac.lire_date("31 Fév 2024") is None
    assert ac.titre_sans_date("Bilan du 3 mai 2025", date(2025, 6, 1)) == "Bilan du 3 mai 2025"
    assert ac.abreger("court") is None
    assert len(ac.abreger("mot " * 300) or "") <= ac.EXTRAIT_MAX + 2


def test_meme_nouvelle():
    t = "Signature d’un protocole d’accord entre le CNOPT et le Comité Général des Assurances"
    assert ac.meme_nouvelle(t, "2025-09-11", t.replace("’", "'") + ".", "2025-09-11")
    assert not ac.meme_nouvelle(t, "2025-09-11", t, "2025-09-12")
    assert not ac.meme_nouvelle("Avis de consultation N° 13/2026", "2026-12-08", "Avis de consultation N° 14/2026",
                                "2026-12-08")


def test_titre_coupe():
    entier = "Lignes directrices relatives à la vérification de l'identité dans le secteur des assurances"
    coupe = "Lignes directrices relatives à la vérification de l'identité..."
    assert ac.meme_nouvelle(entier, "2025-08-19", coupe, "2025-08-19")
    assert ac.titre_complet(coupe, f"<div class='news-single-item'><h2>Tunis</h2><h2>{entier}</h2></div>") == entier
    assert ac.titre_complet(coupe, "<html></html>") == coupe


def test_photo_reduite():
    b = io.BytesIO()
    Image.new("RGB", (2560, 2013), "red").save(b, "JPEG")
    out = ac.reduire_photo(b.getvalue())
    assert out and ac.taille(out)[1] == 800
    assert ac.reduire_photo(b"<html>erreur</html>") is None


def test_collecte_photo_et_non_relecture(store, make_client, tmp_path):
    """Un passage garde titre, extrait et photo ; le suivant ne relit aucun article ; la photo absente n'arrête rien."""
    photo = io.BytesIO()
    Image.new("RGB", (1600, 1000), "navy").save(photo, "JPEG")
    vues: list[str] = []

    def site(req: httpx.Request) -> httpx.Response:
        u = str(req.url)
        vues.append(u)
        if u == ac.FTUSA_LIST_URL:
            return httpx.Response(200, text=page("ftusa_liste.html"))
        if "wp-content" in u:
            return httpx.Response(200, content=photo.getvalue()) if "convention1" in u else httpx.Response(404)
        if "ftusanet" in u:
            return httpx.Response(200, text=page("ftusa_article.html"))
        if "uploads" in u or "typo3temp" in u:
            return httpx.Response(404)
        if "tt_news" in u:
            return httpx.Response(200, text=page("cga_fiche.html"))
        listes = {"id=144&L=0": "cga_carrousel.html", "id=144": "cga_carrousel_ar.html"}
        return httpx.Response(200, text=page(listes.get(u.split("?")[1], "cga_liste.html")))

    pc = PeriodicCollector(store, make_client(site), Alerts())
    assert [o.statut for o in pc.actualites(tmp_path)] == ["succes", "succes"]
    items = [i for i in build_actualites(store) if i["source_id"] != "societes_actualites"]
    une = items[0]
    assert une["date"] == "2026-12-23" and une["largeur"] == 1200 and (tmp_path / une["image"].split("/")[1]).exists()
    erp = next(i for i in items if i["cle"] == "489")
    assert erp["avis"] is True and erp["image"] is None and ac.langue(erp["titre_ar"]) == "ar"
    assert all(i["date"] >= "2023-01-01" for i in items)
    vues.clear()
    pc.actualites(tmp_path)
    assert len(vues) == 3 and store.conn.execute("SELECT COUNT(*) FROM actualites").fetchone()[0] == len(items)


def test_nouvelles_de_societes(store):
    """Nouvelles relevées sur le site officiel d'une société : présentes sans collecte, avec photo et lien."""
    items = [i for i in build_actualites(store) if i["source_id"] == "societes_actualites"]
    assert len({i["cle"] for i in items}) == len(items) >= 2
    for i in items:
        assert i["editeur"] and i["site"] in i["url"] and i["url"].startswith("https://") and i["avis"] is False
        assert i["titre"] and i["extrait"] and len(i["extrait"]) <= ac.EXTRAIT_MAX + 2 and i["vu_le"][:10] >= i["date"]
        if i["image"]:
            photo = config.ACTUALITES_DIR.parent / i["image"]
            assert ac.taille(photo.read_bytes()) == (i["largeur"], i["hauteur"])
