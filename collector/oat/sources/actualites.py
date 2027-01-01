"""Actualités de la FTUSA et du CGA (vérifié le 23/12/2026), communiqués des assureurs au CMF (01/01/2027).

FTUSA : la page « Actualités » donne titre, date, vignette et lien ; la page de l'article donne l'extrait et la photo
que la FTUSA destine au partage (`og:description`, `og:image`). CGA : le carrousel (`id=144`) et la liste
(`id=143`), en français (`L=0`) et en arabe (sans `L`), reliés par le même numéro d'actualité.

CMF : « Communiqués des sociétés », toutes activités confondues. Le nom de la société termine le titre (« Communiqué de
presse : STAR ») : seuls les assureurs reconnus sans ambiguïté sont gardés, et l'extrait est lu dans le PDF.

On ne reprend que le titre, un court extrait et une photo réduite, avec la source et le lien : l'article complet se
lit sur le site qui l'a publié.
"""

from __future__ import annotations

import html as htmllib
import io
import re
import unicodedata
from dataclasses import dataclass
from datetime import date
from difflib import SequenceMatcher
from urllib.parse import parse_qs, urljoin, urlparse

from bs4 import BeautifulSoup, Tag

from oat.sources import StructureChanged

SID_FTUSA = "ftusa_actualites"
SID_CGA = "cga_actualites"
SID_CMF = "cmf_communiques"
CMF_ROOT = "https://www.cmf.tn/"
CMF_LIST_URL = CMF_ROOT + "?q=informations-des-soci-t-s"
CMF_DEPUIS = date(2026, 1, 1)
CMF_PAGES_MAX = 12  # première lecture seulement ; ensuite, la première page couvre plusieurs semaines
FTUSA_LIST_URL = "https://www.ftusanet.org/actualites/"
CGA_ROOT = "https://www.cga.gov.tn/"
CGA_LISTS_FR = (CGA_ROOT + "index.php?id=144&L=0", CGA_ROOT + "index.php?id=143&L=0")
CGA_LISTS_AR = (CGA_ROOT + "index.php?id=144", CGA_ROOT + "index.php?id=143")
DEPUIS = date(2023, 1, 1)  # au-delà, ce ne sont plus des actualités
EXTRAIT_MAX = 420
PHOTO_MAX = (1200, 800)

_MOIS = {"jan": 1, "fev": 2, "mar": 3, "avr": 4, "mai": 5, "juin": 6, "juil": 7, "aou": 8, "sep": 9, "oct": 10,
         "nov": 11, "dec": 12}
_DATE_FR = re.compile(r"\b(\d{1,2})(?:er)?\s+([a-z]{3,9})\.?\s+(20\d{2})\b")
_DMY = re.compile(r"\b(\d{2})\.(\d{2})\.(\d{4})\b")
_AVIS = re.compile(r"\bavis\b|\bAO\s*\d|appel\s+d.offres|candidature|consultation|concours|cahier\s+des\s+charges|"
                   r"استشار|طلب\s*عروض|مناظر", re.I)
_ARABE = re.compile(r"[\u0600-\u06ff]")


@dataclass(frozen=True)
class Actualite:
    cle: str          # identifiant stable chez l'éditeur
    titre: str
    url: str
    date: date | None
    image: str | None
    extrait: str | None = None


def _fold(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def lire_date(texte: str) -> date | None:
    """« 23 Déc 2026 », « Tunis, le 8 Décembre 2026 », « 16.11.2026 »."""
    if m := _DMY.search(texte):
        j, mois, a = int(m[1]), int(m[2]), int(m[3])
    elif m := _DATE_FR.search(_fold(texte)):
        num = next((n for k, n in _MOIS.items() if m[2].startswith(k)), None)
        if num is None:
            return None
        j, mois, a = int(m[1]), num, int(m[3])
    else:
        return None
    try:
        return date(a, mois, j)
    except ValueError:
        return None


def nettoyer(texte: str) -> str:
    """Espaces réunis ; lettres « grasses » d'Unicode ramenées à de vraies lettres (illisibles à voix haute sinon)."""
    t = "".join(unicodedata.normalize("NFKC", c) if 0x1D400 <= ord(c) <= 0x1D7FF else c for c in texte)
    return " ".join(t.replace("\xa0", " ").replace("ـ", "").split())


def titre_sans_date(titre: str, jour: date | None) -> str:
    """Retire la date recopiée en fin de titre quand c'est celle de l'actualité (affichée à part)."""
    folded = _fold(titre)
    m = list(_DATE_FR.finditer(folded))
    if jour and m and m[-1].end() == len(folded) and lire_date(m[-1][0]) == jour:
        coupe = re.sub(r"\s*\d{1,2}(?:er)?\s+\S+\s+20\d{2}$", "", titre).strip(" -–,")
        return coupe or titre
    return titre


def est_coupe(titre: str) -> bool:
    return titre.rstrip().endswith(("...", "…"))


def titre_complet(titre: str, fiche: str) -> str:
    """Titre entier lu sur la fiche du CGA quand la liste l'a coupé."""
    if not est_coupe(titre):
        return titre
    debut = titre.rstrip(" .…")[:40]
    heads = BeautifulSoup(fiche, "html.parser").select(".news-single-item h2")
    return next((t for h in heads if (t := nettoyer(h.get_text(" "))).startswith(debut)), titre)


def meme_nouvelle(t1: str, d1: str | None, t2: str, d2: str | None) -> bool:
    """Même date et titres presque identiques : le CGA publie souvent une nouvelle deux fois, sous deux numéros
    (liste sans photo, carrousel avec photo)."""
    a, b = (re.sub(r"\W+", " ", t).strip().lower() for t in (t1, t2))
    if est_coupe(t1) or est_coupe(t2):  # le carrousel coupe les titres longs
        n = min(len(a), len(b))
        a, b = a[:n], b[:n]
    # deux avis du même jour ne diffèrent parfois que par leur numéro : les chiffres doivent coïncider
    return d1 == d2 and re.findall(r"\d+", a) == re.findall(r"\d+", b) and SequenceMatcher(None, a, b).ratio() >= 0.85


def est_avis(titre: str) -> bool:
    return bool(_AVIS.search(titre))


def langue(titre: str) -> str:
    return "ar" if _ARABE.search(titre) else "fr"


def abreger(texte: str, maxi: int = EXTRAIT_MAX) -> str | None:
    """Extrait coupé à la fin d'une phrase si possible, d'un mot sinon."""
    t = re.sub(r"\s*\[(?:…|\.\.\.)\]\s*$", " …", nettoyer(texte)).strip()
    if len(t) < 40:
        return None
    if len(t) <= maxi:
        return t
    coupe = t[:maxi]
    fin = max(coupe.rfind(". "), coupe.rfind("؟ "), coupe.rfind("! "))
    return coupe[:fin + 1] if fin > maxi // 2 else coupe.rsplit(" ", 1)[0].rstrip(" ,;:") + " …"


def parse_ftusa_list(page: str) -> list[Actualite]:
    out: dict[str, Actualite] = {}
    for art in BeautifulSoup(page, "html.parser").select(".actus article"):
        a, img, jour = art.select_one(".title a[href]"), art.find("img"), art.select_one(".date")
        if a is None:
            continue
        url = str(a["href"])
        d = lire_date(jour.get_text(" ")) if jour else None
        cle = urlparse(url).path.strip("/")
        titre = titre_sans_date(nettoyer(a.get_text(" ")), d)
        if cle and titre:
            out.setdefault(cle, Actualite(cle, titre, url, d, str(img["src"]) if isinstance(img, Tag) else None))
    if not out:
        raise StructureChanged(SID_FTUSA, "page Actualités de la FTUSA : aucun article reconnu")
    return list(out.values())


def parse_ftusa_article(page: str) -> tuple[str | None, str | None]:
    """(extrait, photo) destinés au partage par la FTUSA."""
    soup = BeautifulSoup(page, "html.parser")

    def og(nom: str) -> str | None:
        m = soup.find("meta", property=f"og:{nom}")
        return str(m["content"]) if isinstance(m, Tag) and m.get("content") else None

    return abreger(og("description") or ""), og("image")


def _tt_news(href: str) -> str | None:
    v = parse_qs(urlparse(htmllib.unescape(href)).query).get("tx_ttnews[tt_news]")
    return v[0] if v and v[0].isdigit() else None


def parse_cga_list(page: str) -> list[Actualite]:
    """Carrousel (.lof-item, avec image) ou liste (.news-list-item, avec date de mise en ligne)."""
    out: dict[str, Actualite] = {}
    for it in BeautifulSoup(page, "html.parser").select(".lof-item, .news-list-item"):
        lien = next((a for a in it.find_all("a", href=True) if _tt_news(str(a["href"]))), None)
        if lien is None:
            continue
        cle = _tt_news(str(lien["href"]))
        assert cle is not None
        img, tete, mise = it.find("img"), it.find(["h2", "h3"]), it.select_one(".news-list-date")
        entete = tete.get_text(" ") if tete else ""
        # la date de l'événement est dans l'en-tête (« Tunis, le … ») ; à défaut, celle de la mise en ligne
        d = lire_date(entete) or (lire_date(mise.get_text()) if mise else None)
        for x in [*it.select("a.readmore, .news-list-morelink, .news-list-date"), *([tete] if tete else [])]:
            x.extract()
        titre = nettoyer(it.get_text(" "))
        if titre:
            out.setdefault(cle, Actualite(cle, titre, urljoin(CGA_ROOT, htmllib.unescape(str(lien["href"]))), d,
                                          urljoin(CGA_ROOT, str(img["src"])) if isinstance(img, Tag) else None))
    if not out:
        raise StructureChanged(SID_CGA, "page d'actualités du CGA : aucun article reconnu")
    return list(out.values())


def parse_cga_article(page: str) -> tuple[str | None, str | None]:
    """(extrait, photo) d'une fiche : premier vrai paragraphe hors liens de téléchargement, image d'origine."""
    item = BeautifulSoup(page, "html.parser").select_one(".news-single-item")
    if item is None:
        raise StructureChanged(SID_CGA, "fiche d'actualité du CGA illisible")
    image = None
    if bloc := item.select_one(".news-single-img"):
        a, img = bloc.find("a", href=True), bloc.find("img")
        fichier = parse_qs(urlparse(htmllib.unescape(str(a["href"]))).query).get("file") if a else None
        src = fichier[0] if fichier else str(img["src"]) if isinstance(img, Tag) else None
        image = urljoin(CGA_ROOT, src) if src else None
        bloc.extract()
    for a in item.find_all("a"):
        a.extract()
    paras = [nettoyer(p.get_text(" ")) for p in item.find_all("p")]
    return abreger(next((p for p in paras if len(p) >= 80), "")), image


@dataclass(frozen=True)
class CommuniqueCmf:
    societe: str      # nom écrit après les deux-points, à la fin du titre
    actu: Actualite


def cmf_list_url(page: int) -> str:
    return CMF_LIST_URL if page == 0 else f"{CMF_LIST_URL}&page={page}"


def parse_cmf_list(page: str) -> list[CommuniqueCmf]:
    """Une page de la liste, toutes sociétés confondues ; l'adresse est celle de la fiche, pas encore du PDF."""
    out: list[CommuniqueCmf] = []
    for row in BeautifulSoup(page, "html.parser").select(".view-content .views-row"):
        a, jour = row.select_one("h2 a[href]"), row.select_one("[content][property='dc:date']")
        if a is None or jour is None:
            continue
        titre, url = nettoyer(a.get_text(" ")), urljoin(CMF_ROOT, str(a["href"]))
        cle = parse_qs(urlparse(url).query).get("q", [""])[0]
        if cle and ":" in titre:
            out.append(CommuniqueCmf(titre.rsplit(":", 1)[1].strip(" «»\"."),
                                     Actualite(cle, titre, url, date.fromisoformat(str(jour["content"])[:10]), None)))
    if not out:
        raise StructureChanged(SID_CMF, "communiqués des sociétés (CMF) : aucune ligne reconnue")
    return out


def parse_cmf_fiche(page: str) -> str | None:
    """Adresse du PDF du communiqué."""
    lien = BeautifulSoup(page, "html.parser").select_one("a[href*='/emetteurs/'][href$='.pdf']")
    return urljoin(CMF_ROOT, str(lien["href"]).replace(" ", "%20")) if lien else None


_INTITULE = re.compile(r"Intitulé de l.opération\s*:\s*(.+?\S)\s*\.\s", re.S)
_ANNONCE = re.compile(r"^.{0,300}?ce qui suit\s*:\s*", re.S)


def lire_communique(texte: str) -> tuple[str | None, str | None]:
    """(intitulé de l'opération quand la société en donne un, extrait) d'un communiqué. L'en-tête (société, siège
    social) est laissé de côté : le texte commence à la première longue ligne qui suit le siège social."""
    lignes = [nettoyer(x) for x in texte.replace("\f", "\n").splitlines()]
    siege = next((i for i, x in enumerate(lignes) if _fold(x).startswith("siege social")), None)
    if siege is None:
        return None, None
    debut = next((i for i in range(siege + 1, len(lignes)) if len(lignes[i]) >= 55), None)
    if debut is None:
        return None, None
    corps = _ANNONCE.sub("", " ".join(x.lstrip("•\uf0b7\uf0d8- ") for x in lignes[debut:] if x), count=1)
    intitule = _INTITULE.search(corps)
    if intitule:  # devient le titre : inutile de le répéter dans l'extrait
        return intitule[1], abreger(corps.replace(intitule[0], "", 1))
    return None, abreger(corps)


def reduire_photo(contenu: bytes) -> bytes | None:
    """Photo en WebP, 1200 × 800 px au plus, sans métadonnées ; None si le fichier n'est pas une image lisible."""
    from PIL import Image, ImageOps

    try:
        with Image.open(io.BytesIO(contenu)) as im:
            droit = ImageOps.exif_transpose(im).convert("RGBA")
    except Exception:  # fichier tronqué, page d'erreur servie comme image
        return None
    if min(droit.size) < 100:
        return None
    fond = Image.new("RGBA", droit.size, "white")
    fond.alpha_composite(droit)
    fond.thumbnail(PHOTO_MAX)
    out = io.BytesIO()
    fond.convert("RGB").save(out, "WEBP", quality=78, method=6)
    return out.getvalue()


def taille(contenu: bytes) -> tuple[int, int]:
    from PIL import Image

    with Image.open(io.BytesIO(contenu)) as im:
        return im.size
