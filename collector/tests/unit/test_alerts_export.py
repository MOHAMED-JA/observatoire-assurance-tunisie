from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest

from oat.alerts import Alerts
from oat.db import Store
from oat.export import export_public, source_color


def test_alerts_render_and_write(tmp_path: Path) -> None:
    a = Alerts()
    p = tmp_path / "alerts.md"
    a.write(p)
    assert not p.exists()
    a.add("info", "bvmt", "bloquée")
    assert not a.actionable
    a.write(p)
    assert not p.exists()  # une simple information ne crée pas de ticket
    a.add("structure", "bct_cours", "titre changé")
    assert a.actionable
    a.write(p)
    assert "bct_cours" in p.read_text(encoding="utf-8")
    Alerts().write(p)  # plus rien à signaler → fichier retiré
    assert not p.exists()


def test_telegram_disabled_without_secrets(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("TELEGRAM_BOT_TOKEN", raising=False)
    a = Alerts()
    a.add("erreur", "x", "y")
    assert a.send_telegram() is False


def test_telegram_sent_with_secrets(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "DEMO-TEST")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "1")
    sent = {}

    def h(req: httpx.Request) -> httpx.Response:
        sent["url"] = str(req.url)
        return httpx.Response(200)
    a = Alerts()
    a.add("erreur", "bct_cours", "échec")
    assert a.send_telegram(httpx.Client(transport=httpx.MockTransport(h)))
    assert "sendMessage" in sent["url"]

    def boom(req: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("x", request=req)
    assert not a.send_telegram(httpx.Client(transport=httpx.MockTransport(boom)))


def test_source_color() -> None:
    now = datetime(2026, 12, 6, tzinfo=UTC)
    base = {"frequence": "quotidienne", "dernier_succes": "2026-12-06T05:00:00Z"}
    assert source_color({**base, "statut": "ok"}, now) == "vert"
    assert source_color({**base, "statut": "ok", "dernier_succes": "2026-11-20T05:00:00Z"}, now) == "orange"
    assert source_color({**base, "statut": "degrade"}, now) == "orange"
    assert source_color({**base, "statut": "bloquee"}, now) == "rouge"
    assert source_color({**base, "statut": "inconnu"}, now) == "gris"


def test_export_empty_store_gives_non_disponible(store: Store, tmp_path: Path) -> None:
    import json
    files = export_public(store, tmp_path / "public")
    rates = json.loads((tmp_path / "public" / "rates.json").read_text(encoding="utf-8"))
    assert len(files) == 19  # 14 fichiers de données + preuves, maroc, benchmark, millesimes + manifest.json
    lois = json.loads((tmp_path / "public" / "lois_finances.json").read_text(encoding="utf-8"))
    assert lois["lois"] == [] and lois["comparaison"] is None
    maroc = json.loads((tmp_path / "public" / "maroc.json").read_text(encoding="utf-8"))
    assert maroc["series"] == {} and maroc["concentration"] == {} and maroc["documents"] == []
    pubs = json.loads((tmp_path / "public" / "publications.json").read_text(encoding="utf-8"))
    assert pubs["etats_financiers"] == [] and pubs["indicateurs_trimestriels"] == []
    market = json.loads((tmp_path / "public" / "market.json").read_text(encoding="utf-8"))
    assert market["series"] == {} and market["concentration"]["annees"] == []
    activity = json.loads((tmp_path / "public" / "activity.json").read_text(encoding="utf-8"))
    assert activity["societes"] == {} and activity["documents"] == []
    assert rates["TMM"]["derniere"] is None and rates["TMM"]["serie"] == []
    assert rates["TMM"]["libelle_ar"]
