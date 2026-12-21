"""Export `agents.json` : agents d'assurance par gouvernorat et par société, pour chaque rapport annuel du CGA
lu (le plus récent à la racine, tous dans `exercices`). Les rapports plus récents publiés mais pas encore lus sont
signalés, pour que la page dise toujours de quel exercice viennent les chiffres."""

from __future__ import annotations

import json
import re
from typing import Any

from oat import config
from oat.db import Store
from oat.gouvernorats import GOUVERNORATS
from oat.intermediaires import build as build_intermediaires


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
    inter = _intermediaires({int(e["annee"]): e.get("total") for e in exercices})
    return {
        **latest,
        "population": population(),
        "historique": historique,
        "rapports_non_lus": sorted((r for r in reports if r["annee"] > annee), key=lambda x: -x["annee"]),
        # tous les exercices lus, du plus récent au plus ancien (le premier est aussi repris à la racine)
        "exercices": exercices,
        # effectifs d'intermédiaires et d'experts cités par le rapport annuel du CGA (tous les exercices lus)
        "intermediaires": inter,
    }


def _intermediaires(totaux_agents: dict[int, Any]) -> dict[str, Any]:
    """Effectifs du rapport CGA ; contrôle croisé : le nombre d'agents doit égaler le total du tableau par
    gouvernorat du même exercice, sinon la valeur est écartée."""
    inter = build_intermediaires(config.RAPPORTS_DIR)
    for a in inter["annees"]:
        t = totaux_agents.get(a["annee"])
        if a["agents"] is not None and t is not None and int(t) != a["agents"]:
            a["problemes"].append(f"agents {a['agents']} différent du tableau par gouvernorat ({t})")
            a["agents"] = None
            a["total"] = None
    return inter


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


def population() -> dict[str, Any] | None:
    """Population par gouvernorat (INS, RGPH 2024), pour la densité d'agents : fichier de référence vérifié
    (data/reference), contrôlé à nouveau ici (24 gouvernorats, somme égale au total annoncé)."""
    path = config.DATA_DIR / "reference" / "population_2024.json"
    if not path.exists():
        return None
    ref = json.loads(path.read_text("utf-8"))
    pop = ref["population"]
    if sorted(pop) != sorted(GOUVERNORATS) or sum(pop.values()) != 11_972_169:
        raise ValueError("population de référence incohérente (24 gouvernorats, total 11 972 169)")
    return {k: ref[k] for k in ("source", "url", "page", "date_reference", "verifie_le")} | {"valeurs": pop}
