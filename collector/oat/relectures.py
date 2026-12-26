"""Relectures vérifiées à l'œil des textes officiels.

Certains PDF affichent des chiffres justes mais contiennent, dans leur couche texte, d'autres chiffres (table de
caractères fausse) ; d'autres ont des tableaux que l'OCR ne sait pas lire. Les passages concernés sont relus sur l'image
du PDF et notés dans `data/reference/relectures.json`. Une relecture ne s'applique qu'au fichier qui a été relu (même
empreinte SHA-256) et si chaque passage erroné est trouvé exactement une fois ; sinon le texte extrait reste tel quel et
l'écart est signalé dans le journal."""

from __future__ import annotations

import json
import logging
from functools import cache
from pathlib import Path
from typing import Any

log = logging.getLogger(__name__)
FICHIER = Path(__file__).resolve().parents[2] / "data" / "reference" / "relectures.json"


@cache
def charger(fichier: Path = FICHIER) -> dict[str, dict[str, Any]]:
    """Relectures par adresse du PDF ; dictionnaire vide si le fichier n'existe pas."""
    if not fichier.exists():
        return {}
    return {str(t["url"]): t for t in json.loads(fichier.read_text(encoding="utf-8"))["textes"]}


def appliquer(blocs: list[dict[str, Any]], url: str, sha256: str | None,
              relectures: dict[str, dict[str, Any]] | None = None) -> tuple[list[dict[str, Any]], str | None]:
    """Blocs corrigés et date de la relecture, ou les blocs inchangés et None si aucune relecture ne s'applique."""
    r = (charger() if relectures is None else relectures).get(url)
    if r is None or not blocs:
        return blocs, None
    if r["sha256"] != sha256:
        log.warning("relecture à refaire, le PDF a changé : %s", url)
        return blocs, None
    out = [dict(b) for b in blocs]
    for rempl in r["remplacements"]:
        ici = [b for b in out if rempl["avant"] in str(b.get("x", ""))]
        if len(ici) != 1 or str(ici[0]["x"]).count(rempl["avant"]) != 1:
            log.warning("relecture non appliquée, passage introuvable ou répété dans %s : %.60s", url, rempl["avant"])
            return blocs, None
        ici[0]["x"] = str(ici[0]["x"]).replace(rempl["avant"], rempl["apres"])
    return out, str(r["relu_le"])
