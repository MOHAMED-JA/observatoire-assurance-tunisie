"""Export public : fichiers JSON lus par le site (génération statique). Seules les valeurs courantes, hors
quarantaine, sont exportées, chacune avec sa source et ses dates."""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from oat import __version__, config
from oat.catalog import RELECTURE_JOURS
from oat.db import Store, now_iso
from oat.export_agents import build_agents
from oat.export_analyse import build_analysis
from oat.export_benchmark import build_benchmark
from oat.export_changes import build_changes
from oat.export_lois_finances import build_lois_finances
from oat.export_maroc import build_maroc
from oat.export_millesimes import build_millesimes
from oat.export_obs import build_activity, build_companies, build_market, build_news
from oat.export_publications import build_publications, build_rapports
from oat.export_reglementation import build_reglementation
from oat.models import RATE_SPECS
from oat.preuves import build_preuves, write_manifest

# Délai au-delà duquel une source sans succès passe à l'orange, selon sa fréquence.
_STALE_AFTER = {
    "quotidienne": timedelta(days=4),       # couvre un week-end prolongé
    "evenementielle": timedelta(days=4),
    "mensuelle": timedelta(days=4),         # la page est relue chaque jour : son accès doit réussir
    "hebdomadaire": timedelta(days=11),     # relue le lundi
    "trimestrielle": timedelta(days=10),
    "annuelle": timedelta(days=10),
}
_MARGE_RELECTURE = timedelta(days=4)        # sources à relecture espacée : délai prévu, plus cette marge
# Ordre de préférence quand deux sources publient la même date.
_SOURCE_PRIORITY = ["bct_cours", "bct_indicateurs", "bct_taux_directeur", "bct_tmm", "ins_ipc"]


def _parse_ts(ts: str | None) -> datetime | None:
    return datetime.fromisoformat(ts.replace("Z", "+00:00")) if ts else None


def source_color(row: dict[str, Any], now: datetime) -> str:
    statut = row["statut"]
    if statut in ("en_panne", "bloquee"):
        return "rouge"
    if statut == "inconnu":
        return "gris"
    last_ok = _parse_ts(row["dernier_succes"])
    jours = RELECTURE_JOURS.get(row.get("id", ""))
    limit = (timedelta(days=jours) + _MARGE_RELECTURE if jours
             else _STALE_AFTER.get(row["frequence"], timedelta(days=4)))
    stale = last_ok is None or now - last_ok > limit
    if statut == "degrade" or stale:
        return "orange"
    return "vert"


def build_sources(store: Store, now: datetime) -> list[dict[str, Any]]:
    rows = [dict(r) for r in store.conn.execute("SELECT * FROM sources ORDER BY id")]
    out = []
    for r in rows:
        out.append({
            "id": r["id"], "nom": r["nom"], "url": r["url"], "frequence": r["frequence"],
            "statut": r["statut"], "couleur": source_color(r, now),
            "derniere_verification": r["derniere_verification"], "dernier_succes": r["dernier_succes"],
            "derniere_publication": r["derniere_publication"], "message": r["dernier_message"],
            # dernières exécutions (la plus récente d'abord) : date, statut, lignes ajoutées
            "historique": [[h["debut"], h["statut"], h["lignes_ajoutees"]] for h in store.conn.execute(
                """SELECT debut, statut, lignes_ajoutees FROM collection_runs WHERE source_id=? AND statut != 'en_cours'
                   ORDER BY debut DESC LIMIT 20""", (r["id"],))],
        })
    return out


def build_rates(store: Store) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for code, spec in RATE_SPECS.items():
        rows = store.conn.execute(
            """SELECT date, valeur, source_id, url_document, date_publication, date_collecte
               FROM rates WHERE code=? AND est_courante=1 ORDER BY date""",
            (code,),
        ).fetchall()
        by_date: dict[str, dict[str, Any]] = {}
        for r in rows:
            cur = by_date.get(r["date"])
            prio = _SOURCE_PRIORITY.index(r["source_id"]) if r["source_id"] in _SOURCE_PRIORITY else 99
            if cur is None or prio < cur["_prio"]:
                by_date[r["date"]] = {**dict(r), "_prio": prio}
        series = [{k: v for k, v in p.items() if k != "_prio"} for p in by_date.values()]
        series.sort(key=lambda p: p["date"])
        out[code] = {
            "code": code, "libelle_fr": spec.libelle_fr, "libelle_ar": spec.libelle_ar,
            "unite": spec.unite, "frequence": spec.frequence, "definition": spec.definition,
            "derniere": series[-1] if series else None,   # None → affiché « non disponible »
            "serie": [{"date": p["date"], "valeur": p["valeur"], "source_id": p["source_id"]} for p in series],
        }
    return out


def build_actualites(store: Store) -> list[dict[str, Any]]:
    """Actualités de la FTUSA et du CGA, communiqués des assureurs publiés par le CMF, et nouvelles de compagnies ou de
    courtiers relevées à la main (data/reference/actualites_societes.json), la plus récente d'abord. Une nouvelle
    relevée à la main remplace celle que la collecte a lue à la même adresse."""
    societes = json.loads((config.DATA_DIR / "reference" / "actualites_societes.json").read_text("utf-8"))["actualites"]
    a_la_main = {a["url"] for a in societes}
    lues = [{**dict(r), "avis": bool(r["avis"])} for r in store.conn.execute(
        """SELECT source_id, cle, titre, titre_ar, langue, date, extrait, url, image, largeur, hauteur, avis,
                  date_collecte AS vu_le, company_id AS societe_id
           FROM actualites""") if r["url"] not in a_la_main]
    lues += [{"source_id": "societes_actualites", "titre_ar": None, "langue": "fr", "avis": False, **a}
             for a in societes]
    compagnies = {int(r["id"]): r for r in store.conn.execute("SELECT id, nom, logo FROM companies")}
    for a in lues:
        if a.get("societe_id") is None:
            a.pop("societe_id", None)
        elif c := compagnies.get(a["societe_id"]):
            a["logo"] = c["logo"]  # montré à la place d'une photo
            a.setdefault("editeur", c["nom"])
            a.setdefault("site", "cmf.tn")
    return sorted(lues, key=lambda a: (a["date"], a["source_id"], a["cle"]), reverse=True)


def export_public(store: Store, target: Path, now: datetime | None = None,
                  textes_dir: Path | None = None) -> list[Path]:
    """`textes_dir` : textes intégraux de la rubrique réglementaire, servis tels quels par le site. Par défaut
    web/public/textes pour l'export public, un sous-dossier de `target` sinon (tests, essais)."""
    now = now or datetime.now(UTC)
    target.mkdir(parents=True, exist_ok=True)
    if textes_dir is None:
        textes_dir = config.TEXTES_DIR if target.resolve() == config.PUBLIC_DIR.resolve() else target / "textes"
    generated = now_iso()
    # les pages déjà publiées : leurs adresses restent valables (redirection) quand un texte en change
    publie = target / "reglementation.json"
    precedent = json.loads(publie.read_text(encoding="utf-8")) if publie.exists() else None
    last_run = store.conn.execute(
        "SELECT MAX(fin) AS fin FROM collection_runs WHERE statut IN ('succes','rien_de_neuf','partiel')"
    ).fetchone()["fin"]
    files = {
        "meta.json": {
            "genere_le": generated, "version_collecteur": __version__,
            "derniere_collecte_reussie": last_run,
            "avertissement": "Données informatives, non officielles, sans valeur de conseil en investissement.",
        },
        "sources.json": build_sources(store, now),
        "rates.json": build_rates(store),
        "companies.json": build_companies(store),
        "market.json": build_market(store),
        "activity.json": build_activity(store),
        "news.json": build_news(store),
        "actualites.json": build_actualites(store),
        "analyse.json": build_analysis(store),
        "agents.json": build_agents(store),
        "reglementation.json": (reglementation := build_reglementation(store, textes_dir, now, precedent)),
        "lois_finances.json": build_lois_finances(store, reglementation, now),
        "publications.json": build_publications(store),
        "rapports.json": build_rapports(store),
        "changes.json": build_changes(store),
        "millesimes.json": build_millesimes(store),
        "preuves.json": build_preuves(store),
        "maroc.json": build_maroc(store),
        "benchmark.json": build_benchmark(store),
    }
    written = []
    for name, payload in files.items():
        p = target / name
        p.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        written.append(p)
    # en dernier : empreintes des fichiers tels qu'ils viennent d'être écrits
    written.append(write_manifest(target, written, generated))
    return written
