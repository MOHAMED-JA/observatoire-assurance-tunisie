import { CLASSES, CLASSES_AUTRES, TARIF_RC, TARIF_RC_MARCHANDISES } from "./cours/prime";

/** Tarif officiel de la responsabilité civile automobile, tous usages : circulaire n° 1/2017 du 28 février 2017.
 *  Dinars par an, hors taxes, avant bonus-malus. Taxi, louage, bus, location et auto-école n'y figurent pas. */
export const USAGES = ["prive", "propre", "tiers", "agricole", "tracteur", "deuxroues"] as const;
export type Usage = (typeof USAGES)[number];
export const PUISSANCES = ["2", "3-4", "5-6", "7-10", "11-14", "15+"] as const;
const PAR_CV: Record<"prive" | "marchandises" | "agricole", readonly number[]> = {
  prive: TARIF_RC.map((x) => x.dt), marchandises: TARIF_RC_MARCHANDISES.map((x) => x.dt), agricole: [84, 97, 122, 150, 193, 232],
};
export const TRACTEURS = { "I-roues": 42, "I-chenilles": 31, II: 117, "III-roues": 84, "III-chenilles": 59, IV: 177 } as const;
export type Tracteur = keyof typeof TRACTEURS;
/** Au-delà de ce poids total, un supplément par tonne s'ajoute. */
export const SEUIL = 3.5;

/** `puissance` : rang dans PUISSANCES ; poids et charge utile en tonnes. */
export interface Vehicule { usage: Usage; puissance: number; poids: number; charge: number; tracteur: Tracteur; gros: boolean }
/** `parTonne` et `tonnes` décrivent le supplément ; `autre` : base selon la version française quand elle s'écarte de la version arabe signée. */
export interface TarifRc { depart: number; parTonne: number; tonnes: number; base: number; autre?: number }

export function tarifRc(v: Vehicule): TarifRc {
  const lourd = v.poids > SEUIL, tarif = (depart: number, parTonne = 0, poids = 0): TarifRc => {
    const tonnes = parTonne ? Math.max(0, poids - SEUIL) : 0;
    return { depart, parTonne, tonnes, base: depart + parTonne * tonnes };
  };
  switch (v.usage) {
    case "prive": return tarif(PAR_CV.prive[v.puissance]!);
    case "propre": return lourd ? tarif(257, 21, v.poids) : tarif(PAR_CV.marchandises[v.puissance]!);
    // version arabe : 4 DT par quintal de charge utile, soit 40 DT par tonne ; version française : 4 DT par tonne
    case "tiers": return lourd ? { ...tarif(250, 40, v.charge), autre: tarif(250, 4, v.charge).base } : tarif(PAR_CV.marchandises[v.puissance]!);
    // version arabe : poids total ; version française : charge utile
    case "agricole": return lourd ? { ...tarif(PAR_CV.agricole[v.puissance]!, 13, v.poids), autre: tarif(PAR_CV.agricole[v.puissance]!, 13, v.charge).base } : tarif(PAR_CV.agricole[v.puissance]!);
    case "tracteur": return tarif(TRACTEURS[v.tracteur]);
    case "deuxroues": return tarif(v.gros ? 168 : 62);
  }
}

/** Échelle de bonus-malus (décision du 8 mai 2019) ; les deux-roues n'en ont pas. */
export const echelle = (u: Usage): readonly number[] | null => (u === "deuxroues" ? null : u === "prive" ? CLASSES : CLASSES_AUTRES);
export const classeNouveau = (u: Usage): number => (u === "prive" ? 8 : 5);
export const classePleine = (u: Usage): number => (u === "prive" ? 4 : 3);
/** Ce que le changement d'usage demande au conducteur. */
export const avecPoids = (u: Usage): boolean => u === "propre" || u === "tiers" || u === "agricole";
export const avecCharge = (v: Pick<Vehicule, "usage" | "poids">): boolean => (v.usage === "tiers" || v.usage === "agricole") && v.poids > SEUIL;
export const avecPuissance = (v: Pick<Vehicule, "usage" | "poids">): boolean => v.usage === "prive" || v.usage === "agricole" || ((v.usage === "propre" || v.usage === "tiers") && !(v.poids > SEUIL));
