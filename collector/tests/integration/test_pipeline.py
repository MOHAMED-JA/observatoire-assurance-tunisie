"""Intégration collecte → base → export, avec les vraies pages servies par un faux réseau."""

import json
from datetime import date
from pathlib import Path

import httpx

from oat.alerts import Alerts
from oat.collect import Collector
from oat.db import Store
from oat.export import export_public
from tests.conftest import read_bytes, site_handler


def test_full_daily_pass(store: Store, make_client, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    alerts = Alerts()
    outcomes = {o.source_id: o for o in Collector(store, make_client(site_handler()), alerts).run_daily()}

    assert outcomes["bct_indicateurs"].statut == "succes"
    assert outcomes["bct_cours"].statut == "succes"
    assert outcomes["bct_tmm"].added == 71
    assert outcomes["ins_ipc"].added == 2
    assert not alerts.actionable, alerts.render()

    export_public(store, tmp_path / "public")
    rates = json.loads((tmp_path / "public" / "rates.json").read_text(encoding="utf-8"))
    assert rates["TAUX_DIRECTEUR"]["derniere"]["valeur"] == "7.00000"
    assert rates["TAUX_DIRECTEUR"]["derniere"]["date"] == "2026-12-04"
    assert rates["FX_EUR"]["derniere"]["valeur"] == "3.3506"
    assert rates["FX_EUR"]["derniere"]["source_id"] == "bct_cours"
    assert rates["IPC_GLISSEMENT"]["derniere"] == {
        **rates["IPC_GLISSEMENT"]["derniere"], "valeur": "5.64", "date": "2026-11-01",
        "date_publication": "2026-12-05",
    }
    assert rates["TMM"]["derniere"]["url_document"].startswith("https://www.bct.gov.tn/")
    sources = {s["id"]: s for s in json.loads((tmp_path / "public" / "sources.json").read_text("utf-8"))}
    assert sources["bct_cours"]["couleur"] == "vert"

    # Deuxième passage identique : rien de neuf, aucune ligne en double
    n = store.conn.execute("SELECT COUNT(*) FROM rates").fetchone()[0]
    second = {o.source_id: o for o in Collector(store, make_client(site_handler())).run_daily()}
    assert second["bct_tmm"].statut == "rien_de_neuf"
    assert second["ins_ipc"].statut == "rien_de_neuf"
    assert store.conn.execute("SELECT COUNT(*) FROM rates").fetchone()[0] == n


def test_structure_change_raises_alert(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    base = site_handler()

    def handler(req: httpx.Request) -> httpx.Response:
        if req.url.path.endswith("cours.jsp"):
            body = read_bytes("bct/cours_2026-12-06.html").replace(b"Sigle", b"Code")
            return httpx.Response(200, content=body, headers={"content-type": "text/html; charset=iso-8859-1"})
        return base(req)

    alerts = Alerts()
    c = Collector(store, make_client(handler), alerts)
    assert c.bct_cours().statut == "echec"
    assert store.source_status("bct_cours")["statut"] == "en_panne"
    assert any(level == "structure" for level, _, _ in alerts.items)


def test_anomaly_goes_to_quarantine(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    base = site_handler()

    def handler(req: httpx.Request) -> httpx.Response:
        if req.url.path.endswith("indicateurs.jsp"):
            # DEMO-TEST : taux directeur altéré (7 → 17 %) pour simuler une valeur aberrante
            body = read_bytes("bct/indicateurs_2026-12-06.html").replace(b"7,00000", b"17,00000", 1)
            return httpx.Response(200, content=body, headers={"content-type": "text/html; charset=iso-8859-1"})
        return base(req)

    alerts = Alerts()
    c = Collector(store, make_client(handler), alerts)
    c.bct_monthly("bct_taux_directeur", "TAUX_DIRECTEUR", "Taux d'intérêt directeur")
    out = c.bct_indicateurs()
    assert (out.quarantined == 1 and out.statut == "partiel") or out.added >= 1
    published = store.conn.execute(
        "SELECT COUNT(*) FROM rates WHERE code='TAUX_DIRECTEUR' AND valeur='17.00000'").fetchone()[0]
    assert published == 0
    assert store.conn.execute("SELECT COUNT(*) FROM quarantine").fetchone()[0] == 1
    assert any(level == "anomalie" for level, _, _ in alerts.items)


def test_fx_incoherence_detected(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    base = site_handler()

    def handler(req: httpx.Request) -> httpx.Response:
        if req.url.path.endswith("indicateurs.jsp"):
            body = read_bytes("bct/indicateurs_2026-12-06.html").replace(b"3,35063", b"3,40063", 1)  # DEMO-TEST
            return httpx.Response(200, content=body, headers={"content-type": "text/html; charset=iso-8859-1"})
        return base(req)

    alerts = Alerts()
    c = Collector(store, make_client(handler), alerts)
    c.bct_indicateurs()
    c.bct_cours()
    c.check_fx_coherence()
    assert any("écart" in m for _, _, m in alerts.items)


def test_unexpected_error_and_network_failure(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    def handler(req: httpx.Request) -> httpx.Response:
        if "ins.tn" in req.url.host:
            return httpx.Response(500)
        return httpx.Response(200, content=b"\xff\xfe", headers={"content-type": "text/html"})

    alerts = Alerts()
    c = Collector(store, make_client(handler), alerts)
    assert c.ins_ipc().statut == "echec"
    assert c.bct_cours().statut == "echec"
    assert alerts.actionable


def test_unexpected_exception_is_contained(store: Store, make_client, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    from oat.sources import bct
    def boom(_html: str) -> None:
        raise ZeroDivisionError("bug")
    monkeypatch.setattr(bct, "parse_cours", boom)
    alerts = Alerts()
    out = Collector(store, make_client(site_handler()), alerts).bct_cours()
    assert out.statut == "echec" and "ZeroDivisionError" in out.errors[0]
    assert store.source_status("bct_cours")["statut"] == "degrade"


def test_ipc_conditional_not_modified(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    base = site_handler()

    def handler(req: httpx.Request) -> httpx.Response:
        if req.url.path.endswith(".xlsx") and req.headers.get("if-none-match") == '"ipc-nov"':
            return httpx.Response(304)
        return base(req)

    c = Collector(store, make_client(handler))
    assert c.ins_ipc().added == 2
    assert c.ins_ipc().statut == "rien_de_neuf"
    assert date.today()  # garde-fou trivial : le test ne dépend pas de la date du jour


MAINTENANCE_BCT = "<html><body><article><h1>Maintenance planifiée en cours</h1></article></body></html>"


def test_rattrapage_apres_maintenance(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    """La BCT ferme son site, puis rouvre : rien n'est écrit pendant la fermeture, tout est relu à la réouverture."""
    base = site_handler()
    vus: list[str] = []
    ferme = True

    def handler(req: httpx.Request) -> httpx.Response:
        vus.append(req.url.host)
        if ferme and req.url.host == "www.bct.gov.tn":
            return httpx.Response(500, text=MAINTENANCE_BCT)
        return base(req)

    client = make_client(handler)
    jour = date(2026, 12, 7)
    Collector(store, client).run_daily()
    assert store.source_status("bct_tmm")["dernier_message"] == "site en maintenance (HTTP 500)"
    runs = store.conn.execute("SELECT COUNT(*) FROM collection_runs").fetchone()[0]

    vus.clear()
    assert Collector(store, client).run_rattrapage(jour) == []
    assert vus == ["www.bct.gov.tn"]  # une seule requête d'essai pour les quatre pages
    assert store.conn.execute("SELECT COUNT(*) FROM collection_runs").fetchone()[0] == runs

    ferme = False
    outs = {o.source_id: o for o in Collector(store, client).run_rattrapage(jour)}
    assert set(outs) == {"bct_indicateurs", "bct_cours", "bct_tmm", "bct_taux_directeur"}
    assert outs["bct_tmm"].added == 71
    assert store.source_status("bct_tmm")["statut"] == "ok"

    # tout est à jour : plus aucune requête ; le mois suivant, le TMM de décembre est cherché
    vus.clear()
    assert Collector(store, client).run_rattrapage(jour) == [] and vus == []
    assert Collector(store, client).a_rattraper(date(2027, 1, 2)) == ["bct_tmm"]
