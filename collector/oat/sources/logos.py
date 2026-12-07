"""Logos des sociétés, pris sur leur site officiel.

Le site officiel n'est jamais deviné : il est lu sur la page « Sociétés d'assurance et de réassurance » de la
CGA (`id=148`, colonne « Site web »). Sur ce site, le logo est l'image marquée « logo » dans l'en-tête, de
préférence celle du lien vers l'accueil. Ce qui n'y ressemble pas (badges des magasins d'applications, version
blanche pour fond sombre, prix et labels) est écarté.

À défaut (site inaccessible ou sans logo reconnu), le logo est pris dans le carrousel des membres de la FTUSA
(page d'accueil, `#owl-partners`), où chaque image porte le nom de la société (`alt`). Seuls l'image et le nom
sont repris en principe (le lien de « BNA Assurances » mène au site d'AMI) : le site officiel reste celui de la CGA.
Quand la CGA n'en donne aucun, le lien FTUSA est repris s'il est cohérent (`accept_ftusa_site` : domaine au nom de
la société, ou site CGA d'une société du même groupe). Sans logo vérifiable, le site affiche un monogramme.
"""

from __future__ import annotations

import html as htmllib
import io
import re
from dataclasses import dataclass
from urllib.parse import parse_qs, urljoin, urlsplit

from bs4 import BeautifulSoup, Tag

from oat.referentiel import company_key

CGA_SOCIETES_URL = "https://www.cga.gov.tn/index.php?id=148&L=0"
FTUSA_HOME_URL = "https://www.ftusanet.org/"

# Images marquées « logo » qui ne sont pas celui de la société.
_NOT_THE_LOGO = re.compile(
    r"app[-_ ]?store|play[-_ ]?store|google[-_ ]?play|appgallery|footer|white|blanc|[-_]nb\b|escda|award|"
    r"label|partenaire|partner|wininti|net-taamin|book|icon[-_]?(?:fb|facebook|linkedin|instagram)",
    re.I,
)
_IMAGE_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/webp": "webp",
                "image/gif": "gif"}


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
    elif content[:6] in (b"GIF87a", b"GIF89a"):
        sniff = "gif"
    elif content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        sniff = "webp"
    elif head.startswith((b"<svg", b"<?xml")) and b"<svg" in content[:2048]:
        sniff = "svg"
    else:
        return None
    declared = _IMAGE_TYPES.get(ctype)
    return sniff if declared in (sniff, None) and 200 <= len(content) <= MAX_DOWNLOAD else None


MAX_DOWNLOAD = 3_000_000   # au-delà, ce n'est plus un logo
_LIGHT = 200_000           # en dessous, l'image est gardée telle quelle
_BOX = (480, 240)          # taille maximale d'un logo réduit (deux fois la taille affichée)


def shrink(content: bytes, ext: str) -> tuple[bytes, str]:
    """Réduit un logo trop lourd (PNG, JPEG, WEBP) à 480 × 240 px au plus, sans le déformer. Le dessin ne
    change pas : seule la définition baisse. Les SVG et GIF sont gardés tels quels."""
    if len(content) <= _LIGHT or ext not in {"png", "jpg", "webp"}:
        return content, ext
    from PIL import Image

    with Image.open(io.BytesIO(content)) as im:
        im.thumbnail(_BOX)
        out = io.BytesIO()
        if im.mode in ("RGBA", "LA", "P"):
            im.save(out, "PNG", optimize=True)
            return out.getvalue(), "png"
        im.convert("RGB").save(out, "JPEG", quality=88, optimize=True)
        return out.getvalue(), "jpg"


@dataclass(frozen=True)
class FtusaLogo:
    nom: str
    image: str
    site: str | None = None   # lien de la vignette (vers le site de la société), à vérifier avant usage


def _join_letters(nom: str) -> str:
    """« G A T Assurances » → « GAT Assurances », « M A E » → « MAE »."""
    return re.sub(r"\b(?:[A-Za-z] )+[A-Za-z]\b", lambda m: m.group(0).replace(" ", ""), nom)


def parse_ftusa_partners(page: str) -> list[FtusaLogo]:
    """Logos du carrousel des membres de la FTUSA : nom (attribut alt) et adresse de l'image."""
    soup = BeautifulSoup(page, "html.parser")
    box = soup.find(id="owl-partners")
    if not isinstance(box, Tag):
        return []
    out: list[FtusaLogo] = []
    for img in box.find_all("img"):
        nom, url = " ".join(str(img.get("alt") or "").split()), _src(img, FTUSA_HOME_URL)
        link = img.find_parent("a")
        href = str(link.get("href") or "").strip().replace("%20", "").strip() if isinstance(link, Tag) else ""
        site = href if re.match(r"^https?://[^/]+", href) else None
        if nom and url:
            out.append(FtusaLogo(_join_letters(nom), url, site))
    return out


_GENERIC = {"ASSURANCE", "ASSURANCES", "VIE", "TUNISIEN", "TUNISIE", "TAKAFUL", "COMPAGNIE", "STE", "LES", "DES"}


def _host(url: str) -> str:
    return urlsplit(url).netloc.lower().removeprefix("www.")


def accept_ftusa_site(cle: str, site: str, cga_sites: dict[str, str]) -> bool:
    """Le lien d'une vignette FTUSA sert de site officiel, faute d'adresse donnée par la CGA, dans deux cas
    seulement : le domaine porte le nom de la société (« UIB » → uibassurances.com.tn), ou c'est le site
    confirmé par la CGA d'une société du même groupe (« MAGHREBIA VIE » → site de « MAGHREBIA »). Un lien vers
    le site d'une autre société (FTUSA : « BNA Assurances » → site d'AMI) est donc écarté."""
    host = _host(site)
    if not host:
        return False
    words = [w for w in re.split(r"[^A-Z0-9]+", cle.upper()) if len(w) >= 3 and w not in _GENERIC]
    label = host.split(".")[0]
    if any(w.lower() in label for w in words):
        return True
    group = words[0] if words else None
    return any(_host(other) == host and other_cle.split()[0] == group
               for other_cle, other in cga_sites.items() if other_cle != cle)
