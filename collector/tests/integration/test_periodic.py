"""Intégration CMF + CGA → base → export (vraies publications servies par un faux réseau)."""

import json
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import httpx

from oat.alerts import Alerts
from oat.catalog import RELECTURE_JOURS
from oat.collect import Collector
from oat.collect_periodic import CMF_PARSER_VERSION, EF_PARSER_VERSION, PeriodicCollector
from oat.db import Store
from oat.export import export_public, source_color
from oat.export_obs import market_concentration
from oat.sources import cmf_etats
from tests.conftest import site_handler


def collector(store: Store, make_client, handler=None) -> tuple[PeriodicCollector, Alerts]:  # type: ignore[no-untyped-def]
    alerts = Alerts()
    return PeriodicCollector(store, make_client(handler or site_handler()), alerts), alerts


def test_cmf_and_cga_to_export(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    pc, alerts = collector(store, make_client)
    cga_out = pc.cga()
    assert cga_out.statut == "succes" and cga_out.quarantined == 1      # TOTAL 1/2025 (anomalie réelle)
    cmf_out = pc.cmf(max_docs=7)                                          # les 7 PDF du T3 2026 enregistrés
    assert cmf_out.statut == "succes" and cmf_out.added > 0
    docs = store.conn.execute("SELECT statut, COUNT(*) n FROM cmf_documents GROUP BY statut").fetchall()
    assert [(d["statut"], d["n"]) for d in docs] == [("ok", 7)]
    assert "TOTAL 1/2025" in alerts.render()

    # Les noms CMF et CGA désignent les mêmes sociétés
    star = store.conn.execute("SELECT * FROM companies WHERE cle='STAR'").fetchone()
    assert star["type"] == "mixte"
    assert store.conn.execute("SELECT COUNT(*) FROM companies").fetchone()[0] == 24

    export_public(store, tmp_path / "pub")
    market = json.loads((tmp_path / "pub" / "market.json").read_text("utf-8"))
    serie = market["series"]["primes_nettes_marche.total"]["serie"]
    assert [p["periode"] for p in serie] == ["2021", "2022", "2023", "2024", "2025"]
    assert serie[-1]["valeur"] == "4242.6" and serie[-1]["url_document"].startswith("https://www.cga.gov.tn/")
    conc = {a["annee"]: a for a in market["concentration"]["annees"]}
    assert conc[2025]["nb_societes"] == 23                                # réassureur exclu
    assert 0 < int(conc[2025]["hhi"]) < 10000

    activity = json.loads((tmp_path / "pub" / "activity.json").read_text("utf-8"))
    st = activity["societes"][str(star["id"])]
    assert st["dernier_trimestre"] == "2026-T3"
    point = next(p for p in st["indicateurs"]["primes_emises.total"] if p[0] == "2026-T3-cumul")
    assert point[1] == "389955"
    doc = activity["documents"][point[2]]
    assert doc["url"].endswith("star_indic_3eme_trim_2026.pdf") and doc["date_publication"] == "2026-10-21"

    companies = json.loads((tmp_path / "pub" / "companies.json").read_text("utf-8"))
    star_c = next(c for c in companies if c["cle"] == "STAR")
    assert star_c["sources"] == ["cga_stats", "cmf_indic_trim"] and star_c["cotee"] is None

    # Second passage : rien de neuf, aucun document relu
    again = pc.cmf(max_docs=7)
    assert again.added == 0


def test_cmf_missing_pdf_and_structure_change(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    base = site_handler()

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("star_indic_3eme_trim_2026.pdf"):
            return httpx.Response(200, content=b"%PDF-1.4 pas un vrai rapport")
        return base(request)

    pc, alerts = collector(store, make_client, handler)
    pc.cmf(max_docs=12)          # 7 PDF disponibles + 5 PDF du T2 absents des fixtures (404)
    rows = {r["societe"]: r for r in store.conn.execute(
        "SELECT * FROM cmf_documents WHERE annee=2026 AND trimestre=3")}
    assert rows["STAR"]["statut"] == "echec" and rows["STAR"]["parser_version"] == CMF_PARSER_VERSION
    text = alerts.render()
    assert "PDF absent du site du CMF (HTTP 404)" in text and "document non reconnu" in text
    # un fichier absent du site n'est pas une panne de la collecte : information, pas erreur
    assert all(lv == "info" for lv, _, m in alerts.items if "PDF absent" in m)
    # Les PDF en 404 ne sont pas enregistrés : ils seront retentés au prochain passage
    assert store.conn.execute("SELECT COUNT(*) FROM cmf_documents WHERE trimestre=2").fetchone()[0] == 0


def test_cmf_backfill_stops_before_since_year(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    pc, _ = collector(store, make_client)
    out = pc.cmf(pages=range(1), since_year=2027, max_docs=None)
    assert out.added == 0 and out.statut in ("succes", "rien_de_neuf")


def test_older_document_does_not_override(store: Store) -> None:
    ind = store.ensure_indicator("primes_emises", "total")
    cid = store.ensure_company("STAR")
    common = dict(indicator_id=ind, company_id=cid, periode="2025", debut=date(2025, 1, 1), fin=date(2025, 12, 31),
                  source_id="cmf_indic_trim", url_document="u", hash_brut="h", raw_document_id=None, page=1,
                  run_id=None)
    # DEMO-TEST : valeurs fictives pour vérifier la règle de révision
    assert store.upsert_observation(**common, valeur=Decimal(10), date_publication="2026-04-20") == "inserted"
    assert store.upsert_observation(**common, valeur=Decimal(11), date_publication="2026-01-20") == "obsolete"
    assert store.upsert_observation(**common, valeur=Decimal(12), date_publication="2026-07-20") == "revised"
    rows = store.conn.execute("SELECT valeur, est_courante, version FROM observations ORDER BY id").fetchall()
    assert [(r["valeur"], r["est_courante"], r["version"]) for r in rows] == [("10", 0, 1), ("12", 1, 2)]


def test_market_concentration() -> None:
    # DEMO-TEST : deux sociétés égales → parts de 50 %, HHI = 5000
    shares, hhi = market_concentration({1: Decimal(5), 2: Decimal(5)})
    assert shares == {1: Decimal(50), 2: Decimal(50)} and hhi == Decimal(5000)
    assert market_concentration({}) == ({}, Decimal(0))


def test_rapport_cga_deja_releve_sans_date(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    """Rapport lu sans date sur la page « Rapports annuels », puis annoncé avec un autre lien : une seule ligne."""
    pc, _ = collector(store, make_client)
    titre = "CGA – Rapport annuel du secteur des assurances 2024"
    store.add_news(titre=titre, source_id="cga_rapports", url="https://exemple.test/DEMO-TEST", date_=None,
                   categorie="publication")
    assert pc.cga_rapports().added == 16
    rows = store.conn.execute("SELECT date, url FROM news WHERE titre=?", (titre,)).fetchall()
    assert [(r["date"], r["url"]) for r in rows] == [("2026-02-10", "https://exemple.test/DEMO-TEST")]


def test_reports_and_listing_status(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    pc, alerts = collector(store, make_client)
    pc.cga()                                     # référentiel des sociétés (CGA)
    rapports, ape = pc.cmf_emetteurs()
    assert rapports.statut == "succes" and rapports.added > 0
    assert ape.statut == "succes"
    star = store.conn.execute("SELECT * FROM companies WHERE cle='STAR'").fetchone()
    assert star["cotee"] == 1 and star["cotee_source_id"] == "cmf_ape" and star["cotee_verifiee_le"] == "2026-11-18"
    uib = store.conn.execute("SELECT cotee FROM companies WHERE cle='UIB'").fetchone()
    assert uib["cotee"] == 0                     # la banque UIB est cotée, pas UIB Assurances
    star_reports = store.conn.execute(
        "SELECT titre FROM news WHERE source_id='cmf_rapports' AND company_id=?", (star["id"],)).fetchall()
    assert len(star_reports) == 13 and "Rapport annuel 2025 – STAR" in [r["titre"] for r in star_reports]

    cga_out = pc.cga_rapports()
    assert cga_out.statut == "succes" and cga_out.added == 17   # 2024 (actualité datée) + 16 de la page id=96
    rows = store.conn.execute("SELECT * FROM news WHERE source_id='cga_rapports' ORDER BY id").fetchall()
    assert rows[0]["date"] == "2026-02-10" and rows[0]["url"].startswith("https://drive.google.com/")
    titres = [r["titre"] for r in rows]
    assert sum("2024" in t for t in titres) == 1                 # pas de doublon de l'exercice 2024
    assert "CGA – Rapport annuel du secteur des assurances 2006" in titres
    assert "nouveau rapport" not in alerts.render()   # premier passage : pas d'annonce

    # Second passage : liste APE déjà lue, fiches déjà lues, aucune nouvelle publication
    again_reports, again_ape = pc.cmf_emetteurs()
    assert again_reports.added == 0 and again_ape.statut == "rien_de_neuf"
    assert pc.cga_rapports().added == 0

    export_public(store, tmp_path / "pub")
    companies = json.loads((tmp_path / "pub" / "companies.json").read_text("utf-8"))
    star_c = next(c for c in companies if c["cle"] == "STAR")
    assert star_c["cotee"] is True and star_c["cotee_url"].endswith(".pdf")
    items = json.loads((tmp_path / "pub" / "news.json").read_text("utf-8"))
    assert any(n["company_id"] == star["id"] for n in items)


def test_logos_from_official_sites(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    """Site officiel lu à la CGA, logo pris sur ce site ; site injoignable : logo du carrousel de la FTUSA."""
    import httpx

    from oat.alerts import Alerts
    from oat.collect_periodic import PeriodicCollector
    from tests.conftest import read_bytes

    png = b"\x89PNG\r\n\x1a\n" + b"\0" * 400            # DEMO-TEST
    page = b'<header><a href="/"><img src="/logo.png" alt="logo"></a></header>'  # DEMO-TEST

    def handler(request: httpx.Request) -> httpx.Response:
        host = request.url.host
        if host == "www.cga.gov.tn":
            return httpx.Response(200, content=read_bytes("cga/societes_2026-12-07.html"),
                                  headers={"content-type": "text/html; charset=utf-8"})
        if host == "www.star.com.tn":
            raise httpx.ConnectError("Connection reset by peer", request=request)
        if host == "www.ftusanet.org":
            if request.url.path == "/":
                return httpx.Response(200, content=read_bytes("ftusa/accueil_2026-12-07.html"),
                                      headers={"content-type": "text/html; charset=UTF-8"})
            return httpx.Response(200, content=png, headers={"content-type": "image/png"})
        if request.url.path == "/logo.png":
            return httpx.Response(200, content=png, headers={"content-type": "image/png"})
        return httpx.Response(200, content=page, headers={"content-type": "text/html"})

    for nom in ("STAR", "GAT", "BH ASSURANCE", "UIB ASSURANCES", "ASSURANCES MAGHREBIA", "ASSURANCES MAGHREBIA VIE"):
        store.ensure_company(nom)
    pc = PeriodicCollector(store, make_client(handler), Alerts())
    out = pc.logos(tmp_path / "logos")
    assert out.statut == "succes" and out.added == 6                 # un logo pour chacune des six sociétés
    rows = {r["cle"]: r for r in store.conn.execute("SELECT * FROM companies")}
    assert rows["GAT"]["site_web"] == "https://www.gat.com.tn/"
    assert rows["GAT"]["logo"] == f"logos/{rows['GAT']['id']}.png" and rows["GAT"]["logo_url"].endswith("/logo.png")
    assert (tmp_path / "logos" / f"{rows['GAT']['id']}.png").read_bytes() == png
    assert rows["STAR"]["site_web"] == "https://www.star.com.tn/"          # le site reste celui de la CGA
    assert rows["STAR"]["logo"] == f"logos/{rows['STAR']['id']}.png"
    assert rows["STAR"]["logo_url"] == "https://www.ftusanet.org/wp-content/uploads/2015/09/logo-star-1.png"
    # sans site donné par la CGA : lien de la vignette FTUSA, s'il porte le nom de la société (UIB) ;
    # le logo d'une société sans site ne renvoie plus à sa fiche de primes
    assert rows["UIB"]["site_web"] == "https://www.uibassurances.com.tn/"
    assert rows["MAGHREBIA VIE"]["site_web"] == "https://www.maghrebia.com.tn/"
    assert rows["MAGHREBIA"]["site_web"] == "https://www.maghrebia.com.tn/"   # donné par la CGA


def test_reports_from_official_sites(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    """Pages réelles de Maghrebia ; un site injoignable est passé ; un rapport déjà connu n'est pas répété."""
    import httpx

    from oat.alerts import Alerts
    from oat.collect_periodic import PeriodicCollector
    from tests.conftest import read_bytes

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "www.star.com.tn":
            raise httpx.ConnectError("Connection reset by peer", request=request)
        if request.url.path == "/sitemap.xml":
            return httpx.Response(404)
        if request.url.path == "/":
            home = b'<a href="/site/fr/rapport-annuel.113.html">Rapport Annuel</a>'       # DEMO-TEST
            return httpx.Response(200, content=home, headers={"content-type": "text/html"})
        return httpx.Response(200, content=read_bytes("sites/maghrebia_rapport-annuel_2026-12-07.html"),
                              headers={"content-type": "text/html; charset=utf-8"})

    mag = store.ensure_company("ASSURANCES MAGHREBIA")
    star = store.ensure_company("STAR")
    store.set_company_site(mag, "https://www.maghrebia.com.tn/")
    store.set_company_site(star, "https://www.star.com.tn/")
    store.add_news(titre="Rapport annuel 2025 – ASSURANCES MAGHREBIA", source_id="cmf_rapports",
                   url="https://www.cmf.tn/x/ra_maghrebia_2025.pdf", date_=None, categorie="publication",
                   company_id=mag)                                                       # déjà déposé au CMF
    alerts = Alerts()
    out = PeriodicCollector(store, make_client(handler), alerts).sites_rapports()
    assert out.statut == "succes" and out.added == 12                                   # 2013–2024
    titres = [r["titre"] for r in store.conn.execute(
        "SELECT titre FROM news WHERE company_id=? ORDER BY titre DESC", (mag,))]
    assert titres.count("Rapport annuel 2025 – ASSURANCES MAGHREBIA") == 1
    assert "Rapport annuel 2013 – ASSURANCES MAGHREBIA" in titres
    assert "nouveau document" not in alerts.render()                                    # premier passage
    assert PeriodicCollector(store, make_client(handler), Alerts()).sites_rapports().added == 0


def test_site_commun_a_deux_societes(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    """Un site pour Maghrebia et Maghrebia Vie : les rapports de la première ne sont pas donnés à la seconde, et une
    mauvaise attribution passée est corrigée."""
    import httpx

    from oat.alerts import Alerts
    from oat.collect_periodic import PeriodicCollector

    page = (b'<a href="/documents/RA-Maghrebia-2021.pdf">x</a><a href="/documents/RA-Maghrebia-2020.pdf">x</a>'
            b'<a href="/documents/RA-Maghrebia-Vie-2021.pdf">x</a>')                       # DEMO-TEST

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/sitemap.xml":
            return httpx.Response(404)
        body = b'<a href="/rapport-annuel.html">Rapport Annuel</a>' if request.url.path == "/" else page
        return httpx.Response(200, content=body, headers={"content-type": "text/html"})

    mag, vie = store.ensure_company("ASSURANCES MAGHREBIA"), store.ensure_company("ASSURANCES MAGHREBIA VIE")
    store.conn.execute("UPDATE companies SET type='non_vie' WHERE id=?", (mag,))
    store.conn.execute("UPDATE companies SET type='vie' WHERE id=?", (vie,))
    for cid in (mag, vie):
        store.set_company_site(cid, "https://www.maghrebia.com.tn/")
    store.add_news(titre="Rapport annuel 2020 – ASSURANCES MAGHREBIA VIE", source_id="sites_rapports",
                   url="https://www.maghrebia.com.tn/documents/RA-Maghrebia-2020.pdf", date_=None,
                   categorie="publication", company_id=vie)                                 # erreur d'un passage passé
    PeriodicCollector(store, make_client(handler), Alerts()).sites_rapports()
    lus = {(r["company_id"], r["url"].rsplit("/", 1)[-1])
           for r in store.conn.execute("SELECT company_id, url FROM news")}
    assert lus == {(mag, "RA-Maghrebia-2020.pdf"), (mag, "RA-Maghrebia-2021.pdf"), (vie, "RA-Maghrebia-Vie-2021.pdf")}


def test_cna_page_accueil_a_la_place() -> None:
    """Le CNA répond parfois par sa page d'accueil : la page est redemandée, un nombre limité de fois."""
    from oat import algerie_cna as cna

    note = '<a href="https://cna.dz/wp-content/uploads/2026/03/NC-T4-2025-1.pdf">4</a>'    # DEMO-TEST
    pages = iter(["<p>accueil</p>", "<p>accueil</p>", note])
    assert list(cna.lire_liens(lambda _u: next(pages), cna.CNA_NOTES, cna.t4_notes)) == [2025]
    vus: list[str] = []
    assert cna.lire_liens(lambda u: vus.append(u) or "", cna.CNA_NOTES, cna.t4_notes) == {}
    assert len(vus) == cna.LECTURES


def test_etats_financiers_and_bourse_to_analysis(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    pc, alerts = collector(store, make_client)
    assert pc.cga().statut == "succes"                     # référentiel des sociétés
    out = pc.cmf_etats(sweep=True, max_docs=1)              # le plus récent : STAR, exercice 2025
    assert out.statut == "succes" and out.added > 0
    doc = store.conn.execute("SELECT * FROM ef_documents").fetchone()
    assert doc["url"].endswith("star_efd311225.pdf") and doc["annee"] == 2025 and doc["statut"] in ("ok", "partiel")
    # relecture depuis la copie archivée (sans réseau) d'un document marqué lu par un ancien lecteur : la lecture
    # obtenue est partielle (actif scanné), elle ne remplace donc rien et le document n'est plus relu
    before = store.conn.execute("SELECT COUNT(*) FROM observations WHERE est_courante=1").fetchone()[0]
    store.conn.execute("UPDATE ef_documents SET statut='ok', parser_version=5")
    store.conn.commit()
    relu = pc.cmf_etats_relecture()
    assert relu.statut == "rien_de_neuf" and relu.added == 0
    row = store.conn.execute("SELECT statut, parser_version FROM ef_documents").fetchone()
    assert (row["statut"], row["parser_version"]) == ("ok", EF_PARSER_VERSION)
    assert store.conn.execute("SELECT COUNT(*) FROM observations WHERE est_courante=1").fetchone()[0] == before
    assert pc.cmf_etats_relecture().added == 0              # plus rien à relire
    store.conn.execute("UPDATE ef_documents SET statut=?", (doc["statut"],))
    store.conn.commit()
    again = pc.cmf_etats(sweep=True, max_docs=1)            # déjà lu : on passe au suivant (STAR 2024)…
    # … absent du faux réseau (HTTP 404) : réessayé plus tard
    assert again.added == 0 and "PDF absent du site du CMF" in alerts.render()
    assert store.conn.execute("SELECT COUNT(*) FROM ef_documents").fetchone()[0] == 1
    # états intermédiaires (30/06) de la liste de STAR : recensés pour la veille, sans être lus
    interim = store.conn.execute("SELECT * FROM ef_interim_documents").fetchall()
    assert len(interim) == 16 and all("interm" in r["periode"] for r in interim)
    star_id = store.conn.execute("SELECT id FROM companies WHERE cle='STAR'").fetchone()[0]
    assert {r["company_id"] for r in interim} == {star_id}

    b = pc.bourse()
    assert b.statut == "succes" and b.added > 0
    prof = store.conn.execute("SELECT * FROM stock_profiles").fetchall()
    assert [(p["isin"], p["mnemonique"]) for p in prof] == [("TN0003000452", "AST")]

    export_public(store, tmp_path / "pub")
    analyse = json.loads((tmp_path / "pub" / "analyse.json").read_text("utf-8"))
    ids = {r["cle"]: r["id"] for r in store.conn.execute("SELECT id, cle FROM companies")}
    pubs = json.loads((tmp_path / "pub" / "publications.json").read_text("utf-8"))
    natures = [d["nature"] for d in pubs["etats_financiers"]]
    assert natures.count("annuel") == 1 and natures.count("intermediaire") == 16
    semestre = next(d for d in pubs["etats_financiers"] if d["nature"] == "intermediaire")
    assert semestre["statut"] == "non_repris" and semestre["chiffres"] == {} and "30/06" in semestre["periode"]
    star = next(s for s in analyse["societes"] if s["company_id"] == ids["STAR"])
    ex = next(e for e in star["exercices"] if e["annee"] == 2025)
    assert ex["url_document"].endswith("star_efd311225.pdf") and ex["date_publication"]
    assert ex["postes"]["RN"]["valeur"] and ex["ratios"]["roe"]
    # page de l'actif scannée : placements repris du relevé vérifié (voir annexes_relevees._ACTIFS)
    assert ex["ratios"]["rendement_plac"] == "0.0622"
    m2025 = next(m for m in analyse["marche"] if m["annee"] == 2025)
    assert m2025["secteur"]["roe"]["societes"] == [ids["STAR"]]
    astree = next(b for b in analyse["bourse"] if b["isin"] == "TN0003000452")
    assert astree["company_id"] == ids["ASTREE"] and astree["series"]["resultat_net"]["2025"] == "34769144"
    assert next(s for s in analyse["societes"] if s["company_id"] == ids["STAR"])["cotee"] is False

    # historique complet (DEMO-TEST : exercices 2021 à 2024 marqués lus) mais un document lu par un ancien lecteur et
    # sans copie archivée : la liste de l'assureur est parcourue dès le passage du jour, le PDF est relu
    for y in range(2021, 2025):
        store.record_ef_document(url=f"https://demo.test/star_{y}.pdf", societe="STAR", company_id=ids["STAR"],
                                 annee=y, date_publication=None, sha256=None, statut="ok", message=None,
                                 nb_valeurs=0, parser_version=EF_PARSER_VERSION, methode="texte")
    store.conn.execute("UPDATE ef_documents SET parser_version=5, statut='partiel' "
                       "WHERE url LIKE '%star_efd311225.pdf'")
    store.conn.commit()
    base, vus = site_handler(), []

    def espion(request: httpx.Request) -> httpx.Response:
        vus.append(str(request.url))
        return base(request)

    pc2, _ = collector(store, make_client, espion)
    pc2.cmf_etats(max_docs=1)
    assert any(cmf_etats.FILTER in u and "STAR+-" in u for u in vus)    # liste de STAR, sans balayage mensuel
    relu = store.conn.execute("SELECT parser_version FROM ef_documents WHERE url LIKE '%star_efd311225.pdf'").fetchone()
    assert relu["parser_version"] == EF_PARSER_VERSION


def test_relecture_espacee_et_couleur(store: Store, make_client, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    """Une source lue chaque mois ou chaque semaine n'est « en retard » qu'après son propre délai, et elle est relue au
    premier passage après ce délai, quel que soit le jour."""
    pc, _ = collector(store, make_client)
    now = datetime(2026, 12, 22, 12, tzinfo=UTC)

    def lue(sid: str, jours: float) -> str:
        ts = (now - timedelta(days=jours)).strftime("%Y-%m-%dT%H:%M:%SZ")
        store.conn.execute("UPDATE sources SET statut='ok', dernier_succes=? WHERE id=?", (ts, sid))
        return source_color(dict(store.source_status(sid)), now)

    assert pc.a_relire("cna_algerie", now)                              # jamais lue
    assert lue("cga_societes", 15) == "vert" and not pc.a_relire("cga_societes", now)
    assert lue("cga_societes", 30) == "vert" and pc.a_relire("cga_societes", now)
    assert lue("sites_rapports", 35) == "orange"
    assert lue("cna_algerie", 6) == "vert" and not pc.a_relire("cna_algerie", now)
    assert lue("cna_algerie", 6.9) == "vert" and pc.a_relire("cna_algerie", now)
    assert lue("cna_algerie", 12) == "orange"
    assert lue("cga_reglementation", 6) == "vert"                       # relue le lundi
    assert lue("bct_cours", 5) == "orange"                              # lue à chaque passage

    # un échec ne compte pas comme une lecture : la source reste à relire
    lue("cga_societes", 31)
    store.mark_source("cga_societes", ok=False, message="DEMO-TEST")
    assert pc.a_relire("cga_societes", now)

    # le passage du jour ne lance que les sources dont le délai est écoulé, sauf demande de relecture
    lances: list[str] = []
    for nom in ("bourse", "cmf_etats_relecture", "cmf_annexes_relecture", "cmf_etats", "cga", "cmf", "cmf_emetteurs",
                "ftusa", "cga_rapports", "cga_agents", "rapports_texte", "secteur", "maroc", "reglementation",
                "algerie", "logos", "sites_rapports"):
        monkeypatch.setattr(pc, nom, lambda *a, _n=nom, **k: lances.append(_n))
    monkeypatch.setattr(Collector, "run_daily", lambda self: [])
    for sid in RELECTURE_JOURS:
        store.mark_source(sid, ok=True)
    pc.run_daily()
    assert not {"algerie", "logos", "sites_rapports"} & set(lances)
    pc.run_daily(relire=("cna_algerie", "cga_societes", "sites_rapports"))
    assert {"algerie", "logos", "sites_rapports"} <= set(lances)
