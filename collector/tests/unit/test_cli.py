from datetime import date
from pathlib import Path

import pytest

from oat import cli, config


def test_cli_export_and_status(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr(config, "DB_PATH", tmp_path / "x.sqlite")
    monkeypatch.setattr(config, "PUBLIC_DIR", tmp_path / "public")
    monkeypatch.setattr(config, "TEXTES_DIR", tmp_path / "textes")
    import oat.db
    monkeypatch.setattr(oat.db.Store.__init__, "__defaults__", (tmp_path / "x.sqlite", tmp_path / "raw"))
    assert cli.main(["export"]) == 0
    assert cli.main(["status"]) == 0
    out = capsys.readouterr().out
    assert "bct_cours" in out and "rates.json" in out


class _Lundi(date):
    @classmethod
    def today(cls) -> date:
        return date(2026, 12, 28)


class _Mardi(date):
    @classmethod
    def today(cls) -> date:
        return date(2026, 12, 29)


# les textes réglementaires ne sont lus que le lundi : le résultat ne doit pas dépendre du jour où le test tourne
@pytest.mark.parametrize("jour", [_Lundi, _Mardi], ids=["lundi", "mardi"])
def test_cli_collect(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, make_client, jour) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr("oat.collect_periodic.date", jour)
    from tests.conftest import site_handler
    monkeypatch.setattr(config, "PUBLIC_DIR", tmp_path / "public")
    monkeypatch.setattr(config, "ALERTS_PATH", tmp_path / "alerts.md")
    monkeypatch.setattr(config, "TEXTES_DIR", tmp_path / "textes")
    monkeypatch.setattr(config, "ACTUALITES_DIR", tmp_path / "actualites")
    import oat.db
    monkeypatch.setattr(oat.db.Store.__init__, "__defaults__", (tmp_path / "x.sqlite", tmp_path / "raw"))
    monkeypatch.setattr(cli, "PoliteClient", lambda: make_client(site_handler()))
    assert cli.main(["collect", "daily"]) == 0
    assert (tmp_path / "public" / "rates.json").exists()
    alerts = (tmp_path / "alerts.md").read_text(encoding="utf-8")
    # anomalie réelle de la source (TOTAL 1 2025 publié ≠ somme des sociétés) : elle doit être signalée
    assert "TOTAL 1/2025" in alerts
    # seuls les PDF absents des fixtures (T2 2026) sont illisibles ; aucune structure inconnue
    assert "**structure**" not in alerts
    # Le faux site de test ne sert ni la Bourse ni le PDF du rapport annuel (annexe des agents).
    rest = alerts.replace("`bvmt` · lecture impossible", "").replace("`cga_agents` · lecture impossible", "")\
        .replace("`finances_lois` · lecture impossible", "")  # page quotidienne absente du faux serveur
    # Base neuve : les sources à relecture espacée sont lues dès ce passage, mais le faux site ne les sert pas.
    # (`sites_rapports` n'a encore aucun site à lire.)
    for sid in ("cna_algerie", "cga_societes"):
        assert f"`{sid}` · lecture impossible" in rest
        rest = rest.replace(f"`{sid}` · lecture impossible", "")
    # Le lundi, la collecte réglementaire tourne aussi ; ses pages ne sont pas dans le faux site.
    rest = "\n".join(line for line in rest.splitlines()
                     if "_reglementation`" not in line and "jibaya_codes" not in line)
    assert "lecture impossible" not in rest


def test_cli_rattrapage(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, make_client) -> None:  # type: ignore[no-untyped-def]
    from tests.conftest import site_handler
    monkeypatch.setattr(config, "PUBLIC_DIR", tmp_path / "public")
    monkeypatch.setattr(config, "TEXTES_DIR", tmp_path / "textes")
    monkeypatch.setenv("GITHUB_OUTPUT", str(tmp_path / "sortie"))
    import oat.db
    monkeypatch.setattr(oat.db.Store.__init__, "__defaults__", (tmp_path / "x.sqlite", tmp_path / "raw"))
    monkeypatch.setattr(cli, "PoliteClient", lambda: make_client(site_handler()))
    # base vide : le TMM manque, il est lu et exporté ; au second passage, rien de nouveau
    assert cli.main(["collect", "rattrapage"]) == 0
    assert (tmp_path / "public" / "rates.json").exists()
    assert cli.main(["collect", "rattrapage"]) == 0
    assert (tmp_path / "sortie").read_text(encoding="utf-8") == "nouveau=true\nnouveau=false\n"
