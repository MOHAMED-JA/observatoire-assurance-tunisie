"""Contrôles de qualité : bornes plausibles, variations anormales, cohérence entre sources.
Une valeur qui échoue va en quarantaine : elle n'est pas publiée."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal

from oat.models import RATE_SPECS, RateObservation


@dataclass(frozen=True)
class Issue:
    motif: str  # 'hors_bornes', 'variation_seuil', 'incoherence_sources', 'somme_branches', 'negatif'
    details: dict[str, object]


def check_rate(obs: RateObservation, previous: Decimal | None) -> list[Issue]:
    spec = RATE_SPECS.get(obs.code)
    if spec is None:
        return [Issue("indicateur_inconnu", {"code": obs.code})]
    issues: list[Issue] = []
    if obs.unite != spec.unite:
        issues.append(Issue("unite", {"attendue": spec.unite, "recue": obs.unite}))
    if not (spec.borne_min <= obs.valeur <= spec.borne_max):
        issues.append(Issue("hors_bornes", {"valeur": str(obs.valeur), "min": str(spec.borne_min),
                                            "max": str(spec.borne_max)}))
    if previous is not None and abs(obs.valeur - previous) > spec.variation_max:
        issues.append(Issue("variation_seuil", {"valeur": str(obs.valeur), "precedente": str(previous),
                                                "seuil": str(spec.variation_max)}))
    return issues


def check_cross_source(code: str, a: Decimal, b: Decimal, tolerance: Decimal) -> Issue | None:
    """Deux publications de la même grandeur (ex. EUR sur deux pages BCT) doivent concorder."""
    if abs(a - b) > tolerance:
        return Issue("incoherence_sources", {"code": code, "a": str(a), "b": str(b), "tolerance": str(tolerance)})
    return None


def check_sum(parts: dict[str, Decimal], total: Decimal, rel_tol: Decimal = Decimal("0.005"),
              abs_tol: Decimal = Decimal("1")) -> Issue | None:
    """Somme des branches = total, à l'arrondi près (0,5 % ou une unité). Servira en phase 3 (CMF, CGA)."""
    s = sum(parts.values(), Decimal(0))
    if abs(s - total) > max(abs_tol, abs(total) * rel_tol):
        return Issue("somme_branches", {"somme": str(s), "total": str(total), "branches": len(parts)})
    return None
