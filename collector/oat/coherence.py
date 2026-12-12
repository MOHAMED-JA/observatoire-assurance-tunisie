"""Contrôles de cohérence comptable sur les postes publiés (états financiers déposés au CMF).

Ils s'ajoutent aux contrôles faits à la lecture (actif = passif, somme des rubriques, résultat net du bilan égal à
celui de l'état de résultat), qui écartent les valeurs mal lues. Ceux-ci ne corrigent rien et n'écartent rien : ils
signalent ce qu'un lecteur doit vérifier dans le document (une variation brutale peut venir d'une fusion, d'une
augmentation de capital ou d'un changement d'unité). Un contrôle dont un poste manque n'est pas affiché.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Any


@dataclass(frozen=True)
class Controle:
    code: str
    fr: str
    ar: str
    regle: str
    regle_ar: str


CONTROLES: list[Controle] = [
    Controle("bilan", "Postes inférieurs au total du bilan", "البنود أقل من مجموع الموازنة",
             "Provisions techniques, placements, actifs incorporels et capitaux propres après résultat ne "
             "dépassent pas le total du bilan (marge de 1 %).",
             "المدخرات الفنية والتوظيفات والأصول غير المادية والأموال الذاتية بعد النتيجة لا تتجاوز مجموع "
             "الموازنة (هامش 1 %)."),
    Controle("primes", "Primes acquises proches des primes émises", "الأقساط المكتسبة قريبة من الأقساط المصدرة",
             "Les primes acquises diffèrent des primes émises de la seule variation des primes non acquises : écart "
             "de 25 % au plus.",
             "تختلف الأقساط المكتسبة عن الأقساط المصدرة بتغير الأقساط غير المكتسبة فقط: فارق لا يتجاوز 25 %."),
    Controle("continuite_bilan", "Total du bilan d'une année à l'autre", "مجموع الموازنة من سنة إلى أخرى",
             "Le total du bilan ne double pas et ne diminue pas de moitié d'un exercice au suivant.",
             "لا يتضاعف مجموع الموازنة ولا ينخفض إلى النصف من سنة مالية إلى التالية."),
    Controle("continuite_pt", "Provisions techniques d'une année à l'autre", "المدخرات الفنية من سنة إلى أخرى",
             "Les provisions techniques ne doublent pas et ne diminuent pas de moitié d'un exercice au suivant.",
             "لا تتضاعف المدخرات الفنية ولا تنخفض إلى النصف من سنة مالية إلى التالية."),
    Controle("continuite_cp", "Capitaux propres et résultat de l'année précédente",
             "الأموال الذاتية ونتيجة السنة السابقة",
             "Capitaux propres avant résultat de N ≈ capitaux propres avant résultat de N-1 + résultat de N-1 ; "
             "l'écart (dividendes, augmentation de capital, réserves) ne dépasse pas 50 % des capitaux propres de "
             "N-1.",
             "الأموال الذاتية قبل النتيجة للسنة N ≈ الأموال الذاتية قبل النتيجة للسنة N-1 + نتيجة N-1؛ الفارق "
             "(أرباح موزعة، زيادة في رأس المال، احتياطيات) لا يتجاوز 50 % من الأموال الذاتية للسنة N-1."),
]

_UN = Decimal("1.01")


def _q(x: Decimal) -> str:
    return str(x.quantize(Decimal("0.0001")))


def controler(v: dict[str, Decimal], prev: dict[str, Decimal] | None) -> dict[str, dict[str, Any]]:
    """code -> {"statut": "ok" | "a_verifier", "mesure": fraction, "postes": [...]} pour chaque contrôle dont les
    postes sont publiés. mesure : écart relatif (primes, capitaux propres) ou variation (continuité) ; pour le bilan,
    les postes contrôlés et ceux qui dépassent."""
    out: dict[str, dict[str, Any]] = {}
    ta = v.get("TA")
    if ta is not None and ta > 0:
        parts: dict[str, Decimal] = {k: v[k] for k in ("PT", "PLAC", "AI") if k in v}
        if "CP" in v:
            parts["CP+RN"] = v["CP"] + v.get("RN", Decimal(0))
        if parts:
            over = [k for k, x in parts.items() if abs(x) > ta * _UN]
            out["bilan"] = {"statut": "a_verifier" if over else "ok", "postes": list(parts), "depassement": over}
    if v.get("CA", Decimal(0)) > 0 and "PA" in v:
        gap = (v["PA"] - v["CA"]) / v["CA"]
        out["primes"] = {"statut": "ok" if abs(gap) <= Decimal("0.25") else "a_verifier", "mesure": _q(gap)}
    if prev:
        for code, k in (("continuite_bilan", "TA"), ("continuite_pt", "PT")):
            if k in v and prev.get(k, Decimal(0)) > 0:
                r = v[k] / prev[k]
                out[code] = {"statut": "ok" if Decimal("0.5") <= r <= 2 else "a_verifier", "mesure": _q(r - 1)}
        if "CP" in v and "RN" in prev and prev.get("CP", Decimal(0)) > 0:
            gap = (v["CP"] - prev["CP"] - prev["RN"]) / prev["CP"]
            out["continuite_cp"] = {"statut": "ok" if abs(gap) <= Decimal("0.5") else "a_verifier", "mesure": _q(gap)}
    return out


__all__ = ["CONTROLES", "Controle", "controler"]
