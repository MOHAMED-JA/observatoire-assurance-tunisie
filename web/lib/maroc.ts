// Comparaison Tunisie-Maroc : grandeurs sans unité monétaire seulement (taux, parts, indices, concentration).
// Les montants restent en dinars et en dirhams : aucune conversion à un taux de change choisi ici.
import type { Agents, Analysis, Market, Rate, Sector } from "./types";

export interface MarocSerie { unite: string; valeurs: Record<string, number>; non_controles: number[] }
export interface MarocConcentration {
  hhi: number; cr3: number; nb_societes: number; total_mdh: number;
  societes: { nom: string; primes_mdh: number; part: number }[];
}
export interface Maroc {
  source: string;
  documents: { url: string; type: "decennal" | "secteur"; annee: number; sha256: string | null; message: string | null; traite_le: string }[];
  series: Record<string, MarocSerie>;
  branches: Record<string, { libelle: string; vie: boolean; valeurs: Record<string, number> }>;
  branches_non_controlees: number[];
  takaful_kdh: Record<string, { total: number; vie: number; non_vie: number }>;
  concentration: Record<string, MarocConcentration>;
  sources: Record<string, { url: string; page: number | null; unite: string }>;
  /** PIB nominal du HCP, en millions de dirhams */
  pib?: { source: string; unite: string; methode: string; verifie_le: string;
    annees: { annee: number; valeur_mdh: number; statut: string; url: string; page: number }[] } | null;
  algerie?: Algerie | null;
  algerie_societes?: AlgerieSocietes | null;
}

/** Marché algérien d'après le CNA (notes de conjoncture du 4e trimestre), montants en dinars algériens. */
export interface AlgerieAnnee {
  annee: number; dommages: number; personnes: number; takaful?: number; marche_direct: number; acceptations: number;
  re_takaful?: number; total: number; note: number; url: string; page: number; revise: boolean;
  /** PIB nominal de l'ONS, à défaut du FMI (`organisme`), (millions de DA) et pénétration calculée = total / PIB, en % */
  pib_md?: number; pib_source?: { edition: string; url: string; page: number | null; organisme?: "FMI" }; penetration?: number;
  /** tableau relu par OCR (note 2013, couche texte brouillée) */
  ocr?: boolean;
  /** production des assurances de dommages par branche (même note que le tableau 1), en DA */
  branches?: Record<DzBranche, number>; branches_page?: number; branches_estime?: boolean;
  /** sinistres réglés (indemnisations) du marché, en DA, et la note d'où ils viennent */
  sinistres_regles?: { dommages: number; personnes: number; takaful?: number; total: number };
  sinistres_source?: { note: number; url: string; page: number; estime: boolean };
}
export const DZ_BRANCHES = ["automobile", "ird", "agricole", "transport", "credit"] as const;
export type DzBranche = (typeof DZ_BRANCHES)[number];
export interface Algerie { source: string; unite: string; methode: string; verifie_le: string; annees: AlgerieAnnee[]; pib_source?: string }

/** Production des sociétés algériennes (CNA, « L'assurance algérienne en chiffres »), millions de DA. */
export const DZ_SECTIONS = ["dommages", "personnes"] as const;
export type DzSection = (typeof DZ_SECTIONS)[number];
export interface DzSocietesSection {
  page: number; page_parts: number; total_mda: number; nb: number; hhi: number; cr3: number;
  societes: { nom: string; production_mda: number; part: number; part_publiee: number }[];
}
export interface AlgerieSocietes {
  source: string; unite: string; methode: string; verifie_le: string;
  annees: ({ annee: number; url: string } & Partial<Record<DzSection, DzSocietesSection>>)[];
  ecartes: { annee: number; url: string; section: DzSection | null; motif: string }[];
}

/** Par section : exercices lus et contrôlés (du plus ancien au plus récent) ; sections écartées avec leur motif. */
export function dzSocietes(m: Maroc) {
  const a = m.algerie_societes;
  if (!a || a.annees.length === 0) return null;
  const sections = DZ_SECTIONS.map((s) => ({
    section: s,
    rows: a.annees.filter((r) => r[s]).map((r) => ({ annee: r.annee, url: r.url, ...r[s]! })),
  })).filter((x) => x.rows.length > 0);
  if (sections.length === 0) return null;
  const ecartes = [...a.ecartes].sort((x, y) => y.annee - x.annee || String(x.section).localeCompare(String(y.section)));
  return { sections, ecartes, verifie: a.verifie_le };
}

/** Motif de rejet du collecteur (en français) ramené à un type traduisible, avec ses écarts chiffrés. */
export type DzMotif =
  | { kind: "sansNom" } | { kind: "sansPart"; k: string } | { kind: "document" }
  | { kind: "incompatible"; ecarts: { k: string; v: number; c: number; p: number }[] } | { kind: "autre"; m: string };
export function dzMotif(motif: string): DzMotif {
  if (/production\(s\) sans nom/.test(motif)) return { kind: "sansNom" };
  const sp = /^part publiée introuvable pour (.+)$/.exec(motif);
  if (sp?.[1]) return { kind: "sansPart", k: sp[1] };
  if (/^document (inaccessible|illisible)/.test(motif)) return { kind: "document" };
  if (motif.startsWith("parts publiées incompatibles")) {
    const ecarts = [...motif.matchAll(/(?:productions \(| ; )([^;]+?) : (\d+) M DA, soit ([\d.]+) %, part publiée ([\d.]+) %/g)]
      .map((x) => ({ k: x[1] ?? "", v: Number(x[2]), c: Number(x[3]), p: Number(x[4]) }));
    return { kind: "incompatible", ecarts };
  }
  return { kind: "autre", m: motif };
}

/** Sociétés takaful du tableau de la FTUSA (Al Baraka : ex-El Amana Takaful). */
export const TN_TAKAFUL = ["ZITOUNA TAKAFUL", "AL BARAKA", "AT TAKAFULIA"];

/** Regroupement commun des branches : les nomenclatures des deux pays diffèrent, seuls ces cinq groupes se
 *  correspondent. Acceptations (réassurance reçue) exclues des deux côtés : affaires directes seulement. */
export const GROUPS = ["vie", "auto", "sante", "transport", "autres"] as const;
export type Group = (typeof GROUPS)[number];
const TN_GROUP: Record<string, Group> = { vie: "vie", auto: "auto", sante: "sante", transport: "transport", incendie: "autres", risques_divers: "autres", agricole: "autres", credit: "autres", accidents_travail: "autres" };
const MA_GROUP: Record<string, Group> = {
  epargne_dirhams: "vie", epargne_uc: "vie", deces: "vie", automobile: "auto", accidents_corporels: "sante", transport: "transport",
  accidents_travail: "autres", incendie: "autres", assistance: "autres", autres_non_vie: "autres", rc_generale: "autres",
  risques_techniques: "autres", evenements_catastrophiques: "autres", credit_caution: "autres",
};

type ByYear = Map<number, number>;

function round(v: number, d = 2): number {
  const k = 10 ** d;
  return Math.round(v * k) / k;
}

function tnSerie(rows: { annee: number; valeur: string }[] | undefined): ByYear {
  return new Map((rows ?? []).map((r) => [r.annee, Number(r.valeur)]));
}

function maSerie(m: Maroc, code: string, controlled = false): ByYear {
  const s = m.series[code];
  if (!s) return new Map();
  return new Map(Object.entries(s.valeurs).filter(([y]) => !controlled || !s.non_controles.includes(Number(y))).map(([y, v]) => [Number(y), v]));
}

/** Parts des cinq groupes (en % des affaires directes) d'un exercice, ou null si la ventilation manque. */
export function tnStructure(sector: Sector | undefined, year: number): Record<Group, number> | null {
  const y = sector?.branches?.annees.find((a) => a.annee === year);
  const total = Number(y?.total.total_directes);
  if (!y || !total) return null;
  const out = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  for (const [k, v] of Object.entries(y.total)) if (TN_GROUP[k]) out[TN_GROUP[k]] += Number(v);
  for (const g of GROUPS) out[g] = round((out[g] / total) * 100, 1);
  return out;
}

export function maStructure(m: Maroc, year: number): Record<Group, number> | null {
  if (m.branches_non_controlees.includes(year)) return null;
  const out = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  let total = 0;
  for (const [code, b] of Object.entries(m.branches)) {
    const g = MA_GROUP[code];
    const v = b.valeurs[String(year)];
    if (!g || v == null) continue;
    out[g] += v;
    total += v;
  }
  if (!total) return null;
  for (const g of GROUPS) out[g] = round((out[g] / total) * 100, 1);
  return out;
}

export interface Pair { years: number[]; tn: (number | null)[]; ma: (number | null)[] }

function pair(tn: ByYear, ma: ByYear, from?: number): Pair {
  const all = [...new Set([...tn.keys(), ...ma.keys()])].filter((y) => ma.has(y) || tn.has(y));
  const lo = from ?? Math.min(...ma.keys());
  const years = all.filter((y) => y >= lo).sort((a, b) => a - b);
  return { years, tn: years.map((y) => tn.get(y) ?? null), ma: years.map((y) => ma.get(y) ?? null) };
}

/** Indice base 100 la première année où les deux séries existent (évolution comparée sans change). */
export function indexPair(tn: ByYear, ma: ByYear): Pair & { base: number | null } {
  const common = [...tn.keys()].filter((y) => ma.has(y)).sort((a, b) => a - b);
  const base = common[0];
  if (base === undefined) return { years: [], tn: [], ma: [], base: null };
  const years = common;
  const idx = (s: ByYear) => years.map((y) => round((s.get(y)! / s.get(base)!) * 100, 1));
  return { years, tn: idx(tn), ma: idx(ma), base };
}

/** Croissance annuelle moyenne (%) entre deux exercices. */
export function cagr(s: ByYear, from: number, to: number): number | null {
  const a = s.get(from);
  const b = s.get(to);
  if (!a || !b || to <= from) return null;
  return round(((b / a) ** (1 / (to - from)) - 1) * 100, 1);
}

/** Ratio du secteur tunisien (états financiers des sociétés lues, CMF) en %, avec le nombre de sociétés. */
function tnRatio(analysis: Analysis | undefined, code: string): { s: ByYear; n: Map<number, number> } {
  const s: ByYear = new Map();
  const n = new Map<number, number>();
  for (const y of analysis?.marche ?? []) {
    const r = y.secteur[code];
    if (r?.valeur == null) continue;
    s.set(y.annee, round(Number(r.valeur) * 100, 1));
    n.set(y.annee, r.societes.length);
  }
  return { s, n };
}

/** Comparaisons financières : ratios des deux pays (ROE, rendement des placements), nombre d'opérateurs, réseau de
 *  distribution, et séries marocaines seules (montants en dirhams, sans équivalent tunisien comparable). */
export function compareFinance(sector: Sector | undefined, analysis: Analysis | undefined, agents: Agents | undefined, m: Maroc) {
  const roeTn = tnRatio(analysis, "roe");
  const rendTn = tnRatio(analysis, "rendement_plac");
  const rendMa: ByYear = new Map();
  const aff = maSerie(m, "placements_affectes");
  for (const [y, p] of maSerie(m, "placements_produits")) {
    const a = aff.get(y);
    if (a) rendMa.set(y, round((p / a) * 100, 1));
  }
  const opTn: ByYear = new Map((sector?.parts ?? []).map((p) => [p.annee, p.nb_societes]));
  const opMa = maSerie(m, "operateurs");
  const dist = Object.fromEntries(["agents", "courtiers", "bgd", "banques"].map((k) => {
    const e = [...maSerie(m, `distribution_${k}`).entries()].at(-1);
    return [k, e ? { annee: e[0], valeur: e[1] } : null];
  })) as Record<"agents" | "courtiers" | "bgd" | "banques", { annee: number; valeur: number } | null>;
  const maOnly = (codes: string[]) => {
    const series = codes.map((c) => maSerie(m, c));
    const known = series.flatMap((s) => [...s.keys()]);
    const years: number[] = [];
    if (known.length > 0) for (let y = Math.min(...known); y <= Math.max(...known); y++) years.push(y);
    return { years, series: series.map((s) => years.map((y) => s.get(y) ?? null)) };
  };
  const pv = maOnly(["placements_realisation", "placements_inventaire"]);
  return {
    roe: pair(roeTn.s, maSerie(m, "roe")), roeN: roeTn.n,
    rendement: pair(rendTn.s, rendMa), rendementN: rendTn.n,
    operateurs: pair(opTn, opMa),
    distribution: dist,
    agentsTn: agents?.annee != null && agents.total != null ? { annee: agents.annee, valeur: agents.total } : null,
    solidite: maOnly(["provisions_techniques", "fonds_propres", "resultat_net"]),
    placements: { ...pv, plusValues: pv.years.map((_, i) => (pv.series[0]![i] != null && pv.series[1]![i] != null ? pv.series[0]![i]! - pv.series[1]![i]! : null)) },
    prestations: maOnly(["prestations_vie", "prestations_non_vie", "prestations"]),
  };
}

export function compareMaroc(sector: Sector | undefined, m: Maroc) {
  const penTn = tnSerie(sector?.penetration);
  const penMa = maSerie(m, "penetration");
  const primesTn = tnSerie(sector?.primes_totales_md);
  const primesMa = maSerie(m, "primes_total");
  const densTn = tnSerie(sector?.primes_par_habitant);
  const densMa = maSerie(m, "densite");

  // part de la vie dans les affaires directes
  const vieTn: ByYear = new Map();
  for (const y of sector?.branches?.annees ?? []) {
    const s = tnStructure(sector, y.annee);
    if (s) vieTn.set(y.annee, s.vie);
  }
  const vieMa: ByYear = new Map();
  for (const y of Object.keys(m.series.primes_total?.valeurs ?? {}).map(Number)) {
    const s = maStructure(m, y);
    if (s) vieMa.set(y, s.vie);
  }

  // Takaful : part dans le total des primes. Au Maroc, le total publié de l'ACAPS exclut le Takaful : on l'y ajoute.
  const takTn: ByYear = new Map();
  for (const p of sector?.parts ?? []) {
    const tk = p.societes.filter((s) => TN_TAKAFUL.includes(s.cle)).reduce((a, s) => a + Number(s.primes_dt), 0);
    if (tk && Number(p.total_dt)) takTn.set(p.annee, round((tk / Number(p.total_dt)) * 100));
  }
  const takMa: ByYear = new Map();
  for (const [y, t] of Object.entries(m.takaful_kdh)) {
    const tot = primesMa.get(Number(y));
    if (tot) takMa.set(Number(y), round((t.total / 1000 / (tot + t.total / 1000)) * 100));
  }

  const concYears = Object.keys(m.concentration).map(Number).sort((a, b) => a - b);
  const concentration = concYears.map((y) => {
    const tn = sector?.parts.find((p) => p.annee === y);
    return { annee: y, ma: m.concentration[String(y)]!, tn: tn ? { hhi: Number(tn.hhi), cr3: Number(tn.cr3_pct), nb: tn.nb_societes } : null };
  });

  // dernier exercice dont la structure par branche est connue des deux côtés
  const structYears = (sector?.branches?.annees ?? []).map((a) => a.annee).filter((y) => maStructure(m, y) && tnStructure(sector, y)).sort((a, b) => a - b);
  const structYear = structYears.at(-1) ?? null;

  const commonPen = [...penTn.keys()].filter((y) => penMa.has(y)).sort((a, b) => a - b);
  const last = commonPen.at(-1) ?? null;
  const first = commonPen[0] ?? null;
  return {
    last,
    penetration: pair(penTn, penMa),
    vie: pair(vieTn, vieMa),
    vieNonControlees: m.branches_non_controlees,
    primesIndex: indexPair(primesTn, primesMa),
    densiteIndex: indexPair(densTn, densMa),
    growth: first !== null && last !== null ? { from: first, to: last, tn: cagr(primesTn, first, last), ma: cagr(primesMa, first, last) } : null,
    takaful: pair(takTn, takMa, Math.min(...takMa.keys())),
    concentration,
    structure: structYear === null ? null : { annee: structYear, tn: tnStructure(sector, structYear)!, ma: maStructure(m, structYear)! },
    micro: [...maSerie(m, "micro_contrats").entries()].sort((a, b) => a[0] - b[0]),
    kpi: last === null ? null : {
      penTn: penTn.get(last) ?? null, penMa: penMa.get(last) ?? null,
      vieTn: vieTn.get(last) ?? null, vieMa: vieMa.get(last) ?? null,
      takTn: takTn.get(last) ?? null, takMa: takMa.get(last) ?? null,
    },
  };
}

/** Algérie (CNA) : évolution comparée des primes (indice base 100 la première année commune aux trois pays), parts
 *  (assurances de personnes, acceptations, Takaful), tableau des montants en milliards de DA. Aucune conversion de devise. */
/** Indicateurs de tête pour l'Algérie, alignés sur l'exercice `y` des deux autres pays : la valeur de `y` si le CNA
 * (et l'ONS pour la pénétration) la donne, sinon la plus récente disponible, avec son exercice. */
export interface DzKpiCell { valeur: number; annee: number }
export function dzKpi(m: Maroc, y: number, from?: number, to?: number) {
  const dz = [...(m.algerie?.annees ?? [])].sort((a, b) => a.annee - b.annee);
  if (dz.length === 0) return null;
  const pick = (f: (r: AlgerieAnnee) => number | null): DzKpiCell | null => {
    const ok = dz.filter((r) => f(r) !== null);
    const r = ok.find((x) => x.annee === y) ?? ok.filter((x) => x.annee < y).at(-1) ?? null;
    return r ? { valeur: f(r)!, annee: r.annee } : null;
  };
  const total: ByYear = new Map(dz.map((r) => [r.annee, r.total]));
  return {
    pen: pick((r) => r.penetration ?? null),
    personnes: pick((r) => round((r.personnes / r.marche_direct) * 100, 1)),
    takaful: pick((r) => (r.takaful === undefined ? null : round((r.takaful / r.total) * 100, 2))),
    growth: from !== undefined && to !== undefined ? cagr(total, from, to) : null,
  };
}

/** PIB nominal et primes de l'exercice du taux de pénétration, en milliards de la monnaie de chaque pays (jamais
 *  convertis). Tunisie : INS et FTUSA ; Maroc : HCP et ACAPS ; Algérie : ONS (à défaut FMI) et CNA, dernier exercice dont le PIB est publié. */
export interface PibCell { annee: number; pibMds: number; primesMds: number | null; provisoire: boolean; url: string; page: number | null; organisme?: "FMI" }
export function pibKpi(sector: Sector | undefined, m: Maroc, y: number): Record<"tn" | "ma" | "dz", PibCell | null> {
  const tn = sector?.penetration_ins?.find((r) => r.annee === y);
  const ma = m.pib?.annees.find((r) => r.annee === y);
  const primesMa = maSerie(m, "primes_total").get(y);
  const dz = (m.algerie?.annees ?? []).filter((r) => r.pib_md !== undefined && r.pib_source && r.annee <= y)
    .sort((a, b) => a.annee - b.annee).at(-1);
  return {
    tn: tn ? { annee: y, pibMds: Number(tn.pib_md) / 1000, primesMds: Number(tn.primes_md) / 1000, provisoire: tn.pib_statut !== "definitif", url: tn.pib_url, page: tn.pib_page } : null,
    ma: ma ? { annee: y, pibMds: ma.valeur_mdh / 1000, primesMds: primesMa === undefined ? null : primesMa / 1000, provisoire: ma.statut !== "definitif", url: ma.url, page: ma.page } : null,
    dz: dz ? { annee: dz.annee, pibMds: dz.pib_md! / 1000, primesMds: dz.total / 1e9, provisoire: false, url: dz.pib_source!.url, page: dz.pib_source!.page, ...(dz.pib_source!.organisme ? { organisme: dz.pib_source!.organisme } : {}) } : null,
  };
}

/** Derniers cours moyens interbancaires de la BCT, en dinars tunisiens pour 1 unité de devise, et conversion d'un
 *  montant de chaque pays en dollars et en euros en passant par le dinar tunisien. null si un des quatre cours manque. */
export interface PibFx { usd: number; eur: number; mad: number; dzd: number; date: string; url: string; vers: (k: "tn" | "ma" | "dz", v: number, devise: "usd" | "eur") => number }
export function pibFx(rates: Record<string, Pick<Rate, "derniere"> | undefined>): PibFx | null {
  const last = ["FX_USD", "FX_EUR", "FX_MAD", "FX_DZD"].map((c) => rates[c]?.derniere);
  const [usd, eur, mad, dzd] = last.map((l) => Number(l?.valeur));
  // quatre cours de la même journée, sinon la conversion mélangerait deux dates
  if (![usd, eur, mad, dzd].every((v) => v !== undefined && v > 0) || new Set(last.map((l) => l!.date)).size !== 1) return null;
  const tnd = { tn: 1, ma: mad!, dz: dzd! };
  return { usd: usd!, eur: eur!, mad: mad!, dzd: dzd!, date: last[0]!.date, url: last[0]!.url_document ?? "",
    vers: (k, v, devise) => (v * tnd[k]) / (devise === "usd" ? usd! : eur!) };
}

export function compareAlgerie(sector: Sector | undefined, m: Maroc) {
  const dz = m.algerie?.annees ?? [];
  if (dz.length === 0) return null;
  const tn = tnSerie(sector?.primes_totales_md);
  const ma = maSerie(m, "primes_total");
  const dzTotal: ByYear = new Map(dz.map((r) => [r.annee, r.total]));
  const years = dz.map((r) => r.annee).filter((y) => tn.has(y) && ma.has(y)).sort((a, b) => a - b);
  const base = years[0] ?? null;
  const idx = (s: ByYear) => years.map((y) => round((s.get(y)! / s.get(base!)!) * 100, 1));
  const rows = dz.map((r, i) => {
    const prev = dz[i - 1];
    return {
      annee: r.annee, note: r.note, url: r.url, page: r.page, revise: r.revise, ocr: !!r.ocr,
      totalMds: round(r.total / 1e9, 1),
      croissance: prev && prev.annee === r.annee - 1 ? round((r.total / prev.total - 1) * 100, 1) : null,
      personnes: round((r.personnes / r.marche_direct) * 100, 1),
      acceptations: round(((r.acceptations + (r.re_takaful ?? 0)) / r.total) * 100, 1),
      takaful: r.takaful === undefined ? null : round((r.takaful / r.total) * 100, 2),
      penetration: r.penetration ?? null,
      pibMds: r.pib_md === undefined ? null : round(r.pib_md / 1000, 1),
      pibSource: r.pib_source ?? null,
    };
  });
  const first = dz[0]!.annee;
  const last = dz.at(-1)!.annee;
  // structure : quatre groupes qui se correspondent à peu près dans les trois pays (affaires directes)
  const structYears = dz.filter((r) => r.branches && (tnStructure(sector, r.annee) || maStructure(m, r.annee))).map((r) => r.annee);
  const both = structYears.filter((y) => tnStructure(sector, y) && maStructure(m, y));
  const structYear = both.at(-1) ?? structYears.at(-1) ?? null;
  const structRow = dz.find((r) => r.annee === structYear);
  const tnS = structYear === null ? null : tnStructure(sector, structYear);
  const maS = structYear === null ? null : maStructure(m, structYear);
  // branches de l'Algérie année par année, en % des affaires directes conventionnelles (dommages + personnes)
  const withBranches = dz.filter((r) => r.branches);
  const branchShare = (r: AlgerieAnnee, k: DzBranche | "personnes") => {
    const base = r.dommages + r.personnes;
    return round(((k === "personnes" ? r.personnes : r.branches![k]) / base) * 100, 1);
  };
  const withClaims = dz.filter((r) => r.sinistres_regles);
  // pénétration : FTUSA (Tunisie) et ACAPS (Maroc) citées ; Algérie calculée avec le PIB de l'ONS
  const penDz = dz.filter((r) => r.penetration !== undefined);
  const penTn = tnSerie(sector?.penetration);
  const penMa = maSerie(m, "penetration");
  const penLast = penDz.at(-1);
  return {
    penetration: { years: penDz.map((r) => r.annee), dz: penDz.map((r) => r.penetration!),
      tn: penDz.map((r) => penTn.get(r.annee) ?? null), ma: penDz.map((r) => penMa.get(r.annee) ?? null),
      last: penLast ? { annee: penLast.annee, valeur: penLast.penetration!, pib_md: penLast.pib_md!, source: penLast.pib_source! } : null },
    index: { base, years, tn: idx(tn), ma: idx(ma), dz: idx(dzTotal) },
    rows,
    growth: { from: first, to: last, dz: cagr(dzTotal, first, last) },
    structure: structRow ? {
      annee: structRow.annee, estime: !!structRow.branches_estime, page: structRow.branches_page!, url: structRow.url, note: structRow.note,
      dz: dzStructure(structRow)!, tn: tnS ? toFour(tnS) : null, ma: maS ? toFour(maS) : null,
    } : null,
    branches: withBranches.length === 0 ? null : {
      years: withBranches.map((r) => r.annee),
      series: [...DZ_BRANCHES, "personnes" as const].map((k) => ({ key: k, data: withBranches.map((r) => branchShare(r, k)) })),
      estimes: withBranches.filter((r) => r.branches_estime).map((r) => r.annee),
      last: { url: withBranches.at(-1)!.url, page: withBranches.at(-1)!.branches_page! },
    },
    sinistres: withClaims.length === 0 ? null : withClaims.map((r) => {
      const s = r.sinistres_regles!;
      return {
        annee: r.annee, dommagesMds: round(s.dommages / 1e9, 1), personnesMds: round(s.personnes / 1e9, 1),
        takafulMds: s.takaful === undefined ? null : round(s.takaful / 1e9, 2), totalMds: round(s.total / 1e9, 1),
        /** indemnisations de l'année rapportées aux primes directes de l'année : pas une sinistralité comptable */
        surPrimes: round((s.total / r.marche_direct) * 100, 1),
        source: r.sinistres_source!,
      };
    }),
  };
}

export const STRUCT4 = ["auto", "transport", "personnes", "autres"] as const;
export type Struct4 = (typeof STRUCT4)[number];

/** Vie + santé (Tunisie, Maroc) rapprochées des « assurances de personnes » algériennes ; les autres groupes tels quels. */
function toFour(s: Record<Group, number>): Record<Struct4, number> {
  return { auto: s.auto, transport: s.transport, personnes: round(s.vie + s.sante, 1), autres: s.autres };
}

/** Algérie : parts en % des affaires directes conventionnelles (dommages par branche + personnes, Takaful exclu). */
export function dzStructure(r: AlgerieAnnee): Record<Struct4, number> | null {
  if (!r.branches) return null;
  const b = r.branches;
  const base = r.dommages + r.personnes;
  const pc = (v: number) => round((v / base) * 100, 1);
  return { auto: pc(b.automobile), transport: pc(b.transport), personnes: pc(r.personnes), autres: pc(b.ird + b.agricole + b.credit) };
}

/** Prestations réglées non-vie rapportées aux primes non-vie de la même année, dans les trois pays. Chaque pays garde sa
 *  monnaie : seul le rapport (en %) est comparé. Tunisie : indemnisations réglées et primes nettes du CGA ; Maroc :
 *  prestations payées non-vie de l'ACAPS sur primes émises non-vie (total moins vie, calcul de l'observatoire) ;
 *  Algérie : sinistres réglés dommages sur production dommages du CNA (marché direct). */
export interface ClaimsCell { regles: number; primes: number; ratio: number }
export function compareSinistres(market: Market | undefined, m: Maroc) {
  const cga = (code: string): ByYear => new Map((market?.series[code]?.serie ?? [])
    .filter((p) => /^\d{4}$/.test(p.periode) && p.valeur !== "" && Number.isFinite(Number(p.valeur)))
    .map((p) => [Number(p.periode), Number(p.valeur)]));
  const cell = (regles: number | undefined, primes: number | undefined): ClaimsCell | null =>
    regles === undefined || !primes ? null : { regles, primes, ratio: round((regles / primes) * 100, 1) };
  const indTn = cga("indemnisations_marche.non_vie");
  const primTn = cga("primes_nettes_marche.non_vie");
  const prestMa = maSerie(m, "prestations_non_vie");
  const totMa = maSerie(m, "primes_total");
  const vieMa = maSerie(m, "primes_vie", true);
  const dz = new Map((m.algerie?.annees ?? []).filter((r) => r.sinistres_regles).map((r) => [r.annee, r]));
  const years = [...new Set([...indTn.keys(), ...prestMa.keys(), ...dz.keys()])].sort((a, b) => a - b);
  const rows = years.map((y) => {
    const r = dz.get(y);
    const tot = totMa.get(y);
    const vie = vieMa.get(y);
    return {
      annee: y,
      tn: cell(indTn.get(y), primTn.get(y)),
      ma: cell(prestMa.get(y), tot !== undefined && vie !== undefined ? tot - vie : undefined),
      dz: r ? cell(r.sinistres_regles!.dommages, r.dommages) : null,
      dzEstime: !!r?.sinistres_source?.estime,
    };
  }).filter((r) => r.tn || r.ma || r.dz);
  if (rows.length === 0) return null;
  const tnUrl = market?.series["indemnisations_marche.non_vie"]?.serie.at(-1)?.url_document ?? null;
  const primUrl = market?.series["primes_nettes_marche.non_vie"]?.serie.at(-1)?.url_document ?? null;
  return {
    years: rows.map((r) => r.annee),
    tn: rows.map((r) => r.tn?.ratio ?? null),
    ma: rows.map((r) => r.ma?.ratio ?? null),
    dz: rows.map((r) => r.dz?.ratio ?? null),
    rows,
    /** exercices marocains écartés : primes vie non contrôlées (la somme des branches ne retrouve pas le total) */
    maEcartes: years.filter((y) => prestMa.has(y) && m.series.primes_vie?.non_controles.includes(y)),
    sources: { tn: tnUrl, tnPrimes: primUrl, ma: m.sources.prestations_non_vie ?? null, maPrimes: m.sources.primes_total ?? null },
  };
}
