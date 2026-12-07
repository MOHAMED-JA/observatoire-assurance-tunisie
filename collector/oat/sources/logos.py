"""Logos des sociétés, pris sur leur site officiel.

Le site officiel n'est jamais deviné : il est lu sur la page « Sociétés d'assurance et de réassurance » de la
CGA (`id=148`, colonne « Site web »). Sur ce site, le logo est l'image marquée « logo » dans l'en-tête, de
préférence celle du lien vers l'accueil. Ce qui n'y ressemble pas (badges des magasins d'applications, version
blanche pour fond sombre, prix et labels) est écarté. Sans logo vérifiable, le site affiche un monogramme, qui
ne se fait pas passer pour un logo.
"""

from __future__ import annotations

import html as htmllib
import re
from dataclasses import dataclass
from urllib.parse import parse_qs, urljoin, urlsplit

from bs4 import BeautifulSoup, Tag

from oat.referentiel import company_key

CGA_SOCIETES_URL = "https://www.cga.gov.tn/index.php?id=148&L=0"

# Images marquées « logo » qui ne sont pas celui de la société.
_NOT_THE_LOGO = re.compile(
    r"app[-_ ]?store|play[-_ ]?store|google[-_ ]?play|appgallery|footer|white|blanc|[-_]nb\b|escda|award|"
    r"label|partenaire|partner|wininti|net-taamin|book|icon[-_]?(?:fb|facebook|linkedin|instagram)",
    re.I,
)
_IMAGE_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/webp": "webp"}


@dataclass(frozen=True)
class CgaCompanySite:
    nom: str
    site: str | None  # URL https://… ou None si la CGA n'en indique pas


def _cell_text(td: Tag) -> str:
    return " ".join(td.get_text(" ").split())


def parse_cga_sites(page: str) -> list[CgaCompanySite]:
    """Lignes du tableau de la CGA dont la dernière colonne est « Site web »."""
    soup = BeautifulSoup(page, "html.parser")
    out: list[CgaCompanySite] = []
    for table in soup.find_all("table"):
        header = [_cell_text(c) for c in table.find_all(["th", "td"], limit=8)]
        if not any(h.lower() == "site web" for h in header):
            continue
        for tr in table.find_all("tr"):
            cells = tr.find_all(["td", "th"])
            if len(cells) < 6:
                continue
            nom, site = _cell_text(cells[0]), _cell_text(cells[-1])
            if nom.lower() in {"sociétés", "societes"} or site.lower() == "site web":
                continue
            host = site.strip().strip("/").lower()
            ok = re.fullmatch(r"(?:https?://)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)", host)
            out.append(CgaCompanySite(nom, f"https://{ok.group(1)}/" if ok else None))
    return out


def match_cga_name(nom: str, keys: dict[str, int]) -> int | None:
    """Rattache un nom long de la CGA (« Société tunisienne d'assurances et de réassurances STAR ») à une
    société connue : clé dont les mots se suivent dans le nom, la plus longue l'emportant (« GAT VIE » avant
    « GAT »), un nom « Vie » ne désignant qu'une société « Vie ». À défaut, une seule clé peut correspondre
    en tolérant une fin de mot (« LLOYD TUNISIEN » pour « … tunisienne … LLOYD »), son premier mot devant
    figurer tel quel."""
    words = company_key(nom).split()
    best: tuple[int, int] | None = None
    # Une société « Vie » est une entité distincte : « GAT Vie » ne doit jamais tomber sur « GAT ».
    vie = "VIE" in words
    keys = {k: v for k, v in keys.items() if vie == ("VIE" in k.split())}
    for key, cid in keys.items():
        kw = key.split()
        n = len(kw)
        if any(words[i:i + n] == kw for i in range(len(words) - n + 1)) and (best is None or n > best[0]):
            best = (n, cid)
    if best:
        return best[1]
    loose = {cid for key, cid in keys.items()
             if (kw := key.split())[0] in words and all(any(w.startswith(k) for w in words) for k in kw[1:])}
    return loose.pop() if len(loose) == 1 else None


def _src(img: Tag, base: str) -> str | None:
    raw = img.get("data-src") or img.get("src")
    if not isinstance(raw, str) or raw.startswith("data:"):
        return None
    url = urljoin(base, htmllib.unescape(raw))
    parts = urlsplit(url)
    if parts.path.endswith("/_next/image"):  # Next.js : on prend le fichier d'origine, pas la vignette
        inner = parse_qs(parts.query).get("url", [None])[0]
        if inner:
            url = urljoin(base, inner)
    return url


def logo_candidates(page: str, base: str) -> list[str]:
    """Images du site qui se présentent comme son logo, dans l'ordre de préférence."""
    soup = BeautifulSoup(page, "html.parser")
    home = {"/", "", urlsplit(base).path}
    ranked: list[tuple[int, int, str]] = []
    for pos, img in enumerate(soup.find_all("img")):
        url = _src(img, base)
        if not url:
            continue
        attrs = " ".join(str(v) for k, v in img.attrs.items() if k in {"src", "data-src", "alt", "class", "id"})
        parent = img.find_parent("a")
        href = parent.get("href") if parent else None
        to_home = isinstance(href, str) and (urlsplit(urljoin(base, href)).path.rstrip("/") in
                                             {h.rstrip("/") for h in home} or href in {"/fr", "/ar", "/en"})
        if isinstance(href, str) and urlsplit(urljoin(base, href)).netloc not in {"", urlsplit(base).netloc}:
            continue  # lien vers un autre site (espace client, partenaire) : pas le logo de la société
        named = bool(re.search(r"logo", attrs, re.I))
        if not (named or (to_home and pos < 5)) or _NOT_THE_LOGO.search(url) or _NOT_THE_LOGO.search(attrs):
            continue
        score = (2 if named else 0) + (2 if to_home else 0) + (1 if img.find_parent("header") else 0)
        ranked.append((-score, pos, url))
    seen: list[str] = []
    for _, _, url in sorted(ranked):
        if url not in seen:
            seen.append(url)
    return seen


def image_ext(content_type: str, content: bytes) -> str | None:
    """Extension d'une vraie image (type déclaré ET signature du fichier), sinon None."""
    ctype = content_type.split(";")[0].strip().lower()
    head = content[:256].lstrip()
    if content.startswith(b"\x89PNG"):
        sniff = "png"
    elif content.startswith(b"\xff\xd8"):
        sniff = "jpg"
    elif content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        sniff = "webp"
    elif head.startswith((b"<svg", b"<?xml")) and b"<svg" in content[:2048]:
        sniff = "svg"
    else:
        return None
    declared = _IMAGE_TYPES.get(ctype)
    return sniff if declared in (sniff, None) and 200 <= len(content) <= 800_000 else None
