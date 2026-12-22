"""Export des lois de finances découpées en articles (lois_finances.json).

Pour chaque loi de finances lue (ministère des Finances) : ses articles (numéro, intitulé, axe, texte), ceux qui
touchent l'assurance (catégories de `oat.lois_finances.ASSURANCE`) et les dispositions qu'ils modifient. Les deux
lois les plus récentes sont comparées article par article (rapprochement automatique, voir `lois_finances`)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from oat import lois_finances as lf
from oat.db import Store
from oat.sources import reglementation as rg


def _rank(source_id: str) -> int:
    from oat.export_reglementation import SOURCE_RANK
    return SOURCE_RANK.get(source_id, 9)


def _slugs(reglementation: dict[str, Any]) -> dict[str, str]:
    """Adresse d'un document -> identifiant de sa page dans la rubrique réglementation."""
    out: dict[str, str] = {}
    for d in reglementation.get("documents", []):
        for v in d.get("versions", {}).values():
            out[str(v["url"])] = str(d["slug"])
    return out


def _article(a: dict[str, Any]) -> dict[str, Any]:
    return {**a, "cibles": [{"cle": c, "fr": lf.code_label(c)} for c in a.get("cibles", [])]}


def build_lois_finances(store: Store, reglementation: dict[str, Any], now: datetime | None = None
                        ) -> dict[str, Any]:
    now = now or datetime.now(UTC)
    slugs = _slugs(reglementation)
    by_year: dict[int, dict[str, Any]] = {}
    for row in store.reg_rows():
        if row["theme"] != "lois_finances":
            continue
        annee = rg.lf_year(str(row["titre"])) or rg.lf_year(str(row["url"]))
        arts = ((row.get("contenu") or {}).get("lf") or {}).get("articles") or []
        if annee is None or not arts:
            continue
        cur = by_year.get(annee)
        # même loi dans une autre langue ou une autre source : le texte arabe avant sa traduction française, puis la
        # version la plus complète, puis la source la mieux classée (le ministère avant une copie de journal)
        if cur is not None and ((cur["langue"] == "ar", len(cur["articles"]), -_rank(cur["source_id"]))
                                >= (row["langue"] == "ar", len(arts), -_rank(row["source_id"]))):
            continue
        by_year[annee] = {
            "annee": annee, "titre": row["titre"], "langue": row["langue"], "url": row["url"],
            "source_id": row["source_id"], "slug": slugs.get(str(row["url"])), "pages": row["pages"],
            "date_collecte": row["date_collecte"], "articles": arts,
        }
    lois = [by_year[y] for y in sorted(by_year, reverse=True)]
    comparaison = None
    if len(lois) >= 2 and lois[0]["langue"] == lois[1]["langue"]:  # mots comparables dans une même langue seulement
        recente, precedente = lois[0], lois[1]
        to_art = [lf.Article(n=a["n"], texte=a["texte"], cibles=list(a.get("cibles", []))) for a in recente["articles"]]
        old_art = [lf.Article(n=a["n"], texte=a["texte"], cibles=list(a.get("cibles", [])))
                   for a in precedente["articles"]]
        comparaison = {"recente": recente["annee"], "precedente": precedente["annee"],
                       **lf.comparer(to_art, old_art, (recente["annee"], precedente["annee"]))}
    comparees = {comparaison["recente"], comparaison["precedente"]} if comparaison else set()
    for loi in lois:
        loi["nb_articles"] = len(loi["articles"])
        loi["nb_assurance"] = sum(1 for a in loi["articles"] if a.get("assurance"))
        # les lois plus anciennes ne sont pas comparées : seuls leurs articles sur l'assurance sont exportés
        loi["complet"] = not comparees or loi["annee"] in comparees
        loi["articles"] = [_article(a) for a in loi["articles"] if loi["complet"] or a.get("assurance")]
    return {
        "date_export": now.isoformat(timespec="seconds"),
        "methode": {"version": lf.LF_VERSION, "seuil_proche": lf.SEUIL_PROCHE, "seuil_voisin": lf.SEUIL_VOISIN},
        "categories": {code: {"fr": fr, "ar": ar} for code, _, _, fr, ar in lf.ASSURANCE},
        "lois": lois,
        "comparaison": comparaison,
    }
