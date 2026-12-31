/** Records du secteur : cherchés dans tout l'historique publié, à chaque construction du site. Un nouveau rapport les met donc à jour.
 *  Règles : les évolutions sur un an ne comparent que deux exercices qui se suivent ; une année non publiée n'est jamais remplacée. */
import { autoRows } from "./auto-branch";
import { branchLong } from "./branch-page";
import { BRANCHES, growthPct } from "./branches";
import { toNumber } from "./format";
import { fieldSource } from "./ftusa-branch";
import type { Analysis, Market } from "./types";
import type { Ref } from "./understand";

export const RECORD_IDS = ["primes", "hausse", "creux", "serie", "penetration", "concurrence", "cieHausse", "ciePart", "cieSerie", "cieTete", "cieBenefice", "brHausse", "brSerie", "autoSp", "autoResultat", "autoTues", "vieResultat"] as const;
export type RecordId = (typeof RECORD_IDS)[number];
export type RecordGroupe = "marche" | "compagnies" | "branches";
/** `valeur` : millions de dinars, %, points ou nombre d'exercices selon le record ; `de` : début de la série ou exercice comparé. */
export interface RecordSecteur { id: RecordId; groupe: RecordGroupe; valeur: number; annee: number; de?: number; compagnie?: { id: number | null; libelle: string }; branche?: string; ref: Ref; calcule: boolean; dernier: boolean }

const M = 1e6;
/** Seuils : une petite base donne des pourcentages énormes, sans intérêt. */
export const SEUIL_PART = 1, SEUIL_BRANCHE = 10;

interface Point { annee: number; v: number }
const meilleur = <T>(xs: T[], v: (x: T) => number): T | undefined => xs.reduce<T | undefined>((a, x) => (a === undefined || v(x) >= v(a) ? x : a), undefined);
/** Plus longue suite d'exercices publiés en hausse ; à égalité, la plus récente. */
export function plusLongueHausse(xs: Point[]): { n: number; de: number; a: number } | null {
  let best: { n: number; de: number; a: number } | null = null, n = 0, de = 0;
  for (let i = 1; i < xs.length; i++) {
    if (xs[i]!.v > xs[i - 1]!.v) { if (!n) de = xs[i - 1]!.annee; n++; if (!best || n >= best.n) best = { n, de, a: xs[i]!.annee }; } else n = 0;
  }
  return best;
}

export function recordsSecteur(market: Market, analysis: Analysis): RecordSecteur[] {
  const out: RecordSecteur[] = [], s = market.secteur;
  if (!s) return out;
  const add = (id: RecordId, groupe: RecordGroupe, x: { valeur: number; annee: number; de?: number; compagnie?: RecordSecteur["compagnie"]; branche?: string } | null | undefined, ref: Ref, derniere: number, calcule = true) => {
    if (x) out.push({ id, groupe, ref, calcule, dernier: x.annee === derniere, ...x });
  };
  const parts = [...s.parts].sort((a, b) => a.annee - b.annee), an = parts.at(-1)?.annee ?? 0;
  const doc = (y: number): Ref => { const a = parts.find((x) => x.annee === y); return { sourceId: "ftusa_secteur", url: a?.url ?? null, page: a?.page ?? null }; };

  // ——— marché
  const tot = parts.flatMap((a) => { const v = toNumber(a.total_dt); return v === null ? [] : [{ annee: a.annee, v: v / M }]; });
  const annuel = (xs: Point[]) => xs.flatMap((x) => { const p = xs.find((y) => y.annee === x.annee - 1), g = p ? growthPct(x.v, p.v) : null; return g === null ? [] : [{ annee: x.annee, valeur: g, avant: p!.v }]; });
  const haut = meilleur(tot, (x) => x.v), evo = annuel(tot), hausse = meilleur(evo, (x) => x.valeur), creux = meilleur(evo, (x) => -x.valeur), suite = plusLongueHausse(tot);
  if (haut) add("primes", "marche", { valeur: haut.v, annee: haut.annee }, doc(haut.annee), an, false);
  if (hausse) add("hausse", "marche", { valeur: hausse.valeur, annee: hausse.annee }, doc(hausse.annee), an);
  if (creux) add("creux", "marche", { valeur: creux.valeur, annee: creux.annee }, doc(creux.annee), an);
  if (suite) add("serie", "marche", { valeur: suite.n, annee: suite.a, de: suite.de }, doc(suite.a), an);
  const pen = meilleur(s.penetration.flatMap((p) => { const v = toNumber(p.valeur); return v === null ? [] : [{ p, v }]; }), (x) => x.v);
  if (pen) add("penetration", "marche", { valeur: pen.v, annee: pen.p.annee }, { sourceId: "ftusa_secteur", url: pen.p.url, page: pen.p.page }, Math.max(...s.penetration.map((p) => p.annee)), false);
  const hhi = meilleur(parts.flatMap((a) => { const v = toNumber(a.hhi); return v === null ? [] : [{ annee: a.annee, v }]; }), (x) => -x.v);
  if (hhi) add("concurrence", "marche", { valeur: hhi.v, annee: hhi.annee }, doc(hhi.annee), an);

  // ——— compagnies : suivies par leur numéro, car certaines ont changé de nom
  const cies = new Map<string, { compagnie: { id: number | null; libelle: string }; xs: (Point & { part: number | null; rang: number })[] }>();
  for (const a of parts) for (const c of a.societes) {
    const v = toNumber(c.primes_dt), k = c.company_id === null ? c.cle : String(c.company_id);
    if (v === null) continue;
    const e = cies.get(k) ?? { compagnie: { id: c.company_id, libelle: c.libelle }, xs: [] };
    e.xs.push({ annee: a.annee, v: v / M, part: toNumber(c.part_pct), rang: c.rang }); cies.set(k, e);
  }
  const evos = [...cies.values()].flatMap(({ compagnie, xs }) => xs.flatMap((x) => {
    const p = xs.find((y) => y.annee === x.annee - 1);
    return p ? [{ compagnie, annee: x.annee, g: (p.part ?? 0) >= SEUIL_PART ? growthPct(x.v, p.v) : null, d: x.part !== null && p.part !== null ? x.part - p.part : null }] : [];
  }));
  const ch = meilleur(evos.filter((x) => x.g !== null), (x) => x.g!), cp = meilleur(evos.filter((x) => x.d !== null), (x) => x.d!);
  if (ch) add("cieHausse", "compagnies", { valeur: ch.g!, annee: ch.annee, compagnie: ch.compagnie }, doc(ch.annee), an);
  if (cp) add("ciePart", "compagnies", { valeur: cp.d!, annee: cp.annee, compagnie: cp.compagnie }, doc(cp.annee), an);
  const cs = meilleur([...cies.values()].flatMap(({ compagnie, xs }) => { const r = plusLongueHausse(xs); return r ? [{ compagnie, r }] : []; }), (x) => x.r.n + x.r.a / 1e4);
  // plusieurs compagnies à égalité : le record n'appartient à personne en particulier, on ne nomme que s'il est seul
  if (cs) {
    const egales = [...cies.values()].filter(({ xs }) => plusLongueHausse(xs)?.n === cs.r.n);
    if (egales.length === 1) add("cieSerie", "compagnies", { valeur: cs.r.n, annee: cs.r.a, de: cs.r.de, compagnie: cs.compagnie }, doc(cs.r.a), an);
  }
  type Tete = { compagnie: { id: number | null; libelle: string }; n: number; de: number; a: number };
  const tetes: Tete[] = [];
  for (const a of parts) {
    const c = a.societes.find((x) => x.rang === 1);
    if (!c) continue;
    const p = tetes.at(-1);
    if (p && p.compagnie.id !== null && p.compagnie.id === c.company_id) { p.n++; p.a = a.annee; } else tetes.push({ compagnie: { id: c.company_id, libelle: c.libelle }, n: 1, de: a.annee, a: a.annee });
  }
  const tete = meilleur(tetes, (x) => x.n);
  if (tete) add("cieTete", "compagnies", { valeur: tete.n, annee: tete.a, de: tete.de, compagnie: tete.compagnie }, doc(tete.a), an);
  const benef = meilleur(analysis.societes.flatMap((c) => c.exercices.flatMap((e) => { const v = toNumber(e.postes.RN?.valeur); return v === null ? [] : [{ c, e, v: v / M }]; })), (x) => x.v);
  if (benef) add("cieBenefice", "compagnies", { valeur: benef.v, annee: benef.e.annee, compagnie: { id: benef.c.company_id, libelle: "" } }, { sourceId: "cmf_etats", url: benef.e.url_document, page: benef.e.postes.RN?.page ?? null },
    Math.max(...analysis.societes.flatMap((c) => c.exercices.map((e) => e.annee))), false);

  // ——— branches
  const br = s.branches;
  if (br?.annees.length) {
    const fin = br.annees.at(-1)!.annee, ref = (y: number): Ref => { const a = br.annees.find((x) => x.annee === y); return { sourceId: "ftusa_secteur", url: a?.url ?? null, page: a?.page ?? null }; };
    const series = BRANCHES.map((branche) => { const l = branchLong(br, branche); return { branche, xs: l.years.flatMap((annee, i) => (l.primes[i] === null || l.primes[i] === undefined ? [] : [{ annee, v: l.primes[i]! }])) }; });
    const b = meilleur(series.flatMap(({ branche, xs }) => annuel(xs).filter((x) => x.avant >= SEUIL_BRANCHE).map((x) => ({ ...x, branche }))), (x) => x.valeur);
    if (b) add("brHausse", "branches", { valeur: b.valeur, annee: b.annee, branche: b.branche }, ref(b.annee), fin);
    const suites = series.flatMap(({ branche, xs }) => { const r = plusLongueHausse(xs); return r ? [{ branche, r }] : []; }), bs = meilleur(suites, (x) => x.r.n);
    if (bs && suites.filter((x) => x.r.n === bs.r.n).length === 1) add("brSerie", "branches", { valeur: bs.r.n, annee: bs.r.a, de: bs.r.de, branche: bs.branche }, ref(bs.r.a), fin);
  }
  if (market.auto) {
    const auto = market.auto, rows = autoRows(auto), fin = rows.at(-1)?.annee ?? 0;
    const pose = (id: RecordId, v: (r: (typeof rows)[number]) => number | null, sens: 1 | -1, champ: "charges_sinistres" | "resultat_technique" | "tues", calcule: boolean) => {
      const r = meilleur(rows.filter((x) => v(x) !== null), (x) => sens * v(x)!);
      if (r) { const f = fieldSource(auto, r.annee, champ); add(id, "branches", { valeur: v(r)!, annee: r.annee }, { sourceId: auto.source_id, url: f.url?.split("#")[0] ?? null, page: f.page }, fin, calcule); }
    };
    pose("autoSp", (r) => r.sp, -1, "charges_sinistres", true);
    pose("autoResultat", (r) => r.v.resultat_technique, 1, "resultat_technique", false);
    pose("autoTues", (r) => r.tues10k, -1, "tues", true);
  }
  if (market.vie) {
    const vie = market.vie, r = meilleur(vie.annees.filter((x) => x.valeurs.resultat_technique !== null), (x) => x.valeurs.resultat_technique!);
    if (r) { const f = fieldSource(vie, r.annee, "resultat_technique"); add("vieResultat", "branches", { valeur: r.valeurs.resultat_technique!, annee: r.annee }, { sourceId: vie.source_id, url: f.url?.split("#")[0] ?? null, page: f.page }, vie.annees.at(-1)!.annee, false); }
  }
  return out;
}
