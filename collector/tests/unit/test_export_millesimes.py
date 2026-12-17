"""Données telles que publiées à une date : chaque version d'une valeur, avec sa date de publication et son document."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from oat.db import Store
from oat.export_millesimes import build_millesimes


def test_versions_in_publication_order(store: Store) -> None:
    # DEMO-TEST : société, documents et montants fictifs
    cid = store.ensure_company("ALPHA DEMO")
    pe = store.ensure_indicator("primes_emises", "total")
    cs = store.ensure_indicator("charges_sinistres", "total")
    autre = store.ensure_indicator("primes_emises", "vie")    # pas un total : non exporté

    def obs(ind: int, periode: str, v: str, url: str, pub: str | None) -> None:
        store.upsert_observation(indicator_id=ind, company_id=cid, periode=periode, debut=date(2030, 1, 1),
                                 fin=date(2030, 12, 31), valeur=Decimal(v), source_id="cmf_indic_trim",
                                 url_document=url, hash_brut=url, raw_document_id=None, page=2,
                                 date_publication=pub, run_id=None)

    # Le trimestre 2030-T1 est publié, repris sans changement, puis corrigé l'année suivante.
    obs(pe, "2030-T1", "100", "https://demo.test/t1-2030.pdf", "2030-04-20")
    obs(pe, "2030-T1", "100", "https://demo.test/t2-2030.pdf", "2030-07-20")
    obs(pe, "2030-T1", "104", "https://demo.test/t1-2031.pdf", "2031-04-20")
    obs(pe, "2030-T2-cumul", "250", "https://demo.test/t2-2030.pdf", "2030-07-20")   # cumul : non exporté
    obs(cs, "2030", "70", "https://demo.test/t4-2030.pdf", None)                       # sans date de publication
    obs(autre, "2030", "5", "https://demo.test/t4-2030.pdf", "2031-01-20")
    store.commit()

    m = build_millesimes(store)
    assert [i["code"] for i in m["indicateurs"]][:1] == ["primes_emises.total"]
    docs = m["documents"]
    t1 = m["series"][f"primes_emises.total|{cid}|2030-T1"]
    # Deux versions seulement : la reprise à l'identique ne compte pas comme une nouvelle version.
    assert [(v[0], v[1]) for v in t1] == [("2030-04-20", "100"), ("2031-04-20", "104")]
    assert docs[t1[0][2]] == "https://demo.test/t1-2030.pdf" and t1[0][3] == 2
    assert docs[t1[1][2]] == "https://demo.test/t1-2031.pdf"
    assert not any("cumul" in k for k in m["series"])
    assert not any(k.startswith("primes_emises.vie") for k in m["series"])
    # Sans date officielle, la version prend le jour de sa collecte.
    (v_cs,) = m["series"][f"charges_sinistres.total|{cid}|2030"]
    assert len(v_cs[0]) == 10 and v_cs[1] == "70"
    assert m["nb_revisions"] == 1
    assert m["depuis"] == min(v_cs[0], "2030-04-20") and m["jusqu_a"] == max(v_cs[0], "2031-04-20")


def test_empty_store(store: Store) -> None:
    m = build_millesimes(store)
    assert m["series"] == {} and m["depuis"] is None and m["nb_revisions"] == 0
