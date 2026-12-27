"""Relectures des textes officiels sur l'image du PDF.

Certains PDF affichent des chiffres justes mais contiennent, dans leur couche texte, d'autres chiffres (table de
caractères fausse) ; d'autres ont des tableaux que l'OCR ne sait pas lire, ou un texte posé par un scanner, plein de
fautes. Les passages concernés sont relus sur l'image du PDF et notés dans `data/reference/relectures.json` :

- `remplacements` : quelques passages corrigés (`avant` → `apres`) ;
- `texte` : le document entier, relu ligne à ligne, rangé dans `data/reference/textes_relus/`.

Le même fichier donne les `extraits` : une page du Journal officiel porte souvent la fin d'un autre texte, des
nominations, le début du texte suivant. Seuls les textes annoncés par la source sont gardés, de leur titre (`titre`) au
début du texte qui les suit (`fin`).

Rien ne s'applique à un fichier autre que celui qui a été relu (même empreinte SHA-256), ni si un passage n'est pas
trouvé exactement une fois ; le texte extrait reste alors tel quel et l'écart est signalé dans le journal."""

from __future__ import annotations

import json
import logging
import re
from functools import cache
from pathlib import Path
from typing import Any, NamedTuple

log = logging.getLogger(__name__)
FICHIER = Path(__file__).resolve().parents[2] / "data" / "reference" / "relectures.json"
TEXTES = FICHIER.parent / "textes_relus"


class Relu(NamedTuple):
    blocs: list[dict[str, Any]]
    date: str | None = None  # jour de la relecture, None si aucune ne s'applique
    integral: bool = False  # le document entier a été relu, pas seulement quelques passages


@cache
def charger(fichier: Path = FICHIER, liste: str = "textes") -> dict[str, dict[str, Any]]:
    """Relectures (`textes`) ou extraits (`extraits`) par adresse du PDF ; vide si le fichier n'existe pas."""
    if not fichier.exists():
        return {}
    return {str(t["url"]): t for t in json.loads(fichier.read_text(encoding="utf-8")).get(liste, [])}


def texte_relu(nom: str, dossier: Path = TEXTES) -> list[dict[str, Any]]:
    """Blocs d'un document relu en entier."""
    return list(json.loads((dossier / f"{nom}.json").read_text(encoding="utf-8"))["blocs"])


def _positions(blocs: list[dict[str, Any]], passage: str) -> tuple[int, int, int, int] | None:
    """Bloc et position du début puis de la fin d'un passage, qui peut courir sur plusieurs blocs ou lignes ; None s'il
    n'est pas trouvé exactement une fois."""
    textes = [str(b.get("x", "")) for b in blocs]
    tout = " ".join(textes).replace("\n", " ")  # une espace entre deux blocs, comme à la ligne
    debut = tout.find(passage)
    if debut < 0 or tout.find(passage, debut + 1) >= 0:
        return None

    def dans(pos: int) -> tuple[int, int]:
        for i, t in enumerate(textes):
            if pos <= len(t):
                return i, pos
            pos -= len(t) + 1
        raise ValueError(pos)

    return (*dans(debut), *dans(debut + len(passage)))


def extraire(blocs: list[dict[str, Any]], url: str, sha256: str | None,
             extraits: dict[str, dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """Blocs des seuls textes annoncés par la source, chacun sous son titre, ou les blocs inchangés."""
    e = (charger(liste="extraits") if extraits is None else extraits).get(url)
    if e is None or not blocs:
        return blocs
    if e["sha256"] != sha256:
        log.warning("extrait à refaire, le PDF a changé : %s", url)
        return blocs
    out: list[dict[str, Any]] = []
    for p in e["passages"]:
        titre = _positions(blocs, p["titre"])
        fin = _positions(blocs, p["fin"]) if p.get("fin") else (len(blocs), 0, 0, 0)
        if titre is None or fin is None or fin[:2] < titre[2:]:
            log.warning("extrait non appliqué, passage introuvable ou répété dans %s : %.60s", url, p["titre"])
            return blocs
        _, _, i, apres = titre  # le texte commence après son titre
        j, avant = fin[:2]
        out.append({"t": "h", "x": re.sub(r"\s*\(\d\)\s*\.?$", "", p["titre"]), "n": 1})  # sans l'appel de note
        for k in range(i, min(j + 1, len(blocs))):
            b = blocs[k]
            x = str(b.get("x", ""))[apres if k == i else 0:avant if k == j else None].strip()
            if k > i:
                out += [{**b, "x": x}] if x or (k < j and b.get("t") == "a") else []
            else:  # suite de la ligne du titre : elle n'appartient plus à l'article ou à l'intitulé où elle a été lue
                out += [{"t": "p", "x": ligne} for ligne in x.split("\n") if re.search(r"\w", ligne)]
    return out


def appliquer(blocs: list[dict[str, Any]], url: str, sha256: str | None,
              relectures: dict[str, dict[str, Any]] | None = None, dossier: Path = TEXTES) -> Relu:
    """Blocs corrigés et date de la relecture, ou les blocs inchangés si aucune relecture ne s'applique."""
    r = (charger() if relectures is None else relectures).get(url)
    if r is None or not (blocs or r.get("texte")):
        return Relu(blocs)
    if r["sha256"] != sha256:
        log.warning("relecture à refaire, le PDF a changé : %s", url)
        return Relu(blocs)
    if r.get("texte"):
        return Relu(texte_relu(str(r["texte"]), dossier), str(r["relu_le"]), integral=True)
    out = [dict(b) for b in blocs]
    for rempl in r["remplacements"]:
        ici = [b for b in out if rempl["avant"] in str(b.get("x", ""))]
        if len(ici) != 1 or str(ici[0]["x"]).count(rempl["avant"]) != 1:
            log.warning("relecture non appliquée, passage introuvable ou répété dans %s : %.60s", url, rempl["avant"])
            return Relu(blocs)
        ici[0]["x"] = str(ici[0]["x"]).replace(rempl["avant"], rempl["apres"])
    return Relu(out, str(r["relu_le"]))
