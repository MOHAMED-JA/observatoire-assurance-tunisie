"""Export de l'analyse financière : postes des états financiers, ratios du cours d'analyse financière des
assurances, agrégats du secteur et des sociétés cotées, fiches de la Bourse de Tunis.

Les postes sont des valeurs publiées (états financiers au CMF) ; les ratios et les agrégats sont calculés ici et
présentés comme tels. Un agrégat additionne numérateurs et dénominateurs des sociétés pour lesquelles le ratio
est calculable (moyenne pondérée), et donne la liste de ces sociétés : rien n'est extrapolé aux autres."""

from __future__ import annotations

from collections import defaultdict
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from oat.coherence import CONTROLES, controler
from oat.db import Store
from oat.etats_financiers import POSTES, POSTES_DERIVES, RATIOS, ratio_parts
from oat.referentiel import BOURSE_ITEMS


def _q(v: Decimal, places: str = "0.0001") -> str:
    return str(v.quantize(Decimal(places), rounding=ROUND_HALF_UP))


def _rows(store: Store, prefix: str) -> list[Any]:
    return store.conn.execute(
        """SELECT o.company_id, o.periode, o.valeur, o.url_document, o.page_document, o.date_publication,
                  o.date_collecte, i.code FROM observations o JOIN indicators i ON i.id = o.indicator_id
           WHERE o.est_courante = 1 AND i.code LIKE ? AND o.company_id IS NOT NULL
           ORDER BY o.company_id, o.periode""", (prefix + "%",)).fetchall()


TOUS = {**POSTES, **POSTES_DERIVES}

# en dessous, un « agrégat » ne décrit que une ou deux sociétés : il n'est pas publié comme valeur du secteur
MIN_SOCIETES = 3


def _aggregate(per_company: dict[int, dict[str, Decimal]], ids: set[int]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for r in RATIOS:
        num = den = Decimal(0)
        used: list[int] = []
        for cid in sorted(ids):
            parts = ratio_parts(r, per_company.get(cid, {}))
            if parts:
                num += parts[0]
                den += parts[1]
                used.append(cid)
        ok = len(used) >= MIN_SOCIETES and den > 0
        out[r.code] = {"valeur": _q(num / den) if ok else None, "societes": used}
    return out


def build_analysis(store: Store) -> dict[str, Any]:
    kinds = {int(r["id"]): r["type"] for r in store.conn.execute("SELECT id, type FROM companies")}
    listed = {int(r["id"]) for r in store.conn.execute(
        "SELECT id FROM companies WHERE cotee = 1 UNION SELECT company_id FROM stock_profiles")}

    values: dict[int, dict[str, dict[str, Decimal]]] = defaultdict(lambda: defaultdict(dict))
    docs: dict[tuple[int, str], dict[str, Any]] = {}
    pages: dict[tuple[int, str], dict[str, int | None]] = defaultdict(dict)
    for r in _rows(store, "ef."):
        cid, year, poste = int(r["company_id"]), r["periode"], r["code"][3:]
        values[cid][year][poste] = Decimal(r["valeur"])
        pages[(cid, year)][poste] = r["page_document"]
        docs.setdefault((cid, year), {"url_document": r["url_document"], "date_publication": r["date_publication"],
                                      "date_collecte": r["date_collecte"]})
    # états dont des pages-images ont été lues par OCR (contrôles comptables renforcés réussis)
    ocr_urls = {str(r["url"]) for r in store.conn.execute("SELECT url FROM ef_documents WHERE methode = 'ocr'")}
    for d in docs.values():
        if d["url_document"] in ocr_urls:
            d["ocr"] = True

    # primes émises de l'exercice précédent (taux de croissance), quand les deux exercices ont été lus
    for by_year in values.values():
        for year, v in by_year.items():
            prev = by_year.get(str(int(year) - 1), {})
            if "CA" in prev:
                v["CA_1"] = prev["CA"]

    societes = []
    years: set[str] = set()
    for cid in sorted(values):
        exercices = []
        for year in sorted(values[cid]):
            v = values[cid][year]
            years.add(year)
            ratios = {}
            for r in RATIOS:
                parts = ratio_parts(r, v)
                ratios[r.code] = _q(parts[0] / parts[1]) if parts else None
            before = values[cid].get(str(int(year) - 1))
            exercices.append({
                "annee": int(year), **docs[(cid, year)],
                "postes": {k: {"valeur": str(v[k]), "page": pages[(cid, year)].get(k)} for k in TOUS if k in v},
                "ratios": ratios,
                "controles": controler(v, before),
            })
        societes.append({"company_id": cid, "cotee": cid in listed, "exercices": exercices})

    # agrégats : secteur de l'assurance directe (hors réassurance, pour ne pas compter deux fois les primes
    # acceptées) et sociétés cotées ; uniquement les sociétés dont les états de l'exercice ont été lus
    marche = []
    for year in sorted(years):
        per = {cid: values[cid][year] for cid in values if year in values[cid]}
        direct = {cid for cid in per if kinds.get(cid) != "reassurance"}
        totaux = {}
        for k in POSTES:
            ids = sorted(cid for cid in direct if k in per[cid])
            if len(ids) >= MIN_SOCIETES:
                totaux[k] = {"valeur": str(sum((per[cid][k] for cid in ids), Decimal(0))), "societes": ids}
        marche.append({"annee": int(year), "secteur": _aggregate(per, direct),
                       "cotees": _aggregate(per, {cid for cid in per if cid in listed}),
                       "postes_secteur": totaux})

    # fiches de la Bourse de Tunis et rapprochement avec les états financiers lus
    profiles = {int(r["company_id"]): dict(r) for r in store.conn.execute("SELECT * FROM stock_profiles")}
    series: dict[int, dict[str, dict[str, str]]] = defaultdict(lambda: defaultdict(dict))
    urls: dict[int, str] = {}
    for r in _rows(store, "bourse."):
        cid = int(r["company_id"])
        series[cid][r["code"][7:]][r["periode"]] = r["valeur"]
        urls[cid] = r["url_document"]
    bourse = []
    for cid in sorted(set(profiles) | set(series)):
        p = profiles.get(cid, {})
        checks = []
        for key, poste in (("resultat_net", "RN"), ("resultat_technique", "RT")):
            for year, val in series[cid].get(key, {}).items():
                ef_val = values.get(cid, {}).get(year, {}).get(poste)
                if ef_val is not None:
                    checks.append({"annee": int(year), "poste": poste, "bourse": val, "etats_financiers": str(ef_val),
                                   "ecart": _q((Decimal(val) - ef_val) / ef_val) if ef_val else None})
        bourse.append({"company_id": cid, "isin": p.get("isin"), "mnemonique": p.get("mnemonique"),
                       "marche": p.get("marche"), "compartiment": p.get("compartiment"),
                       "mode_cotation": p.get("mode_cotation"), "url": p.get("url") or urls.get(cid),
                       "verifie_le": p.get("verifie_le"),
                       "series": {k: dict(sorted(v.items())) for k, v in series[cid].items()},
                       "rapprochement": sorted(checks, key=lambda c: (c["annee"], c["poste"]))})

    return {
        "postes": {k: {"fr": fr, "ar": ar, "definition": d} for k, (fr, ar, d) in TOUS.items()},
        "ratios": [{"code": r.code, "fr": r.fr, "ar": r.ar, "cible": r.cible, "groupe": r.groupe,
                    "numerateur": list(r.num), "moins": list(r.moins), "denominateur": list(r.den),
                    "coef": str(r.coef)} for r in RATIOS],
        "controles": [{"code": c.code, "fr": c.fr, "ar": c.ar, "regle": c.regle, "regle_ar": c.regle_ar}
                      for c in CONTROLES],
        "bourse_items": {k: {"fr": fr, "ar": ar, "unite": u} for k, (fr, ar, u, _) in BOURSE_ITEMS.items()},
        "societes": societes,
        "marche": marche,
        "bourse": bourse,
    }
