/**
 * « Comparer mon fichier Excel » : chaque nombre d'un benchmark déposé est situé (compagnie, exercice, indicateur) par
 * les libellés de sa ligne, de sa colonne et de sa feuille, puis comparé à l'observatoire ; un écart reçoit sa cause
 * la plus probable, toujours vérifiée par un calcul. Tout se passe dans le navigateur.
 */
import { norm } from "./assistant";
import { evaluate, label, type Benchmark, type Entite, type Indicateur } from "./benchmark";
import { AXE_IDS, AXES, DEFAUT, definir, TOUCHES, type Axe, type Choix } from "./benchmark-formules";
import type { SiteLocale } from "./format";
import { amount, type Cell, type Sheet } from "./my-figures";

export type Cause =
  | { type: "formule"; choix: Partial<Choix> } | { type: "base"; code: string } | { type: "annee"; annee: number } | { type: "cession" }
  | { type: "signe" } | { type: "perimetre"; entite: string } | { type: "compagnie"; entite: string } | { type: "unite"; facteur: number }
  | { type: "fin"; ind: Indicateur } | { type: "arrondi" } | { type: "inconnu" };
export type Statut = "egal" | "ecart" | "absent";
export interface Comparaison {
  feuille: string; cellule: string; e: string; annee: number; deduite: boolean; ind: Indicateur;
  fichier: number; obs: number | null; statut: Statut; cause: Cause | null;
}
export interface Resultat { lignes: Comparaison[]; ignores: number; exemples: string[] }

const LOCALES: SiteLocale[] = ["fr", "ar", "en"];
const estAnnee = (c: Cell) => typeof c === "number" ? Number.isInteger(c) && c >= 2000 && c <= 2100 : typeof c === "string" && /^\s*20\d\d\s*$/.test(c);
const VIDE = /^(nd|n d|na|n a|n c|nc|غ م|غير متوفر|non disponible|not available|)$/;
/** Nombre d'une cellule et nombre de décimales écrites ; « 84,7 % » vaut 0,847. */
export function lireNombre(c: Cell): { v: number; dec: number } | null {
  if (estAnnee(c)) return null;
  const pct = typeof c === "string" && /[%٪]/.test(c);
  const v = amount(pct ? (c as string).replace(/[%٪]/g, "") : c);
  if (v === null) return null;
  const s = String(v), dec = /e/i.test(s) ? 12 : s.split(".")[1]?.length ?? 0;
  return pct ? { v: v / 100, dec: dec + 2 } : { v, dec };
}

// — compagnies —
const SOCIETES: [RegExp, number][] = [
  [/\bma(?:gh|hg)rebia vie\b/, 7], [/\bma(?:gh|hg)rebia\b/, 2], [/\bcarte vie\b/, 18], [/\bcarte\b/, 15], [/\bgat vie\b/, 19], [/\bgat\b/, 10],
  [/\blloyd vie\b/, 20], [/\blloyd(?: tunisien)?\b/, 12], [/\bhayett?\b/, 17], [/\bcomar\b/, 11], [/\bstar\b/, 5], [/\bastree\b/, 1], [/\b(?:bh|salim)\b/, 4],
  [/\b(?:bna|ami)\b/, 8], [/\bbiat\b/, 9], [/\bctama\b/, 13], [/\bmae\b/, 14], [/\battijari\b/, 16], [/\buib\b/, 21], [/\bzitouna\b/, 22], [/\b(?:baraka|amana)\b/, 23],
  [/\btakafulia\b/, 24], [/\bcotunace\b/, 25],
];
/** Compagnie ou groupe nommé dans un texte, et le texte débarrassé de ce nom. */
export function trouverEntite(b: Benchmark, t: string): { e: Entite | null; reste: string } {
  let reste = t;
  const ids: number[] = [];
  for (const [re, id] of SOCIETES) if (re.test(reste)) { ids.push(id); reste = reste.replace(new RegExp(re.source, "g"), " "); }
  if (!ids.length) return { e: null, reste: t };
  const groupe = ids.length > 1 || /\b(groupe|group|مجمع)\b|مجمع/.test(reste);
  const e = groupe ? b.entites.find((x) => x.type === "groupe" && ids.every((i) => x.membres.includes(i))) ?? (ids.length === 1 ? b.entites.find((x) => x.id === `c${ids[0]}`) : undefined)
    : b.entites.find((x) => x.id === `c${ids[0]}`);
  return { e: e ?? null, reste: reste.replace(/\b(groupe|group|assurances?|et|and)\b|مجمع/g, " ").replace(/\s+/g, " ").trim() };
}

// — branches et indicateurs —
const BRANCHES: [RegExp, string][] = [
  [/\bnon ?vie\b|\bnon life\b|\bnv\b|غير الحياه|علي غير الحياه/, "nv"], [/\bauto(mobiles?)?\b|\bmotor\b|السيارات/, "auto"], [/\bincendie\b|\bfire\b|الحريق/, "incendie"],
  [/\btransports?\b|\bmarine\b|النقل/, "transport"], [/\bsante\b|\bmaladie\b|\bhealth\b|المرض|الصحه/, "sante"],
  [/\brisques? divers\b|\brds\b|\bmiscellaneous\b|مختلفه/, "rds"], [/\bvie\b|\blife\b|الحياه/, "vie"], [/\btoutes branches\b|\bglobale?\b|\btotale?s?\b|\ball lines\b|الجملي|المجموع/, "total"],
];
export const trouverBranche = (t: string) => BRANCHES.find(([re]) => re.test(t))?.[1] ?? null;

/** Familles d'indicateurs, de la plus précise à la plus large. La cible reçoit la branche ; null : indicateur sans équivalent. */
type Cible = (br: string | null) => string | null;
const parBranche = (f: string, seul: string): Cible => (br) => `${f}.${br === "total" || br === null ? seul : br}`;
const poste = (total: string | null, vie: string | null, nv: string | null, el: string): Cible => (br) => (br === null || br === "total" ? total : br === "vie" ? vie : br === "nv" && nv ? nv : `${br}.${el}`);
const fixe = (c: string): Cible => () => c;
const FAMILLES: [RegExp, Cible][] = [
  [/\bs ?p\b.*\bnet|\bnet\w*\b.*\bs ?p\b|sinistralite nette|net loss ratio/, parBranche("sp_net", "global")],
  [/\bs ?p\b|sinistres?( sur)? primes|sinistralite|loss ratio/, parBranche("sp_brut", "global")],
  [/ratio combine|combined ratio/, parBranche("combine", "nv")],
  [/taux de cession|cession rate/, parBranche("cession", "nv")],
  [/parts? de marche|market share/, parBranche("part", "total")],
  [/(taux de frais|expense ratio).*admin/, fixe("")],
  [/taux de frais|expense ratio/, parBranche("frais", "nv")],
  [/(rentabilite|resultat|rslt).*(avant impot|brut).*(capitaux|fonds) propres/, fixe("rentabilite_brute")],
  [/\broe\b|resultat net.*(capitaux|fonds) propres|return on equity/, fixe("roe")],
  [/\bror\b|marge nette|resultat net.*primes|net margin/, fixe("ror")],
  [/taux.*\b(is|impots?)\b|effective tax/, fixe("taux_is")],
  [/placements.*provisions techniques|investments.*technical provisions/, fixe("plac_pt")],
  [/rendement des placements|taux de rendement|investment yield/, fixe("rendement_plac")],
  [/(resultat|rslt|rst) technique.*(primes|\bpa\b)|ratio r\w* technique|technical result.*premium/, parBranche("rt_pa", "global")],
  [/creances.*(primes|\bpe\b)|ratio creances|receivables.*premium/, fixe("creances_pe")],
  [/actifs.*corporels.*(fonds|capitaux) propres|rati\w* actifs corporels?/, fixe("immo_brut_fp")],
  [/(croissance|evolution).*(primes|chiffre)|premium growth/, fixe("croissance")],
  [/(croissance|evolution).*(effectifs?|salaries?)|headcount growth/, fixe("effectifs.croissance")],
  [/cout moyen|average cost/, fixe("cout_moyen_salarie")],
  [/primes? emises? par (salarie|employe)/, fixe("primes_par_salarie")],
  [/primes? acquises? par|premiums? per/, fixe("")],
  [/charges? de personnel.*(total|frais|charges)/, fixe("part_personnel")],
  [/masse salariale|charges? de personnel|payroll/, fixe("masse_salariale")],
  [/effectifs?\b|nombre d ?employes|headcount|nombre de salaries/, fixe("effectifs")],
  [/solvabilite|solvency/, fixe("solvabilite")],
  // montants (un libellé qui contient une division décrit un ratio : voir `estRatio`)
  [/chiffre d affaires|primes emises|written premiums?/, poste("CA", "CAV", null, "pe")],
  [/primes cedees?|primes cedes|ceded premiums?/, poste(null, null, null, "ced")],
  [/primes acquises|^pa$|^pa \w+$|earned premiums?/, poste("PA", "PAV", null, "pa")],
  [/charges? (des? )?sinistres|claims incurred/, poste("CS", "CSV", null, "charges")],
  [/solde de souscription/, poste(null, null, null, "ss")],
  [/(solde|resultat) de reassurance/, poste(null, null, null, "sr")],
  [/charges d acquisition.*gestion/, poste(null, null, null, "cag")],
  [/resultat technique|technical result/, poste("RT", "RTV", "nv.rt", "rt")],
  [/resultat.*avant impot|result before tax/, fixe("RAI")],
  [/resultat net|net result/, fixe("RN")],
  [/(capitaux|fonds) propres|\bequity\b/, fixe("CP+RN")],
  [/provisions techniques|technical provisions/, fixe("PT")],
  [/placements.*(brut)|placements bruts/, fixe("PLACB")],
  [/produits?( nets?)? des placements|investment income/, fixe("RPLAC")],
  [/placements|investments/, fixe("PLAC")],
  [/^(impots?|is)\b/, fixe("IS")],
  [/creances|receivables/, fixe("CRE")],
  [/actifs incorporels et corporels|actifs corporels (et )?incorporels/, fixe("AIB+ACEB")],
  [/actifs incorporels/, fixe("AIB")],
  [/actifs corporels/, fixe("ACEB")],
];
const MONTANTS = FAMILLES.findIndex(([re]) => re.source.startsWith("chiffre d affaires"));
const estRatio = (t: string) => /\/|%|\b(taux|tx|marge|ratio)\b/i.test(t.replace(/\([^)]*\)/g, ""));
/** Texte qui ne dit rien de l'indicateur : on regarde l'en-tête suivant. */
const NEUTRE = /^(indicateurs?|compagnies?|societes?|en|md|mdt|et|%|ratio|taux|a|b|n|en millions de dinars|branches?|toutes|exercice|annee|montants?|company|indicator|\d+| )+$/;

function catalogue(b: Benchmark): Map<string, string> {
  const m = new Map<string, string>();
  for (const i of b.indicateurs) for (const l of LOCALES) m.set(norm(label(i, l)), i.code);
  return m;
}
/** Somme de postes présentée comme un indicateur, pour partager calcul, preuve et affichage. */
export function indicateurDe(b: Benchmark, code: string): Indicateur | null {
  const ind = b.indicateurs.find((i) => i.code === code);
  if (ind) return ind;
  const parts = code.split(/(?=-)|\+/), num = parts.filter((k) => k[0] !== "-"), moins = parts.filter((k) => k[0] === "-").map((k) => k.slice(1));
  if (![...num, ...moins].every((k) => b.libelles[k])) return null;
  const nom = (l: "fr" | "ar") => parts.map((k, i) => `${i ? (k[0] === "-" ? " − " : " + ") : ""}${b.libelles[k.replace("-", "")]![l]}`).join("");
  return { code, fr: nom("fr"), ar: nom("ar"), section: "montant", num, den: [], moins, den_moins: [], coef: 1, sens: null, unite: "dt", estimation: false, note: null };
}

// — lecture d'une feuille —
const colonne = (i: number): string => (i < 26 ? "" : colonne(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));
const texte = (c: Cell | undefined) => (typeof c === "string" && c.trim() && !VIDE.test(norm(c)) && amount(c.replace(/%/g, "")) === null ? c.trim() : null);
const annee = (c: Cell | undefined) => (c != null && estAnnee(c) ? Number(c) : null);
const anneeDu = (t: string) => { const y = [...new Set(t.match(/\b20\d\d\b/g) ?? [])]; return y.length === 1 ? Number(y[0]) : null; };

interface Contexte { t: string; /** titre : peut ne rien dire de l'indicateur sans bloquer la recherche */ titre: boolean }
interface Lu { feuille: string; cellule: string; v: number; dec: number; ctx: Contexte[]; annee: number | null; e: Entite | null; code: string | null }

function lireFeuille(b: Benchmark, s: Sheet, cat: Map<string, string>): Lu[] {
  const out: Lu[] = [], L = s.lignes;
  const donnees = L.map((r) => { const i = r.findIndex((c) => texte(c) !== null); return r.some((c, k) => k > i && c !== null && !estAnnee(c) && (lireNombre(c) !== null || (typeof c === "string" && c.trim() !== "" && VIDE.test(norm(c))))); });
  const pleines = L.map((r) => r.filter((c) => c !== null && String(c).trim() !== "").length);
  for (let r = 0; r < L.length; r++) {
    if (!donnees[r]) continue;
    // lignes d'en-tête du bloc : on remonte, on saute les lignes de données, on s'arrête au bloc précédent
    const tetes: number[] = [], titres: number[] = [];
    for (let k = r - 1; k >= 0; k--) {
      if (donnees[k]) { if (tetes.length) break; continue; }
      if (pleines[k]! >= 2) tetes.push(k); else if (pleines[k] === 1) titres.push(k);
    }
    const ligne = L[r]!, debut = ligne.findIndex((c) => texte(c) !== null);
    if (debut < 0 && !tetes.length) continue;
    for (let c = debut + 1; c < ligne.length; c++) {
      const n = lireNombre(ligne[c] ?? null);
      if (!n) continue;
      const gauche = (k: number) => { for (let j = c; j > debut; j--) { const x = L[k]![j]; if (x !== null && x !== undefined && String(x).trim() !== "") return x; } return null; };
      const libelles = ligne.slice(0, c).map(texte).filter((x): x is string => x !== null).reverse();
      const enTetes = tetes.map(gauche);
      const ctx: Contexte[] = [...libelles, ...enTetes.map(texte).filter((x): x is string => x !== null)].map((t) => ({ t, titre: false }));
      const coins = tetes.map((k) => texte(L[k]!.slice(0, debut + 1).filter((x) => texte(x ?? null)).pop()));
      ctx.push(...[...coins, ...titres.map((k) => texte(L[k]!.find((x) => x !== null && String(x).trim() !== ""))), s.nom].filter((x): x is string => x !== null).map((t) => ({ t, titre: true })));
      const an = enTetes.map(annee).find((x) => x != null) ?? annee(ligne.slice(0, c).find((x) => annee(x) !== null)) ?? ctx.map((x) => anneeDu(x.t)).find((x) => x != null) ?? null;
      let e: Entite | null = null, code: string | null = null, branche: string | null = null, famille: Cible | null = null, perdu = false;
      for (const x of ctx) {
        const plein = norm(x.t).replace(/\b20\d\d\b/g, " ").replace(/\s+/g, " ").trim();
        const exact: string | undefined = !famille && !code && !perdu ? cat.get(plein) : undefined;
        if (exact) { code = exact; continue; }
        const { e: trouve, reste } = trouverEntite(b, plein);
        if (trouve && !x.titre) e ??= trouve;
        branche ??= trouverBranche(reste);
        if (famille || code || perdu) continue;
        const i = FAMILLES.findIndex(([re]) => re.test(reste));
        if (i >= MONTANTS && estRatio(x.t)) { perdu = !x.titre; continue; }
        famille = FAMILLES[i]?.[1] ?? null;
        // un en-tête de colonne ou de ligne inconnu décrit une autre grandeur : ne pas lui prêter le titre de la feuille
        if (!famille && !x.titre && !trouve && !NEUTRE.test(reste) && reste && !trouverBranche(reste)) perdu = true;
      }
      if (famille) code = (famille as Cible)(branche) || null;
      out.push({ feuille: s.nom, cellule: `${colonne(c)}${r + 1}`, ...n, ctx, annee: an, e, code });
    }
  }
  return out;
}

// — comparaison —
const demi = (dec: number, ech: number) => (0.5 * ech) / 10 ** dec;
const mediane = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)]!;

/** Toutes les définitions d'un indicateur, sauf celle déjà affichée, des plus simples aux combinées. */
function variantes(ind: Indicateur, choix: Choix): { choix: Partial<Choix>; ind: Indicateur }[] {
  const axes = AXE_IDS.filter((a) => TOUCHES[a].includes(ind.code));
  let combos: Partial<Choix>[] = [{}];
  for (const a of axes) combos = combos.flatMap((c) => AXES[a].map((v) => ({ ...c, [a]: v })));
  const ecart = (c: Partial<Choix>) => axes.filter((a: Axe) => c[a] !== choix[a]).length;
  return combos.filter((c) => ecart(c) > 0).sort((x, y) => ecart(x) - ecart(y)).map((c) => ({ choix: c, ind: definir(ind, { ...DEFAUT, ...c } as Choix) }));
}
/** Postes proches, souvent pris l'un pour l'autre. */
const BASES: Record<string, string[]> = {
  "CP+RN": ["CP"], CP: ["CP+RN"], PLACB: ["PLAC"], PLAC: ["PLACB"], RPLAC: ["PPLAC-CPLAC", "PPLAC"], CS: ["CS+PBV"], CSV: ["CSV+PBV"], AIB: ["AI"], ACEB: ["ACE"], "AIB+ACEB": ["AI+ACE"],
  immo_brut_fp: ["immo_fp"], CA: ["PA"], PA: ["CA"],
};

/** Libellés du rendement rapporté aux placements de fin d'exercice. */
function FIN(d: Indicateur, bruts: boolean): Pick<Indicateur, "fr" | "ar" | "en"> {
  const num = (l: SiteLocale) => label(d, l).match(/\((.*?) \//)?.[1] ?? "";
  return {
    fr: `Rendement des placements (${d.variante ? num("fr") : "solde financier"} / placements ${bruts ? "bruts" : "nets"} de fin d'exercice)`,
    ar: `مردود التوظيفات (${d.variante ? num("ar") : "الرصيد المالي"} / التوظيفات ${bruts ? "الخام" : "الصافية"} في نهاية السنة)`,
    en: `Investment yield (${d.variante ? num("en") : "financial balance"} / year-end ${bruts ? "gross" : "net"} investments)`,
  };
}

/** `b` : données d'origine ; `choix` : définitions affichées en ce moment ; `defaut` : compagnie et exercice affichés. */
export function comparer(b: Benchmark, choix: Choix, feuilles: Sheet[], defaut: { e: string; annee: number }): Resultat {
  const cat = catalogue(b);
  const lus = feuilles.flatMap((s) => lireFeuille(b, s, cat));
  const nommee = lus.some((x) => x.e), dernier = Math.max(0, ...lus.map((x) => x.annee ?? 0)) || defaut.annee;
  const affiche = b.entites.find((e) => e.id === defaut.e)!;
  const val = (e: Entite, ind: Indicateur, y: number) => {
    const a = e.annees[String(y)];
    return a ? evaluate(ind, a.v) ?? (b.indicateurs.includes(ind) ? a.ratios[ind.code] ?? null : null) : null;
  };
  const inconnus = new Map<string, number>();
  let ignores = 0;
  const situes = lus.flatMap((x) => {
    const e = x.e ?? (nommee ? null : affiche), base = x.code ? indicateurDe(b, x.code) : null, y = x.annee ?? dernier;
    if (!e || !base || !b.annees.includes(y)) {
      ignores++;
      if (!base && x.ctx[0]) { const t = x.ctx.find((c) => !trouverEntite(b, norm(c.t)).e)?.t; if (t && t.length < 90) inconnus.set(t, (inconnus.get(t) ?? 0) + 1); }
      return [];
    }
    const ind = definir(base, choix);
    return [{ ...x, e, y, base, ind, obs: val(e, ind, y) }];
  });
  // unité de chaque bloc (feuille et indicateur) : celle qui rapproche le plus la médiane du bloc des montants publiés
  const blocs = new Map<string, typeof situes>();
  for (const x of situes) { const k = `${x.feuille}|${x.base.code}`; blocs.set(k, [...(blocs.get(k) ?? []), x]); }
  const lignes: Comparaison[] = [];
  for (const bloc of blocs.values()) {
    const ind0 = bloc[0]!.ind, echelles = ind0.unite === "%" ? [1, 0.01] : ind0.unite === "dt" ? [1, 1e3, 1e6] : [1];
    const surs = bloc.filter((x) => x.obs !== null && x.obs !== 0 && x.v !== 0);
    const score = (s: number) => (surs.length ? mediane(surs.map((x) => Math.abs(Math.log10(Math.abs((x.v * s) / x.obs!))))) : s === 1 ? 0 : 1);
    const ech = echelles.reduce((m, s) => (score(s) < score(m) - 1e-9 ? s : m));
    for (const x of bloc) {
      const v = x.v * ech, taux = x.ind.unite === "%" || x.ind.unite === "x";
      // tolérance : la moitié de la dernière décimale écrite ; un taux écrit « 1 » vaut 100 % à un point près
      const pas = demi(taux && ech === 1 ? Math.max(x.dec, 2) : x.dec, ech);
      const tol = Math.max(pas * 1.0001, taux ? 0.0005 : x.ind.unite === "nb" ? 0.5 : Math.abs(v) * 0.0005);
      const proche = (o: number | null, marge = tol) => o !== null && Math.abs(v - o) <= marge;
      const ligne = { feuille: x.feuille, cellule: x.cellule, e: x.e.id, annee: x.y, deduite: x.annee === null, ind: x.ind, fichier: v, obs: x.obs };
      if (x.obs === null) { lignes.push({ ...ligne, statut: "absent", cause: null }); continue; }
      if (proche(x.obs)) { lignes.push({ ...ligne, statut: "egal", cause: null }); continue; }
      const cause = (): Cause => {
        for (const f of variantes(x.base, choix)) if (proche(val(x.e, f.ind, x.y))) return { type: "formule", choix: f.choix };
        if (x.base.code === "rendement_plac") for (const den of ["PLAC", "PLACB"]) for (const c of ["solde", "nets", "bruts"] as const) {
          const d = definir(x.base, { ...DEFAUT, produits: c }), fin: Indicateur = { ...d, code: "rendement_fin", den: [den], coef: 1, variante: true, ...FIN(d, den === "PLACB") };
          if (proche(val(x.e, fin, x.y))) return { type: "fin", ind: fin };
        }
        for (const c of BASES[x.base.code] ?? []) { const i = indicateurDe(b, c); if (i && proche(val(x.e, i, x.y))) return { type: "base", code: c }; }
        const inverse = x.base.code.startsWith("sp_net") ? x.base.code.replace("sp_net", "sp_brut") : x.base.code.startsWith("sp_brut") ? x.base.code.replace("sp_brut", "sp_net") : null;
        const ii = inverse && b.indicateurs.find((i) => i.code === inverse);
        if (ii && proche(val(x.e, ii, x.y))) return { type: "cession" };
        if (proche(-x.obs!)) return { type: "signe" };
        if (proche(x.obs, 3 * pas)) return { type: "arrondi" };
        for (const o of b.entites) if (o.id !== x.e.id && o.membres.some((m) => x.e.membres.includes(m)) && proche(val(o, x.ind, x.y))) return { type: "perimetre", entite: o.id };
        for (const y of b.annees) if (y !== x.y && proche(val(x.e, x.ind, y))) return { type: "annee", annee: y };
        const r = x.obs ? v / x.obs : 0;
        for (const f of [1e6, 1e3, 100, 10, 0.1, 0.01, 1e-3, 1e-6]) if (Math.abs(r / f - 1) < 0.002) return { type: "unite", facteur: f };
        // même valeur chez une autre compagnie : seulement si le nombre est assez précis pour que ce ne soit pas un hasard
        if (pas <= 0.00005 || (!taux && Math.abs(v) > 0 && pas / Math.abs(v) < 0.0005)) for (const o of b.entites) if (o.id !== x.e.id && proche(val(o, x.ind, x.y), Math.max(pas, taux ? 0.0001 : Math.abs(v) * 0.0001))) return { type: "compagnie", entite: o.id };
        return { type: "inconnu" };
      };
      lignes.push({ ...ligne, statut: "ecart", cause: cause() });
    }
  }
  return { lignes, ignores, exemples: [...inconnus].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([t]) => t.replace(/\s+/g, " ")) };
}
