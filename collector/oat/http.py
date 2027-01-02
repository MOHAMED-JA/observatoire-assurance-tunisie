"""Client HTTP poli : user-agent identifiable, délai par hôte, nouvelles tentatives, requêtes conditionnelles."""

from __future__ import annotations

import hashlib
import ssl
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from urllib.parse import urlsplit

import httpx

from oat import config

# début du message quand la page d'erreur du site annonce une maintenance (lu aussi par la page « Taux » du site)
MAINTENANCE = "site en maintenance"


class FetchError(RuntimeError):
    """La source n'a pas pu être lue (réseau, blocage, code HTTP inattendu)."""

    def __init__(self, url: str, reason: str, *, blocked: bool = False) -> None:
        super().__init__(f"{url} : {reason}")
        self.url = url
        self.reason = reason
        self.blocked = blocked


@dataclass(frozen=True)
class FetchResult:
    url: str
    status: int
    content: bytes
    content_type: str
    fetched_at: datetime
    etag: str | None = None
    last_modified: str | None = None
    not_modified: bool = False

    @property
    def sha256(self) -> str:
        return hashlib.sha256(self.content).hexdigest()

    def text(self, encoding: str | None = None) -> str:
        if encoding is None:
            ct = self.content_type.lower()
            encoding = "iso-8859-1" if "8859-1" in ct else "utf-8"
        return self.content.decode(encoding, errors="replace")


@dataclass
class PoliteClient:
    """Un seul client par exécution. Une requête à la fois, au moins `min_delay` secondes entre deux
    requêtes vers le même hôte."""

    min_delay: float = config.MIN_DELAY_SECONDS
    max_retries: int = config.MAX_RETRIES
    timeout: float = config.TIMEOUT_SECONDS
    user_agent: str = config.USER_AGENT
    sleep: Callable[[float], None] = time.sleep
    clock: Callable[[], float] = time.monotonic
    transport: httpx.BaseTransport | None = None
    # certificat intermédiaire public (PEM) qu'un site officiel omet d'envoyer : ajouté aux autorités du système,
    # la chaîne reste vérifiée jusqu'à la racine (jamais de vérification désactivée)
    extra_ca: str | None = None
    _last_hit: dict[str, float] = field(default_factory=dict)
    _client: httpx.Client | None = None

    def _http(self) -> httpx.Client:
        if self._client is None:
            self._client = httpx.Client(
                headers={"User-Agent": self.user_agent, "Accept-Language": "fr,ar;q=0.8"},
                timeout=self.timeout,
                follow_redirects=True,
                transport=self.transport,
                verify=self._ssl_context() if self.extra_ca else True,
            )
        return self._client

    def _ssl_context(self) -> ssl.SSLContext:
        ctx = ssl.create_default_context()
        ctx.load_verify_locations(cadata=self.extra_ca)
        return ctx

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None

    def _wait_turn(self, host: str) -> None:
        last = self._last_hit.get(host)
        if last is not None:
            remaining = self.min_delay - (self.clock() - last)
            if remaining > 0:
                self.sleep(remaining)
        self._last_hit[host] = self.clock()

    def fetch(self, url: str, *, etag: str | None = None, last_modified: str | None = None,
              tries: int | None = None) -> FetchResult:
        tries = tries or self.max_retries
        host = urlsplit(url).netloc
        headers: dict[str, str] = {}
        if etag:
            headers["If-None-Match"] = etag
        if last_modified:
            headers["If-Modified-Since"] = last_modified

        last_error = "inconnue"
        blocked = False
        for attempt in range(1, tries + 1):
            self._wait_turn(host)
            try:
                resp = self._http().get(url, headers=headers)
            except httpx.HTTPError as exc:
                last_error = f"{type(exc).__name__}: {exc}"
                # Connexion coupée ou jamais établie (délai dépassé) : signe habituel d'un filtrage par pays.
                blocked = isinstance(exc, httpx.ConnectError | httpx.RemoteProtocolError | httpx.ConnectTimeout)
            else:
                if resp.status_code == 304:
                    return FetchResult(url, 304, b"", resp.headers.get("content-type", ""),
                                       datetime.now(UTC), etag, last_modified, not_modified=True)
                if resp.status_code == 200:
                    return FetchResult(
                        str(resp.url), 200, resp.content, resp.headers.get("content-type", ""),
                        datetime.now(UTC), resp.headers.get("etag"), resp.headers.get("last-modified"),
                    )
                last_error = f"HTTP {resp.status_code}"
                if resp.status_code >= 500 and b"maintenance" in resp.content[:20_000].lower():
                    last_error = f"{MAINTENANCE} ({last_error})"  # le site l'annonce lui-même
                blocked = resp.status_code in (401, 403, 451)
                if resp.status_code < 500 and resp.status_code != 429:
                    break  # inutile d'insister sur une erreur client
            if attempt < tries:
                self.sleep(self.min_delay * attempt)
        raise FetchError(url, last_error, blocked=blocked)
