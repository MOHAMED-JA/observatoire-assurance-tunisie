"""Export `agents.json` : agents d'assurance par gouvernorat et par société, pour chaque rapport annuel du CGA
lu (le plus récent à la racine, tous dans `exercices`). Les rapports plus récents publiés mais pas encore lus sont
signalés, pour que la page dise toujours de quel exercice viennent les chiffres."""

from __future__ import annotations

import re
from typing import Any

from oat.db import Store
from oat.gouvernorats import GOUVERNORATS


def build_agents(store: Store) -> dict[str, Any]:
    years = sorted(store.agents_years())
    reports = []
    for r in store.conn.execute("SELECT titre, url FROM news WHERE source_id='cga_rapports'"):
        y = re.search(r"(?:19|20)\d{2}", r["titre"])
        if y:
            reports.append({"annee": int(y.group(0)), "url": r["url"]})
    if not years:
        return {"annee": None, "rapports_non_lus": sorted(reports, key=lambda x: -x["annee"])[:3]}
    annee = years[-1]
    exercices = [_exercice(store, y) for y in reversed(years)]
    historique = [{"annee": int(y), "total": int(t)} for y, t in store.conn.execute(
        "SELECT annee, MAX(total_publie) FROM agents_repartition GROUP BY annee ORDER BY annee")]
    latest = exercices[0]
    return {
        **latest,
        "historique": historique,
        "rapports_non_lus": sorted((r for r in reports if r["annee"] > annee), key=lambda x: -x["annee"]),
        # tous les exercices lus, du plus récent au plus ancien (le premier est aussi repris à la racine)
        "exercices": exercices,
    }


def _exercice(store: Store, annee: int) -> dict[str, Any]:
    rows = [dict(r) for r in store.conn.execute(
        "SELECT * FROM agents_repartition WHERE annee=? ORDER BY id", (annee,))]
    first = rows[0]
    societes: dict[str, dict[str, Any]] = {}
    gouv = dict.fromkeys(GOUVERNORATS, 0)
    for r in rows:
        s = societes.setdefault(r["societe"], {"nom_publie": r["societe"], "company_id": r["company_id"],
                                                "total": 0, "valeurs": {}})
        s["valeurs"][r["gouvernorat"]] = r["nombre"]
        s["total"] += r["nombre"]
        gouv[r["gouvernorat"]] += r["nombre"]
    return {
        "annee": annee,
        "source_id": first["source_id"],
        "url_document": first["url_document"],
        "page": first["page_document"],
        "date_collecte": first["date_collecte"],
        "total": first["total_publie"],
        "gouvernorats": [{"code": c, "nom_fr": fr, "nom_ar": ar, "total": gouv[c]}
                         for c, (fr, ar, _) in GOUVERNORATS.items()],
        "societes": sorted(societes.values(), key=lambda s: (-s["total"], s["nom_publie"])),
    }
