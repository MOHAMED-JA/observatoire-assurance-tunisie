// Calculs de la page « Agents » : valeurs par gouvernorat pour une sélection, classes de la carte.
import type { AgentsCompany } from "./types";

export const GRAND_TUNIS = ["TN-11", "TN-12", "TN-13", "TN-14"];

/** Agents par gouvernorat pour une compagnie (ou toutes si `societe` est null). */
export function valuesFor(societes: AgentsCompany[], societe: string | null): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of societes) {
    if (societe !== null && s.nom_publie !== societe) continue;
    for (const [code, n] of Object.entries(s.valeurs)) out[code] = (out[code] ?? 0) + n;
  }
  return out;
}

/** Bornes hautes de classes (au plus 5) par quantiles des valeurs non nulles, sans doublon. */
export function classBreaks(values: number[], k = 5): number[] {
  const v = values.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return [];
  const out: number[] = [];
  for (let i = 1; i <= k; i++) {
    const b = v[Math.min(v.length - 1, Math.ceil((i / k) * v.length) - 1)]!;
    if (!out.length || b > out.at(-1)!) out.push(b);
  }
  return out;
}

/** 0 = aucun agent ; 1..n = classe de la valeur. */
export function classOf(value: number, breaks: number[]): number {
  if (value <= 0) return 0;
  const i = breaks.findIndex((b) => value <= b);
  return (i === -1 ? breaks.length - 1 : i) + 1;
}

/** Libellés des classes : « 1–5 », « 6–10 », … ; avec un pas décimal (densité) : « 2,1–5,4 », « 5,5–9,0 ». */
export function classLabels(breaks: number[], step = 1, fmt: (v: number) => string = String): string[] {
  const first = step === 1 ? 1 : step;
  return breaks.map((b, i) => {
    const lo = i === 0 ? Math.min(first, b) : Math.round((breaks[i - 1]! + step) * 10) / 10;
    return lo === b ? fmt(b) : `${fmt(lo)}–${fmt(b)}`;
  });
}

/** Agents pour 100 000 habitants, arrondi au dixième ; null sans population connue. */
export function density(agents: number, population: number | undefined): number | null {
  if (!population) return null;
  return Math.round((agents * 1e6) / population) / 10;
}

/** Teinte de la classe i sur n (même teinte, du clair au foncé ; s'adapte au thème). */
export function classFill(i: number, n: number): string {
  if (i === 0) return "var(--surface-2)";
  const pct = n <= 1 ? 100 : Math.round(28 + ((i - 1) / (n - 1)) * 72);
  return `color-mix(in oklab, var(--accent) ${pct}%, var(--surface))`;
}
