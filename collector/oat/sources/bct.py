"""Parseurs Banque Centrale de Tunisie. Chaque parseur vérifie le « contrat » de la page (libellés
attendus) et lève StructureChanged si la page a changé, plutôt que de produire une valeur douteuse."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from bs4 import BeautifulSoup, Tag

from oat.numbers import parse_fr_number
from oat.sources import StructureChanged


@dataclass(frozen=True)
class ParsedRate:
    code: str
    date: date
    valeur: Decimal


_MOIS = {
    "janvier": 1, "février": 2, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6, "juillet": 7,
    "août": 8, "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11, "décembre": 12, "decembre": 12,
}


def _soup(html: str) -> BeautifulSoup:
    return BeautifulSoup(html, "lxml")


def _cells(tr: Tag) -> list[str]:
    return [td.get_text(" ", strip=True) for td in tr.find_all(["td", "th"])]


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip().lower()


def _infer_year(day: int, month: int, ref: date) -> date:
    """Les indicateurs quotidiens donnent « 04/12 » sans année : on prend l'année de la date de mise
    à jour, et l'année précédente si le résultat tombait dans le futur (passage de janvier)."""
    d = date(ref.year, month, day)
    if d > ref:
        d = date(ref.year - 1, month, day)
    return d


# ---------------------------------------------------------------------------- indicateurs.jsp

_INDIC_ROWS = {
    "TAUX_DIRECTEUR": "taux d'intérêt directeur",
    "TM_JOUR": "taux du marche monètaire",
}
_FX_ROWS = {"FX_USD": "1 dollar us", "FX_EUR": "1 euro"}


def parse_indicateurs(html: str) -> tuple[date, list[ParsedRate]]:
    """Page « Indicateurs monétaires et financiers quotidiens ». Renvoie (date de mise à jour, taux)."""
    text = _soup(html).get_text(" ", strip=True)
    m = re.search(r"Mis à jour le (\d{2})/(\d{2})/(\d{4})", text)
    if not m:
        raise StructureChanged("bct_indicateurs", "mention « Mis à jour le JJ/MM/AAAA » introuvable")
    updated = date(int(m.group(3)), int(m.group(2)), int(m.group(1)))

    found: dict[str, ParsedRate] = {}
    for tr in _soup(html).find_all("tr"):
        cells = _cells(tr)
        if len(cells) < 3:
            continue
        label = _norm(cells[0])
        for code, needle in (_INDIC_ROWS | _FX_ROWS).items():
            if label.startswith(needle) and code not in found:
                dm = re.fullmatch(r"(\d{2})/(\d{2})", cells[1])
                if not dm:
                    raise StructureChanged("bct_indicateurs", f"date illisible pour {code} : {cells[1]!r}")
                value = parse_fr_number(cells[2])
                if value is None:
                    continue  # « - » : pas de valeur ce jour-là
                found[code] = ParsedRate(code, _infer_year(int(dm.group(1)), int(dm.group(2)), updated), value)

    missing = set(_INDIC_ROWS) - set(found)
    if missing:
        raise StructureChanged("bct_indicateurs", f"lignes attendues absentes : {sorted(missing)}")
    return updated, list(found.values())


# ---------------------------------------------------------------------------- cours.jsp

_FX_HEADING = re.compile(r"Marché des Changes interbancaire\s*\(Opérations en Compte", re.I)


def parse_cours(html: str, wanted: tuple[str, ...] = ("EUR", "USD"),
                optional: tuple[str, ...] = ("MAD", "DZD")) -> list[ParsedRate]:
    """Tableau « Cours moyens des devises cotées … marché des changes interbancaire (opérations en compte
    et au comptant) ». Les cours sont ramenés à 1 unité de devise (la colonne Unité vaut 1, 10, 100…).
    Une devise `optional` absente un jour donné n'empêche pas la lecture des autres."""
    soup = _soup(html)
    for table in soup.find_all("table"):
        rows = table.find_all("tr")
        if not rows or [_norm(c) for c in _cells(rows[0])] != ["monnaie", "sigle", "unité", "valeur"]:
            continue
        context = _preceding_text(table)
        if not _FX_HEADING.search(context):
            continue
        dm = re.search(r"Journée du\s+(\d{2})/(\d{2})/(\d{4})", context)
        if dm is None:
            raise StructureChanged("bct_cours", "date « Journée du » introuvable")
        day = date(int(dm.group(3)), int(dm.group(2)), int(dm.group(1)))
        out: list[ParsedRate] = []
        for tr in rows[1:]:
            cells = _cells(tr)
            if len(cells) != 4 or cells[1] not in (*wanted, *optional):
                continue
            unit = parse_fr_number(cells[2])
            value = parse_fr_number(cells[3])
            if unit is None or value is None or unit == 0:
                raise StructureChanged("bct_cours", f"ligne {cells[1]} illisible : {cells}")
            out.append(ParsedRate(f"FX_{cells[1]}", day, value / unit))
        if not {f"FX_{w}" for w in wanted} <= {r.code for r in out}:
            raise StructureChanged("bct_cours", f"devises attendues absentes : {wanted}")
        return out
    raise StructureChanged("bct_cours", "tableau du marché interbancaire introuvable")


def _preceding_text(table: Tag, limit: int = 60) -> str:
    """Texte situé juste avant le tableau, jusqu'au tableau précédent (titre et date du tableau)."""
    parts: list[str] = []
    for el in table.previous_elements:
        if isinstance(el, Tag) and el.name == "table":
            break
        if isinstance(el, str) and el.strip():
            parts.append(el.strip())
            if len(parts) >= limit:
                break
    return " ".join(reversed(parts))


# ---------------------------------------------------------------------------- séries mensuelles

def parse_monthly_table(html: str, code: str, title_needle: str) -> list[ParsedRate]:
    """Tableaux « mois × années » de la BCT (TMM, taux directeur). Chaque valeur est datée du dernier
    jour du mois. Les cellules vides (mois à venir) sont ignorées."""
    soup = _soup(html)
    if title_needle.lower() not in soup.get_text(" ", strip=True).lower():
        raise StructureChanged(code, f"titre « {title_needle} » introuvable")
    for table in soup.find_all("table"):
        rows = table.find_all("tr")
        header: list[int] | None = None
        out: list[ParsedRate] = []
        for tr in rows:
            cells = _cells(tr)
            if header is None:
                years = [c for c in cells[1:] if re.fullmatch(r"(19|20)\d{2}", c)]
                if cells and _norm(cells[0]) == "indicateurs" and len(years) == len(cells) - 1 and years:
                    header = [int(y) for y in years]
                continue
            if not cells or _norm(cells[0]) not in _MOIS:
                continue
            month = _MOIS[_norm(cells[0])]
            for year, raw in zip(header, cells[1:], strict=False):
                value = parse_fr_number(raw)
                if value is None:
                    continue
                last_day = _last_day(year, month)
                out.append(ParsedRate(code, last_day, value))
        if header and out:
            return out
    raise StructureChanged(code, "tableau mois × années introuvable")


def _last_day(year: int, month: int) -> date:
    if month == 12:
        return date(year, 12, 31)
    return date.fromordinal(date(year, month + 1, 1).toordinal() - 1)
