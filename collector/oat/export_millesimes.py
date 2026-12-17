"""Export `millesimes.json` : les données telles qu'elles étaient publiées à une date donnée (N6).

Chaque valeur lue garde ses versions dans la table `observations` : quand un document plus récent corrige un
chiffre déjà publié (le CMF republie les trimestres de l'année précédente, les états financiers reprennent
l'exercice précédent), une nouvelle version est créée et l'ancienne reste. Pour chaque société, indicateur et
période, on exporte toutes les versions avec leur date officielle de publication et le document qui les porte.
Le site retrouve ainsi la valeur « telle que publiée au JJ/MM/AAAA » : la dernière version publiée à cette date.

Seuls les totaux sont repris (primes, cessions, sinistres, placements, comptes annuels principaux) et seulement
les périodes simples (exercice, trimestre) ; les cumuls se déduisent des trimestres. Une version sans date de
publication prend la date de collecte (jour seulement)."""

from __future__ import annotations

from typing import Any

from oat.db import Store

CODES = ("primes_emises.total", "primes_cedees.total", "sinistres_regles.total", "charges_sinistres.total",
         "produits_placements.total", "ef.CA", "ef.RN", "ef.RT", "ef.CP", "ef.TA")


def build_millesimes(store: Store) -> dict[str, Any]:
    q = store.conn.execute
    marks = ",".join("?" * len(CODES))
    indicateurs = [
        {"code": r["code"], "fr": r["libelle_fr"], "ar": r["libelle_ar"], "unite": r["unite"]}
        for r in q(f"SELECT code, libelle_fr, libelle_ar, unite FROM indicators WHERE code IN ({marks})", CODES)]
    indicateurs.sort(key=lambda i: CODES.index(i["code"]))

    documents: list[str] = []
    doc_index: dict[str, int] = {}
    series: dict[str, list[list[Any]]] = {}
    rows = q(f"""SELECT i.code, o.company_id, o.periode, o.valeur, o.version, o.date_publication, o.date_collecte,
                        o.url_document, o.page_document
                 FROM observations o JOIN indicators i ON i.id = o.indicator_id
                 WHERE i.code IN ({marks}) AND o.company_id IS NOT NULL AND o.periode NOT LIKE '%cumul%'
                 ORDER BY i.code, o.company_id, o.periode, o.version""", CODES)
    for r in rows:
        date = r["date_publication"] or (r["date_collecte"] or "")[:10]
        if not date:
            continue
        url = r["url_document"]
        d = None
        if url:
            if url not in doc_index:
                doc_index[url] = len(documents)
                documents.append(url)
            d = doc_index[url]
        key = f"{r['code']}|{r['company_id']}|{r['periode']}"
        series.setdefault(key, []).append([date, r["valeur"], d, r["page_document"], r["version"]])
    for key, versions in series.items():
        # Ordre des dates de publication (à date égale, ordre des versions). Une même valeur reprise par le
        # document suivant sans changement ne fait pas une nouvelle version : on garde la première publication.
        versions.sort(key=lambda v: (v[0], v[4]))
        kept: list[list[Any]] = []
        for v in versions:
            if kept and kept[-1][1] == v[1]:
                continue
            kept.append(v[:4])
        series[key] = kept
    dates = sorted({v[0] for vs in series.values() for v in vs})
    return {
        "methode": ("Valeur telle que publiée à une date : la dernière version dont la date officielle de publication "
                    "est antérieure ou égale à cette date. Une valeur corrigée par un document plus récent garde "
                    "son ancienne version."),
        "depuis": dates[0] if dates else None,
        "jusqu_a": dates[-1] if dates else None,
        "indicateurs": indicateurs,
        "documents": documents,
        "series": series,
        "nb_revisions": sum(len(v) - 1 for v in series.values()),
    }
