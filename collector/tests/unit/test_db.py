import sqlite3
from datetime import date
from decimal import Decimal

import pytest

from oat.db import Store
from oat.http import FetchResult
from oat.models import RateObservation

H = "b" * 64


def mk(v: str, d: date = date(2026, 12, 4)) -> RateObservation:
    return RateObservation(code="TMM", date=d, valeur=Decimal(v), unite="%", source_id="bct_tmm",
                           url_document="https://www.bct.gov.tn/x", hash_brut=H)


def test_seeded(store: Store) -> None:
    assert store.conn.execute("SELECT COUNT(*) FROM sources").fetchone()[0] >= 6
    assert store.conn.execute("SELECT libelle_ar FROM indicators WHERE code='TMM'").fetchone()[0]


def test_upsert_unchanged_and_revision(store: Store) -> None:
    run = store.start_run("bct_tmm")
    assert store.upsert_rate(mk("6.99"), run) == "inserted"
    assert store.upsert_rate(mk("6.99"), run) == "unchanged"
    assert store.upsert_rate(mk("7.01"), run) == "revised"
    rows = store.conn.execute("SELECT valeur, est_courante, version, remplace_par FROM rates ORDER BY id").fetchall()
    assert [(r[0], r[1], r[2]) for r in rows] == [("6.99", 0, 1), ("7.01", 1, 2)]
    assert rows[0][3] is not None  # l'ancienne version pointe vers la nouvelle
    assert store.conn.execute("SELECT COUNT(*) FROM audit_log").fetchone()[0] >= 1
    store.finish_run(run, "succes", 2)


def test_delete_forbidden(store: Store) -> None:
    store.upsert_rate(mk("6.99"), None)
    with pytest.raises(sqlite3.IntegrityError, match="Suppression interdite"):
        store.conn.execute("DELETE FROM rates")


def test_previous_rate(store: Store) -> None:
    store.upsert_rate(mk("6.5", date(2026, 10, 31)), None)
    store.upsert_rate(mk("6.9", date(2026, 11, 30)), None)
    assert store.previous_rate("TMM", date(2026, 12, 1)) == Decimal("6.9")
    assert store.previous_rate("TMM", date(2026, 1, 1)) is None


def test_quarantine_dedup(store: Store) -> None:
    payload: dict[str, object] = {"code": "TMM", "valeur": "69"}
    assert store.add_quarantine("rates", payload, "hors_bornes", {}, "bct_tmm", None)
    assert not store.add_quarantine("rates", payload, "hors_bornes", {}, "bct_tmm", None)


def test_source_status_transitions(store: Store) -> None:
    store.mark_source("bct_tmm", ok=False, message="timeout")
    assert store.source_status("bct_tmm")["statut"] == "degrade"
    store.mark_source("bct_tmm", ok=False, message="timeout")
    store.mark_source("bct_tmm", ok=False, message="timeout")
    assert store.source_status("bct_tmm")["statut"] == "en_panne"
    store.mark_source("bct_tmm", ok=True, published="2026-11-30")
    st = store.source_status("bct_tmm")
    assert st["statut"] == "ok" and st["echecs_consecutifs"] == 0 and st["derniere_publication"] == "2026-11-30"
    store.mark_source("bvmt", ok=False, blocked=True, message="reset")
    assert store.source_status("bvmt")["statut"] == "bloquee"


def test_raw_storage_and_cache(store: Store) -> None:
    from datetime import UTC, datetime
    res = FetchResult("https://x.test/a", 200, b"contenu", "text/html", datetime.now(UTC), '"e"', "lm")
    rid = store.store_raw("bct_tmm", res, "2026-11-30")
    assert store.store_raw("bct_tmm", res) == rid  # même empreinte → pas de doublon
    path = store.conn.execute("SELECT chemin_stockage FROM raw_documents").fetchone()[0]
    assert path.endswith(".gz")
    store.put_cache(res)
    c = store.get_cache("https://x.test/a")
    assert c is not None and c.etag == '"e"' and c.sha256 == res.sha256
    assert store.get_cache("https://inconnu.test") is None


def test_large_raw_kept_as_hash_only(store: Store, monkeypatch: pytest.MonkeyPatch) -> None:
    from datetime import UTC, datetime

    from oat import config
    monkeypatch.setattr(config, "RAW_MAX_BYTES", 10)
    import os
    res = FetchResult("https://x.test/big", 200, os.urandom(5000), "application/pdf", datetime.now(UTC))
    store.store_raw("bct_tmm", res)
    assert store.conn.execute("SELECT chemin_stockage FROM raw_documents").fetchone()[0] is None


def test_migration_adds_interim_reading_columns(tmp_path) -> None:  # type: ignore[no-untyped-def]
    import sqlite3

    from oat.db import Store
    path = tmp_path / "old.sqlite"
    conn = sqlite3.connect(path)
    conn.executescript("""CREATE TABLE companies (id INTEGER PRIMARY KEY, nom TEXT);
        CREATE TABLE ef_interim_documents (url TEXT PRIMARY KEY, societe TEXT NOT NULL, company_id INTEGER,
          annee INTEGER, periode TEXT NOT NULL, date_publication TEXT, vu_le TEXT NOT NULL);""")
    conn.close()
    s = Store(path)
    s.init()
    cols = {r[1] for r in s.conn.execute("PRAGMA table_info(ef_interim_documents)")}
    assert {"statut", "sha256", "nb_valeurs", "parser_version", "traite_le", "message"} <= cols
    s.close()
