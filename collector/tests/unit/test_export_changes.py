"""Journal des changements : documents récents, du plus récent au plus ancien, et valeurs corrigées."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from oat.db import Store
from oat.export_changes import build_changes


def test_events_and_revisions(store: Store) -> None:
    # DEMO-TEST : société, documents et montants fictifs
    cid = store.ensure_company("ALPHA DEMO")
    for tri, pub in ((2, "2030-07-20"), (3, "2030-10-20")):
        store.record_cmf_document(url=f"https://demo.test/t{tri}.pdf", societe="ALPHA DEMO", company_id=cid,
                                  trimestre=tri, annee=2030, date_publication=pub, sha256=str(tri), statut="ok",
                                  message=None, nb_valeurs=1, parser_version=2)
    store.record_ef_interim(url="https://demo.test/s1.pdf", societe="ALPHA DEMO", company_id=cid, annee=2030,
                            periode="Etats financiers intermédiaires au 30/06", date_publication="2030-09-01")
    store.add_news(titre="Rapport sans date", source_id="cga_rapports", url="https://demo.test/r.pdf", date_=None,
                   categorie="publication")
    pe = store.ensure_indicator("primes_emises", "total")
    docs = (("https://demo.test/t2.pdf", "650", "2030-07-20"), ("https://demo.test/t3.pdf", "660", "2030-10-20"))
    for url, v, pub in docs:
        store.upsert_observation(indicator_id=pe, company_id=cid, periode="2030-T2-cumul", debut=date(2030, 1, 1),
                                 fin=date(2030, 6, 30), valeur=Decimal(v), source_id="cmf_indic_trim", url_document=url,
                                 hash_brut="x", raw_document_id=None, page=1, date_publication=pub, run_id=None)
    store.commit()
    data = build_changes(store)
    ev = data["evenements"]
    assert [e["type"] for e in ev] == ["indicateurs", "etats_semestre", "indicateurs"]   # le plus récent d'abord
    assert ev[0]["trimestre"] == 3 and ev[0]["lu"] is True
    # rapport sans date trouvé lors de la première collecte de sa source : pas une nouveauté
    assert all(e["type"] != "rapport" for e in ev)
    rev = data["revisions"]
    assert len(rev) == 1 and rev[0]["ancienne_valeur"] == "650" and rev[0]["nouvelle_valeur"] == "660"
    assert rev[0]["document"] == "https://demo.test/t3.pdf" and rev[0]["document_initial"] == "https://demo.test/t2.pdf"
