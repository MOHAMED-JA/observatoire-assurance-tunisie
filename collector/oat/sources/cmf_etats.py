"""CMF : états financiers des sociétés faisant appel public à l'épargne (page « Etats financiers »).

Chaque ligne de la liste donne la date de dépôt, la société, l'exercice (parfois vide), la période
(« Etats financiers au 31/12 » ou « … intermédiaires au 30/06 ») et le PDF. Seuls les états annuels
individuels des sociétés d'assurance sont retenus ici : pas les états consolidés (« GROUPE … »), ni les
versions IFRS, ni les fonds (FCP, SICAV) qui portent le nom d'un assureur.

Le contenu des PDF (bilan, états de résultat au format de la norme NCT 26) est lu par `oat.etats_financiers`."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date
from urllib.parse import urlencode, urljoin

from bs4 import BeautifulSoup, Tag

from oat.referentiel import company_key
from oat.sources import StructureChanged
from oat.sources.cmf_emetteurs import is_insurance_name, match_company

CMF_ROOT = "https://www.cmf.tn/"
LISTING_URL = CMF_ROOT + "?q=consultation-des-tats-financier-des-soci-t-s-faisant-ape"
FILTER = "field_societesape_value"

_MONTHS = {"jan": 1, "fév": 2, "fev": 2, "mar": 3, "avr": 4, "mai": 5, "jui": 6, "juin": 6, "juil": 7,
           "aoû": 8, "aou": 8, "sep": 9, "oct": 10, "nov": 11, "déc": 12, "dec": 12}
_NOT_COMPANY = re.compile(r"\b(GROUPE|IFRS|FCP|FCPR|SICAV|FCC|FONDS)\b", re.I)
# Exception : « GROUPE DES ASSURANCES DE TUNISIE - GAT - » est la raison sociale de GAT Assurances et ses dépôts
# sont des comptes individuels (les comptes consolidés sont sous « GROUPE DE GROUPE DES ASSURANCES… »).
_SOCIETE_GROUPE = re.compile(r"^GROUPE DES ASSURANCES DE TUNISIE\b", re.I)


@dataclass(frozen=True)
class StatementDoc:
    societe: str
    date_depot: date | None
    annee: int | None          # exercice indiqué par le CMF, sinon déduit du nom du fichier
    periode: str               # libellé du CMF
    url: str

    @property
    def annuel(self) -> bool:
        p = self.periode.lower()
        return "31/12" in p and "interm" not in p and "consolid" not in p

    @property
    def semestriel(self) -> bool:
        """États intermédiaires du premier semestre (au 30/06)."""
        return "30/06" in self.periode and "interm" in self.periode.lower()


def filter_url(option: str, page: int = 0) -> str:
    params = {"q": "consultation-des-tats-financier-des-soci-t-s-faisant-ape", FILTER: option}
    if page:
        params["page"] = str(page)
    return CMF_ROOT + "?" + urlencode(params)


def insurer_options(html: str) -> list[str]:
    """Options du filtre « société » qui désignent une société d'assurance (comptes individuels)."""
    soup = BeautifulSoup(html, "html.parser")
    sel = soup.find("select", {"name": FILTER})
    if sel is None:
        raise StructureChanged("cmf_etats", "filtre « société » absent de la page des états financiers")
    out = []
    for o in sel.find_all("option"):
        value = str(o.get("value") or "")
        if value and value != "All" and (_SOCIETE_GROUPE.search(value) or not _NOT_COMPANY.search(value)) \
                and (is_insurance_name(value) or re.search(r"\bVIE\b", value, re.I)):
            out.append(value)
    return out


_ACRONYM = re.compile(r"-\s*([^-][^()]*?)\s*-\s*$")
# Sigle final sans trait d'union intérieur : « …TUNISO-EUROPEENNE - CARTE - » → « CARTE » (la forme ci-dessus
# s'arrête au premier trait d'union et donne « EUROPEENNE - CARTE »).
_LAST_ACRONYM = re.compile(r"-\s*([^-()]+?)\s*-\s*$")


def match_option(name: str, companies: dict[str, int], aliases: dict[int, set[str]]) -> int | None:
    """Rattache un intitulé du filtre à une société connue. Le CMF écrit souvent la raison sociale suivie du
    sigle (« Sté. TUNISIENNE D'ASSURANCES ET DE REASSURANCES - STAR - ») : faute de correspondance directe, on
    essaie le sigle puis le nom sans « Sté. », à condition que l'intitulé complet relève de l'assurance."""
    cid = match_company(name, companies, aliases)
    if cid is not None:
        return cid
    if not (is_insurance_name(name) or re.search(r"\bVIE\b|TAKAFUL", name, re.I)):
        return None
    candidates = []
    for rx in (_ACRONYM, _LAST_ACRONYM):
        m = rx.search(name)
        if m:
            candidates.append(m.group(1))
    candidates.append(re.sub(r"^Sté\.?\s*", "", name, flags=re.I))
    for cand in candidates:
        cid = companies.get(company_key(cand))
        if cid is not None:
            return cid
    return None


def _date(text: str) -> date | None:
    m = re.search(r"(\d{1,2})\s+([a-zéû]+)\.?\s+((?:19|20)\d{2})", text.lower())
    if not m:
        return None
    month = _MONTHS.get(m.group(2)[:4]) or _MONTHS.get(m.group(2)[:3])
    return date(int(m.group(3)), month, int(m.group(1))) if month else None


def year_from_file(url: str) -> int | None:
    """Exercice lu dans le nom du fichier : « star_efd311224.pdf » → 2024, « …_2019.pdf » → 2019."""
    name = url.rsplit("/", 1)[-1].lower()
    m = re.search(r"(?<!\d)(?:19|20)(\d{2})(?!\d)", name)
    if m:
        return int(m.group(0))
    m = re.search(r"3112[._-]?(\d{2})(?!\d)", name)
    return 2000 + int(m.group(1)) if m else None


def parse_listing(html: str) -> list[StatementDoc]:
    soup = BeautifulSoup(html, "html.parser")
    if soup.find("select", {"name": FILTER}) is None:
        raise StructureChanged("cmf_etats", "filtre « société » absent de la page des états financiers")

    def text(row: Tag, cls: str) -> str:
        el = row.select_one(cls)
        return " ".join(el.get_text(" ", strip=True).split()) if el else ""

    out: list[StatementDoc] = []
    for row in soup.select(".views-row"):
        link = row.select_one(".group-fourth a[href]")
        societe = text(row, ".field-name-field-societesape")
        if not link or not societe:
            continue
        url = urljoin(CMF_ROOT, str(link["href"]).strip())
        year = text(row, ".group-second")
        out.append(StatementDoc(
            societe=societe, date_depot=_date(text(row, ".field-name-field-date-etat")),
            annee=int(year) if re.fullmatch(r"(19|20)\d{2}", year) else year_from_file(url),
            periode=text(row, ".group-third"), url=url))
    return out


def has_next_page(html: str) -> bool:
    soup = BeautifulSoup(html, "html.parser")
    return soup.select_one(".pager-next a, li.pager-next a") is not None
