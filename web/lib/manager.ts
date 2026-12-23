// « Dirigez une compagnie » : jeu de gestion sur cinq exercices. Le départ est un vrai exercice publié (CMF, FTUSA) ;
// tout ce qui suit est une simulation, avec des règles simplifiées affichées dans la page. Aucun résultat n'est une prévision.
import { toNumber } from "./format";
import type { Runner } from "./goal";
import type { Analysis } from "./types";

export const YEARS = 5;
export interface Start { id: number; nom: string; annee: number; url: string; page: number | null; primes: number; sp: number; frais: number; autres: number; placements: number; /** exercice du montant des placements, s'il n'est pas publié pour le dernier */ placAnnee: number; rendement: number; capitaux: number; impot: number; resultat: number }
export interface Decision { /** tarif, en % au-dessus ou au-dessous de la hausse des coûts */ price: number; sales: 0 | 1 | 2 | 3; selection: 0 | 1 | 2; cover: 0 | 1 | 2; invest: 0 | 1 | 2 }
export const NEUTRAL: Decision = { price: 0, sales: 0, selection: 1, cover: 1, invest: 1 };
export const PRICE = { min: -10, max: 15 };
/** Règles du jeu : tous les coefficients, affichés tels quels au joueur. */
export const GAME = {
  elasticity: 0.8,                       // 1 % de tarif en plus coûte 0,8 point de croissance
  salesGrowth: 0.025, salesCost: 0.01,   // un cran d'effort commercial : +2,5 points de croissance, 1 % des primes
  selGrowth: [0.03, 0, -0.03], selClaims: [1.04, 1, 0.97],
  coverKept: [1, 0.6, 0.25], coverCost: [-0.01, 0, 0.02],
  invYield: [-0.01, 0, 0.015], invShock: [0.3, 1, 2],
  rush: 0.1, rushClaims: 0.02,           // croître de 10 points plus vite que le marché attire de moins bons risques
  payout: 0.4, reservesPerPremium: 0.8, solvency: 0.2,
};
/** claims : points de S/P l'année même ; assets : part des placements perdue ou gagnée ; growth : points de croissance. */
export const EVENTS = {
  calm: { claims: 0, assets: 0, growth: 0 }, hail: { claims: 0.04, assets: 0, growth: 0 }, flood: { claims: 0.07, assets: 0, growth: 0 }, quake: { claims: 0.12, assets: -0.01, growth: 0 },
  crash: { claims: 0, assets: -0.06, growth: 0 }, rally: { claims: 0, assets: 0.02, growth: 0 }, war: { claims: 0.01, assets: 0, growth: -0.04 }, parts: { claims: 0.05, assets: 0, growth: 0 },
  fraud: { claims: 0.03, assets: 0, growth: 0 }, boom: { claims: 0, assets: 0, growth: 0.04 },
} as const;
export type EventId = keyof typeof EVENTS;

/** Générateur pseudo-aléatoire : même partie, mêmes événements (un lien partagé rejoue la même partie). */
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function drawEvents(seed: number): EventId[] {
  const r = rng(seed), bag = Object.keys(EVENTS) as EventId[];
  return Array.from({ length: YEARS }, () => bag.splice(Math.floor(r() * bag.length), 1)[0]!);
}

export function starts(a: Analysis, names: Record<number, string>, life: Set<number>, runners: Runner[]): Start[] {
  return a.societes.flatMap((s) => {
    if (life.has(s.company_id) || !runners.some((r) => r.id === s.company_id)) return [];
    const ex = [...s.exercices].sort((x, y) => y.annee - x.annee);
    for (const [i, e] of ex.slice(0, 2).entries()) {
      const v = (k: string) => { const n = toNumber(e.postes[k]?.valeur); return n === null ? null : n / 1e6; };
      const pa = v("PA"), cs = v("CS"), fg = v("FG"), rp = v("RPLAC"), own = v("PLAC"), prev = toNumber(ex[i + 1]?.postes.PLAC?.valeur), pl = own ?? (prev === null ? null : prev / 1e6), rn = v("RN"), cp = v("CP"), is = v("IS") ?? 0;
      if (!pa || pa < 20 || cs === null || fg === null || rp === null || !pl || rn === null || cp === null) continue;
      const before = rn + is;
      return [{ id: s.company_id, nom: names[s.company_id]!, annee: e.annee, url: e.url_document, page: e.postes.PA?.page ?? null, primes: pa, sp: cs / pa, frais: fg / pa,
        autres: (before - (pa - cs - fg) - rp) / pa, placements: pl, placAnnee: own === null ? ex[i + 1]!.annee : e.annee, rendement: rp / pl, capitaux: cp + rn, impot: before > 0 ? Math.min(0.5, Math.max(0, is / before)) : 0.35, resultat: rn }];
    }
    return [];
  }).sort((x, y) => y.primes - x.primes);
}

export interface Turn { annee: number; event: EventId; decision: Decision; croissance: number; primes: number; sp: number; combine: number; placementsRapport: number; resultat: number; dividende: number; capitaux: number; placements: number; spBase: number; rang: number; part: number; faillite: boolean }

/** Rang et part de marché : la compagnie grandit à son rythme de jeu, les autres à leur rythme moyen récent. */
function place(list: Runner[], id: number, k: number, factor: number, market: number) {
  const me = list.find((r) => r.id === id)!.primes * factor;
  const others = list.filter((r) => r.id !== id).map((r) => r.primes * (1 + Math.max(-0.05, Math.min(0.2, r.passe ?? market))) ** k);
  return { rang: 1 + others.filter((x) => x > me).length, part: me / (me + others.reduce((s, x) => s + x, 0)) };
}

export function play(s: Start, list: Runner[], market: number, events: EventId[], decisions: Decision[]): Turn[] {
  const out: Turn[] = [];
  let primes = s.primes, sp = s.sp, plac = s.placements, cap = s.capitaux;
  for (const [i, d] of decisions.entries()) {
    const ev = events[i]!, e = EVENTS[ev], p = d.price / 100;
    const g = Math.max(-0.5, market + e.growth - GAME.elasticity * p + d.sales * GAME.salesGrowth + GAME.selGrowth[d.selection]!);
    const before = primes;
    primes = before * (1 + g);
    sp = (sp * GAME.selClaims[d.selection]!) / (1 + p) + (g > market + GAME.rush ? GAME.rushClaims : 0);
    const claims = sp + e.claims * GAME.coverKept[d.cover]!;
    const costs = s.frais + d.sales * GAME.salesCost + GAME.coverCost[d.cover]!;
    const gain = plac * (s.rendement + GAME.invYield[d.invest]! + e.assets * GAME.invShock[d.invest]!);
    const gross = primes * (1 - claims - costs + s.autres) + gain;
    const net = gross > 0 ? gross * (1 - s.impot) : gross;
    const div = Math.max(0, net) * GAME.payout;
    cap += net - div;
    plac = Math.max(0, plac + (primes - before) * GAME.reservesPerPremium + net - div);
    const faillite = cap <= 0;
    out.push({ annee: s.annee + i + 1, event: ev, decision: d, croissance: g, primes, sp: claims, combine: claims + costs, placementsRapport: gain, resultat: net, dividende: div, capitaux: cap, placements: plac, spBase: sp, ...place(list, s.id, i + 1, primes / s.primes, market), faillite });
    if (faillite) break;
  }
  return out;
}

/** Trois médailles, face au pilote automatique (mêmes événements, aucune décision) : bénéfice cumulé, part de marché, solidité. */
export function medals(mine: Turn[], auto: Turn[]): { profit: boolean; share: boolean; equity: boolean; count: number } {
  const sum = (t: Turn[]) => t.reduce((x, y) => x + y.resultat, 0), a = mine.at(-1)!, b = auto.at(-1)!;
  const lost = a.faillite || mine.length < YEARS;
  const r = { profit: !lost && sum(mine) > sum(auto) + 1e-9, share: !lost && a.part > b.part + 1e-12, equity: !lost && a.capitaux / a.primes >= GAME.solvency && a.capitaux > b.capitaux * 0.95 };
  return { ...r, count: Number(r.profit) + Number(r.share) + Number(r.equity) };
}
export const marketPace = (list: Runner[]) => { const k = list.filter((r) => r.passe !== null), w = k.reduce((s, r) => s + r.primes, 0); return w ? k.reduce((s, r) => s + r.primes * r.passe!, 0) / w : 0; };
