"""maroc.json : indicateurs du marché marocain (ACAPS) pour la page de comparaison Tunisie-Maroc.

Les montants restent en dirhams : la page compare des grandeurs sans unité monétaire (taux de pénétration, parts,
concentration, indices base 100), jamais des montants convertis à un taux de change choisi par l'observatoire."""

from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any

from oat import acaps, algerie_cna, algerie_societes, pib_hcp, pib_ons
from oat.db import Store


def _num(v: str) -> float | int:
    d = Decimal(v)
    return int(d) if d == d.to_integral_value() and "." not in v else float(d)


def build_maroc(store: Store) -> dict[str, Any]:
    rows = store.conn.execute(
        "SELECT indicateur, annee, cle, libelle, valeur, unite, url, page, controle FROM maroc_valeurs "
        "ORDER BY indicateur, annee, cle").fetchall()
    sources: dict[str, dict[str, Any]] = {}
    series: dict[str, dict[str, Any]] = {}
    branches: dict[str, dict[str, Any]] = {}
    takaful: dict[str, dict[str, Any]] = {}
    societes: dict[int, list[tuple[str, Decimal]]] = defaultdict(list)
    societes_total: dict[int, Decimal] = {}
    non_controles: set[int] = set()
    for r in rows:
        ind, y = r["indicateur"], r["annee"]
        sources.setdefault(ind, {"url": r["url"], "page": r["page"], "unite": r["unite"]})
        if ind == "primes_branche":
            b = branches.setdefault(r["cle"], {"libelle": r["libelle"], "vie": r["cle"] in acaps.VIE, "valeurs": {}})
            b["valeurs"][str(y)] = _num(r["valeur"])
            if not r["controle"]:
                non_controles.add(y)
        elif ind == "takaful":
            takaful.setdefault(str(y), {})[r["cle"] or "total"] = _num(r["valeur"])
        elif ind == "primes_societe":
            societes[y].append((r["libelle"], Decimal(r["valeur"])))
        elif ind == "primes_societe_total":
            societes_total[y] = Decimal(r["valeur"])
        else:
            key = f"{ind}_{r['cle']}" if r["cle"] else ind
            sources.setdefault(key, {"url": r["url"], "page": r["page"], "unite": r["unite"]})
            s = series.setdefault(key, {"unite": r["unite"], "valeurs": {}, "non_controles": []})
            s["valeurs"][str(y)] = _num(r["valeur"])
            if not r["controle"]:
                s["non_controles"].append(y)
    concentration = {}
    for y, lignes in sorted(societes.items()):
        total = societes_total.get(y)
        if not total:
            continue
        hhi, cr3, n = acaps.concentration(lignes, total)
        top = sorted(lignes, key=lambda x: x[1], reverse=True)
        concentration[str(y)] = {
            "hhi": int(hhi), "cr3": float(cr3), "nb_societes": n, "total_mdh": float(total),
            "societes": [{"nom": nom, "primes_mdh": float(v),
                          "part": float((v / total * 100).quantize(Decimal("0.01")))} for nom, v in top],
        }
    docs = [dict(r) for r in store.conn.execute(
        "SELECT url, type, annee, sha256, message, traite_le FROM maroc_documents ORDER BY type, annee")]
    return {
        "source": "ACAPS (Autorité de contrôle des assurances et de la prévoyance sociale, Maroc)",
        "documents": docs,
        "series": series,
        "branches": branches,
        "branches_non_controlees": sorted(non_controles),
        "takaful_kdh": takaful,
        "concentration": concentration,
        "sources": sources,
        # PIB nominal (HCP), en millions de dirhams
        "pib": pib_hcp.public(pib_hcp.load()),
        # Algérie (CNA) : montants en dinars algériens, comparés par indices et parts seulement
        "algerie": algerie_cna.public(algerie_cna.load(), pib_ons.load_complet()),
        "algerie_societes": algerie_societes.public(algerie_societes.load()),
    }
