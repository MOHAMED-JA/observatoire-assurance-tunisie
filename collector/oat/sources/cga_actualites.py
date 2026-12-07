"""CGA : rapports annuels du secteur des assurances (vérifié le 07/12/2026).

Source principale : la page « Rapports annuels » id=96, qui liste tous les rapports (2006 à 2024) avec le lien
du document, sans date de publication. En complément, chaque nouveau rapport est aussi publié comme une actualité
(ex. « Rapport annuel 2024 », 10/02/2026, lien vers le document), visible dans le carrousel de la page
id=144 et dans les archives id=143 (paginées). On lit la liste, puis la fiche de chaque rapport nouveau pour
y prendre la date et le lien du document. Les « rapports annuels de l'accès à l'information » (id=236)
ne portent pas sur le marché et sont exclus.
"""

from __future__ import annotations

import html as htmllib
import re
from dataclasses import dataclass
from datetime import date
from urllib.parse import parse_qs, urljoin, urlparse

from bs4 import BeautifulSoup

from oat.sources import StructureChanged

CGA_ROOT = "https://www.cga.gov.tn/"
NEWS_URL = CGA_ROOT + "index.php?id=144&L=0"
ARCHIVE_URL = CGA_ROOT + "index.php?id=143&L=0"
REPORTS_URL = CGA_ROOT + "index.php?id=96&L=0"

_REPORT = re.compile(r"\brapport\s+annuel\b", re.I)
_EXCLUDE = re.compile(r"acc[eè]s\s+[àa]\s+l.information|reporting|r[eè]glement", re.I)
_YEAR = re.compile(r"\b(19|20)\d{2}\b")
_DMY = re.compile(r"\b(\d{2})\.(\d{2})\.(\d{4})\b")


@dataclass(frozen=True)
class NewsLink:
    news_id: int
    titre: str
    url: str


@dataclass(frozen=True)
class ReportNews:
    news_id: int
    titre: str
    annee: int | None
    date_publication: date | None
    url_document: str
    url_fiche: str


def _news_id(href: str) -> int | None:
    qs = parse_qs(urlparse(htmllib.unescape(href)).query)
    v = qs.get("tx_ttnews[tt_news]")
    return int(v[0]) if v and v[0].isdigit() else None


def is_report_title(title: str) -> bool:
    return bool(_REPORT.search(title)) and not _EXCLUDE.search(title)


def parse_news_list(html: str) -> list[NewsLink]:
    """Actualités du carrousel (id=144 : .lof-item) et de la liste d'archives (id=143 : .news-list-item)."""
    soup = BeautifulSoup(html, "html.parser")
    items = soup.select(".lof-item") + soup.select(".news-list-item")
    if not items:
        raise StructureChanged("cga_rapports", "aucune actualité trouvée sur la page du CGA")
    out: dict[int, NewsLink] = {}
    for it in items:
        link = next((a for a in it.find_all("a", href=True) if _news_id(str(a["href"]))), None)
        if link is None:
            continue
        nid = _news_id(str(link["href"]))
        assert nid is not None
        # titre = texte de l'actualité sans la date (« Tunis, le … ») ni « Lire la suite »
        heads = " ".join(h.get_text(" ", strip=True) for h in it.find_all(["h3", "h2"]))
        text = it.get_text(" ", strip=True).replace("Lire la suite", "")
        text = _DMY.sub("", text.replace(heads, "", 1) if heads else text)
        titre = " ".join(text.replace("|", " ").split()).strip(" -–")
        out.setdefault(nid, NewsLink(nid, titre, urljoin(CGA_ROOT, htmllib.unescape(str(link["href"])))))
    return list(out.values())


def archive_pages(html: str) -> list[str]:
    soup = BeautifulSoup(html, "html.parser")
    urls = {urljoin(CGA_ROOT, htmllib.unescape(str(a["href"]))) for a in soup.find_all("a", href=True)
            if "tx_ttnews%5Bpointer%5D" in str(a["href"]) or "tx_ttnews[pointer]" in str(a["href"])}
    return sorted(urls)


def parse_report_page(html: str, link: NewsLink) -> ReportNews:
    """Fiche d'une actualité « rapport annuel » : date (jj.mm.aaaa), titre, lien du document."""
    soup = BeautifulSoup(html, "html.parser")
    item = soup.select_one(".news-single-item")
    if item is None:
        raise StructureChanged("cga_rapports", f"fiche d'actualité illisible (tt_news={link.news_id})")
    text = item.get_text(" ", strip=True)
    m = _DMY.search(text)
    published = date(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None
    doc, label = None, None
    for a in item.find_all("a", href=True):
        href = str(a["href"])
        if "showpic" in href or "id=143" in href or "id=144" in href:
            continue  # image de couverture, lien « retour »
        doc, label = urljoin(CGA_ROOT, htmllib.unescape(href)), a.get_text(" ", strip=True)
        break
    titre = " ".join((label or link.titre).split())
    y = _YEAR.search(titre) or _YEAR.search(link.titre)
    return ReportNews(link.news_id, titre, int(y.group(0)) if y else None, published, doc or link.url, link.url)


@dataclass(frozen=True)
class ListedReport:
    annee: int
    titre: str
    url_document: str


def parse_reports_list(html: str) -> list[ListedReport]:
    """Page id=96 : un lien « Rapport annuel du secteur des assurances AAAA » par exercice (le même document
    peut avoir deux liens, l'un sur la couverture sans texte). Les rapports de l'accès à l'information sont exclus."""
    soup = BeautifulSoup(html, "html.parser")
    out: dict[int, ListedReport] = {}
    for a in soup.find_all("a", href=True):
        titre = " ".join(a.get_text(" ", strip=True).replace("\xa0", " ").split())
        if not is_report_title(titre):
            continue
        y = _YEAR.search(titre)
        if y is None:
            continue
        annee = int(y.group(0))
        out.setdefault(annee, ListedReport(annee, titre, urljoin(CGA_ROOT, htmllib.unescape(str(a["href"])))))
    if not out:
        raise StructureChanged("cga_rapports", "page des rapports annuels du CGA : aucun rapport reconnu")
    return sorted(out.values(), key=lambda r: r.annee, reverse=True)
