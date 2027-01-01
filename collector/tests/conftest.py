"""Outils de test. Les fixtures sont de vraies pages enregistrées le 06/12/2026 (aucune donnée inventée).
Les seules valeurs fabriquées le sont dans des tests précis et sont marquées DEMO-TEST."""

from __future__ import annotations

from collections.abc import Callable, Iterator
from pathlib import Path

import httpx
import pytest

from oat.db import Store
from oat.http import PoliteClient

FIX = Path(__file__).parent / "fixtures"


def read_latin1(rel: str) -> str:
    return (FIX / rel).read_text(encoding="latin-1")


def read_bytes(rel: str) -> bytes:
    return (FIX / rel).read_bytes()


@pytest.fixture
def store(tmp_path: Path) -> Iterator[Store]:
    s = Store(tmp_path / "test.sqlite", raw_dir=tmp_path / "raw")
    yield s
    s.close()


Handler = Callable[[httpx.Request], httpx.Response]


@pytest.fixture
def make_client() -> Callable[[Handler], PoliteClient]:
    def _make(handler: Handler) -> PoliteClient:
        return PoliteClient(min_delay=0, sleep=lambda _s: None, transport=httpx.MockTransport(handler))
    return _make


def site_handler(blocked_hosts: tuple[str, ...] = ("www.bvmt.com.tn",)) -> Handler:
    """Simule les vrais sites à partir des fixtures enregistrées."""
    from oat.sources.reglementation import RUBRIQUES
    pages_reglementation = {str(httpx.URL(r.url)) for r in RUBRIQUES}
    routes = {
        "/bct/siteprod/indicateurs.jsp": ("bct/indicateurs_2026-12-06.html", "text/html; charset=iso-8859-1"),
        "/bct/siteprod/cours.jsp": ("bct/cours_2026-12-06.html", "text/html; charset=iso-8859-1"),
    }

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host in blocked_hosts:
            raise httpx.ConnectError("Connection reset by peer", request=request)
        path = request.url.path
        q = request.url.query.decode()
        if path in routes:
            f, ct = routes[path]
            return httpx.Response(200, content=read_bytes(f), headers={"content-type": ct})
        if path.endswith("tableau_statistique_a.jsp"):
            f = "bct/tmm_2026-12-06.html" if "PL203105" in q else "bct/taux_directeur_2026-12-06.html"
            return httpx.Response(200, content=read_bytes(f), headers={"content-type": "text/html; charset=iso-8859-1"})
        if request.url.host == "www.ins.tn":
            if path == "/":
                return httpx.Response(200, content=read_bytes("ins/accueil_2026-12-06.html"),
                                      headers={"content-type": "text/html; charset=UTF-8"})
            if path.startswith("/publication/"):
                return httpx.Response(200, content=read_bytes("ins/ipc_publication_2026-11.html"),
                                      headers={"content-type": "text/html; charset=UTF-8"})
            if path.endswith(".xlsx"):
                return httpx.Response(200, content=read_bytes("ins/ipc_2026-11.xlsx"),
                                      headers={"content-type": "application/vnd.openxmlformats", "etag": '"ipc-nov"'})
        if request.url.host == "tunis-stockexchange.com":
            html = "text/html; charset=UTF-8"
            if path == "/emetteurs":
                f = "bourse/emetteurs_p0_2026-12-07.html" if "page=" not in q else "bourse/emetteurs_p4_2026-12-07.html"
                return httpx.Response(200, content=read_bytes(f), headers={"content-type": html})
            if path == "/informations-astree":
                return httpx.Response(200, content=read_bytes("bourse/informations-astree_2026-12-07.html"),
                                      headers={"content-type": html})
            return httpx.Response(404)
        if request.url.host == "www.cmf.tn" and request.url.params.get("q") == "informations-des-soci-t-s":
            return httpx.Response(200, text=(FIX / "actualites" / "cmf_liste.html").read_text("utf-8"))
        if request.url.host == "www.cmf.tn" and "communiqué-de-presse" in request.url.params.get("q", ""):
            return httpx.Response(200, text=(FIX / "actualites" / "cmf_fiche.html").read_text("utf-8"))
        if request.url.host == "www.cmf.tn":
            if path == "/" and "consultation-des-tats-financier" in q:
                f = "cmf/etats_financiers_star_2026-12-07.html" if "field_societesape_value=" in q \
                    else "cmf/etats_financiers_p0_2026-12-07.html"
                body = read_bytes(f)
                if "page=" in q:  # pages suivantes : même contenu, sans lien « suivant » (dernière page)
                    body = body.replace(b"pager-next", b"pager-fin")
                return httpx.Response(200, content=body, headers={"content-type": "text/html; charset=utf-8"})
            if path == "/" and "rapports-annuels" in q:
                star = "STAR" in q or "page=1" in q
                f = "cmf/rapports_annuels_star.html" if star else "cmf/rapports_annuels_p0.html"
                return httpx.Response(200, content=read_bytes(f), headers={"content-type": "text/html; charset=utf-8"})
            if "Liste" in path and path.endswith(".pdf"):
                return httpx.Response(200, content=read_bytes("cmf/liste_ape_2026-11-18.pdf"),
                                      headers={"content-type": "application/pdf"})
            if path == "/":
                f = "cmf/liste_assurance_page12_2026-12-06.html" if "page=12" in q else \
                    "cmf/liste_assurance_page0_2026-12-06.html"
                if "page=" in q and "page=12" not in q:
                    return httpx.Response(404)
                return httpx.Response(200, content=read_bytes(f), headers={"content-type": "text/html; charset=utf-8"})
            pdf = FIX / "cmf" / path.rsplit("/", 1)[-1]
            if path.endswith(".pdf") and pdf.exists():
                return httpx.Response(200, content=pdf.read_bytes(), headers={"content-type": "application/pdf"})
        if request.url.host == "www.ftusanet.org" and path == "/rapports-annuels/":
            return httpx.Response(200, content=read_bytes("ftusa/rapports_annuels_2026-12-06.html"),
                                  headers={"content-type": "text/html; charset=UTF-8"})
        if request.url.host == "www.ftusanet.org" and path == "/actualites/":
            return httpx.Response(200, content=read_bytes("actualites/ftusa_liste.html"),
                                  headers={"content-type": "text/html; charset=UTF-8"})
        if request.url.host == "www.ftusanet.org" and str(request.url) in pages_reglementation:
            return httpx.Response(404)  # pages de textes, lues le lundi seulement : pas de fixture dans ce scénario
        if request.url.host == "www.ftusanet.org" and "/wp-content/" not in path:
            return httpx.Response(200, content=read_bytes("actualites/ftusa_article.html"),
                                  headers={"content-type": "text/html; charset=UTF-8"})
        if request.url.host == "www.cga.gov.tn":
            page = request.url.params.get("id")
            news = request.url.params.get("tx_ttnews[tt_news]")
            if page in ("143", "144"):
                f = {"463": "cga/actualite_463_rapport_2024.html", None: "cga/actualites_144.html"}.get(news)
                if page == "143" and news is None:
                    f = "cga/archives_143_p4.html"
                if f is None:
                    return httpx.Response(404)
                return httpx.Response(200, content=read_bytes(f), headers={"content-type": "text/html; charset=utf-8"})
            matches = sorted((FIX / "cga").glob(f"*_id{page}_*.html"))
            if matches:
                return httpx.Response(200, content=matches[0].read_bytes(),
                                      headers={"content-type": "text/html; charset=utf-8"})
        return httpx.Response(404)

    return handler
