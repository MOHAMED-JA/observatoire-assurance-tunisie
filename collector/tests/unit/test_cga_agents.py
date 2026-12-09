"""Annexe « Distribution géographique des agents d'assurance » du rapport annuel du CGA.

La fixture est la vraie page 42 du rapport 2022 (caractères et positions relevés par pdfplumber le 07/12/2026,
https://www.cga.gov.tn/fileadmin/contenus/pdf/RAP_CGA_FR_ANG_2022.pdf). Seule la cellule modifiée dans
`test_inconsistent_cell_is_reported` est fabriquée (DEMO-TEST)."""

from __future__ import annotations

import copy
import gzip
import json
from pathlib import Path
from typing import Any

import httpx
import pytest

from oat import cli
from oat.alerts import Alerts
from oat.carte import build_map
from oat.collect_periodic import PeriodicCollector
from oat.db import Store
from oat.export_agents import build_agents
from oat.gouvernorats import GOUVERNORATS, gouvernorat_code
from oat.sources import StructureChanged, cga_agents
from tests.conftest import FIX

DRIVE = "https://drive.google.com/file/d/1p9lNuly9JRxA9sxxRVWWKWTK29LcbLMY/view?usp=sharing"
PDF_2022 = "https://www.cga.gov.tn/fileadmin/contenus/pdf/RAP_CGA_FR_ANG_2022.pdf"


def page_chars() -> list[dict[str, Any]]:
    with gzip.open(FIX / "cga" / "agents_2022_p42.json.gz", "rt", encoding="utf-8") as f:
        chars: list[dict[str, Any]] = json.load(f)["chars"]
    return chars


class FakePage:
    def __init__(self, chars: list[dict[str, Any]]) -> None:
        self.chars = chars


class FakePdf:
    def __init__(self, pages: list[FakePage]) -> None:
        self.pages = pages

    def __enter__(self) -> FakePdf:
        return self

    def __exit__(self, *_: object) -> None:
        return None


@pytest.fixture
def fake_pdf(monkeypatch: pytest.MonkeyPatch) -> None:
    """Le « PDF » téléchargé : une page sans tableau, puis la vraie page 42."""
    other = [c for c in page_chars() if c["upright"]]
    monkeypatch.setattr(cga_agents.pdfplumber, "open",
                        lambda _b: FakePdf([FakePage(other), FakePage(page_chars())]))


def test_parse_real_page() -> None:
    t = cga_agents.parse_page(page_chars(), 42)
    assert t is not None and t.issues == []
    assert t.total == 1100 and len(t.societes) == 15
    names = [n for n, _ in t.societes]
    assert names[:3] == ["STAR", "COMAR", "AMI"] and "LLOYD TUNISIEN" in names and "BH ASSURANCE" in names
    star = dict(t.societes)["STAR"]
    assert star["TN-11"] == 36 and star["TN-61"] == 14 and sum(star.values()) == 168 == t.total_societe["STAR"]
    assert t.total_gouvernorat["TN-11"] == 314 and t.total_gouvernorat["TN-34"] == 5
    assert set(t.total_gouvernorat) == set(GOUVERNORATS)


def test_inconsistent_cell_is_reported() -> None:
    chars = copy.deepcopy(page_chars())
    # DEMO-TEST : le « 36 » de STAR à Tunis devient « 38 ».
    six = next(c for c in chars if c["text"] == "6" and abs(c["x0"] - 227.0) < 2.5 and 220 < c["y0"] < 232)
    six["text"] = "8"
    t = cga_agents.parse_page(chars, 42)
    assert t is not None
    assert any("STAR" in i for i in t.issues) and any("TN-11" in i for i in t.issues)


def test_page_without_table() -> None:
    assert cga_agents.parse_page([c for c in page_chars() if c["upright"]], 1) is None


def test_missing_governorate_column() -> None:
    chars = [c for c in page_chars() if not (c["upright"] and c["matrix"][0] < 0 and 160 < c["top"] < 175)]
    with pytest.raises(StructureChanged):
        cga_agents.parse_page(chars, 42)


def test_find_table(fake_pdf: None) -> None:
    assert cga_agents.find_table(b"%PDF").page == 2


def test_find_table_absent(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(cga_agents.pdfplumber, "open", lambda _b: FakePdf([FakePage([])]))
    with pytest.raises(StructureChanged):
        cga_agents.find_table(b"%PDF")


def test_download_url_and_pdf_check() -> None:
    assert cga_agents.download_url(PDF_2022) == PDF_2022
    assert cga_agents.download_url(DRIVE) == (
        "https://drive.usercontent.google.com/download?id=1p9lNuly9JRxA9sxxRVWWKWTK29LcbLMY&export=download&confirm=t")
    assert cga_agents.download_url("https://www.cga.gov.tn/index.php?id=96") is None
    cga_agents.check_pdf(b"%PDF-1.7", DRIVE)
    with pytest.raises(StructureChanged):
        cga_agents.check_pdf(b"<html>", DRIVE)


def test_governorate_aliases() -> None:
    assert gouvernorat_code("B.AROUS") == "TN-13" and gouvernorat_code("MEDNINE") == "TN-82"
    assert gouvernorat_code("KEBELLI") == "TN-73" and gouvernorat_code("Béja") == "TN-31"
    assert gouvernorat_code("GRAND TUNIS") is None


def _seed(store: Store) -> None:
    for nom in ("STAR", "COMAR", "BNA Assurances", "AL BARAKA ASSURANCES", "ASSURANCES AT-TAKAFULIA"):
        store.ensure_company(nom)
    store.add_news(titre="CGA – Rapport annuel du secteur des assurances 2024", source_id="cga_rapports", url=DRIVE,
                   date_=None, categorie="publication")
    store.add_news(titre="CGA – Rapport annuel du secteur des assurances 2022", source_id="cga_rapports",
                   url=PDF_2022, date_=None, categorie="publication")


def test_collect_latest_report_from_drive(store: Store, make_client, fake_pdf: None) -> None:  # type: ignore[no-untyped-def]
    _seed(store)
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(200, content=b"%PDF-1.7 (contenu remplace par la fixture)")

    alerts = Alerts()
    out = PeriodicCollector(store, make_client(handler), alerts).cga_agents()
    assert out.statut == "succes" and out.added == 15 * 24
    assert seen == [cga_agents.download_url(DRIVE)]  # le plus récent seulement
    data = build_agents(store)
    assert data["annee"] == 2024 and data["url_document"] == DRIVE and data["page"] == 2
    assert data["total"] == 1100 and data["rapports_non_lus"] == []
    ids = {s["nom_publie"]: s["company_id"] for s in data["societes"]}
    assert ids["AMI"] is not None and ids["EL AMANA TAKAFUL"] is not None and ids["ATTAKAFULIA"] is not None
    assert ids["GAT"] is None  # société absente du référentiel du test : signalée, pas devinée
    assert any("GAT" in msg for _, _, msg in alerts.items)
    # Rien de plus récent : aucun téléchargement.
    seen.clear()
    assert PeriodicCollector(store, make_client(handler), Alerts()).cga_agents().added == 0 and seen == []


def test_collect_refuses_non_pdf(store: Store, make_client) -> None:  # type: ignore[no-untyped-def]
    _seed(store)
    out = PeriodicCollector(store, make_client(lambda r: httpx.Response(200, content=b"<html>")), Alerts()).cga_agents()
    assert out.statut == "echec"
    assert build_agents(store)["annee"] is None


def test_inconsistent_table_goes_to_quarantine(store: Store, make_client, monkeypatch: pytest.MonkeyPatch) -> None:  # type: ignore[no-untyped-def]
    chars = page_chars()
    six = next(c for c in chars if c["text"] == "6" and abs(c["x0"] - 227.0) < 2.5 and 220 < c["y0"] < 232)
    six["text"] = "8"  # DEMO-TEST
    monkeypatch.setattr(cga_agents.pdfplumber, "open", lambda _b: FakePdf([FakePage(chars)]))
    _seed(store)
    alerts = Alerts()
    out = PeriodicCollector(store, make_client(lambda r: httpx.Response(200, content=b"%PDF")), alerts).cga_agents()
    assert out.quarantined == 1 and store.agents_years() == set()
    assert any(level == "anomalie" for level, _, _ in alerts.items)


def test_local_pdf_and_replacement(store: Store, make_client, fake_pdf: None) -> None:  # type: ignore[no-untyped-def]
    _seed(store)
    pc = PeriodicCollector(store, make_client(lambda r: httpx.Response(500)), Alerts())
    assert pc.cga_agents((b"%PDF", 2022, PDF_2022)).added == 360
    assert pc.cga_agents((b"%PDF", 2022, PDF_2022)).added == 0  # même tableau : rien de neuf
    assert build_agents(store)["rapports_non_lus"] == [{"annee": 2024, "url": DRIVE}]


def test_cli_agents_requires_year_and_url(tmp_path: Path) -> None:
    with pytest.raises(SystemExit):
        cli.main(["agents", "--pdf", str(tmp_path / "x.pdf")])


def test_map_shapes() -> None:
    m = build_map()
    assert sorted(s["code"] for s in m["pays"]["shapes"]) == sorted(GOUVERNORATS)
    assert sorted(s["code"] for s in m["grand_tunis"]["shapes"]) == ["TN-11", "TN-12", "TN-13", "TN-14"]
    assert all(s["d"].startswith("M") for s in m["pays"]["shapes"])
    assert 2 < m["pays"]["height"] / m["pays"]["width"] < 2.4  # la Tunisie est environ deux fois plus haute que large


def test_cli_carte(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    import oat.carte
    out = tmp_path / "map.json"
    monkeypatch.setattr(oat.carte, "OUT_FILE", out)
    monkeypatch.setattr(oat.carte.write_map, "__defaults__", (out,))
    assert cli.main(["carte"]) == 0
    assert json.loads(out.read_text())["pays"]["shapes"]


def test_missing_year_between_two_read_years(store: Store, make_client, fake_pdf: None) -> None:  # type: ignore[no-untyped-def]
    # adresse réelle du rapport 2023 publiée par le CGA ; le tableau lu est celui de la fixture (DEMO-TEST)
    drive_2023 = "https://drive.google.com/file/d/1jcF5JJ219VNz1iGbqfjBIgx2VP6-CY9S/view?usp=sharing"
    _seed(store)
    store.add_news(titre="CGA – Rapport annuel du secteur des assurances 2023", source_id="cga_rapports",
                   url=drive_2023, date_=None, categorie="publication")
    store.add_news(titre="CGA – Rapport annuel du secteur des assurances 2020", source_id="cga_rapports",
                   url="https://www.cga.gov.tn/fileadmin/contenus/pdf/DEMO_2020.pdf", date_=None,
                   categorie="publication")
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(200, content=b"%PDF-1.7")

    pc = PeriodicCollector(store, make_client(handler), Alerts())
    assert pc.cga_agents((b"%PDF", 2022, PDF_2022)).added == 360
    assert pc.cga_agents().added == 360 and seen == [cga_agents.download_url(DRIVE)]          # le plus récent
    assert pc.cga_agents().added == 360 and seen[-1] == cga_agents.download_url(drive_2023)   # puis le trou
    seen.clear()
    assert pc.cga_agents().added == 0 and seen == []      # 2020 est plus ancien que le premier exercice lu
    assert store.agents_years() == {2022, 2023, 2024}
    data = build_agents(store)
    assert [e["annee"] for e in data["exercices"]] == [2024, 2023, 2022]
    assert data["exercices"][1]["url_document"] == drive_2023 and data["exercices"][0]["annee"] == data["annee"]
    assert sum(g["total"] for g in data["exercices"][2]["gouvernorats"]) == data["exercices"][2]["total"]


def test_company_name_printed_in_two_blocks() -> None:
    # rapport 2023, page 42 : « ASSURANCES » et « BIAT » sont deux blocs séparés sur la ligne de la société
    from oat.sources.cga_agents import Token, _name_first
    nums = [Token(str(i), 10.0 * i + 100) for i in range(27)]
    row = _name_first([Token("ASSURANCES", 10), Token("BIAT", 40), *nums])
    assert row is not None and row[0].text == "ASSURANCES BIAT" and row[1:] == nums
    assert _name_first([Token("STAR", 10), *nums]) == [Token("STAR", 10), *nums]
    assert _name_first(nums) is None                                   # pas de nom
    assert _name_first([Token("DISTRIBUTION", 1), Token("DES", 2)]) is None


def test_population_reference_for_density() -> None:
    from oat.export_agents import population
    pop = population()
    assert pop is not None and pop["valeurs"]["TN-11"] == 1_075_306 and pop["valeurs"]["TN-61"] == 1_047_468
    assert sum(pop["valeurs"].values()) == 11_972_169 and pop["url"].startswith("https://www.ins.tn/")
