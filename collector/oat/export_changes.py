"""Export `changes.json` : ce qui a changé, pour la page « Nouveautés » et les flux Atom.

- `evenements` : derniers documents publiés par les sources (indicateurs trimestriels et états financiers déposés
  au CMF, rapports du secteur, actualités datées), du plus récent au plus ancien, avec leur date officielle de
  publication (ou, à défaut, la date à laquelle l'observatoire les a trouvés) ;
- `revisions` : valeurs déjà publiées qu'un document plus récent a corrigées (ancienne et nouvelle valeur, document
  qui corrige), pour les totaux seulement : chaque correction reste ainsi lisible."""

from __future__ import annotations

from typing import Any

from oat.db import Store

MAX_EVENTS = 400
MAX_REVISIONS = 300
REVISED_CODES = ("primes_emises.total", "primes_cedees.total", "sinistres_regles.total", "charges_sinistres.total",
                 "produits_placements.total", "ef.CA", "ef.RN", "ef.RT", "ef.CP", "ef.TA")


def build_changes(store: Store) -> dict[str, Any]:
    ev: list[dict[str, Any]] = []
    q = store.conn.execute
    for d in q("""SELECT url, company_id, annee, trimestre, date_publication, traite_le, statut
                  FROM cmf_documents"""):
        ev.append({"type": "indicateurs", "company_id": d["company_id"], "annee": d["annee"],
                   "trimestre": d["trimestre"], "url": d["url"], "date": d["date_publication"],
                   "date_collecte": d["traite_le"], "source_id": "cmf_indic_trim",
                   "lu": d["statut"] in ("ok", "partiel")})
    for d in q("SELECT url, company_id, annee, date_publication, traite_le, statut FROM ef_documents"):
        ev.append({"type": "etats", "company_id": d["company_id"], "annee": d["annee"], "url": d["url"],
                   "date": d["date_publication"], "date_collecte": d["traite_le"], "source_id": "cmf_etats",
                   "lu": d["statut"] in ("ok", "partiel")})
    for d in q("""SELECT url, company_id, annee, periode, date_publication, vu_le, statut
                  FROM ef_interim_documents"""):
        ev.append({"type": "etats_semestre", "company_id": d["company_id"], "annee": d["annee"], "url": d["url"],
                   "date": d["date_publication"], "date_collecte": d["vu_le"], "source_id": "cmf_etats",
                   "lu": d["statut"] in ("ok", "partiel")})
    for d in q("SELECT titre, source_id, url, date, date_collecte, company_id, categorie FROM news"):
        ev.append({"type": "rapport" if d["categorie"] == "publication" else "actualite", "titre": d["titre"],
                   "company_id": d["company_id"], "url": d["url"], "date": d["date"],
                   "date_collecte": d["date_collecte"], "source_id": d["source_id"]})
    # Sans date officielle, un document n'est une nouveauté que s'il a été trouvé après la première collecte de sa
    # source (la reprise de l'historique n'en fait pas des nouveautés).
    first: dict[str, str] = {}
    for e in ev:
        if e["date_collecte"]:
            day = e["date_collecte"][:10]
            first[e["source_id"]] = min(first.get(e["source_id"], day), day)
    ev = [e for e in ev if e["date"] or (e["date_collecte"] and e["date_collecte"][:10] > first[e["source_id"]])]
    # Les dates de publication sont des jours (AAAA-MM-JJ), les dates de collecte des instants : on trie sur le jour.
    ev.sort(key=lambda e: ((e["date"] or (e["date_collecte"] or "")[:10]), e["date_collecte"] or ""), reverse=True)

    marks = ",".join("?" * len(REVISED_CODES))
    revisions = [dict(r) for r in q(
        f"""SELECT i.code AS indicateur, i.libelle_fr, i.libelle_ar, i.unite, o.company_id, o.periode,
                   old.valeur AS ancienne_valeur,
                   o.valeur AS nouvelle_valeur, old.url_document AS document_initial, o.url_document AS document,
                   o.date_publication AS date, o.source_id
            FROM observations old JOIN observations o ON o.id = old.remplace_par
            JOIN indicators i ON i.id = o.indicator_id
            WHERE old.valeur != o.valeur AND i.code IN ({marks})
              AND (old.url_document IS NULL OR o.url_document IS NULL OR old.url_document != o.url_document)
            ORDER BY o.date_publication DESC, o.company_id, i.code LIMIT ?""", (*REVISED_CODES, MAX_REVISIONS))]
    return {"evenements": ev[:MAX_EVENTS], "revisions": revisions}
