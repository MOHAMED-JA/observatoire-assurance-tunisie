import type { ComponentType } from "react";
import { AtelierBonus, AtelierFranchise, AtelierPrix, AtelierProrata, AtelierQuittance } from "./ch05";
import type { AtelierProps } from "./outils";

/** Simulateurs cités par le contenu des chapitres (bloc `atelier`, champ `id`). */
export const ATELIERS: Record<string, ComponentType<AtelierProps>> = {
  prix: AtelierPrix, bonus: AtelierBonus, quittance: AtelierQuittance, franchise: AtelierFranchise, prorata: AtelierProrata,
};
