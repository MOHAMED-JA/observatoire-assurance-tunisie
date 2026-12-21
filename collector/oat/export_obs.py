"""Export des observations (CGA, CMF) : séries du marché, parts de marché et HHI, activité par société.

Chaque valeur exportée renvoie à son document source (URL, page, date de publication, date de collecte).
Les indicateurs dérivés (parts de marché, HHI) sont calculés ici à partir de valeurs publiées et le disent."""

from __future__ import annotations

import json
from collections import defaultdict
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from oat import auto_ftusa, config, vie_ftusa
from oat.db import Store

_OBS_SQL = """
SELECT o.periode, o.periode_debut, o.periode_fin, o.valeur, o.source_id, o.url_document, o.page_document,
       o.date_publication, o.date_collecte, o.version, i.code, i.libelle_fr, i.libelle_ar, i.unite, i.frequence,
       i.branche, i.definition, o.company_id
FROM observations o JOIN indicators i ON i.id = o.indicator_id
WHERE o.est_courante = 1 AND {where}
ORDER BY i.code, o.periode_debut, o.periode
"""


def _q(value: Decimal, places: str) -> str:
    return str(value.quantize(Decimal(places), rounding=ROUND_HALF_UP))


def _indicator_meta(r: Any) -> dict[str, Any]:
    return {"code": r["code"], "libelle_fr": r["libelle_fr"], "libelle_ar": r["libelle_ar"], "unite": r["unite"],
            "frequence": r["frequence"], "branche": r["branche"], "definition": r["definition"]}


def build_companies(store: Store) -> list[dict[str, Any]]:
    rows = store.conn.execute(
        """SELECT c.*, (SELECT GROUP_CONCAT(DISTINCT o.source_id) FROM observations o
                        WHERE o.company_id = c.id AND o.est_courante = 1) AS sources
           FROM companies c ORDER BY c.nom""").fetchall()
    ape = store.conn.execute(
        "SELECT url FROM raw_documents WHERE source_id='cmf_ape' ORDER BY id DESC LIMIT 1").fetchone()
    ape_url = ape["url"] if ape else None
    return [{
        "id": r["id"], "nom": r["nom"], "cle": r["cle"], "type": r["type"],
        "alias": json.loads(r["alias"]),
        "cotee": None if r["cotee"] is None else bool(r["cotee"]),   # None = absente de la liste APE du CMF
        "cotee_source_id": r["cotee_source_id"],
        "cotee_verifiee_le": r["cotee_verifiee_le"],
        "cotee_url": ape_url if r["cotee_source_id"] == "cmf_ape" else None,
        "code_bvmt": r["code_bvmt"],
        "site_web": r["site_web"],
        "logo": r["logo"],                # chemin relatif au site (logos/…), None = monogramme
        "logo_url": r["logo_url"],
        "logo_verifie_le": r["logo_verifie_le"],
        "sources": sorted((r["sources"] or "").split(",")) if r["sources"] else [],
    } for r in rows]


def market_concentration(values: dict[int, Decimal]) -> tuple[dict[int, Decimal], Decimal]:
    """Parts de marché (en %) et indice de Herfindahl-Hirschman (somme des parts² ; 10 000 = monopole)."""
    total = sum(values.values(), Decimal(0))
    if total <= 0:
        return {}, Decimal(0)
    shares = {cid: v * 100 / total for cid, v in values.items()}
    return shares, sum((s * s for s in shares.values()), Decimal(0))


def build_market(store: Store) -> dict[str, Any]:
    rows = store.conn.execute(_OBS_SQL.format(where="o.company_id IS NULL AND i.famille = 'marche'")).fetchall()
    series: dict[str, dict[str, Any]] = {}
    for r in rows:
        entry = series.setdefault(r["code"], {**_indicator_meta(r), "serie": []})
        entry["serie"].append({"periode": r["periode"], "valeur": r["valeur"], "source_id": r["source_id"],
                               "url_document": r["url_document"], "date_collecte": r["date_collecte"]})

    # Parts de marché et HHI : assurance directe uniquement (hors réassurance), à partir des primes par société.
    rows = store.conn.execute(_OBS_SQL.format(
        where="i.code = 'primes_nettes_societe.total' AND o.company_id IS NOT NULL")).fetchall()
    kinds = {r["id"]: r["type"] for r in store.conn.execute("SELECT id, type FROM companies")}
    by_year: dict[str, dict[int, Decimal]] = defaultdict(dict)
    meta: dict[str, str] = {}
    for r in rows:
        if kinds.get(r["company_id"]) == "reassurance":
            continue
        by_year[r["periode"]][r["company_id"]] = Decimal(r["valeur"])
        meta = {"url_document": r["url_document"], "date_collecte": r["date_collecte"]}
    concentration = []
    for year in sorted(by_year):
        shares, hhi = market_concentration(by_year[year])
        concentration.append({
            "annee": int(year), "nb_societes": len(shares), "hhi": _q(hhi, "1"),
            "somme_primes_mdt": _q(sum(by_year[year].values(), Decimal(0)), "0.1"),
            "parts": [{"company_id": cid, "valeur_mdt": str(by_year[year][cid]), "part_pct": _q(s, "0.01")}
                      for cid, s in sorted(shares.items(), key=lambda kv: -kv[1])],
        })
    return {
        "series": series,
        "concentration": {
            "methode": ("Parts calculées sur la somme des primes nettes des entreprises d'assurance directe "
                        "publiées par le CGA (réassurance exclue) ; HHI = somme des carrés des parts en %. "
                        "Indicateur dérivé, calculé par l'observatoire."),
            "source_id": "cga_stats", **meta,
            "annees": concentration,
        },
        "secteur": build_sector(store),
        "auto": auto_ftusa.build(config.RAPPORTS_DIR),
        "vie": vie_ftusa.build(config.RAPPORTS_DIR),
    }


def _pib(primes_md: list[dict[str, Any]]) -> dict[str, Any]:
    """PIB nominal de l'INS (fichier de référence) et pénétration recalculée : primes FTUSA / PIB INS."""
    from oat import pib_ins
    ref = pib_ins.load()
    if not ref:
        return {"pib_ins": None, "penetration_ins": []}
    return {
        "pib_ins": {k: ref[k] for k in ("source", "unite", "methode", "verifie_le")}
        | {"valeurs": [{"annee": int(y), **v} for y, v in ref["valeurs"].items()]},
        "penetration_ins": pib_ins.penetration(primes_md, ref),
    }


def build_sector(store: Store) -> dict[str, Any]:
    """Pénétration, prime par habitant et parts de marché de long terme (rapports annuels de la FTUSA)."""
    rows = store.conn.execute(
        "SELECT * FROM secteur_valeurs ORDER BY indicateur, annee, CAST(valeur AS REAL) DESC").fetchall()

    def ref(r: Any) -> dict[str, Any]:
        return {"url": r["url"], "page": r["page"], "rapport_annee": r["rapport_annee"]}

    series: dict[str, list[dict[str, Any]]] = {"penetration": [], "primes_par_habitant": [], "primes_totales_md": []}
    by_year: dict[int, list[Any]] = defaultdict(list)
    for r in rows:
        if r["indicateur"] in series:
            series[r["indicateur"]].append({"annee": r["annee"], "valeur": r["valeur"], **ref(r)})
        elif r["indicateur"] == "primes_societe":
            by_year[r["annee"]].append(r)
    parts = []
    for year in sorted(by_year):
        items = by_year[year]
        values = {i: Decimal(r["valeur"]) for i, r in enumerate(items)}
        shares, hhi = market_concentration(values)
        total = sum(values.values(), Decimal(0))
        ranked = sorted(shares.items(), key=lambda kv: -kv[1])
        parts.append({
            "annee": year, "nb_societes": len(items), "total_dt": str(total), "hhi": _q(hhi, "1"),
            "cr3_pct": _q(sum((s for _, s in ranked[:3]), Decimal(0)), "0.01"), **ref(items[0]),
            "societes": [{"cle": items[i]["cle"], "libelle": items[i]["libelle"], "company_id": items[i]["company_id"],
                          "rang": items[i]["rang"], "primes_dt": items[i]["valeur"], "part_pct": _q(sh, "0.01"),
                          "nom_lu_par_ocr": items[i]["methode"] == "ocr"} for i, sh in ranked],
        })
    years = [p["annee"] for p in parts]
    missing = [y for y in range(years[0], years[-1] + 1) if y not in years] if years else []
    reports = [{"url": r["url"], "rapport_annee": r["rapport_annee"], "annees_parts": json.loads(r["annees_parts"]),
                "message": r["message"]}
               for r in store.conn.execute("SELECT * FROM secteur_rapports ORDER BY rapport_annee")]
    return {
        "source_id": "ftusa_secteur",
        "methode": ("Rapport annuel de la FTUSA « L'assurance tunisienne en AAAA ». Primes émises par société "
                    "(affaires directes et acceptations, vie comprise) : un exercice n'est retenu que si la somme des "
                    "sociétés est égale au total imprimé par la FTUSA ; un nom absent du texte du PDF est lu par OCR "
                    "et gardé seulement s'il désigne une société connue. Pour chaque exercice, le rapport le plus "
                    "récent l'emporte. Parts, HHI et part des trois premiers : calculés par l'observatoire. "
                    "Pénétration (primes / PIB), prime par habitant et chiffre d'affaires global : valeurs "
                    "citées par la FTUSA."),
        "penetration": series["penetration"],
        "primes_par_habitant": series["primes_par_habitant"],
        "primes_totales_md": series["primes_totales_md"],
        **_pib(series["primes_totales_md"]),
        "parts": parts,
        "annees_non_controlees": missing,
        "rapports": reports,
        "branches": build_branches(store),
    }


def build_branches(store: Store) -> dict[str, Any]:
    """Chiffre d'affaires par branche et par société (annexe du rapport annuel de la FTUSA), exercices contrôlés."""
    by_year: dict[int, dict[str, Any]] = {}
    for r in store.conn.execute("SELECT * FROM secteur_branches ORDER BY annee, cle, branche"):
        y = by_year.setdefault(r["annee"], {"annee": r["annee"], "url": r["url"], "page": r["page"],
                                            "rapport_annee": r["rapport_annee"], "total": {}, "societes": {}})
        if r["cle"] == "_total":
            y["total"][r["branche"]] = r["valeur"]
            continue
        soc = y["societes"].setdefault(r["cle"], {"cle": r["cle"], "libelle": r["libelle"],
                                                  "company_id": r["company_id"], "deduite": False, "valeurs": {}})
        soc["valeurs"][r["branche"]] = r["valeur"]
        soc["deduite"] = soc["deduite"] or r["methode"] == "deduit"
    notes: dict[int, list[str]] = {}
    motifs: dict[int, str] = {}
    for r in store.conn.execute("SELECT rapport_annee, branches FROM secteur_rapports WHERE branches IS NOT NULL"):
        info = json.loads(r["branches"])
        if info.get("valide"):
            notes[info["annee"]] = info.get("notes", [])
        else:
            motifs[info["annee"]] = "; ".join(info.get("problemes", []))
    annees = []
    for year in sorted(by_year):
        y = by_year[year]
        socs = sorted(y["societes"].values(), key=lambda s: -int(s["valeurs"].get("total_directes", "0")))
        annees.append({**y, "notes": notes.get(year, []), "societes": socs})
    years = [a["annee"] for a in annees]
    first = min([*years, *motifs]) if years or motifs else None
    non_lus = ([{"annee": y, "motif": motifs.get(y, "rapport annuel de la FTUSA sans cette annexe ou introuvable")}
                for y in range(first, years[-1] + 1) if y not in years] if first is not None and years else [])
    return {
        "source_id": "ftusa_secteur",
        "methode": ("Annexe « chiffres d'affaires par branche et par entreprise » du rapport annuel de la FTUSA, "
                    "affaires directes, en dinars (les acceptations ne sont pas ventilées par branche). Un exercice "
                    "n'est publié que si, pour chaque société, la somme des branches égale le total imprimé et si, "
                    "pour chaque branche, la somme des sociétés égale la ligne TOTAL (arrondi de 5 DT admis). Une "
                    "ligne mal imprimée peut être reconstituée par différence avec la ligne TOTAL lorsque le total "
                    "de la société imprimé le confirme : elle est signalée. Parts et évolutions : calculées par "
                    "l'observatoire."),
        "annees": annees,
        "non_lus": non_lus,
    }


def build_activity(store: Store) -> dict[str, Any]:
    """Indicateurs trimestriels CMF par société. Format compact : chaque point renvoie à un document de la liste."""
    rows = store.conn.execute(_OBS_SQL.format(where="o.company_id IS NOT NULL AND i.famille = 'activite'")).fetchall()
    docs: dict[str, int] = {}
    doc_list: list[dict[str, Any]] = []
    indicators: dict[str, dict[str, Any]] = {}
    companies: dict[int, dict[str, list[list[Any]]]] = defaultdict(lambda: defaultdict(list))
    for r in rows:
        url = r["url_document"]
        if url not in docs:
            docs[url] = len(doc_list)
            doc_list.append({"url": url, "date_publication": r["date_publication"],
                             "date_collecte": r["date_collecte"], "source_id": r["source_id"]})
        indicators.setdefault(r["code"], _indicator_meta(r))
        companies[r["company_id"]][r["code"]].append([r["periode"], r["valeur"], docs[url], r["page_document"]])
    docs_by_company = {
        r["company_id"]: {"dernier_trimestre": f"{r['annee']}-T{r['trimestre']}", "documents": r["n"]}
        for r in store.conn.execute(
            """SELECT company_id, MAX(annee * 10 + trimestre) AS k, annee, trimestre, COUNT(*) AS n
               FROM cmf_documents WHERE statut != 'echec' GROUP BY company_id""")
    }
    return {
        "format_point": ["periode", "valeur", "index_document", "page"],
        "periodes": "AAAA-Tn = trimestre seul ; AAAA-Tn-cumul = cumul depuis janvier ; AAAA = exercice",
        "indicateurs": indicators,
        "documents": doc_list,
        "societes": {str(cid): {**docs_by_company.get(cid, {}), "indicateurs": dict(v)}
                     for cid, v in sorted(companies.items())},
    }


def build_news(store: Store) -> list[dict[str, Any]]:
    rows = store.conn.execute(
        "SELECT titre, source_id, url, date, categorie, langue, date_collecte, company_id FROM news "
        "ORDER BY date_collecte DESC, titre DESC").fetchall()
    return [dict(r) for r in rows]
