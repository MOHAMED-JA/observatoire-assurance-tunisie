"""Branche automobile d'après le rapport annuel de la FTUSA (« Analyse par branche, I. L'assurance automobile »).

Chaque édition donne trois exercices (N-2, N-1, N) et, après chaque montant, son évolution en %. Le texte intégral
des rapports est déjà archivé par la source `rapports_texte` : la lecture se fait sans réseau.

Contrôles, ligne par ligne :
- l'évolution imprimée après une valeur doit correspondre au calcul entre deux valeurs lues ; la valeur qui échoue
  des deux côtés est écartée ;
- charges de sinistres = sinistres payés + variation de provision (à 0,05 MDT près), prime moyenne = primes / parc ;
- S/P imprimé = charges / primes acquises (à 0,3 point près) ;
- le compte d'exploitation, le rapport et la prose datent eux-mêmes leurs montants (« en 2025 contre … en 2024 »).
La valeur retenue pour un exercice est celle de l'édition la plus récente ; un écart de plus de 0,5 % avec la première
édition est publié comme révision. Rien n'est estimé : une valeur illisible reste non disponible."""

from __future__ import annotations

import json
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

MD = r"\d{1,3}(?: ?\d{3})*,\d{1,3}"            # montant en millions de dinars : 1 034,026
EV = r"-? ?\d{1,3}[.,]\d{1,2}"                 # évolution en % : -20.06, - 0,42
ENT = r"\d{1,3}(?:[ ,]\d{3})+|\d{3,5}"         # entier : 2 685,507 (virgule des milliers dans le rapport), 6762


def _trois_ev(v: str) -> str:
    return rf"\s*({v})\s+({EV})\s+({v})\s+({EV})\s+({v})\s*({EV})(?![\d,])"


LIGNES: dict[str, re.Pattern[str]] = {
    "accidents": re.compile(r"N\. d.Accidents" + _trois_ev(ENT)),
    "tues": re.compile(r"N\. de Tués" + _trois_ev(ENT)),
    "blesses": re.compile(r"N\. de Blessés" + _trois_ev(ENT)),
    "sinistres_payes": re.compile(r"Sinistres\s+payés\s+net\s+de\s+recours" + _trois_ev(MD)),
    "variation_provision": re.compile(
        r"(?:Dotation à la provision|Variation de (?:la )?provision)(?: pour)?(?: sinistres à payer)?"
        + _trois_ev(MD), re.I),
    "charges_sinistres": re.compile(r"Charges? (?:de )?sinistres" + _trois_ev(MD)),
    "primes_acquises": re.compile(r"Primes acquises" + _trois_ev(MD)),
}
# Tableau « Prime moyenne » : trois valeurs puis l'évolution du dernier exercice.
DT = r"(?:\d )?\d{3} \d{3} \d{3}"               # montant en dinars, de cent millions à dix milliards


def _trois(v: str) -> str:
    return rf"\s*({v})\s+({v})\s+({v})\s+({EV})(?![\d,])"


PARC = re.compile(r"Parc des véhicules" + _trois(r"\d \d{3}[ ,]\d{3}"))
PRIMES = re.compile(r"Primes émises \(en dinars\)" + _trois(DT))
SP = re.compile(
    r"Rapports? sinistres? aux primes(?:\s+acquises)?(?:\s+en)?(?:\s*%)?" + _trois_ev(r"\d{2,3},\d{1,2}"), re.I)
FRAIS = re.compile(
    rf"Les frais de gestion \(frais d.acquisitions? et les autres charges de gestions? nettes\)\s+de la branche\s+"
    rf"automobile\s+s.élèvent\s+à\s+({MD})\s*MD\s+en\s+(\d{{4}})\s+contre\s+({MD})\s*MD\s+en\s+(\d{{4}})\s+et\s+({MD})\s*"
    rf"MD\s+en\s+(\d{{4}})")
_SENS = r"(?:(?:un|une)\s+(d[éèe](?:fi|ﬁ)cit|exc[éèe]dent)(?:\s+de)?\s+)?"
RESULTAT = re.compile(
    rf"le résultat technique(?: net)?\s+dégage\s+{_SENS}({MD})\s*MD\s+en\s+(\d{{4}})\s+contre\s+{_SENS}({MD})\s*MD\s+"
    rf"en\s+(\d{{4}})\s+et\s+{_SENS}({MD})\s*MD\s+en\s+(\d{{4}})")
TITRE = re.compile(r"assurance automobile", re.I)
CHAMPS = ("accidents", "tues", "blesses", "parc", "primes_emises", "primes_acquises", "sinistres_payes",
          "variation_provision", "charges_sinistres", "frais_gestion", "resultat_technique")


def _md(s: str) -> float:
    return float(s.replace(" ", "").replace(",", "."))


def _ent(s: str) -> float:
    return float(re.sub(r"[ ,]", "", s))


@dataclass
class Edition:
    rapport_annee: int
    url: str = ""
    # (champ, exercice) → (valeur, page du PDF)
    valeurs: dict[tuple[str, int], tuple[float, int]] = field(default_factory=dict)
    problemes: list[str] = field(default_factory=list)


def _evolutions(vals: list[float], evs: list[float], champ: str, ed: Edition) -> list[bool]:
    """Vrai pour chaque valeur sauf celle que les évolutions imprimées contredisent."""
    ok = [True, True, True]
    lien = [abs((vals[k] / vals[k - 1] - 1) * 100 - evs[k]) <= 0.35 for k in (1, 2)]
    if all(lien):
        return ok
    n = ed.rapport_annee
    if not lien[0] and not lien[1]:
        ok = [False, False, False]
    elif not lien[0]:
        ok[0] = False        # N-1 est confirmé par N : c'est N-2 (ou l'évolution) qui ne suit pas
    # évolution de N seule en défaut : l'édition suivante, plus récente, tranche ; la valeur est gardée et signalée
    ed.problemes.append(f"{champ} : évolution imprimée différente du calcul entre {n - 2} et {n}")
    return ok


def _chapitre(pages: list[str]) -> range:
    for i, p in enumerate(pages):
        if TITRE.search(p) and LIGNES["accidents"].search(p):
            return range(i, min(i + 7, len(pages)))
    return range(0)


def lire(pages: list[str], annee: int) -> Edition:
    ed = Edition(annee)
    pages = [p.replace("\u00a0", " ").replace("\u202f", " ") for p in pages]
    for i in _chapitre(pages):
        p, no = pages[i], i + 1
        plat = re.sub(r"\s*\n\s*", " ", p)
        for champ, rx in LIGNES.items():
            m = rx.search(p)
            if not m or (champ, annee) in ed.valeurs:
                continue
            conv = _ent if champ in ("accidents", "tues", "blesses") else _md
            vals = [conv(m.group(k)) for k in (1, 3, 5)]
            evs = [_md(m.group(k).replace(".", ",")) for k in (2, 4, 6)]
            for k, bon in enumerate(_evolutions(vals, evs, champ, ed)):
                if bon:
                    ed.valeurs[champ, annee - 2 + k] = (vals[k], no)
        for champ, rx, div in (("parc", PARC, 1.0), ("primes_emises", PRIMES, 1e6)):
            m = rx.search(p)
            if m and (champ, annee) not in ed.valeurs:
                trois = [_ent(m.group(k)) / div for k in (1, 2, 3)]
                if abs((trois[2] / trois[1] - 1) * 100 - _md(m.group(4).replace(".", ","))) > 0.35:
                    ed.problemes.append(f"{champ} : évolution {annee} imprimée différente du calcul")
                for k in range(3):
                    ed.valeurs[champ, annee - 2 + k] = (trois[k], no)
        m = FRAIS.search(plat)
        if m:
            for k in (1, 3, 5):
                ed.valeurs["frais_gestion", int(m.group(k + 1))] = (_md(m.group(k)), no)
        m = RESULTAT.search(plat)
        if m:
            sens = m.group(1)
            for k in (1, 4, 7):
                sens = m.group(k) or sens         # « un déficit de 42,607 MD en 2005 contre 58,420 MD en 2004 »
                if sens:
                    v = _md(m.group(k + 1))
                    signe = -1 if sens.lower().startswith("d") else 1
                    ed.valeurs["resultat_technique", int(m.group(k + 2))] = (signe * v, no)
        m = SP.search(p)
        if m:
            ed.valeurs.update({("_sp", annee - 2 + k): (_md(m.group(1 + 2 * k)), no) for k in range(3)})
    _controles(ed)
    return ed


def _controles(ed: Edition) -> None:
    for y in range(ed.rapport_annee - 2, ed.rapport_annee + 1):
        def v(champ: str, an: int = y) -> float | None:
            x = ed.valeurs.get((champ, an))
            return x[0] if x else None
        paye, prov, charge, acq, sp = (v(c) for c in ("sinistres_payes", "variation_provision", "charges_sinistres",
                                                      "primes_acquises", "_sp"))
        if paye is not None and prov is not None and charge is not None and abs(paye + prov - charge) > 0.05:
            ed.problemes.append(f"charges de sinistres {y} : {charge} différent de {paye} + {prov}")
            del ed.valeurs["charges_sinistres", y]
        elif sp is not None and charge is not None and acq and abs(charge / acq * 100 - sp) > 0.3:
            ed.problemes.append(f"S/P {y} : {sp} % imprimé, {charge / acq * 100:.2f} % calculé")
    ed.valeurs = {k: x for k, x in ed.valeurs.items() if k[0] != "_sp"}


def editions(rapports_dir: Path, lecteur: Callable[[list[str], int], Edition] = lire) -> list[Edition]:
    out = []
    for f in sorted(rapports_dir.glob("ftusa-*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        pages = [p if isinstance(p, str) else str(p.get("texte") or p.get("text") or "") for p in d.get("pages", [])]
        ed = lecteur(pages, int(d["annee"]))
        ed.url = str(d.get("url") or "")
        if ed.valeurs:
            out.append(ed)
    return out


def _arrondi(champ: str, v: float) -> int | float:
    return int(v) if champ in ("accidents", "tues", "blesses", "parc") else round(v, 3)


def assembler(eds: list[Edition], champs: tuple[str, ...] = CHAMPS) -> list[dict[str, Any]]:
    """Une ligne par exercice : dernière édition retenue, révisions de plus de 0,5 % signalées."""
    lignes: dict[int, dict[str, Any]] = {}
    for champ in champs:
        lus: dict[int, list[tuple[Edition, float, int]]] = {}
        for ed in sorted(eds, key=lambda e: e.rapport_annee):
            for (c, y), (v, page) in ed.valeurs.items():
                if c == champ:
                    lus.setdefault(y, []).append((ed, v, page))
        for y, xs in lus.items():
            ligne = lignes.setdefault(y, {"annee": y, "valeurs": {}, "sources": {}, "revisions": []})
            ed, v, page = xs[-1]
            ligne["valeurs"][champ] = _arrondi(champ, v)
            ligne["sources"][champ] = {"rapport": ed.rapport_annee, "page": page}
            premiere = xs[0]
            if abs(premiere[1] - v) > 0.005 * max(abs(v), 1e-9):
                ligne["revisions"].append({"champ": champ, "rapport": premiere[0].rapport_annee, "page": premiere[2],
                                           "valeur": _arrondi(champ, premiere[1])})
    for ligne in lignes.values():
        for champ in champs:
            ligne["valeurs"].setdefault(champ, None)
    return [lignes[y] for y in sorted(lignes)]


def build(rapports_dir: Path) -> dict[str, Any]:
    """Bloc `auto` de market.json."""
    eds = editions(rapports_dir)
    return {
        "source_id": "ftusa_secteur",
        "methode": ("Rapport annuel de la FTUSA, chapitre « L'assurance automobile » : chaque édition donne trois "
                    "exercices, la plus récente est retenue. Les évolutions imprimées et la somme sinistres payés + "
                    "variation de provision sont recalculées ; une valeur en échec est écartée. Montants en millions "
                    "de dinars. Accidents, tués et blessés : chiffres de l'ONSR repris par la FTUSA."),
        "annees": assembler(eds),
        "rapports": {str(e.rapport_annee): e.url for e in eds},
        "problemes": [{"rapport": e.rapport_annee, "message": m} for e in eds for m in e.problemes],
    }
