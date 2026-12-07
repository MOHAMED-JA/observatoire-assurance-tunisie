"""CMF : informations sur les émetteurs (vérifiées le 07/12/2026, voir docs/SOURCES.md, S8 et S8 bis).

1. **Liste des sociétés faisant appel public à l'épargne (APE)** : PDF mis à jour par le CMF, dont la
   section « I.- SOCIETES ADMISES A LA COTE » donne les sociétés cotées et la section « II.- SOCIETES ET
   ORGANISMES NON ADMIS A LA COTE » les autres. C'est la source du statut « cotée » des assureurs (la
   BVMT refuse les connexions depuis l'étranger). L'adresse du PDF change à chaque mise à jour : elle est
   lue dans le menu du site, jamais devinée.
2. **Rapports annuels des sociétés** : liste Drupal (titre, société, année, PDF), sans secteur ni date de
   publication. Les lignes des assureurs sont repérées par leur nom (voir `match_company`).
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from datetime import date
from urllib.parse import urlencode, urljoin

from bs4 import BeautifulSoup, Tag

from oat.referentiel import FORMER_NAMES, company_key, plain_key
from oat.sources import StructureChanged

CMF_ROOT = "https://www.cmf.tn/"
RAPPORTS_URL = CMF_ROOT + "?q=rapports-annuels-des-soci-t-s"
APE_LINK_TEXT = "faisant ape"

# Vocabulaire qui distingue une entreprise d'assurance d'une banque ou d'une société industrielle.
_INSURANCE = re.compile(r"assur|reassur|\breas\b|takaful|tunis re\b", re.I)


def _plain(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    return " ".join("".join(c for c in s if not unicodedata.combining(c)).split())


def is_insurance_name(name: str) -> bool:
    return bool(_INSURANCE.search(_plain(name).lower()))


# ---------------------------------------------------------------------------- liste APE

@dataclass(frozen=True)
class ApeEntry:
    numero: int
    nom: str
    cotee: bool

    @property
    def keys(self) -> set[str]:
        """Clés de rapprochement : le nom complet et chaque nom court entre guillemets ou tirets."""
        name = re.sub(r"(?<=[a-z])S\.?A\b", " SA", self.nom)  # « MaghrebiaS.A » → « Maghrebia SA »
        parts = [name, *re.findall(r"[\"«“]\s*([^\"»”]+?)\s*[\"»”]", name), *re.findall(r"-\s*([^-]+?)\s*-", name)]
        return {k for k in (company_key(p) for p in parts) if k}


@dataclass(frozen=True)
class ApeList:
    mise_a_jour: date
    entries: list[ApeEntry]

    def insurers(self) -> list[ApeEntry]:
        return [e for e in self.entries if is_insurance_name(e.nom)]


def find_ape_link(html: str, base: str = CMF_ROOT) -> str | None:
    """Lien du PDF « Sociétés et organismes faisant APE », présent dans le menu de chaque page du CMF."""
    soup = BeautifulSoup(html, "html.parser")
    for a in soup.find_all("a", href=True):
        if APE_LINK_TEXT in _plain(a.get_text(" ", strip=True)).lower() and str(a["href"]).lower().endswith(".pdf"):
            return urljoin(base, str(a["href"]).strip())
    return None


_ENTRY = re.compile(r"^\s{0,3}(\d{1,3})\s*[.\-]\s*(\S.*)$")
_SECTION_I = re.compile(r"I\s*\.\s*-\s*SOCIETES ADMISES A LA COTE")
_SECTION_II = re.compile(r"II\s*\.\s*-\s*SOCIETES ET ORGANISMES NON ADMIS A LA COTE")
_END = re.compile(r"LISTE DES SICAV")
_UPDATED = re.compile(r"Mise\s+à\s+jour\s+le\s+(\d{2})/(\d{2})/(\d{4})", re.I)


def _first_column(line: str) -> str:
    """Le nom occupe la première colonne ; l'adresse suit après au moins trois espaces. Un nom court entre
    guillemets séparé du nom par des espaces (« ... de Réassurances      "STAR" ») fait partie du nom."""
    chunks = [c.strip() for c in re.split(r"\s{3,}", line.strip()) if c.strip()]
    if not chunks:
        return ""
    name = chunks[0]
    for c in chunks[1:]:
        if not re.fullmatch(r"[\"«“][^\"»”]{1,40}[\"»”]", c):
            break
        name = f"{name} {c}"
    return name


def parse_ape(text: str) -> ApeList:
    """Lit le texte (pdftotext -layout) de la liste APE. Lève StructureChanged si les sections manquent."""
    m = _UPDATED.search(text)
    i, ii, end = _SECTION_I.search(text), _SECTION_II.search(text), _END.search(text)
    if not (m and i and ii and end and i.start() < ii.start() < end.start()):
        raise StructureChanged("cmf_ape", "sections « admises / non admises à la cote » ou date de mise à jour "
                                          "introuvables dans la liste APE")
    updated = date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    entries: list[ApeEntry] = []
    for cotee, chunk in ((True, text[i.end():ii.start()]), (False, text[ii.end():end.start()])):
        lines = chunk.splitlines()
        for n, line in enumerate(lines):
            em = _ENTRY.match(line)
            if not em:
                continue
            nom = _first_column(em.group(2))
            # nom sur deux lignes : la suite commence en début de ligne (l'adresse, elle, est en retrait)
            nxt = lines[n + 1] if n + 1 < len(lines) else ""
            if nxt[:3].strip() and not _ENTRY.match(nxt):
                nom = f"{nom} {_first_column(nxt)}"
            entries.append(ApeEntry(int(em.group(1)), " ".join(nom.split()), cotee))
    if not any(e.cotee for e in entries) or not any(not e.cotee for e in entries):
        raise StructureChanged("cmf_ape", "aucune société lue dans l'une des sections de la liste APE")
    return ApeList(updated, entries)


@dataclass(frozen=True)
class ListingStatus:
    company_id: int
    cotee: bool
    nom_cmf: str


def listing_statuses(ape: ApeList, companies: dict[str, int]) -> tuple[list[ListingStatus], list[str]]:
    """Statut « cotée » des sociétés connues (clé → id). Seules les entrées dont le nom relève de l'assurance
    sont prises en compte : « UIB » (banque) ne doit pas être confondue avec « UIB Assurances ».
    Retourne aussi les contradictions (une société dans les deux sections), qui ne sont pas appliquées."""
    found: dict[int, set[bool]] = {}
    names: dict[int, str] = {}
    for e in ape.insurers():
        for k in e.keys:
            if k in companies:
                cid = companies[k]
                found.setdefault(cid, set()).add(e.cotee)
                names.setdefault(cid, e.nom)
    statuses, conflicts = [], []
    for cid, values in found.items():
        if len(values) > 1:
            conflicts.append(names[cid])
        else:
            statuses.append(ListingStatus(cid, values.pop(), names[cid]))
    return statuses, conflicts


# ---------------------------------------------------------------------------- rapports annuels

@dataclass(frozen=True)
class AnnualReport:
    titre: str
    societe: str
    annee: int | None
    url: str


def company_filter_url(option: str) -> str:
    return RAPPORTS_URL + "&" + urlencode({"field_soci_t_rapp_value": option, "field_ann_e_rapport_soc_tid": "All"})


def list_page_url(page: int) -> str:
    return RAPPORTS_URL if page == 0 else f"{RAPPORTS_URL}&page={page}"


def parse_reports(html: str) -> list[AnnualReport]:
    soup = BeautifulSoup(html, "html.parser")
    if soup.find("select", {"name": "field_soci_t_rapp_value"}) is None:
        raise StructureChanged("cmf_rapports", "filtre « société » absent de la liste des rapports annuels")
    out: list[AnnualReport] = []
    def field(row: Tag, cls: str) -> str:
        el = row.select_one(cls)
        return el.get_text(" ", strip=True) if el else ""

    for row in soup.select(".views-row"):
        link = row.select_one(".group-fourth a[href]")
        societe = field(row, ".group-second")
        if not link or not societe:
            continue
        year = field(row, ".group-third")
        out.append(AnnualReport(field(row, ".group-first") or "Rapport annuel", " ".join(societe.split()),
                                int(year) if re.fullmatch(r"(19|20)\d{2}", year) else None,
                                urljoin(CMF_ROOT, str(link["href"]).strip())))
    return out


def company_options(html: str) -> list[str]:
    soup = BeautifulSoup(html, "html.parser")
    sel = soup.find("select", {"name": "field_soci_t_rapp_value"})
    if sel is None:
        raise StructureChanged("cmf_rapports", "filtre « société » absent de la liste des rapports annuels")
    return [str(o.get("value")) for o in sel.find_all("option") if o.get("value") not in (None, "", "All")]


def match_company(name: str, companies: dict[str, int], aliases: dict[int, set[str]]) -> int | None:
    """Rattache un nom du CMF à une société connue, sans ambiguïté : la clé doit correspondre ET le nom doit
    soit relever de l'assurance, soit être exactement un nom déjà connu de cette société. Ainsi « UIB » ou
    « AL BARAKA » (banques) ne sont pas confondus avec UIB Assurances ou Al Baraka Assurances."""
    cid = companies.get(company_key(name))
    if cid is None:
        return None
    if is_insurance_name(name) or plain_key(name) in FORMER_NAMES:
        return cid
    norm = _plain(name).upper()
    return cid if norm in {_plain(a).upper() for a in aliases.get(cid, set())} else None


# Rapports d'autres secteurs rangés par erreur sous le nom d'un assureur (ex. sous « LLOYD » : rapports 2017
# d'Attijari Bank et d'Unifactor).
_NOT_INSURER_FILE = re.compile(r"bank|banque|leasing|factor|sicav|bourse", re.I)


def misfiled(url: str) -> bool:
    """Vrai si le nom du fichier désigne une autre activité que l'assurance."""
    return bool(_NOT_INSURER_FILE.search(url.rsplit("/", 1)[-1]))
