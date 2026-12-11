"""Preuves : empreintes des fichiers publiés, archivage Wayback simulé (DEMO-TEST, aucune requête réelle)."""

from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx

from oat.db import Store
from oat.export import export_public
from oat.preuves import Archiver, archive_documents, build_preuves, manifest, source_documents

DOC = "https://exemple.invalid/DEMO-TEST/rapport.pdf"
DOC2 = "https://exemple.invalid/DEMO-TEST/etats.pdf"


def _docs(store: Store) -> None:
    store.conn.execute("INSERT INTO rapports_texte(url, slug, source_id, titre, annee, sha256, nb_pages, lisible,"
                       " version, traite_le) VALUES (?, 'demo', 'ftusa_rapport', 'DEMO-TEST', 2024, 'abc', 1, 1, 1,"
                       " '2026-12-11')", (DOC,))
    store.conn.execute("INSERT INTO reg_textes(url, source_id, page_url, theme, langue, titre, sha256, lisible, motif,"
                       " date_collecte, date_verification) VALUES (?, 'cga_reglementation', 'https://exemple.invalid',"
                       " 'loi', 'fr', 'DEMO-TEST', 'def', 1, 'ok', '2026-12-11', '2026-12-11')", (DOC2,))
    store.conn.commit()


def _transport(existing: set[str], calls: list[str], fail: bool = False) -> httpx.MockTransport:
    def handler(req: httpx.Request) -> httpx.Response:
        u = str(req.url)
        calls.append(u)
        if u.startswith("https://archive.org/wayback/available"):
            hit = any(e in httpx.QueryParams(req.url.query).get("url", "") for e in existing)
            snap = {"closest": {"available": True, "status": "200", "timestamp": "20240102030405",
                                "url": "http://web.archive.org/web/20240102030405/x"}} if hit else {}
            return httpx.Response(200, json={"archived_snapshots": snap})
        if u.startswith("https://web.archive.org/save/"):
            if fail:
                return httpx.Response(520)
            return httpx.Response(200, headers={"content-location": "/web/20261211120000/" + u.split("/save/", 1)[1]})
        return httpx.Response(404)
    return httpx.MockTransport(handler)


def test_manifest_hashes_each_file(tmp_path: Path) -> None:
    a = tmp_path / "a.json"
    a.write_text('{"x": 1}\n', encoding="utf-8")
    m = manifest([a], "2026-12-11T00:00:00Z")
    assert m["fichiers"] == [{"nom": "a.json", "octets": 9, "sha256": hashlib.sha256(b'{"x": 1}\n').hexdigest()}]


def test_export_writes_manifest_matching_files(store: Store, tmp_path: Path) -> None:
    out = tmp_path / "pub"
    written = export_public(store, out)
    assert written[-1].name == "manifest.json"
    m = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
    names = {f["nom"] for f in m["fichiers"]}
    assert "preuves.json" in names and "manifest.json" not in names
    for f in m["fichiers"]:
        assert hashlib.sha256((out / f["nom"]).read_bytes()).hexdigest() == f["sha256"]


def test_archive_reuses_existing_capture_then_saves_others(store: Store) -> None:
    _docs(store)
    assert [u for u, _ in source_documents(store)] == [DOC, DOC2]
    calls: list[str] = []
    slept: list[float] = []
    arch = Archiver(transport=_transport({"rapport.pdf"}, calls), sleep=slept.append, clock=lambda: 0.0)
    counts = archive_documents(store, arch, max_docs=10)
    assert counts == {"existant": 1, "archive": 1, "echec": 0, "restants": 0}
    assert slept and all(s == 15.0 for s in slept)  # au moins 15 s entre deux requêtes
    p = build_preuves(store)
    docs = {d["url"]: d for d in p["documents"]}  # type: ignore[index]
    assert docs[DOC]["archive_le"] == "2024-01-02T03:04:05Z" and docs[DOC]["sha256"] == "abc"
    assert docs[DOC2]["archive"] == f"https://web.archive.org/web/20261211120000/{DOC2}"
    # rien de neuf : aucune requête
    calls.clear()
    assert archive_documents(store, arch)["archive"] == 0 and calls == []


def test_failures_are_retried_after_a_week_only(store: Store) -> None:
    _docs(store)
    calls: list[str] = []
    arch = Archiver(transport=_transport(set(), calls, fail=True), sleep=lambda s: None)
    t0 = datetime(2026, 12, 11, tzinfo=UTC)
    first = archive_documents(store, arch, max_docs=1, now=t0)
    assert first == {"existant": 0, "archive": 0, "echec": 1, "restants": 1}
    assert build_preuves(store)["resume"] == {"archive": 0, "existant": 0, "echec": 1, "en_attente": 1}
    archive_documents(store, arch, now=t0 + timedelta(days=1))   # DOC2 tenté, DOC pas encore
    calls.clear()
    archive_documents(store, arch, now=t0 + timedelta(days=2))
    assert calls == []
    archive_documents(store, arch, now=t0 + timedelta(days=8))
    assert any("rapport.pdf" in c for c in calls)
    assert store.conn.execute("SELECT essais FROM archives WHERE url=?", (DOC,)).fetchone()[0] == 2
