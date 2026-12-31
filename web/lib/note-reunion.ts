/** Note de réunion en Word : une à deux pages sur une compagnie ou une branche. Phrases, chiffres et sources viennent des données publiées ;
 *  une donnée absente est écrite « non disponible ». Aucun avis : les questions reprennent seulement un écart avec le marché. */
import { sourceLabel } from "@/components/source-note";
import { branchCga, branchLong, branchShares, concentration } from "./branch-page";
import { cagrPct, growthPct, type Branch } from "./branches";
import type { Benchmark } from "./benchmark";
import type { BlocWord, Portion } from "./docx";
import { fmtNumber, pctSign, toNumber, unitM, type SiteLocale } from "./format";
import { getComprendreDict, sentence, TOPICS } from "./i18n-comprendre";
import { getNoteDict } from "./i18n-note-reunion";
import { getDict } from "./i18n";
import { fill, getPlusDict } from "./i18n-plus";
import type { Analysis, Company, Market } from "./types";
import { understand, type Ref } from "./understand";

export interface Note { titre: string; fichier: string; blocs: BlocWord[] }
export interface Sources { market: Market; analysis: Analysis; benchmark: Benchmark; companies: Company[] }

const M = 1e6;
/** « **gras** » vers des portions de document Word. */
const gras = (s: string): Portion[] => s.split("**").flatMap((x, i): Portion[] => (x ? [i % 2 ? { gras: x } : x] : []));
const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function outils(l: SiteLocale) {
  const na = getDict(l).na, t = getNoteDict(l);
  const n = (v: number | null | undefined, d = 1) => fmtNumber(v ?? null, l, d) ?? na;
  const signe = (v: number | null) => (v === null ? na : `${v > 0 ? "+" : ""}${n(v)}`);
  const vues = new Map<string, Portion[]>();
  const source = (r: Ref): Portion[] => {
    const nom = `${sourceLabel(r.sourceId, l)}${r.page ? `, ${t.page} ${r.page}` : ""}`;
    const x: Portion[] = r.url ? [{ texte: nom, url: r.page ? `${r.url}#page=${r.page}` : r.url }] : [nom];
    vues.set(`${r.url}#${r.page}`, x);
    return x;
  };
  const fin = (questions: string[], calculs: string): BlocWord[] => [
    { genre: "h1", x: t.questions }, ...[...questions, t.libre].map((x): BlocWord => ({ genre: "puce", x })),
    { genre: "h1", x: t.notes }, ...["", "", ""].map((): BlocWord => ({ genre: "puce", x: "…" })),
    { genre: "h1", x: t.sources }, ...[...vues.values()].map((x): BlocWord => ({ genre: "puce", x })),
    { genre: "petit", x: calculs },
  ];
  // la date du jour est écrite au moment du téléchargement
  const tete = (titre: string): BlocWord[] => [{ genre: "titre", x: titre }, { genre: "petit", x: t.tete }];
  return { na, t, n, signe, source, fin, tete, vues };
}

export function noteCompagnie(c: Company, s: Sources, l: SiteLocale): Note {
  const { na, t, n, signe, source, fin, tete, vues } = outils(l), u = understand(c, s), cd = getComprendreDict(l);
  const blocs: BlocWord[] = [...tete(c.nom), { genre: "h1", x: t.essentiel }];
  for (const topic of TOPICS) {
    const { text } = sentence(topic, u, c.nom, l, na), x = u[topic];
    blocs.push({ genre: "puce", x: text && x ? [...gras(text), " (", ...source(x.ref), ")"] : `${cd.q[topic]} ${t.nd}` });
  }
  const parts = (s.market.secteur?.parts ?? []).flatMap((a) => { const p = a.societes.find((x) => x.company_id === c.id); return p ? [{ a, p, v: toNumber(p.primes_dt) }] : []; });
  if (parts.length) {
    blocs.push({ genre: "h1", x: t.primes }, { genre: "tableau", entetes: [t.annee, `${t.primesCol} (${unitM(l)})`, `${t.evolution} (%)`, `${t.part} (%)`, t.rang],
      lignes: parts.slice(-5).map((r) => [String(r.a.annee), n(r.v === null ? null : r.v / M), signe(growthPct(r.v, parts.find((x) => x.a.annee === r.a.annee - 1)?.v ?? null)), n(toNumber(r.p.part_pct)), r.p.rang ? `${r.p.rang} / ${r.a.nb_societes}` : na]) });
    const d = parts.at(-1)!.a;
    source({ sourceId: "ftusa_secteur", url: d.url, page: d.page ?? null });
  }
  const comptes = (s.analysis.societes.find((x) => x.company_id === c.id)?.exercices ?? []), fin4 = comptes.at(-1)?.annee ?? 0;
  if (comptes.length) {
    const m = (v: unknown) => { const x = toNumber(v as string | null | undefined); return n(x === null ? null : x / M); };
    blocs.push({ genre: "h1", x: t.comptes }, { genre: "tableau", entetes: [t.annee, `${t.net} (${unitM(l)})`, `${t.fonds} (${unitM(l)})`, `${t.roe} (%)`],
      lignes: [3, 2, 1, 0].map((k) => { const e = comptes.find((x) => x.annee === fin4 - k), r = toNumber(e?.ratios.roe ?? null); return [String(fin4 - k), m(e?.postes.RN?.valeur), m(e?.postes.CP?.valeur), n(r === null ? null : r * 100)]; }) });
    if (![...vues.keys()].some((k) => k.startsWith(`${comptes.at(-1)!.url_document}#`))) source({ sourceId: "cmf_etats", url: comptes.at(-1)!.url_document, page: null });
  }
  const q: string[] = [], g = u.growth?.year, k = u.technical;
  if (g && g.market !== null) q.push(fill(g.value >= g.market ? t.qPlus : t.qMoins, { a: signe(g.value), b: signe(g.market), y: u.growth!.annee }));
  if (k?.kind === "combine" && k.market !== null) q.push(fill(t.qCombine, { a: n(k.value), b: n(k.market), y: k.annee }));
  const m = u.mix?.top[0];
  if (m) q.push(fill(t.qBranche, { a: n(m.share), b: (getPlusDict(l).branches.labels as Record<string, string>)[m.branch] ?? m.branch, y: u.mix!.annee }));
  return { titre: `${t.nom} – ${c.nom}`, fichier: `note-reunion-${slug(c.nom)}`, blocs: [...blocs, ...fin(q, t.calculs)] };
}

export function noteBranche(b: Branch, s: Sources, l: SiteLocale): Note | null {
  const br = s.market.secteur?.branches, an = br?.annees.at(-1)?.annee;
  if (!br || an === undefined) return null;
  const { t, n, signe, source, fin, tete } = outils(l);
  const nom = (getPlusDict(l).branches.labels as Record<string, string>)[b] ?? b, noms = new Map(s.companies.map((c) => [c.id, c.nom]));
  const long = branchLong(br, b), sh = branchShares(br, b, an), c = concentration(sh.rows), cga = branchCga(s.market, b);
  const v = long.primes.at(-1) ?? null, avant = long.primes.at(-2) ?? null, ref: Ref = { sourceId: "ftusa_secteur", url: sh.url, page: sh.page };
  const marche = (y: number) => toNumber(br.annees.find((a) => a.annee === y)?.total.total_directes ?? null);
  const evo = growthPct(v, avant), evoMarche = growthPct(marche(an), marche(an - 1));
  const blocs: BlocWord[] = [...tete(nom), { genre: "h1", x: t.essentiel }];
  const dire = (ok: boolean, x: string, r: Ref) => blocs.push({ genre: "puce", x: ok ? [...gras(x), " (", ...source(r), ")"] : `${x.replace(/\*\*/g, "")}` });
  dire(v !== null, v === null ? t.nd : fill(t.bTaille, { y: an, v: n(v), u: unitM(l), p: n(long.part.at(-1)) }), ref);
  if (evo !== null && evoMarche !== null) dire(true, fill(t.bEvo, { y: an, v: signe(evo), m: signe(evoMarche) }), ref);
  const i = long.years.findIndex((y, k) => y >= an - 10 && long.primes[k] !== null), base = long.primes[i] ?? null;
  const moyen = i >= 0 && an - long.years[i]! >= 3 ? cagrPct(base, v, an - long.years[i]!) : null;
  if (moyen !== null) dire(true, fill(t.bLong, { f: long.years[i]!, a: n(base), y: an, v: signe(moyen), u: unitM(l) }), ref);
  const tete3 = sh.rows.slice(0, 3).map((r) => `${(r.company_id !== null ? noms.get(r.company_id) : undefined) ?? r.libelle} (${n(r.share)}${pctSign(l)})`);
  if (tete3.length === 3) dire(true, fill(t.bTrois, { y: an, l: tete3.join(l === "ar" ? "، " : ", "), p: n(c.top3), n: sh.rows.length }), ref);
  const k = cga.ratio.findLastIndex((x) => x !== null);
  if (k >= 0) dire(true, fill(t.bRegle, { y: cga.years[k]!, v: n(cga.ratio[k]) }), { sourceId: "cga_stats", url: cga.urls.indemnisations ?? null, page: null });
  blocs.push({ genre: "h1", x: t.primes }, { genre: "tableau", entetes: [t.annee, `${t.primesCol} (${unitM(l)})`, `${t.evolution} (%)`, `${t.partBranche} (%)`],
    lignes: long.years.slice(-5).map((y, j) => { const z = long.years.length - Math.min(5, long.years.length) + j; return [String(y), n(long.primes[z]), signe(growthPct(long.primes[z] ?? null, long.primes[z - 1] ?? null)), n(long.part[z])]; }) });
  blocs.push({ genre: "h1", x: fill(t.premieres, { y: an }) }, { genre: "tableau", entetes: [t.compagnie, `${t.primesCol} (${unitM(l)})`, `${t.part} (%)`, `${t.evolution} (%)`],
    lignes: sh.rows.slice(0, 8).map((r) => [(r.company_id !== null ? noms.get(r.company_id) : undefined) ?? r.libelle, n(r.value), n(r.share), signe(r.growth)]) });
  const q: string[] = [];
  if (evo !== null && evoMarche !== null) q.push(fill(evo >= evoMarche ? t.qPlus : t.qMoins, { a: signe(evo), b: signe(evoMarche), y: an }));
  const gagne = sh.rows.flatMap((r) => (r.share !== null && r.prevShare !== null ? [{ r, d: r.share - r.prevShare }] : [])).sort((a, z) => z.d - a.d)[0];
  if (gagne && gagne.d > 0) q.push(fill(t.qGagne, { c: (gagne.r.company_id !== null ? noms.get(gagne.r.company_id) : undefined) ?? gagne.r.libelle, v: n(gagne.d), y: an }));
  return { titre: `${t.nom} – ${nom}`, fichier: `note-reunion-${b.replace(/_/g, "-")}`, blocs: [...blocs, ...fin(q, t.calculs)] };
}
