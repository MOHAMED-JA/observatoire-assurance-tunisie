/** Vigilance à l'entrée d'un client (chapitre 22). Le seuil d'espèces vient du règlement du CGA n° 2 de 2019 ; poids et seuils de note sont un exemple du cours. */
export const SEUIL_ESPECES = 5_000;
export const POIDS = { client: 0.4, produit: 0.3, canal: 0.2, zone: 0.1 } as const;
export type Axes = Record<keyof typeof POIDS, number>;

/** Note de 1 (risque faible) à 4 (risque élevé). */
export const note = (a: Axes): number => (Object.keys(POIDS) as (keyof Axes)[]).reduce((s, k) => s + a[k] * POIDS[k], 0);

export type Niveau = "simplifiée" | "normale" | "renforcée";
export const niveau = ({ note: n, especes, ppe }: { note: number; especes: number; ppe: boolean }): Niveau =>
  ppe || especes >= SEUIL_ESPECES || n >= 3 - 1e-9 ? "renforcée" : n < 2 - 1e-9 ? "simplifiée" : "normale";
