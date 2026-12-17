"""Liste des états financiers du CMF et fiches des sociétés de la Bourse de Tunis (pages réelles)."""

from decimal import Decimal
from pathlib import Path

import pytest

from oat.sources import StructureChanged, bourse_tunis, cmf_etats

FIX = Path(__file__).resolve().parents[1] / "fixtures"


def html(rel: str) -> str:
    return (FIX / rel).read_text("utf-8")


def test_cmf_listing_home() -> None:
    page = html("cmf/etats_financiers_p0_2026-12-07.html")
    docs = cmf_etats.parse_listing(page)
    assert len(docs) == 30 and cmf_etats.has_next_page(page)
    assert docs[0].societe == "FCPR AFRICAMEN" and docs[0].annee == 2025 and docs[0].annuel
    assert not docs[1].annuel                                    # états intermédiaires au 30/09
    options = cmf_etats.insurer_options(page)
    assert "Sté. TUNISIENNE D'ASSURANCES ET DE REASSURANCES - STAR -" in options
    # seule exception « GROUPE » : la raison sociale de GAT Assurances (comptes individuels)
    assert not any("SICAV" in o or ("GROUPE" in o and not o.startswith("GROUPE DES ASSURANCES DE TUNISIE"))
                   for o in options)


def test_cmf_listing_star_history() -> None:
    docs = cmf_etats.parse_listing(html("cmf/etats_financiers_star_2026-12-07.html"))
    annual = [d for d in docs if d.annuel]
    assert annual[0].annee == 2025 and annual[0].url.endswith("star_efd311225.pdf")
    assert {d.annee for d in annual} >= set(range(2012, 2026))


def test_cmf_filter_url_and_year_from_file() -> None:
    assert "field_societesape_value=STAR" in cmf_etats.filter_url("STAR", page=2) and "page=2" in \
        cmf_etats.filter_url("STAR", page=2)
    assert cmf_etats.year_from_file("https://x/star_efd311224.pdf") == 2024


def test_cmf_listing_without_filter() -> None:
    with pytest.raises(StructureChanged):
        cmf_etats.insurer_options("<html><body>maintenance</body></html>")


def test_match_option_by_acronym() -> None:
    companies = {"STAR": 5, "TUNIS RE": 3, "LLOYD VIE": 20}
    aliases: dict[int, set[str]] = {}
    assert cmf_etats.match_option("Sté. TUNISIENNE D'ASSURANCES ET DE REASSURANCES - STAR -", companies, aliases) == 5
    assert cmf_etats.match_option("Sté. TUNISIENNE DE REASSURANCE - TUNIS RE -", companies, aliases) == 3
    assert cmf_etats.match_option("Sté. LLOYD VIE", companies, aliases) == 20
    assert cmf_etats.match_option("SOCIETE TUNISIENNE DE BANQUE - STAR -", companies, aliases) is None


def test_bourse_issuer_pages() -> None:
    links, more = bourse_tunis.parse_issuers(html("bourse/emetteurs_p0_2026-12-07.html"))
    assert len(links) == 15 and more and links[0].url == "https://tunis-stockexchange.com/informations-aetech"
    last, more = bourse_tunis.parse_issuers(html("bourse/emetteurs_p4_2026-12-07.html"))
    assert not more and last[0].nom == "STAR"
    assert bourse_tunis.list_url(0).endswith("/emetteurs") and bourse_tunis.list_url(3).endswith("page=3")


def test_bourse_sheet_astree() -> None:
    s = bourse_tunis.parse_sheet(html("bourse/informations-astree_2026-12-07.html"), "u")
    assert s.assurance and (s.isin, s.mnemonique, s.marche, s.compartiment) == ("TN0003000452", "AST", "Principal", "A")
    assert s.chiffres[("resultat_net", 2025)] == Decimal("34769144")
    assert s.chiffres[("dividende_action", 2025)] == Decimal("3.000")
    assert s.ratios[("per", 2025)] == Decimal("7.9") and s.ratios[("rendement_dividende", 2025)] == Decimal("5.4")


def test_interim_plausibility() -> None:
    from decimal import Decimal as D

    from oat.collect_periodic import interim_plausibility
    annuel = {"CA": D(200), "TA": D(1000)}
    assert interim_plausibility({"CA": D(110), "TA": D(1050), "CS": D(70), "PA": D(100)}, annuel) == []
    assert interim_plausibility({}, {}) == []
    out = interim_plausibility({"CA": D(300), "TA": D(3000), "CS": D(4), "PA": D(100)}, annuel)
    assert len(out) == 3 and "primes du semestre" in out[0]
    assert interim_plausibility({"CA": D(30)}, annuel)                 # 15 % des primes de l'exercice
    assert interim_plausibility({"CA": D(30)}, {}) == []               # pas d'exercice de référence


def test_statement_doc_semestriel() -> None:
    from oat.sources.cmf_etats import StatementDoc
    s1 = StatementDoc("STAR", None, 2026, "Etats financiers intermédiaires au 30/06", "u")
    assert s1.semestriel and not s1.annuel
    assert not StatementDoc("STAR", None, 2025, "Etats financiers au 31/12", "u").semestriel
    assert not StatementDoc("STAR", None, 2025, "Etats financiers intermédiaires au 31/12", "u").semestriel
