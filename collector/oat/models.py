"""Modèles validés à l'entrée (pydantic) : types, unités et bornes plausibles."""

from __future__ import annotations

import datetime as dt
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Unit = Literal["%", "TND", "points"]


class RateSpec(BaseModel):
    """Description d'une série de taux : libellés FR/AR, unité, bornes et variation maximale admise."""

    model_config = ConfigDict(frozen=True)

    code: str
    libelle_fr: str
    libelle_ar: str
    unite: Unit
    frequence: Literal["quotidienne", "mensuelle", "evenementielle"]
    borne_min: Decimal
    borne_max: Decimal
    variation_max: Decimal = Field(description="Écart absolu maximal admis avec la valeur précédente")
    definition: str


class RateObservation(BaseModel):
    """Une valeur de taux publiée par une source, avec sa traçabilité."""

    model_config = ConfigDict(frozen=True)

    code: str
    date: dt.date
    valeur: Decimal
    unite: Unit
    source_id: str
    url_document: str
    hash_brut: str = Field(min_length=64, max_length=64)
    date_publication: dt.date | None = None

    @model_validator(mode="after")
    def _finite(self) -> RateObservation:
        if not self.valeur.is_finite():
            raise ValueError("valeur non finie")
        return self


RATE_SPECS: dict[str, RateSpec] = {
    s.code: s
    for s in [
        RateSpec(
            code="TAUX_DIRECTEUR", libelle_fr="Taux d'intérêt directeur de la BCT",
            libelle_ar="نسبة الفائدة المديرية للبنك المركزي", unite="%", frequence="evenementielle",
            borne_min=Decimal("0"), borne_max=Decimal("30"), variation_max=Decimal("2"),
            definition="Taux auquel la BCT refinance les banques (appels d'offres).",
        ),
        RateSpec(
            code="TM_JOUR", libelle_fr="Taux du marché monétaire (jour)",
            libelle_ar="نسبة السوق النقدية اليومية", unite="%", frequence="quotidienne",
            borne_min=Decimal("0"), borne_max=Decimal("30"), variation_max=Decimal("2"),
            definition="Taux moyen pondéré des transactions interbancaires du jour, publié par la BCT.",
        ),
        RateSpec(
            code="TMM", libelle_fr="Taux moyen mensuel du marché monétaire (TMM)",
            libelle_ar="معدل نسبة الفائدة في السوق النقدية", unite="%", frequence="mensuelle",
            borne_min=Decimal("0"), borne_max=Decimal("30"), variation_max=Decimal("2"),
            definition="Moyenne mensuelle des taux du marché monétaire ; référence des crédits à taux variable.",
        ),
        RateSpec(
            code="FX_EUR", libelle_fr="Cours moyen interbancaire EUR/TND",
            libelle_ar="سعر صرف الأورو بالدينار", unite="TND", frequence="quotidienne",
            borne_min=Decimal("1"), borne_max=Decimal("10"), variation_max=Decimal("0.3"),
            definition="Nombre de dinars pour 1 euro, cours moyen du marché interbancaire (BCT).",
        ),
        RateSpec(
            code="FX_USD", libelle_fr="Cours moyen interbancaire USD/TND",
            libelle_ar="سعر صرف الدولار بالدينار", unite="TND", frequence="quotidienne",
            borne_min=Decimal("1"), borne_max=Decimal("10"), variation_max=Decimal("0.3"),
            definition="Nombre de dinars pour 1 dollar US, cours moyen du marché interbancaire (BCT).",
        ),
        RateSpec(
            code="FX_MAD", libelle_fr="Cours moyen interbancaire MAD/TND",
            libelle_ar="سعر صرف الدرهم المغربي بالدينار", unite="TND", frequence="quotidienne",
            borne_min=Decimal("0.1"), borne_max=Decimal("1"), variation_max=Decimal("0.03"),
            definition="Nombre de dinars pour 1 dirham marocain, cours moyen du marché interbancaire (BCT).",
        ),
        RateSpec(
            code="FX_DZD", libelle_fr="Cours moyen interbancaire DZD/TND",
            libelle_ar="سعر صرف الدينار الجزائري بالدينار التونسي", unite="TND", frequence="quotidienne",
            borne_min=Decimal("0.005"), borne_max=Decimal("0.1"), variation_max=Decimal("0.003"),
            definition="Nombre de dinars tunisiens pour 1 dinar algérien, cours moyen du marché interbancaire (BCT).",
        ),
        RateSpec(
            code="IPC_GLISSEMENT", libelle_fr="Inflation (glissement annuel de l'IPC)",
            libelle_ar="نسبة التضخم (الانزلاق السنوي)", unite="%", frequence="mensuelle",
            borne_min=Decimal("-10"), borne_max=Decimal("50"), variation_max=Decimal("3"),
            definition="Variation de l'indice des prix à la consommation sur 12 mois (INS, base 2015).",
        ),
        RateSpec(
            code="IPC_MENSUEL", libelle_fr="Inflation mensuelle (variation de l'IPC sur un mois)",
            libelle_ar="التضخم الشهري", unite="%", frequence="mensuelle",
            borne_min=Decimal("-10"), borne_max=Decimal("20"), variation_max=Decimal("5"),
            definition="Variation de l'indice des prix à la consommation par rapport au mois précédent (INS).",
        ),
    ]
}
