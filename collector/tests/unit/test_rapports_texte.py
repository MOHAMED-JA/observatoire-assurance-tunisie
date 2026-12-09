"""Texte intégral des rapports du secteur : pages, lisibilité, synthèse extractive, collecte et export."""
from __future__ import annotations

import json
from pathlib import Path

import httpx

from oat.alerts import Alerts
from oat.collect_periodic import PeriodicCollector
from oat.db import Store
from oat.export_publications import build_rapports
from oat.rapports_texte import clean_pages, is_english, readable, slug, synthese

FIX = Path(__file__).resolve().parents[1] / "fixtures" / "cmf"

# DEMO-TEST : texte fabriqué, chiffres fictifs
PAGE = ("Faits marquants\nLe chiffre d'affaires du secteur des assurances a atteint 3 500 MD en 2030, soit une\n"
        "croissance de 7,5% par rapport à l'année précédente. Les primes émises de l'assurance vie ont atteint\n"
        "900 MD. Selon Swiss Re, les primes mondiales ont atteint 7 000 milliards USD.\n"
        "The insurance premiums of the sector were 3 500 MD, which is an increase of 7.5% compared to last year.\n"
        "Le résultat technique du marché est bénéficiaire de 250 MD contre 230 MD en 2029.")


def test_pages_and_readability() -> None:
    pages = clean_pages("Page   un\n\n  ligne\fPage deux\f\f")
    assert pages == ["Page  un\nligne", "Page deux"]
    assert not readable(["", "12 34"]) and readable(["mot " * 100])


def test_extractive_summary_keeps_local_french_key_figures() -> None:
    out = synthese([PAGE])
    texts = [x["texte"] for x in out]
    assert any("3 500 MD" in t and "croissance de 7,5%" in t for t in texts)
    assert any("résultat technique" in t for t in texts)
    assert not any("USD" in t for t in texts)                    # marché mondial : hors sujet
    assert not any(t.startswith("The insurance") for t in texts)   # version anglaise des rapports bilingues
    assert all(x["page"] == 1 for x in out)
    assert is_english("The insurance premiums of the sector were up, which is an increase compared to 2029")
    assert slug("cga_rapports", 2024) == "cga-2024" and slug("ftusa_rapport", 2025) == "ftusa-2025"


def test_collect_report_text(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    pdf = (FIX / "star_efd311225.pdf").read_bytes()    # PDF réel quelconque : seul le circuit est vérifié ici
    for annee in (2024, 2023):
        store.add_news(titre=f"CGA – Rapport annuel du secteur des assurances {annee}", source_id="cga_rapports",
                       url=f"https://www.cga.gov.tn/fileadmin/contenus/pdf/DEMO_{annee}.pdf", date_=None,
                       categorie="publication")
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(200, content=pdf)

    pc = PeriodicCollector(store, make_client(handler), Alerts())
    out = pc.rapports_texte(max_docs=1, out_dir=tmp_path)
    assert out.added == 1 and seen == ["https://www.cga.gov.tn/fileadmin/contenus/pdf/DEMO_2024.pdf"]  # le plus récent
    doc = json.loads((tmp_path / "cga-2024.json").read_text("utf-8"))
    assert doc["annee"] == 2024 and len(doc["pages"]) > 5 and doc["url"].endswith("DEMO_2024.pdf")
    assert pc.rapports_texte(max_docs=None, out_dir=tmp_path).added == 1           # 2023 ensuite
    assert pc.rapports_texte(max_docs=None, out_dir=tmp_path).added == 0           # rien à relire
    rap = build_rapports(store)["rapports"]
    assert [r["slug"] for r in rap] == ["cga-2024", "cga-2023"] and rap[0]["fichier"] == "rapports/cga-2024.json"
    assert rap[0]["lisible"] and rap[0]["nb_pages"] == len(doc["pages"])


def test_non_pdf_is_skipped(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    store.add_news(titre="Rapport annuel de la FTUSA – exercice 2025", source_id="ftusa_rapport",
                   url="https://www.ftusanet.org/wp-content/uploads/DEMO.pdf", date_=None, categorie="publication")
    alerts = Alerts()
    out = PeriodicCollector(store, make_client(lambda r: httpx.Response(200, content=b"<html>")), alerts)\
        .rapports_texte(out_dir=tmp_path / "r")
    assert out.added == 0 and not (tmp_path / "r").exists() and any("non extrait" in m for _, _, m in alerts.items)
