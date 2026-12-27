/** Données de l'édition du cours (content/cours/donnees.json, copie du 27/12/2026 des données publiques du site). Une valeur absente arrête la construction : le cours n'invente rien. */
import type { AutoBranch } from "@/lib/auto-branch";

type Serie = { unite: string; serie: { periode: string; valeur: string }[] };
interface Brut {
  series: Record<string, Serie>;
  secteur: Record<"primes_totales_md" | "penetration" | "primes_par_habitant", { annee: number; valeur: string }[]>
    & { parts: { annee: number; societes: { libelle: string; part_pct: string }[] }[] };
  auto: AutoBranch;
  vie: { annees: { annee: number; valeurs: Record<string, number | null> }[] };
  concentration: unknown;
}
export type Point = { annee: number; v: number };
export interface Marche {
  auto: AutoBranch;
  /** Série annuelle par clé (« primes_nettes_marche.auto »…), en MDT. */
  serie: (cle: string) => Point[];
  dernier: (cle: string) => Point;
  primes: Point[]; penetration: Point[]; parHabitant: Point[];
  parts: { annee: number; societes: { nom: string; part: number }[] };
  vie: Brut["vie"]["annees"];
  lire: (fichier: string) => unknown;
}

export function lireMarche(lire: (fichier: string) => unknown): Marche {
  const m = lire("market") as Brut;
  const pts = (x: { annee: number; valeur: string }[]): Point[] => x.map((a) => ({ annee: a.annee, v: Number(a.valeur) }));
  const serie = (cle: string): Point[] => {
    const s = m.series[cle];
    if (!s) throw new Error(`Série absente : ${cle}`);
    return s.serie.map((x) => ({ annee: Number(x.periode), v: Number(x.valeur) }));
  };
  const der = m.secteur.parts.at(-1)!;
  return {
    auto: m.auto, serie, dernier: (c) => serie(c).at(-1)!, vie: m.vie.annees, lire,
    primes: pts(m.secteur.primes_totales_md), penetration: pts(m.secteur.penetration), parHabitant: pts(m.secteur.primes_par_habitant),
    parts: { annee: der.annee, societes: der.societes.map((s) => ({ nom: s.libelle, part: Number(s.part_pct) })) },
  };
}
