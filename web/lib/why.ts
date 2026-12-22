// « Pourquoi ce chiffre a changé ? » : la variation d'un total entre deux exercices publiés, découpée en contributions
// qui s'additionnent exactement (contribution = valeur d'arrivée − valeur de départ de chaque branche ou compagnie).
//  - primes : annexe FTUSA « chiffre d'affaires par branche et par entreprise » (affaires directes, depuis 2006) ; la
//    collecte ne retient un exercice que si branches et compagnies s'additionnent au total imprimé, donc une compagnie
//    ou une branche absente du tableau y compte bien pour zéro ;
//  - primes nettes (acceptations comprises), indemnisations et charges techniques : statistiques du CGA, par branche.
// Un écart d'arrondi éventuel est montré tel quel, jamais réparti.
import { BRANCHES } from "./branches";
import { toNumber } from "./format";
import type { Market } from "./types";

export type Measure = "primes" | "primes_cga" | "indemnisations" | "charges";
export const MEASURES: Measure[] = ["primes", "primes_cga", "indemnisations", "charges"];
export type By = "branche" | "societe";

export interface WhyPoint { annee: number; url: string; page: number | null; total: number; parBranche: Record<string, number>; parSociete: Record<string, { nom: string; total: number; parBranche: Record<string, number> }> }
export type WhyData = Record<Measure, WhyPoint[]>;

const CGA: Record<Exclude<Measure, "primes">, string> = { primes_cga: "primes_nettes_marche", indemnisations: "indemnisations_marche", charges: "charges_techniques_marche" };
/** Branches du CGA (en plus de celles de la FTUSA : acceptations ; « credit_export » se nomme « credit » à la FTUSA). */
export const CGA_BRANCHES: Record<string, string> = { auto: "auto", sante: "sante", vie: "vie", risques_divers: "risques_divers", incendie: "incendie", transport: "transport",
  credit: "credit_export", agricole: "agricole", accidents_travail: "accidents_travail", acceptations: "acceptations" };

const M = 1e6;
/** Données de la page, en millions de dinars : allégées, sans rien arrondir. */
export function buildWhyData(market: Market, names: Record<number, string>): WhyData {
  const primes = (market.secteur?.branches?.annees ?? []).map((y): WhyPoint => {
    const pick = (o: Record<string, string>) => Object.fromEntries(BRANCHES.flatMap((b) => { const v = toNumber(o[b] ?? null); return v ? [[b, v / M]] : []; }));
    return {
      annee: y.annee, url: y.url, page: y.page, total: (toNumber(y.total.total_directes ?? null) ?? 0) / M, parBranche: pick(y.total),
      parSociete: Object.fromEntries(y.societes.map((s) => [s.company_id !== null ? `c${s.company_id}` : `f:${s.cle}`,
        { nom: (s.company_id !== null ? names[s.company_id] : undefined) ?? s.libelle, total: (toNumber(s.valeurs.total_directes ?? null) ?? 0) / M, parBranche: pick(s.valeurs as Record<string, string>) }])),
    };
  }).filter((p) => p.total > 0).sort((a, b) => a.annee - b.annee);
  const cga = (m: Exclude<Measure, "primes">): WhyPoint[] => (market.series[`${CGA[m]}.total`]?.serie ?? []).flatMap((p) => {
    const total = toNumber(p.valeur);
    if (total === null) return [];
    const parBranche: Record<string, number> = {};
    for (const [k, code] of Object.entries(CGA_BRANCHES)) {
      const v = toNumber(market.series[`${CGA[m]}.${code}`]?.serie.find((x) => x.periode === p.periode)?.valeur ?? null);
      if (v) parBranche[k] = v;
    }
    return [{ annee: Number(p.periode), url: p.url_document ?? "", page: null, total, parBranche, parSociete: {} }];
  }).sort((a, b) => a.annee - b.annee);
  return { primes, primes_cga: cga("primes_cga"), indemnisations: cga("indemnisations"), charges: cga("charges") };
}

export interface Contribution { key: string; nom?: string; from: number; to: number; delta: number; /** points de croissance apportés */ points: number | null; /** part de la variation totale, en % */ share: number | null; entree?: boolean; sortie?: boolean }
export interface Why {
  from: number; to: number; delta: number; growth: number | null;
  items: Contribution[];
  /** variation du total que les lignes n'expliquent pas (arrondis de la source) */
  residual: number;
}

/** Sujet : le secteur (« s »), une branche (« b:auto ») ou une compagnie (« c5 »). */
export type Subject = string;
export const SECTOR_SUBJECT = "s";

export function subjectTotal(p: WhyPoint, s: Subject): number | null {
  if (s === SECTOR_SUBJECT) return p.total;
  if (s.startsWith("b:")) return p.parBranche[s.slice(2)] ?? 0;
  return p.parSociete[s]?.total ?? null;
}

/** Exercices où le sujet est publié. */
export const subjectYears = (pts: WhyPoint[], s: Subject): number[] => pts.filter((p) => { const v = subjectTotal(p, s); return v !== null && v > 0; }).map((p) => p.annee);

function parts(p: WhyPoint, s: Subject, by: By): Map<string, { nom?: string; v: number }> {
  if (by === "branche") return new Map(Object.entries(s === SECTOR_SUBJECT ? p.parBranche : p.parSociete[s]?.parBranche ?? {}).map(([k, v]) => [k, { v }]));
  const b = s.startsWith("b:") ? s.slice(2) : null;
  return new Map(Object.entries(p.parSociete).flatMap(([k, c]) => { const v = b ? c.parBranche[b] ?? 0 : c.total; return v ? [[k, { nom: c.nom, v }] as const] : []; }));
}

/** Découpages possibles : une branche se découpe par compagnie, une compagnie par branche, le secteur des deux façons. */
export function bysFor(measure: Measure, s: Subject): By[] {
  if (measure !== "primes") return ["branche"];
  return s === SECTOR_SUBJECT ? ["branche", "societe"] : s.startsWith("b:") ? ["societe"] : ["branche"];
}

export function decompose(pts: WhyPoint[], s: Subject, by: By, y0: number, y1: number): Why | null {
  const p0 = pts.find((p) => p.annee === y0), p1 = pts.find((p) => p.annee === y1);
  if (!p0 || !p1 || y0 === y1) return null;
  const from = subjectTotal(p0, s), to = subjectTotal(p1, s);
  if (from === null || to === null) return null;
  const a = parts(p0, s, by), b = parts(p1, s, by);
  const delta = to - from;
  const items = [...new Set([...a.keys(), ...b.keys()])].map((key): Contribution => {
    const f = a.get(key)?.v ?? 0, t = b.get(key)?.v ?? 0, d = t - f;
    return { key, nom: b.get(key)?.nom ?? a.get(key)?.nom, from: f, to: t, delta: d, points: from > 0 ? (d / from) * 100 : null,
      share: Math.abs(delta) > 1e-9 ? (d / delta) * 100 : null, entree: !a.has(key), sortie: !b.has(key) };
  }).sort((x, y) => y.delta - x.delta);
  return { from, to, delta, growth: from > 0 ? (delta / from) * 100 : null, items, residual: delta - items.reduce((x, i) => x + i.delta, 0) };
}

export interface Step { key: string; label?: string; delta: number; start: number; end: number; kind: "item" | "others" | "residual" | "total"; n?: number; item?: Contribution }

/** Étapes de la cascade : hausses puis baisses, les petites lignes réunies dans « Autres », puis la variation totale. */
export function cascade(w: Why, max = 9): Step[] {
  const big = new Set([...w.items].sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta)).slice(0, w.items.length > max + 1 ? max : w.items.length).map((i) => i.key));
  const steps: Step[] = [];
  let c = 0;
  const add = (s: Omit<Step, "start" | "end">) => { steps.push({ ...s, start: c, end: c + s.delta }); c += s.delta; };
  const rest = w.items.filter((i) => !big.has(i.key));
  for (const i of w.items) if (big.has(i.key)) add({ key: i.key, label: i.nom, delta: i.delta, kind: "item", item: i });
  if (rest.length) add({ key: "_autres", delta: rest.reduce((s, i) => s + i.delta, 0), kind: "others", n: rest.length });
  if (Math.abs(w.residual) >= 0.05) add({ key: "_ecart", delta: w.residual, kind: "residual" });
  steps.push({ key: "_total", delta: w.delta, start: 0, end: w.delta, kind: "total" });
  return steps;
}

/** La ligne qui pèse le plus dans le sens de la variation. */
export function mainDriver(w: Why): Contribution | null {
  const same = w.items.filter((i) => Math.sign(i.delta) === Math.sign(w.delta) && i.delta !== 0);
  return same.length ? same.reduce((m, i) => (Math.abs(i.delta) > Math.abs(m.delta) ? i : m)) : null;
}
/** La plus forte ligne en sens contraire, si elle existe. */
export function mainCounter(w: Why): Contribution | null {
  const opp = w.items.filter((i) => Math.sign(i.delta) === -Math.sign(w.delta) && Math.abs(i.delta) >= 0.05);
  return opp.length ? opp.reduce((m, i) => (Math.abs(i.delta) > Math.abs(m.delta) ? i : m)) : null;
}
