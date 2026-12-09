"""Export de la veille des publications du CMF : états financiers annuels et indicateurs d'activité trimestriels.

Chaque document déposé au CMF est listé, qu'il ait été lu ou non, avec son lien officiel. Les chiffres clés sont
ceux lus dans ce document précis (valeur courante ou, si un document plus récent l'a révisée, la version lue dans
celui-ci) ; un chiffre que le document ne donne pas, ou qui n'a pas pu être lu, est absent (« non disponible »)."""

from __future__ import annotations

import json
import re
from typing import Any

from oat.db import Store

# Chiffres clés repris pour chaque document (code de l'indicateur → clé publiée)
EF_CHIFFRES = {"ef.CA": "primes_emises", "ef.RT": "resultat_technique", "ef.RN": "resultat_net",
               "ef.CP": "fonds_propres", "ef.TA": "total_bilan"}
TRIM_CHIFFRES = {"primes_emises.total": "primes_emises", "primes_cedees.total": "primes_cedees",
                 "sinistres_regles.total": "sinistres_regles", "charges_sinistres.total": "charges_sinistres",
                 "produits_placements.total": "produits_placements"}

# statut de lecture enregistré par le collecteur → statut publié (« non_repris » : état intermédiaire recensé
# sans être lu : autre date que le 30/06, ou pas encore traité)
STATUTS = {"ok": "lu", "partiel": "partiel", "quarantaine": "non_lu", "echec": "non_lu"}


def _figures(store: Store, url: str, periode: str, codes: dict[str, str]) -> dict[str, str]:
    """Valeurs lues dans le document `url` pour la période `periode` (la version la plus récente de chacune).
    Une valeur retirée après relecture (plus courante, sans remplaçante) n'est pas reprise."""
    marks = ",".join("?" * len(codes))
    rows = store.conn.execute(
        f"""SELECT i.code, o.valeur FROM observations o JOIN indicators i ON i.id = o.indicator_id
            WHERE o.url_document = ? AND o.periode = ? AND i.code IN ({marks})
              AND (o.est_courante = 1 OR o.remplace_par IS NOT NULL)
            ORDER BY o.est_courante, o.version""",
        (url, periode, *codes)).fetchall()
    out: dict[str, str] = {}
    for r in rows:  # la dernière ligne lue (courante, ou version la plus récente) l'emporte
        out[codes[r["code"]]] = str(r["valeur"])
    return out


def _trim_period(annee: int, trimestre: int) -> str:
    # Le T1 n'a pas de cumul distinct : la période du trimestre est aussi le cumul depuis janvier.
    return f"{annee}-T1" if trimestre == 1 else f"{annee}-T{trimestre}-cumul"


def build_publications(store: Store) -> dict[str, Any]:
    etats = []
    for d in store.conn.execute(
            """SELECT url, societe, company_id, annee, date_publication, statut, traite_le FROM ef_documents
               ORDER BY annee DESC, company_id, date_publication DESC"""):
        statut = STATUTS.get(d["statut"], "non_lu")
        chiffres = _figures(store, d["url"], str(d["annee"]), EF_CHIFFRES) if d["annee"] and statut != "non_lu" else {}
        etats.append({"company_id": d["company_id"], "societe": d["societe"], "annee": d["annee"],
                      "nature": "annuel", "periode": "31/12",
                      "date_publication": d["date_publication"], "url": d["url"], "statut": statut,
                      "chiffres": chiffres, "date_collecte": d["traite_le"]})
    # États intermédiaires : les états au 30/06 sont lus (chiffres du premier semestre, gardés à part des séries
    # annuelles) ; les autres, et ceux pas encore lus, sont recensés avec leur lien (« non_repris »).
    interim_values: dict[str, dict[str, str]] = {}
    for v in store.conn.execute("SELECT url, poste, valeur FROM ef_interim_values"):
        if (key := EF_CHIFFRES.get(f"ef.{v['poste']}")) is not None:
            interim_values.setdefault(v["url"], {})[key] = v["valeur"]
    for d in store.conn.execute(
            """SELECT url, societe, company_id, annee, periode, date_publication, vu_le, statut, traite_le
               FROM ef_interim_documents"""):
        m = re.search(r"\d{2}/\d{2}", d["periode"])
        statut = STATUTS.get(d["statut"], "non_lu") if d["statut"] else "non_repris"
        etats.append({"company_id": d["company_id"], "societe": d["societe"], "annee": d["annee"],
                      "nature": "intermediaire", "periode": m.group(0) if m else d["periode"],
                      "date_publication": d["date_publication"], "url": d["url"], "statut": statut,
                      "chiffres": interim_values.get(d["url"], {}) if statut in ("lu", "partiel") else {},
                      "date_collecte": d["traite_le"] or d["vu_le"]})
    # plus récent d'abord : exercice, puis date de dépôt (l'état annuel d'un exercice est déposé après ses états
    # intermédiaires)
    etats.sort(key=lambda e: (e["annee"] or 0, e["date_publication"] or "", e["company_id"] or 0), reverse=True)
    trims = []
    for d in store.conn.execute(
            """SELECT url, societe, company_id, annee, trimestre, date_publication, statut, traite_le
               FROM cmf_documents ORDER BY annee DESC, trimestre DESC, company_id"""):
        statut = STATUTS.get(d["statut"], "non_lu")
        periode = _trim_period(d["annee"], d["trimestre"])
        trims.append({"company_id": d["company_id"], "societe": d["societe"], "annee": d["annee"],
                      "trimestre": d["trimestre"], "date_publication": d["date_publication"], "url": d["url"],
                      "statut": statut, "periode_chiffres": periode,
                      "chiffres": _figures(store, d["url"], periode, TRIM_CHIFFRES) if statut != "non_lu" else {},
                      "date_collecte": d["traite_le"]})
    return {
        "unites": {"etats_financiers": "TND", "indicateurs_trimestriels": "kTND"},
        "etats_financiers": etats,
        "indicateurs_trimestriels": trims,
    }


def build_rapports(store: Store) -> dict[str, Any]:
    """Rapports annuels du secteur dont le texte intégral est publié (recherche plein texte) et leur synthèse
    extractive : phrases du rapport lui-même, avec leur page."""
    rows = store.conn.execute(
        """SELECT slug, source_id, titre, annee, url, nb_pages, lisible, synthese, traite_le FROM rapports_texte
           ORDER BY annee DESC, source_id""").fetchall()
    return {"rapports": [{"slug": r["slug"], "source_id": r["source_id"], "titre": r["titre"], "annee": r["annee"],
                          "url": r["url"], "nb_pages": r["nb_pages"], "lisible": bool(r["lisible"]),
                          "fichier": f"rapports/{r['slug']}.json" if r["lisible"] else None,
                          "synthese": json.loads(r["synthese"]), "date_collecte": r["traite_le"]} for r in rows]}
