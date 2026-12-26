"""Intermédiaires en assurance (agents, courtiers, producteurs d'assurance vie) et experts, d'après le rapport
annuel du Comité général des assurances.

Le CGA ne publie pas de liste nominative des courtiers sur son site (vérifié le 21/12/2026 : la rubrique
« Structure du secteur » ne donne que les sociétés d'assurance ; les experts, commissaires d'avaries et actuaires
renvoient aux registres de la FTUSA). Le rapport annuel donne en revanche, chaque année, les effectifs :

- dans le chapitre « Structure du marché » : « un réseau dense d'intermédiaires en assurance (1338 en 2024),
  opérant pour la quasi-totalité en agents mandataires des compagnies (1163), et ce à côté de 66 bureaux de
  courtage ainsi que 109 producteurs d'assurance vie » puis « 1163 experts et 100 commissaires d'avaries » ;
- dans l'annexe « Distribution géographique des intermédiaires » (2008 à 2021) : « AGENTS D'ASSURANCE : 1099 »,
  « COURTIERS EN ASSURANCE : 63 », « PRODUCTEURS D'ASSURANCE VIE : 108 ».

Le texte intégral des rapports est déjà archivé par la source `rapports_texte` : la lecture se fait sans réseau.
Contrôles : quand le chapitre et l'annexe donnent tous deux une valeur, elles doivent être égales ; quand le total
est publié, il doit égaler agents + courtiers + producteurs. Une valeur qui échoue à un contrôle est écartée
(non disponible) et le problème est noté. Rien n'est estimé : un effectif non imprimé reste non disponible."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

N = r"(\d{1,2}[  ]?\d{3}|\d{1,4})"
TOTAL = re.compile(r"intermédiaires\s+en\s+assurance\s*\(\s*" + N + r"\s+en\s+((?:19|20)\d\d)\s*\)", re.I)
AGENTS_TXT = re.compile(r"agents\s*(?:mandataires\s+des\s+compagnies\s*)?\(\s*" + N + r"\s*\)", re.I)
COURTAGE_TXT = re.compile(
    r"(?:" + N + r"\s+bureaux\s+de\s+courtage|bureaux\s+de\s+courtage\s*\(\s*" + N + r"\s+en)", re.I)
PRODUCTEURS_TXT = re.compile(N + r"\s+producteurs\s+d.assurance\s+vie", re.I)
EXPERTS_TXT = re.compile(N + r"\s+experts\s+et\s+" + N + r"\s+commissaires\s+d.avaries", re.I)
AGENTS_ANX = re.compile(r"AGENTS\s+D.ASSURANCE\s*:\s*" + N)
COURTIERS_ANX = re.compile(r"COURTIERS\s+(?:EN|D.)\s*ASSURANCE\s*:\s*" + N)
PRODUCTEURS_ANX = re.compile(r"PRODUCTEURS\s+D.ASSURANCE\s+VIE\s*:\s*" + N)
# rapport 2025 : une puce par métier, les commissaires d'avaries sur la page suivante
EXPERTS_PUCE = re.compile(r"-\s*" + N + r"\s+experts\s+en\s+assurance", re.I)
COMMISSAIRES_PUCE = re.compile(r"-\s*" + N + r"\s+commissaires\s+d.avaries", re.I)
CHAMPS = ("agents", "courtiers", "producteurs_vie", "experts", "commissaires_avaries")


def _n(s: str) -> int:
    return int(re.sub(r"[  ]", "", s))


@dataclass
class Lecture:
    annee: int
    url: str = ""
    total: int | None = None
    valeurs: dict[str, int] = field(default_factory=dict)
    pages: dict[str, int] = field(default_factory=dict)      # champ → page du PDF où il est imprimé
    problemes: list[str] = field(default_factory=list)


def lire(pages: list[str], annee: int) -> Lecture:
    out = Lecture(annee)
    texte: dict[str, tuple[int, int]] = {}   # champ → (valeur, page) lus dans le chapitre
    annexe: dict[str, tuple[int, int]] = {}  # champ → (valeur, page) lus dans l'annexe
    for i, p in enumerate(pages, start=1):
        m = TOTAL.search(p)
        if m and int(m.group(2)) == annee and "total" not in texte:
            texte["total"] = (_n(m.group(1)), i)
            bloc = p[m.end(): m.end() + 900]
            for champ, rx in (("agents", AGENTS_TXT), ("courtiers", COURTAGE_TXT),
                              ("producteurs_vie", PRODUCTEURS_TXT)):
                mm = rx.search(bloc)
                if mm:
                    texte[champ] = (_n(next(g for g in mm.groups() if g)), i)
            mm = EXPERTS_TXT.search(p[m.end(): m.end() + 2500])
            if mm:
                texte["experts"] = (_n(mm.group(1)), i)
                texte["commissaires_avaries"] = (_n(mm.group(2)), i)
            for champ, rx in (("experts", EXPERTS_PUCE), ("commissaires_avaries", COMMISSAIRES_PUCE)):
                for j, bloc in ((i, p[m.end():]), (i + 1, pages[i] if i < len(pages) else "")):
                    mm = rx.search(bloc)
                    if mm and champ not in texte:
                        texte[champ] = (_n(mm.group(1)), j)
        for champ, rx in (("agents", AGENTS_ANX), ("courtiers", COURTIERS_ANX), ("producteurs_vie", PRODUCTEURS_ANX)):
            mm = rx.search(p)
            if mm and champ not in annexe:
                annexe[champ] = (_n(mm.group(1)), i)
    for champ in CHAMPS:
        a, b = texte.get(champ), annexe.get(champ)
        if a and b and a[0] != b[0]:
            out.problemes.append(f"{champ} : {a[0]} dans le chapitre (p. {a[1]}) et {b[0]} dans l'annexe (p. {b[1]})")
            continue
        v = a or b
        if v:
            out.valeurs[champ], out.pages[champ] = v
    if "total" in texte:
        tot, page = texte["total"]
        parts = [out.valeurs.get(k) for k in ("agents", "courtiers", "producteurs_vie")]
        if all(x is not None for x in parts) and sum(parts) != tot:  # type: ignore[arg-type]
            somme = sum(parts)  # type: ignore[arg-type]
            out.problemes.append(f"total {tot} (p. {page}) différent de agents + courtiers + producteurs = {somme}")
        else:
            out.total, out.pages["total"] = tot, page
    return out


def intermediaires_cga(rapports_dir: Path) -> dict[int, Lecture]:
    """Effectifs par exercice, d'après les rapports annuels du CGA archivés (fichiers cga-AAAA.json)."""
    out: dict[int, Lecture] = {}
    for f in sorted(rapports_dir.glob("cga-*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        pages = [p if isinstance(p, str) else str(p.get("texte") or p.get("text") or "") for p in d.get("pages", [])]
        lec = lire(pages, int(d["annee"]))
        lec.url = str(d.get("url") or "")
        if lec.valeurs or lec.total is not None or lec.problemes:
            out[lec.annee] = lec
    return out


def build(rapports_dir: Path) -> dict[str, Any]:
    """Bloc publié dans agents.json : une ligne par exercice, chaque valeur avec sa page."""
    lectures = intermediaires_cga(rapports_dir)
    return {
        "source_id": "cga_rapports",
        "methode": ("Rapport annuel du CGA : chapitre « Structure du marché » (intermédiaires, agents, bureaux de "
                    "courtage, producteurs d'assurance vie, experts, commissaires d'avaries) et annexe « Distribution "
                    "géographique des intermédiaires ». Une valeur imprimée différemment aux deux endroits, ou un "
                    "total différent de la somme, est écartée. Aucune liste nominative des courtiers n'est publiée "
                    "par le CGA."),
        "annees": [
            {"annee": y, "url": lec.url, "total": lec.total, **{k: lec.valeurs.get(k) for k in CHAMPS},
             "pages": lec.pages, "problemes": lec.problemes}
            for y, lec in sorted(lectures.items())
        ],
    }
