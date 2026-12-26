// Données de la vidéo du mois (côté serveur) : mêmes chiffres que les pages du site, calculés par les mêmes fonctions.
// Une donnée absente donne null : la scène correspondante est retirée du scénario (lib/monthly-video.ts).
import "server-only";
import { shareBars } from "./share-bars";
import { autoRows, type AutoBranch } from "./auto-branch";
import { branchLong, branchRatios, branchShares } from "./branch-page";
import { BRANCHES, type Branch, growthPct } from "./branches";
import { companyName } from "./company-name";
import { getActivity, getAgents, getAnalysis, getBenchmark, getChanges, getCompanies, getLoisFinances, getMarket, getMaroc, getRates, getReglementation } from "./data";
import { toNumber } from "./format";
import { fieldSource } from "./ftusa-branch";
import { getDict } from "./i18n";
import { lifeRows, type LifeBranch } from "./life-branch";
import { compareMaroc } from "./maroc";
import { buildScenario, coveredMonth, featureOfMonth, type Point, type VideoInput, type VideoScenario } from "./monthly-video";
import { PATHS } from "./nav";
import { SITE_URL } from "./seo";

const num = (v: string | null | undefined) => toNumber(v ?? null);
const pct = (v: string | null | undefined) => { const n = num(v); return n === null ? null : n * 100; };
/** Un exercice des états financiers n'est montré qu'à partir de ce nombre de sociétés publiées. */
const MIN_SOCIETES = 12;

/** Nom affiché et nom lu (avec l'article) de chaque branche de la FTUSA. */
const NOMS: Partial<Record<Branch, [string, string]>> = {
  auto: ["Automobile", "l'automobile"], vie: ["Vie", "l'assurance vie"], sante: ["Groupe maladie (santé)", "la santé"], incendie: ["Incendie", "l'incendie"],
  risques_divers: ["Risques divers", "les risques divers"], transport: ["Transport", "le transport"], credit: ["Crédit et caution", "le crédit"], agricole: ["Grêle et bétail", "l'assurance agricole"],
};

function branches(): VideoInput["branches"] {
  const years = getMarket().secteur?.branches?.annees ?? [];
  const y = years.at(-1), p = years.find((x) => x.annee === (y?.annee ?? 0) - 1);
  const total = num(y?.total.total_directes);
  if (!y || !total) return null;
  return { annee: y.annee, url: y.url, lignes: BRANCHES.flatMap((k) => {
    const v = num(y.total[k]), n = NOMS[k];
    return v === null || v <= 0 || !n ? [] : [{ nom: n[0], dit: n[1], mdt: v / 1e6, part: (v / total) * 100, croissance: growthPct(v, num(p?.total[k])) }];
  }) };
}

function auto(): VideoInput["auto"] {
  const b = getMarket().auto as AutoBranch | undefined;
  const rows = b ? autoRows(b) : [];
  const r = rows.at(-1), p = rows.at(-2);
  if (!b || !r || r.v.primes_emises === null) return null;
  return { annee: r.annee, url: fieldSource(b, r.annee, "primes_emises").url ?? "", serie: rows.flatMap((x) => (x.v.primes_emises === null ? [] : [{ annee: x.annee, valeur: x.v.primes_emises }])),
    croissance: growthPct(r.v.primes_emises, p?.v.primes_emises ?? null), sp: r.sp, combine: r.combine, primeMoyenne: r.primeMoyenne, accidents: r.v.accidents, tues: r.v.tues };
}

function vie(): VideoInput["vie"] {
  const b = getMarket().vie as LifeBranch | undefined;
  const rows = b ? lifeRows(b) : [];
  const r = rows.at(-1), p = rows.at(-2);
  if (!b || !r || r.v.primes_emises === null) return null;
  return { annee: r.annee, url: fieldSource(b, r.annee, "primes_emises").url ?? "", serie: rows.flatMap((x) => (x.v.primes_emises === null ? [] : [{ annee: x.annee, valeur: x.v.primes_emises }])),
    croissance: growthPct(r.v.primes_emises, p?.v.primes_emises ?? null), prestations: r.v.prestations_payees, epargne: r.v.provision_mathematique, epargnePrec: p?.v.provision_mathematique ?? null };
}

function sante(): VideoInput["sante"] {
  const br = getMarket().secteur?.branches;
  const y = br?.annees.at(-1);
  if (!br || !y) return null;
  const long = branchLong(br, "sante");
  const serie = long.years.flatMap((a, i) => { const v = long.primes[i] ?? null; return v === null ? [] : [{ annee: a, valeur: v }]; });
  if (serie.at(-1)?.annee !== y.annee) return null;
  const first = branchShares(br, "sante", y.annee).rows[0];
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const ratios = branchRatios(getBenchmark(), "sante");
  const brut = ratios.market.sp_brut ?? null;
  const sp = brut === null ? null : brut * 100;
  return { annee: y.annee, url: y.url, serie, part: long.part.at(-1) ?? null,
    croissance: growthPct(serie.at(-1)!.valeur, serie.find((s) => s.annee === y.annee - 1)?.valeur ?? null),
    premiere: first && first.share !== null ? { nom: companyName((first.company_id !== null ? names.get(first.company_id) : undefined) ?? first.libelle), part: first.share } : null,
    sp: sp !== null && ratios.year !== null ? { annee: ratios.year, valeur: sp, n: ratios.n } : null };
}

function resultats(): VideoInput["resultats"] {
  const y = getAnalysis().marche.filter((m) => (m.secteur.roe?.societes.length ?? 0) >= MIN_SOCIETES).at(-1);
  if (!y) return null;
  const r = (k: string) => { const x = y.secteur[k], v = pct(x?.valeur); return x && v !== null ? { valeur: v, n: x.societes.length } : null; };
  return { annee: y.annee, url: `${SITE_URL}/fr/analyse/`, roe: r("roe"), sp: r("sp"), combine: r("combine"), placements: r("rendement_plac") };
}

/** Dernier trimestre publié par au moins trois assureurs cotés (le réassureur est exclu : ses primes sont celles des autres). */
function trimestre(): VideoInput["trimestre"] {
  const act = getActivity();
  const comps = getCompanies().filter((c) => c.type !== "reassurance");
  const colors = new Map(getBenchmark().entites.filter((e) => e.type === "societe").map((e) => [e.membres[0]!, e.couleur?.logo ?? null]));
  const rows = comps.flatMap((c) => {
    const s = act.societes[String(c.id)]?.indicateurs["primes_emises.total"];
    return s ? [{ c, at: new Map(s.map((p) => [p[0], { v: Number(p[1]) / 1000, doc: p[2] }])) }] : [];
  });
  const periods = [...new Set(rows.flatMap((r) => [...r.at.keys()]))].filter((k) => /^\d{4}-T\d-cumul$/.test(k)).sort().reverse();
  for (const k of periods) {
    const annee = Number(k.slice(0, 4)), avant = `${annee - 1}${k.slice(4)}`;
    const ok = rows.filter((r) => r.at.has(k) && r.at.has(avant));
    if (ok.length < 3) continue;
    return { annee, trimestre: Number(k[6]), url: act.documents[ok[0]!.at.get(k)!.doc]?.url ?? "",
      lignes: ok.map((r) => ({ nom: companyName(r.c.nom), mdt: r.at.get(k)!.v, prec: r.at.get(avant)!.v, couleur: colors.get(r.c.id) ?? "#6e9bff" })) };
  }
  return null;
}

function agents(): VideoInput["agents"] {
  const a = getAgents();
  if (!a?.total || a.annee === null || !a.gouvernorats || !a.url_document) return null;
  const { annee } = a;
  const p = a.historique?.find((h) => h.annee === annee - 1);
  return { annee, url: a.url_document, total: a.total, prec: p ? { annee: p.annee, total: p.total } : null,
    gouvernorats: a.gouvernorats.map((g) => ({ code: g.code, nom: g.nom_fr, total: g.total })) };
}

function maghreb(): VideoInput["maghreb"] {
  const m = getMaroc();
  if (!m?.series) return null;
  const c = compareMaroc(getMarket().secteur, m).penetration;
  const serie = (v: (number | null)[]) => c.years.flatMap((a, i) => { const x = v[i] ?? null; return x === null ? [] : [{ annee: a, valeur: x }]; });
  const dz = [...(m.algerie?.annees ?? [])].sort((a, b) => a.annee - b.annee).flatMap((r) => (r.penetration == null ? [] : [{ annee: r.annee, valeur: r.penetration }]));
  return { url: `${SITE_URL}/fr/maroc/`, pays: [{ nom: "Tunisie", serie: serie(c.tn) }, { nom: "Maroc", serie: serie(c.ma) }, { nom: "Algérie", serie: dz }].filter((p) => p.serie.length) };
}

function reglementation(): VideoInput["reglementation"] {
  const lf = getLoisFinances();
  const cats = lf.categories as Record<string, { fr: string }>;
  const loi = [...lf.lois].sort((a, b) => b.annee - a.annee)[0];
  return { total: getReglementation().documents.length, loi: loi ? { annee: loi.annee, url: loi.url, articles: loi.nb_articles,
    assurance: loi.articles.filter((a) => a.assurance.length).map((a) => ({ n: a.n, themes: a.assurance.slice(0, 2).map((k, i) => { const t = cats[k]?.fr ?? k; return i ? t.charAt(0).toLowerCase() + t.slice(1) : t; }) })) } : null };
}

export function videoScenario(now = new Date(process.env.VIDEO_DATE ?? Date.now())): VideoScenario {
  const sec = getMarket().secteur;
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const primes = (sec?.primes_totales_md ?? []).flatMap((p) => { const v = num(p.valeur); return v === null ? [] : [{ annee: p.annee, valeur: v, url: p.url, page: p.page }]; });
  const pen = sec?.penetration.at(-1);
  const penV = num(pen?.valeur);
  const last = sec?.parts.at(-1);
  const lastYear = last?.annee;
  const bars = lastYear ? shareBars(lastYear) : null;
  const hab = sec?.primes_par_habitant.at(-1), habV = num(hab?.valeur);
  const cr3 = num(last?.cr3_pct), hhi = num(last?.hhi);
  const all = getRates();
  const LABELS: Record<string, string> = { TAUX_DIRECTEUR: "Taux directeur (BCT)", IPC_GLISSEMENT: "Inflation sur un an (INS)", TMM: "Marché monétaire (TMM)", FX_EUR: "1 euro (BCT)" };
  const rates = Object.values(all).flatMap((r) => {
    const v = num(r.derniere?.valeur);
    return r.derniere && v !== null ? [{ code: r.code, libelle: LABELS[r.code] ?? r.libelle_fr, valeur: v, date: r.derniere.date, url: r.derniere.url_document }] : [];
  });
  // une valeur par mois : la dernière connue
  const mois = new Map<string, number>();
  for (const p of all.TAUX_DIRECTEUR?.serie ?? []) { const v = num(p.valeur); if (v !== null) mois.set(p.date.slice(0, 7), v); }
  const tauxHistorique: Point[] = [...mois].sort(([a], [b]) => a.localeCompare(b)).map(([x, v]) => ({ x, v }));
  const key = featureOfMonth(coveredMonth(now).mois);
  const d = getDict("fr");
  return buildScenario({
    primes,
    parHabitant: hab && habV !== null ? { annee: hab.annee, valeur: habV } : null,
    concentration: last && cr3 !== null && hhi !== null ? { cr3, hhi, societes: last.nb_societes } : null,
    penetration: pen && penV !== null ? { annee: pen.annee, valeur: penV, url: pen.url, page: pen.page } : null,
    top: bars && lastYear ? { annee: lastYear, url: bars.url, page: bars.page, societes: bars.bars.map((b) => ({ nom: companyName(b.nom), part: b.part, couleur: b.couleur })) } : null,
    branches: branches(), auto: auto(), vie: vie(), sante: sante(), resultats: resultats(), trimestre: trimestre(), agents: agents(), maghreb: maghreb(),
    rates, tauxHistorique, reglementation: reglementation(),
    events: getChanges().evenements.map((e) => ({ organisme: e.company_id === null, type: e.type, nom: e.company_id !== null && names.has(e.company_id) ? companyName(names.get(e.company_id)!) : e.source_id.split("_")[0]!.toUpperCase(),
      annee: e.annee ?? (Number(e.titre?.match(/\b20\d\d\b/)?.[0]) || null), trimestre: e.trimestre ?? null, publie: e.date, url: e.url })),
    feature: { key, titre: d.nav[key], desc: d.navDesc[key as keyof typeof d.navDesc] ?? "", path: PATHS[key] },
    sourceId: sec?.source_id ?? "ftusa_secteur",
  }, now, SITE_URL);
}
