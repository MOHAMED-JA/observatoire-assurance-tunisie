import { PinsBoard } from "@/components/pins-board";
import type { Couleur } from "@/lib/benchmark";
import { MULTIPLES } from "@/lib/analysis";
import { getAnalysis, getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { toNumber, type Locale } from "@/lib/format";
import { getPinsDict } from "@/lib/i18n-pins";
import type { CompanySummary, ExportContext } from "@/lib/selection-export";
import { SITE_URL } from "@/lib/seo";

/** Ratios repris dans l'export PowerPoint / Excel : les mêmes que la fiche d'une page. */
const KEY_RATIOS = ["roe", "roa", "combine", "sp", "frais", "rendement_plac", "tms", "couverture", "autonomie", "liquidite", "croissance"];
const num = (v: string | null | undefined) => toNumber(v ?? null);

function exportContext(locale: Locale): ExportContext {
  const analysis = getAnalysis();
  const defs = new Map(analysis.ratios.map((r) => [r.code, r]));
  return {
    site: `${SITE_URL}/${locale}/`,
    ratios: KEY_RATIOS.map((c) => defs.get(c)).filter((r) => r !== undefined)
      .map((r) => ({ code: r.code, fr: r.fr, ar: r.ar, cible: r.cible, multiple: MULTIPLES.has(r.code) })),
    secteur: Object.fromEntries(analysis.marche.map((m) => [String(m.annee), Object.fromEntries(KEY_RATIOS.map((c) => [c, num(m.secteur[c]?.valeur)]))])),
    ftusa: (getMarket().secteur?.parts ?? []).map((y) => ({ annee: y.annee, url: y.url, page: y.page ?? null, rapport: y.rapport_annee })),
  };
}

/** Tunis Re, réassureur, ne figure pas au Benchmark : couleurs de son logo officiel, lues par la même méthode (collector/oat/couleurs.py). */
const TUNIS_RE: Couleur = { logo: "#235CA9", sombre: "#387BD6", clair: "#235CA9", methode: "logo", secondaire: { logo: "#EC6C3B", sombre: "#EC6C3B", clair: "#D04814" } };

/** Chiffres clés de chaque société, calculés à la construction : la page n'affiche ensuite que les sociétés épinglées. */
function summaries(): CompanySummary[] {
  const parts = getMarket().secteur?.parts ?? [];
  const analysis = getAnalysis();
  const couleurs = new Map(getBenchmark().entites.map((e) => [e.id, e.couleur]));
  return getCompanies().map((c) => {
    const series = parts.map((y) => ({ y, s: y.societes.find((s) => s.company_id === c.id) })).filter((r) => r.s);
    const last = series.at(-1), prev = series.find((r) => r.y.annee === (last?.y.annee ?? 0) - 1);
    const v = toNumber(last?.s?.primes_dt), vp = toNumber(prev?.s?.primes_dt);
    const ex = analysis.societes.find((s) => s.company_id === c.id)?.exercices.at(-1);
    return {
      id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null, couleur: couleurs.get(`c${c.id}`) ?? (c.cle === "TUNIS RE" ? TUNIS_RE : null), type: c.type, cotee: c.cotee,
      annee: last?.y.annee ?? null, primes: v === null ? null : v / 1e6, part: toNumber(last?.s?.part_pct), rang: last?.s?.rang ?? null,
      n: last?.y.nb_societes ?? null, croissance: v !== null && vp ? v / vp - 1 : null,
      trend: series.slice(-10).map((r) => [r.y.annee, (toNumber(r.s!.primes_dt) ?? 0) / 1e6] as [number, number]),
      exercice: ex?.annee ?? null, roe: ex?.ratios.roe ?? null, combine: ex?.ratios.combine ?? null,
      serie: series.map((r) => {
        const p = toNumber(r.s!.primes_dt);
        return { annee: r.y.annee, primes: p === null ? null : p / 1e6, part: toNumber(r.s!.part_pct), rang: r.s!.rang ?? null, n: r.y.nb_societes ?? null };
      }),
      ex: ex ? { annee: ex.annee, url: ex.url_document, ratios: Object.fromEntries(KEY_RATIOS.map((k) => [k, num(ex.ratios[k])])) } : null,
    };
  });
}

/** Tableau personnel : les vues et les sociétés épinglées par le visiteur, gardées sur son appareil. */
export function PinsSection({ locale }: { locale: Locale }) {
  return (
    <>
      <p className="mb-4 max-w-[68ch] text-sm text-ink-2">{getPinsDict(locale).intro}</p>
      <PinsBoard locale={locale} companies={summaries()} context={exportContext(locale)} />
    </>
  );
}
