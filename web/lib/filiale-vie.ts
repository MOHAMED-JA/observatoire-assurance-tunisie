// Effet d'une filiale vie : ce que deviendraient les comptes publiés d'une société mixte si son activité vie passait dans
// une filiale. L'inverse du simulateur de fusion. Trois hypothèses seulement, toutes affichées : le capital apporté, la part
// du bénéfice remontée en dividende, et le taux d'impôt (celui que la société a réellement supporté dans l'année).
import { evaluate, type Benchmark, type Entite, type Indicateur } from "./benchmark";

export interface Hypotheses { /** MDT */ capital: number; /** part du bénéfice de la filiale distribuée, de 0 à 1 */ dividende: number }
export type Tri = { avant: number | null; mere: number | null; filiale: number | null };
export interface Effet {
  annee: number;
  taux: number;
  montants: Record<"CA" | "PA" | "CS" | "RT" | "PM" | "RN", Tri>;
  ratios: { ind: Indicateur; v: Tri }[];
  /** exigence de marge estimée (dinars) ; couverture = capital apporté / exigence de la filiale */
  marge: Tri; couverture: number | null;
  /** affaires directes (FTUSA) : part en fraction et rang sur n */
  part: { avant: number; mere: number; filiale: number; rang: { avant: number; mere: number; filiale: number }; n: number; total: number } | null;
  dividende: number;
  poids: { primes: number; resultat: number | null };
}

/** Sociétés qui exercent vraiment les deux activités et publient le résultat de chacune. */
export const annees = (e: Entite): number[] => Object.keys(e.annees).map(Number).filter((y) => {
  const v = e.annees[y]!.v;
  return e.type === "societe" && v.CAV! > 0 && v.CAV! < v.CA! && v.RTV !== undefined && v["nv.rt"] !== undefined && v.RN !== undefined && v.RAI! > 0 && v.IS !== undefined;
}).sort((a, b) => b - a);
export const eligibles = (b: Benchmark) => b.entites.filter((e) => annees(e).length);

const num = (x: string | number | null | undefined) => (x === null || x === undefined ? null : Number(x));
const moins = (a?: number, b?: number) => (a === undefined || b === undefined ? null : a - b);

export function exigences(e: Entite, y: number): { nv: number; vie: number } | null {
  const s = e.annees[y]?.solvabilite, p = num(s?.nv_primes), c = num(s?.nv_sinistres), vie = num(s?.vie);
  return p === null || vie === null ? null : { nv: Math.max(p, c ?? 0), vie };
}
/** Capital proposé au départ : l'exigence de marge estimée, arrondie aux 5 MDT supérieurs, 10 MDT au moins (STAR : 15 MDT, capital d'Alyssa Vie). */
export const capitalDepart = (e: Entite, y: number) => (e.id === "c5" ? 15 : Math.max(10, Math.ceil((exigences(e, y)?.vie ?? 0) / 5e6) * 5));

export function effet(b: Benchmark, e: Entite, y: number, h: Hypotheses): Effet {
  const v = e.annees[y]!.v, p = e.annees[y - 1]?.v ?? {}, ind = (c: string) => b.indicateurs.find((i) => i.code === c)!;
  const taux = v.IS! / v.RAI!, rtv = v.RTV!;
  // une perte de la filiale ne réduit plus l'impôt de la société mère
  const netVie = rtv > 0 ? rtv * (1 - taux) : rtv, sansVie = v.RN! - rtv * (1 - taux), dividende = Math.max(0, netVie) * h.dividende, rnMere = sansVie + dividende;
  const mere = { ...v, RN: rnMere };
  const r = (code: string, mereCode: string | null, filialeCode: string | null): Effet["ratios"][number] => ({
    ind: ind(code), v: { avant: evaluate(ind(code), v), mere: mereCode ? evaluate(ind(mereCode), v) : null, filiale: filialeCode ? evaluate(ind(filialeCode), v) : null },
  });
  const capital = h.capital * 1e6, caNv = moins(v.CA, v.CAV)!, paNv = moins(v.PA, v.PAV)!, caNv1 = moins(p.CA, p.CAV);
  const ratios = [r("sp_brut.global", "sp_brut.nv", "sp_brut.vie"), r("sp_net.global", "sp_net.nv", "sp_net.vie")];
  ratios.push({ ind: ind("rt_pa.global"), v: { avant: v.RT! / v.PA!, mere: v["nv.rt"]! / paNv, filiale: rtv / v.PAV! } });
  ratios.push({ ind: ind("croissance"), v: { avant: evaluate(ind("croissance"), v), mere: caNv1 ? caNv / caNv1 - 1 : null, filiale: p.CAV! > 0 ? v.CAV! / p.CAV! - 1 : null } });
  ratios.push({ ind: ind("ror"), v: { avant: evaluate(ind("ror"), v), mere: rnMere / paNv, filiale: netVie / v.PAV! } });
  ratios.push({ ind: ind("roe"), v: { avant: evaluate(ind("roe"), v), mere: evaluate(ind("roe"), mere), filiale: capital > 0 ? netVie / capital : null } });
  const x = exigences(e, y);
  const lignes = b.entites.flatMap((s) => (s.type === "societe" && s.annees[y]?.v["F.total"]! > 0 ? [{ id: s.id, p: s.annees[y]!.v["F.total"]! }] : []));
  const tot = b.marche[y]?.["M.F.total"], f = { avant: v["F.total"], mere: v["F.nv"], filiale: v["F.vie"] };
  let part: Effet["part"] = null;
  if (tot && f.avant && f.mere && f.filiale) {
    const autres = lignes.filter((l) => l.id !== e.id).map((l) => l.p), rang = (q: number, xs: number[]) => xs.filter((z) => z > q).length + 1;
    part = { avant: f.avant / tot, mere: f.mere / tot, filiale: f.filiale / tot, n: lignes.length, total: tot,
      rang: { avant: rang(f.avant, autres), mere: rang(f.mere, [...autres, f.filiale]), filiale: rang(f.filiale, [...autres, f.mere]) } };
  }
  const tri = (a?: number, m?: number | null, l?: number | null): Tri => ({ avant: a ?? null, mere: m ?? null, filiale: l ?? null });
  return {
    annee: y, taux, dividende, ratios, part,
    montants: { CA: tri(v.CA, caNv, v.CAV), PA: tri(v.PA, paNv, v.PAV), CS: tri(v.CS, moins(v.CS, v.CSV), v.CSV), RT: tri(v.RT, v["nv.rt"], rtv), PM: tri(v.PM, v.PM === undefined ? null : 0, v.PM), RN: tri(v.RN, rnMere, netVie) },
    marge: x ? { avant: x.nv + x.vie, mere: x.nv, filiale: x.vie } : tri(), couverture: x && x.vie > 0 ? capital / x.vie : null,
    poids: { primes: v.CAV! / v.CA!, resultat: v.RT! > 0 && rtv > 0 && v["nv.rt"]! > 0 ? rtv / v.RT! : null },
  };
}

/** Compagnies vie existantes, pour situer la filiale simulée. */
export const compagniesVie = (b: Benchmark, y: number) => b.entites.filter((e) => e.type === "societe" && e.categorie === "vie" && e.annees[y]?.v.CA! > 0)
  .map((e) => ({ id: e.id, nom: e.nom, ca: e.annees[y]!.v.CA!, sp: e.annees[y]!.ratios["sp_brut.vie"] ?? null, rt: e.annees[y]!.ratios["rt_pa.global"] ?? null, roe: e.annees[y]!.ratios.roe ?? null }));
