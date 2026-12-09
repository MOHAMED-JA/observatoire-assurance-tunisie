"""Export de la veille des publications du CMF : chaque document listé, chiffres lus dans ce document seulement."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from oat.db import Store
from oat.export_publications import build_publications
from oat.referentiel import ef_indicator_def

# DEMO-TEST : sociétés, documents et montants fictifs, uniquement pour vérifier l'export
EF_OK = "https://demo.test/alpha_ef_2025.pdf"
EF_KO = "https://demo.test/alpha_ef_2024_scanne.pdf"
T1 = "https://demo.test/alpha_indic_t1_2026.pdf"
T2 = "https://demo.test/alpha_indic_t2_2026.pdf"
T3 = "https://demo.test/alpha_indic_t3_2026.pdf"


def _obs(store: Store, ind: int, cid: int, periode: str, valeur: str, url: str, pub: str, src: str) -> None:
    store.upsert_observation(indicator_id=ind, company_id=cid, periode=periode, debut=date(2026, 1, 1),
                             fin=date(2026, 12, 31), valeur=Decimal(valeur), source_id=src, url_document=url,
                             hash_brut="x", raw_document_id=None, page=1, date_publication=pub, run_id=None)


def test_documents_listed_with_their_own_figures(store: Store) -> None:
    cid = store.ensure_company("ALPHA DEMO")
    ca = store.ensure_indicator_def(ef_indicator_def("CA"))
    rn = store.ensure_indicator_def(ef_indicator_def("RN"))
    _obs(store, ca, cid, "2025", "1000", EF_OK, "2026-05-01", "cmf_etats")
    _obs(store, rn, cid, "2025", "80", EF_OK, "2026-05-01", "cmf_etats")
    store.record_ef_document(url=EF_OK, societe="ALPHA DEMO", company_id=cid, annee=2025, date_publication="2026-05-01",
                             sha256="a", statut="ok", message=None, nb_valeurs=2, parser_version=3)
    store.record_ef_document(url=EF_KO, societe="ALPHA DEMO", company_id=cid, annee=2024, date_publication="2025-05-01",
                             sha256="b", statut="echec", message="scanné", nb_valeurs=0, parser_version=3)

    pe = store.ensure_indicator("primes_emises", "total")
    _obs(store, pe, cid, "2026-T1", "300", T1, "2026-04-20", "cmf_indic_trim")
    _obs(store, pe, cid, "2026-T2-cumul", "650", T2, "2026-07-20", "cmf_indic_trim")
    # le document du T3 rappelle le cumul du T2 révisé : la valeur courante passe au T3, le T2 garde sa lecture
    _obs(store, pe, cid, "2026-T2-cumul", "660", T3, "2026-10-20", "cmf_indic_trim")
    _obs(store, pe, cid, "2026-T3-cumul", "990", T3, "2026-10-20", "cmf_indic_trim")
    for tri, url, statut in ((1, T1, "ok"), (2, T2, "partiel"), (3, T3, "ok")):
        store.record_cmf_document(url=url, societe="ALPHA DEMO", company_id=cid, trimestre=tri, annee=2026,
                                  date_publication=f"2026-{3 * tri + 1:02d}-20", sha256=str(tri), statut=statut,
                                  message=None, nb_valeurs=1, parser_version=2)
    store.commit()

    data = build_publications(store)
    ef = {d["annee"]: d for d in data["etats_financiers"]}
    assert ef[2025]["statut"] == "lu" and ef[2025]["chiffres"] == {"primes_emises": "1000", "resultat_net": "80"}
    assert ef[2024]["statut"] == "non_lu" and ef[2024]["chiffres"] == {} and ef[2024]["url"] == EF_KO

    tr = {d["trimestre"]: d for d in data["indicateurs_trimestriels"]}
    assert [d["trimestre"] for d in data["indicateurs_trimestriels"]] == [3, 2, 1]     # plus récent d'abord
    assert tr[1]["periode_chiffres"] == "2026-T1" and tr[1]["chiffres"] == {"primes_emises": "300"}
    assert tr[2]["statut"] == "partiel" and tr[2]["chiffres"] == {"primes_emises": "650"}   # lu dans le T2
    assert tr[3]["chiffres"] == {"primes_emises": "990"}
    assert data["unites"] == {"etats_financiers": "TND", "indicateurs_trimestriels": "kTND"}
