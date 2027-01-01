/** Étude guidée : les vrais comptes d'une compagnie, des ratios à calculer dans l'ordre, et une correction qui reconnaît l'erreur commise.
 *  Les montants et leurs pages viennent du benchmark ; les réponses sont celles de ses formules (oat.export_benchmark). */
import { evaluate, marketMembers, median, valueOf, type Benchmark } from "./benchmark";
import { nomPoste, preuve } from "./benchmark-preuve";
import type { Locale } from "./format";
import { memoire } from "./cours/memoire";

export const ETAPES = ["croissance", "sp_brut.nv", "frais.nv", "combine.nv", "cession.nv", "rendement_plac", "ror", "roe"] as const;
export type Etape = (typeof ETAPES)[number];
/** Chapitre du Grand Livre qui explique le ratio. */
export const CHAPITRE: Record<Etape, string> = {
  croissance: "marche", "sp_brut.nv": "ratios", "frais.nv": "ratios", "combine.nv": "ratios", "cession.nv": "reassurance", rendement_plac: "placements", ror: "ratios", roe: "ratios",
};
export type Montants = Record<string, number>;
export interface PosteEtude { code: string; nom: string; n: number; n1: number | null; src: [string, number | null][] }
export interface Etude { cle: string; nom: string; annee: number; postes: PosteEtude[]; etapes: Etape[] }
/** Médiane des compagnies d'assurance directe qui publient le ratio, en pourcentage. */
export type Medianes = Record<number, Partial<Record<Etape, { v: number; n: number }>>>;

const ORDRE = ["CA", "PA", "nv.pe", "nv.pa", "nv.charges", "nv.cag", "nv.ced", "RPLAC", "RN", "PLAC", "CP"];

export function etudes(b: Benchmark, locale: Locale, nb = 2): { etudes: Etude[]; medianes: Medianes } {
  const membres = marketMembers(b), annees = [...b.annees].sort((x, y) => y - x).slice(0, nb), ind = new Map(b.indicateurs.map((i) => [i.code, i]));
  const out: Etude[] = [], medianes: Medianes = {};
  for (const a of annees) {
    medianes[a] = Object.fromEntries(ETAPES.flatMap((c) => { const vs = membres.map((e) => valueOf(e, c, a)).filter((x): x is number => x !== null), m = median(vs); return m === null ? [] : [[c, { v: m * 100, n: vs.length }]]; }));
    for (const e of membres) {
      const v = e.annees[String(a)]?.v;
      if (!v) continue;
      const sources = new Map<string, [string, number | null][]>();
      // une étape n'entre que si tous ses montants sont publiés, avec leur document
      const etapes = ETAPES.filter((c) => {
        const i = ind.get(c);
        if (!i || evaluate(i, v) === null) return false;
        const l = preuve(b, e, i, a, locale).lignes;
        if (l.some((x) => x.annee === a && !x.sources.length)) return false;
        for (const x of l) if (x.annee === a) sources.set(x.code, x.sources.map((s) => [s.url, s.page]));
        return true;
      });
      if (etapes.length < 4) continue;
      const postes = ORDRE.filter((k) => v[k] !== undefined && (sources.has(k) || k === "PA" || k === "nv.pe"))
        .map((k) => ({ code: k, nom: nomPoste(b, k, locale), n: v[k]!, n1: v[`${k}_1`] ?? null, src: sources.get(k) ?? (e.annees[String(a)]!.src[k] ?? []).flatMap(([d, p]): [string, number | null][] => (b.documents[d] ? [[b.documents[d]!, p]] : [])) }));
      out.push({ cle: `${e.id}-${a}`, nom: e.nom, annee: a, postes, etapes });
    }
  }
  return { etudes: out.sort((x, y) => y.annee - x.annee || x.nom.localeCompare(y.nom, "fr")), medianes };
}

export const montants = (e: Etude): Montants => Object.fromEntries(e.postes.flatMap((p) => [[p.code, p.n], ...(p.n1 === null ? [] : [[`${p.code}_1`, p.n1]])]));

/** Calcul écrit avec les montants : haut ÷ bas. Les moyennes de deux années s'écrivent en entier. */
const CALCULS: Record<Etape, (v: Montants) => { haut: [string, number][]; bas: [string, number][]; demi?: true }> = {
  croissance: (v) => ({ haut: [["", v.CA!], ["−", v.CA_1!]], bas: [["", v.CA_1!]] }),
  "sp_brut.nv": (v) => ({ haut: [["", v["nv.charges"]!]], bas: [["", v["nv.pa"]!]] }),
  "frais.nv": (v) => ({ haut: [["", v["nv.cag"]!]], bas: [["", v["nv.pa"]!]] }),
  "combine.nv": (v) => ({ haut: [["", v["nv.charges"]!], ["+", v["nv.cag"]!]], bas: [["", v["nv.pa"]!]] }),
  "cession.nv": (v) => ({ haut: [["", v["nv.ced"]!]], bas: [["", v["nv.pa"]!]] }),
  rendement_plac: (v) => ({ haut: [["", v.RPLAC!]], bas: [["", v.PLAC!], ["+", v.PLAC_1!]], demi: true }),
  ror: (v) => ({ haut: [["", v.RN!]], bas: [["", v.PA!]] }),
  roe: (v) => ({ haut: [["", v.RN!]], bas: [["", v.CP!], ["+", v.RN!], ["+", v.CP_1!], ["+", v.RN_1!]], demi: true }),
};
/** Mieux que la médiane ? null si l'écart est nul à l'affichage, ou si le ratio n'est ni bon ni mauvais en soi. */
export function meilleur(c: Etape, r: number, med: number): boolean | null {
  if (c === "cession.nv" || r.toFixed(1) === med.toFixed(1)) return null;
  return ["sp_brut.nv", "frais.nv", "combine.nv"].includes(c) ? r < med : r > med;
}
const somme = (xs: [string, number][]) => xs.reduce((s, [o, x]) => s + (o === "−" ? -x : x), 0);
/** Réponse attendue, en pourcentage. */
export function reponse(c: Etape, v: Montants): number { const k = CALCULS[c](v); return (somme(k.haut) / (somme(k.bas) * (k.demi ? 0.5 : 1))) * 100; }
export function ecrire(c: Etape, v: Montants, f: (x: number) => string): string {
  const k = CALCULS[c](v), suite = (xs: [string, number][]) => { const t = xs.map(([o, x]) => `${o ? ` ${o} ` : ""}${x < 0 && o ? `(${f(x)})` : f(x)}`).join(""); return xs.length > 1 ? `(${t})` : t; };
  return `${suite(k.haut)} ÷ ${k.demi ? `[${suite(k.bas)} ÷ 2]` : suite(k.bas)}`;
}

export type Piege = "pourcent" | "signe" | "inverse" | "rapport" | "arrivee" | "emises" | "total" | "sansFrais" | "sansSinistres" | "cloture" | "ouverture" | "sansResultat" | "capitauxCloture" | "capitauxResultat";
/** Ce que l'on trouve quand on se trompe de ligne, d'année ou de sens. */
const PIEGES: Record<Etape, (v: Montants) => [Piege, number][]> = {
  croissance: (v) => [["rapport", v.CA! / v.CA_1!], ["arrivee", (v.CA! - v.CA_1!) / v.CA!]],
  "sp_brut.nv": (v) => [["emises", v["nv.charges"]! / v["nv.pe"]!], ["total", v["nv.charges"]! / v.PA!], ["inverse", v["nv.pa"]! / v["nv.charges"]!]],
  "frais.nv": (v) => [["emises", v["nv.cag"]! / v["nv.pe"]!], ["total", v["nv.cag"]! / v.PA!], ["inverse", v["nv.pa"]! / v["nv.cag"]!]],
  "combine.nv": (v) => [["sansFrais", v["nv.charges"]! / v["nv.pa"]!], ["sansSinistres", v["nv.cag"]! / v["nv.pa"]!], ["emises", (v["nv.charges"]! + v["nv.cag"]!) / v["nv.pe"]!], ["total", (v["nv.charges"]! + v["nv.cag"]!) / v.PA!]],
  "cession.nv": (v) => [["emises", v["nv.ced"]! / v["nv.pe"]!], ["total", v["nv.ced"]! / v.PA!], ["inverse", v["nv.pa"]! / v["nv.ced"]!]],
  rendement_plac: (v) => [["cloture", v.RPLAC! / v.PLAC!], ["ouverture", v.RPLAC! / v.PLAC_1!]],
  ror: (v) => [["emises", v.RN! / v.CA!], ["inverse", v.PA! / v.RN!]],
  roe: (v) => [["capitauxCloture", v.RN! / v.CP!], ["capitauxResultat", v.RN! / (v.CP! + v.RN!)], ["sansResultat", v.RN! / ((v.CP! + v.CP_1!) / 2)], ["inverse", v.CP! / v.RN!]],
};
export type Verdict = { ok: true } | { ok: false; piege: Piege | null };
/** Juste à un dixième de point près ; sinon, l'erreur reconnue s'il y en a une. */
export function corriger(c: Etape, v: Montants, x: number): Verdict {
  const r = reponse(c, v), pres = (y: number, t: number) => Math.abs(x - y) <= t + 1e-9;
  if (pres(r, 0.1)) return { ok: true };
  const p = PIEGES[c](v).find(([, y]) => Number.isFinite(y) && pres(y * 100, 0.06));
  if (p) return { ok: false, piege: p[0] };
  if (pres(r / 100, 0.0051) && Math.abs(r) >= 2) return { ok: false, piege: "pourcent" };
  return { ok: false, piege: pres(-r, 0.1) ? "signe" : null };
}

/** Étapes réussies, par étude, gardées sur l'appareil. */
export type Reussies = Readonly<Record<string, readonly Etape[]>>;
const RIEN: Reussies = {};
export const MES_ETUDES = memoire<Reussies>("oat-etude", RIEN, (lu) => (lu && typeof lu === "object" && !Array.isArray(lu)
  ? Object.fromEntries(Object.entries(lu).filter(([k, v]) => /^c\d+-\d{4}$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, ETAPES.filter((c) => (v as string[]).includes(c))])) : RIEN));
