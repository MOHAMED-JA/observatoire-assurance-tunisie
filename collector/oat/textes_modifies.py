"""Textes modifiés ou abrogés depuis la copie que publie la source.

La FTUSA et le CGA gardent en ligne la première version de textes modifiés depuis ; la version à jour se lit dans le
code des assurances du CGA, qui signale chaque changement (« Abrogé et remplacé par l'arrêté du … »). Ces changements,
relevés dans le code, sont notés dans `data/reference/textes_modifies.json`. Chacun porte un `repere` par langue : un
passage du texte à jour, qui permet d'y mener le lecteur. Un repère introuvable ou répété est signalé dans le journal ;
le changement est alors publié sans lien."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

log = logging.getLogger(__name__)
FICHIER = Path(__file__).resolve().parents[2] / "data" / "reference" / "textes_modifies.json"
CODE = "code-assurances"


def _bloc(fichier: Path, passage: str) -> int | None:
    """Position du seul bloc qui contient ce passage ; None s'il est absent ou répété."""
    if not fichier.exists():
        return None
    blocs = json.loads(fichier.read_text(encoding="utf-8"))["blocs"]
    ici = [i for i, b in enumerate(blocs) if passage in str(b.get("x", ""))]
    return ici[0] if len(ici) == 1 and str(blocs[ici[0]]["x"]).count(passage) == 1 else None


def _changement(c: dict[str, Any], textes_dir: Path) -> dict[str, Any]:
    dans = str(c.get("dans", CODE))
    blocs: dict[str, int] = {}
    for langue, passage in c["repere"].items():
        i = _bloc(textes_dir / f"{dans}.{langue}.json", passage)
        if i is None:
            log.warning("repère introuvable ou répété dans %s (%s) : %.60s", dans, langue, passage)
        else:
            blocs[langue] = i
    return {**{k: v for k, v in c.items() if k != "repere"}, "dans": dans, "blocs": blocs}


def annoter(docs: list[dict[str, Any]], textes_dir: Path, fichier: Path = FICHIER) -> None:
    """Ajoute à chaque document concerné `modifie_depuis` : statut et liste des changements que sa copie n'a pas."""
    par_slug = {str(d["slug"]): d for d in docs}
    if CODE not in par_slug or not fichier.exists():
        return
    for slug, t in json.loads(fichier.read_text(encoding="utf-8"))["textes"].items():
        if slug not in par_slug:
            log.warning("texte modifié absent de la réglementation : %s", slug)
            continue
        par_slug[slug]["modifie_depuis"] = {
            "statut": t["statut"], "changements": [_changement(c, textes_dir) for c in t["changements"]]}
