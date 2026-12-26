"""Effectifs (nombre d'employés) de chaque compagnie, lus dans le rapport annuel du Comité général des assurances.

Le rapport annuel du CGA publie en annexe le tableau « Principaux indicateurs du secteur d'assurance par
compagnie » : primes, indemnisations, provisions, résultats, capital, fonds propres, placements et « nombre
d'employés » (suivi, certaines années, du nombre d'agents). Le texte intégral des rapports est déjà archivé par la
source `rapports_texte` (un fichier JSON par rapport) : la lecture se fait donc sans réseau.

Contrôles : chaque ligne doit porter le même nombre de valeurs que la ligne TOTAL, et la somme des effectifs lus
doit égaler l'effectif TOTAL publié ; sinon l'exercice entier est écarté (non disponible). Rien n'est estimé."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from oat.referentiel import company_key

TITRE = re.compile(r"PRINCIPAUX\s+INDICATEURS\s+DU\s+SECTEUR\s+D.ASSURANCE\s+PAR\s+COMPAGNIE", re.I)
EMPLOYES = re.compile(r"D.EMPLOY[EÉ]S", re.I)
AGENTS = re.compile(r"DES\s+AGENTS|D.ASSURANCE\s*$", re.I | re.M)
NOMBRE = re.compile(r"-?\d{1,3}(?:[  ]\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?|(?<![\w,])-(?![\w,])")
NOM = re.compile(r"^[A-ZÉÈ][A-ZÉÈ'’ .&\-]*[A-Z]$")

# graphies du tableau CGA qui ne mènent pas d'elles-mêmes à la clé de la société
VARIANTES = {"ATTAKAFULIA": "AT TAKAFULIA"}


@dataclass
class Lecture:
    annee: int
    effectifs: dict[str, int] = field(default_factory=dict)   # clé société → effectif
    total: int | None = None
    page: int | None = None
    url: str = ""
    problemes: list[str] = field(default_factory=list)


def _nombre(tok: str) -> float | None:
    if tok == "-":
        return None
    return float(re.sub(r"[  ]", "", tok).replace(",", "."))


def _cle(nom: str) -> str:
    k = company_key(nom)
    return VARIANTES.get(k, k)


def lire(pages: list[str], annee: int) -> Lecture:
    """Lit le tableau dans les pages d'un rapport (première page qui le porte, version française)."""
    out = Lecture(annee)
    for i, texte in enumerate(pages):
        if not (TITRE.search(texte) and EMPLOYES.search(texte)):
            continue
        lignes = [ln.strip() for ln in texte.splitlines()]
        tot = next((ln for ln in lignes if ln.upper().startswith("TOTAL")), None)
        if tot is None:
            continue
        n_tot = len(NOMBRE.findall(tot[5:]))
        avec_agents = bool(AGENTS.search(texte[: texte.find(tot)]))
        idx = n_tot - (2 if avec_agents else 1)            # colonne « nombre d'employés »
        vals_tot = [_nombre(t) for t in NOMBRE.findall(tot[5:])]
        out.page = i + 1
        t_emp = vals_tot[idx] if 0 <= idx < len(vals_tot) else None
        out.total = int(t_emp) if t_emp is not None else None
        incompletes: list[tuple[str, int]] = []             # lignes aux cases vides : (clé, dernière valeur)
        for j, ln in enumerate(lignes):
            if ln.upper().startswith("TOTAL"):
                break
            m = re.match(r"^(.*?)\s*(\(\d\))?\s+(?=-?\d|-\s)", ln)
            if not m:
                continue
            toks = NOMBRE.findall(ln[m.end():])
            nom = re.sub(r"\s*\(\*\)$", "", m.group(1).strip())
            if len(toks) != n_tot:
                dernier = _nombre(toks[-1]) if toks and "," not in toks[-1] else None
                if not avec_agents and len(toks) > n_tot // 2 and dernier is not None and NOM.match(nom):
                    incompletes.append((_cle(nom), int(dernier)))
                continue
            if not nom:                                     # « (4) 39,016 … » : le nom est sur la ligne voisine
                voisins = [x for x in (lignes[j + 1] if j + 1 < len(lignes) else "", lignes[j - 1]) if NOM.match(x)]
                nom = voisins[0] if voisins else ""
            if not NOM.match(nom.replace("(", "").replace(")", "").strip()):
                continue
            v = _nombre(toks[idx])
            if v is None:
                continue                                    # société sans activité cette année
            out.effectifs[_cle(nom)] = int(v)
        # société aux indicateurs provisoires non publiés (cases vides) : son effectif, dernière valeur de la ligne,
        # n'est retenu que si la somme retombe alors exactement sur le total publié
        if incompletes and sum(out.effectifs.values()) + sum(v for _, v in incompletes) == out.total:
            out.effectifs.update(incompletes)
        break
    if out.page is None:
        out.problemes.append("tableau des principaux indicateurs par compagnie introuvable")
    elif out.total is None or sum(out.effectifs.values()) != out.total:
        out.problemes.append(f"somme des effectifs lus ({sum(out.effectifs.values())}) différente du total publié "
                             f"({out.total}) : exercice écarté")
        out.effectifs = {}
    return out


def effectifs_cga(rapports_dir: Path) -> dict[int, Lecture]:
    """Effectifs par exercice, d'après les rapports annuels du CGA archivés (fichiers cga-AAAA.json)."""
    out: dict[int, Lecture] = {}
    for f in sorted(rapports_dir.glob("cga-*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        pages = [p if isinstance(p, str) else str(p.get("texte") or p.get("text") or "") for p in d.get("pages", [])]
        lec = lire(pages, int(d["annee"]))
        lec.url = str(d.get("url") or "")
        out[lec.annee] = lec
    return out
