import pytest

from oat.alerts import Alerts
from oat.collect_periodic import PeriodicCollector
from oat.db import Store
from oat.sources import StructureChanged, ftusa
from tests.conftest import FIX, site_handler


def test_parse_reports_real_page() -> None:
    reports = ftusa.parse_reports((FIX / "ftusa" / "rapports_annuels_2026-12-06.html").read_text(encoding="utf-8"))
    years = [r.annee for r in reports]
    assert years[-1] == 2025 and 2024 in years and 2017 not in years   # 2017 absent de la page
    assert reports[-1].url == "https://www.ftusanet.org/wp-content/uploads/2026/12/Rapport-FTUSA-2025.pdf"
    assert all(r.url.startswith("https://www.ftusanet.org/") for r in reports)


def test_parse_reports_structure_changed() -> None:
    with pytest.raises(StructureChanged):
        ftusa.parse_reports('<a href="/formulaire.pdf"><img/></a>')


def test_ftusa_watch(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    alerts = Alerts()
    pc = PeriodicCollector(store, make_client(site_handler()), alerts)
    first = pc.ftusa()
    assert first.statut == "succes" and first.added == 19
    assert alerts.render().count("nouveau rapport") == 0          # historique : pas d'annonce
    # DEMO-TEST : on retire le rapport 2025 de la base pour simuler sa parution
    store.conn.execute("DELETE FROM news WHERE url LIKE '%Rapport-FTUSA-2025.pdf'")
    store.conn.execute("DELETE FROM http_cache")
    second = pc.ftusa()
    assert second.added == 1 and "nouveau rapport annuel FTUSA (2025)" in alerts.render()
