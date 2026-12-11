"""Preuves : empreintes SHA-256 des fichiers publiés et archivage horodaté des documents sources.

- `manifest()` : empreinte SHA-256 et taille de chaque fichier JSON public (manifest.json). Un lecteur peut
  vérifier qu'un fichier téléchargé est identique à celui publié (commande `sha256sum`).
- `archive_documents()` : dépôt des documents sources (PDF officiels) sur la Wayback Machine d'Internet Archive,
  service gratuit et sans compte. Une capture existante est reprise telle quelle ; sinon une capture est demandée
  (« Save Page Now »). Poli : peu de documents par exécution, au moins 15 s entre deux requêtes.
- `build_preuves()` : liste publique des documents sources avec leur empreinte au moment de la collecte et le
  lien vers leur capture horodatée.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
import time
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.parse import quote

import httpx

from oat import config
from oat.db import Store

log = logging.getLogger(__name__)

AVAILABLE_API = "https://archive.org/wayback/available?url="
SAVE_URL = "https://web.archive.org/save/"
SNAPSHOT_URL = "https://web.archive.org/web/{ts}/{url}"
DELAY_SECONDS = 15.0
RETRY_AFTER = timedelta(days=7)
MAX_TRIES = 5
_TS = re.compile(r"/web/(\d{14})")

# Tables qui citent un document source (adresse + empreinte au moment de la lecture), par ordre de priorité :
# les documents dont l'observatoire reprend des chiffres d'abord.
_DOC_QUERIES = [
    "SELECT url, NULL AS sha256 FROM secteur_rapports",
    "SELECT url, sha256 FROM maroc_documents",
    "SELECT url, sha256 FROM rapports_texte",
    "SELECT url, sha256 FROM ef_documents",
    "SELECT url, sha256 FROM ef_interim_documents",
    "SELECT url, sha256 FROM cmf_documents",
    "SELECT url, sha256 FROM reg_textes",
    "SELECT url, sha256 FROM raw_documents WHERE content_type LIKE '%pdf%' OR lower(url) LIKE '%.pdf'",
]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def manifest(paths: list[Path], generated_at: str) -> dict[str, object]:
    files = sorted(paths, key=lambda p: p.name)
    return {
        "genere_le": generated_at,
        "algorithme": "SHA-256",
        "verification": "sha256sum <fichier> doit afficher la même empreinte que ci-dessous.",
        "fichiers": [{"nom": p.name, "octets": p.stat().st_size, "sha256": sha256_file(p)} for p in files],
    }


def source_documents(store: Store) -> list[tuple[str, str | None]]:
    """Documents sources distincts (adresse http(s)), avec la dernière empreinte connue, par priorité."""
    seen: dict[str, str | None] = {}
    for q in _DOC_QUERIES:
        try:
            rows = store.conn.execute(q).fetchall()
        except Exception:  # table absente d'une base ancienne
            continue
        for r in rows:
            url = r["url"]
            if not url or not str(url).startswith(("http://", "https://")):
                continue
            if url not in seen or (seen[url] is None and r["sha256"]):
                seen[url] = r["sha256"]
    return list(seen.items())


def _timestamp(text: str) -> str | None:
    m = _TS.search(text)
    return m.group(1) if m else None


class Archiver:
    """Une requête à la fois vers Internet Archive, au moins `delay` secondes entre deux requêtes."""

    def __init__(self, *, transport: httpx.BaseTransport | None = None, delay: float = DELAY_SECONDS,
                 sleep: Callable[[float], None] = time.sleep, clock: Callable[[], float] = time.monotonic) -> None:
        self.delay, self.sleep, self.clock = delay, sleep, clock
        self._last: float | None = None
        self.http = httpx.Client(headers={"User-Agent": config.USER_AGENT}, timeout=120,
                                 follow_redirects=True, transport=transport)

    def close(self) -> None:
        self.http.close()

    def _get(self, url: str) -> httpx.Response:
        if self._last is not None:
            wait = self.delay - (self.clock() - self._last)
            if wait > 0:
                self.sleep(wait)
        try:
            return self.http.get(url)
        finally:
            self._last = self.clock()

    def existing(self, url: str) -> str | None:
        """Horodatage (AAAAMMJJhhmmss) de la capture la plus récente, ou None."""
        resp = self._get(AVAILABLE_API + quote(url, safe=""))
        if resp.status_code != 200:
            return None
        snap = (resp.json().get("archived_snapshots") or {}).get("closest") or {}
        if snap.get("available") and str(snap.get("status", "200")) == "200":
            return str(snap.get("timestamp")) or None
        return None

    def save(self, url: str) -> str:
        """Demande une capture ; renvoie son horodatage. Lève RuntimeError si la capture n'est pas confirmée."""
        resp = self._get(SAVE_URL + url)
        for candidate in (str(resp.url), resp.headers.get("content-location", ""), resp.headers.get("location", "")):
            ts = _timestamp(candidate)
            if ts:
                return ts
        raise RuntimeError(f"capture non confirmée (HTTP {resp.status_code})")


def archive_documents(store: Store, archiver: Archiver, *, max_docs: int = 10,
                      now: datetime | None = None) -> dict[str, int]:
    """Archive au plus `max_docs` documents pas encore archivés (les échecs sont retentés après 7 jours)."""
    now = now or datetime.now(UTC)
    known = {r["url"]: r for r in store.conn.execute("SELECT * FROM archives")}
    todo: list[str] = []
    for url, _sha in source_documents(store):
        row = known.get(url)
        if row is None or (row["statut"] == "echec" and row["essais"] < MAX_TRIES \
                and datetime.fromisoformat(row["tente_le"]) <= now - RETRY_AFTER):
            todo.append(url)
    counts = {"existant": 0, "archive": 0, "echec": 0, "restants": max(0, len(todo) - max_docs)}
    for url in todo[:max_docs]:
        statut, ts, msg = "echec", None, None
        try:
            ts = archiver.existing(url)
            if ts:
                statut = "existant"
            else:
                ts = archiver.save(url)
                statut = "archive"
        except (httpx.HTTPError, RuntimeError, ValueError) as exc:
            msg = f"{type(exc).__name__}: {exc}"[:300]
        counts[statut] += 1
        store.conn.execute(
            """INSERT INTO archives(url, statut, horodatage, archive_url, message, essais, tente_le)
               VALUES (?, ?, ?, ?, ?, 1, ?)
               ON CONFLICT(url) DO UPDATE SET statut=excluded.statut, horodatage=excluded.horodatage,
                 archive_url=excluded.archive_url, message=excluded.message, essais=archives.essais + 1,
                 tente_le=excluded.tente_le""",
            (url, statut, ts, SNAPSHOT_URL.format(ts=ts, url=url) if ts else None, msg, now.isoformat()),
        )
        store.conn.commit()
        log.info("Archivage %-8s %s", statut, url)
    return counts


def _iso(ts: str | None) -> str | None:
    if not ts or len(ts) != 14:
        return None
    return f"{ts[0:4]}-{ts[4:6]}-{ts[6:8]}T{ts[8:10]}:{ts[10:12]}:{ts[12:14]}Z"


def build_preuves(store: Store) -> dict[str, object]:
    arch = {r["url"]: r for r in store.conn.execute("SELECT * FROM archives")}
    docs = []
    for url, sha in source_documents(store):
        a = arch.get(url)
        if a is not None and a["statut"] in ("existant", "archive"):
            archive, archive_le = a["archive_url"], _iso(a["horodatage"])
        else:
            archive = archive_le = None
        docs.append({"url": url, "sha256": sha, "archive": archive, "archive_le": archive_le,
                     "statut": a["statut"] if a is not None else "en_attente"})
    return {
        "service": "Wayback Machine (Internet Archive)",
        "documents": docs,
        "resume": {s: sum(1 for d in docs if d["statut"] == s) for s in ("archive", "existant", "echec", "en_attente")},
    }


def write_manifest(target: Path, written: list[Path], generated_at: str) -> Path:
    p = target / "manifest.json"
    p.write_text(json.dumps(manifest(written, generated_at), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return p
