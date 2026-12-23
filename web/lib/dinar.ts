// Voyage d'un dinar : où va 1 dinar de prime (1 000 millimes), d'après l'état de résultat publié d'une compagnie.
// Tout est rapporté aux primes acquises. L'égalité est exacte par construction :
//   1 000 + placements + autres entrées + perte = sinistres + frais + impôt + autres sorties + bénéfice.
// La ligne « réassurance et autres » est l'écart entre les postes publiés et le résultat net : un solde, pas un poste imprimé.
import { toNumber } from "./format";
import type { Analysis } from "./types";

export const OUT = ["claims", "costs", "tax", "other", "profit"] as const;
export type OutKey = (typeof OUT)[number];
export interface Dinar {
  annee: number; url: string | null; page: number | null; n: number;
  /** montants en dinars */
  pa: number;
  /** millimes entrés en plus de la prime */
  in: { invest: number; other: number; loss: number };
  /** millimes sortis */
  out: Record<OutKey, number>;
  /** l'impôt n'est pas publié à part : il est compris dans le solde */
  taxHidden: boolean;
}

type Posts = { pa: number; cs: number; fg: number; plac: number; rn: number; is: number | null };
export function journey(p: Posts, meta: Pick<Dinar, "annee" | "url" | "page" | "n">): Dinar | null {
  if (!(p.pa > 0) || p.cs < 0 || p.fg < 0) return null;
  const k = (x: number) => (x / p.pa) * 1000;
  const tax = p.is !== null && p.is > 0 ? k(p.is) : 0;
  const rn = k(p.rn), plac = k(p.plac);
  // solde > 0 : des entrées manquent ; < 0 : des sorties manquent
  const rest = k(p.cs) + k(p.fg) + tax + rn - 1000 - plac;
  const pos = (x: number) => Math.max(0, x);
  return {
    ...meta, pa: p.pa, taxHidden: p.is === null,
    in: { invest: pos(plac), other: pos(rest), loss: pos(-rn) },
    out: { claims: k(p.cs), costs: k(p.fg), tax, other: pos(-rest) + pos(-plac), profit: pos(rn) },
  };
}
export const totalIn = (d: Dinar) => 1000 + d.in.invest + d.in.other + d.in.loss;
export const totalOut = (d: Dinar) => OUT.reduce((s, k) => s + d.out[k], 0);

export interface DinarData { societes: { id: number; years: Dinar[] }[]; marche: Dinar[] }
export function buildDinars(a: Analysis, keep = 6): DinarData {
  const sums = new Map<number, Posts & { n: number }>();
  const max = Math.max(...a.societes.flatMap((s) => s.exercices.map((e) => e.annee)));
  const societes = a.societes.map((s) => ({
    id: s.company_id,
    years: s.exercices.filter((e) => e.annee > max - keep).flatMap((e) => {
      const g = (c: string) => toNumber(e.postes[c]?.valeur);
      const pa = g("PA"), cs = g("CS"), fg = g("FG"), plac = g("RPLAC"), rn = g("RN"), is = g("IS");
      if (pa === null || cs === null || fg === null || plac === null || rn === null) return [];
      const d = journey({ pa, cs, fg, plac, rn, is }, { annee: e.annee, url: e.url_document, page: e.postes.PA?.page ?? null, n: 1 });
      if (!d) return [];
      if (is === null) return [d];                                  // le total du marché ne garde que les comptes qui publient l'impôt
      const t = sums.get(e.annee) ?? { pa: 0, cs: 0, fg: 0, plac: 0, rn: 0, is: 0, n: 0 };
      sums.set(e.annee, { pa: t.pa + pa, cs: t.cs + cs, fg: t.fg + fg, plac: t.plac + plac, rn: t.rn + rn, is: t.is! + is, n: t.n + 1 });
      return [d];
    }).sort((x, y) => y.annee - x.annee),
  })).filter((s) => s.years.length);
  const marche = [...sums].filter(([, p]) => p.n >= 5).flatMap(([annee, p]) => { const d = journey(p, { annee, url: null, page: null, n: p.n }); return d ? [d] : []; }).sort((x, y) => y.annee - x.annee);
  return { societes, marche };
}

/** Pièces entières (plus forts restes) : la somme des piles égale le nombre de pièces entrées. */
export function coins(values: number[], per = 10): number[] {
  const total = Math.round(values.reduce((s, v) => s + v, 0) / per), raw = values.map((v) => v / per), out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let left = total - out.reduce((s, v) => s + v, 0), i = 0; left > 0 && i < order.length; left--, i++) out[order[i]![1]]!++;
  return out;
}
