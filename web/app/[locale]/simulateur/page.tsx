import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { ScenarioSimulator } from "@/components/scenario-simulator";
import { getAnalysis, getMarket, getRates } from "@/lib/data";
import { fmtDate, toNumber, type Locale } from "@/lib/format";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { meanGrowth, type SimBase, type SimHyp } from "@/lib/simulator";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "simulator", getLot2Dict(locale).sim.title);
}

/** Dernier exercice où primes, sinistres, frais, produits des placements et rendement agrégés sont publiés. */
function simBase(): SimBase | null {
  for (const m of [...getAnalysis().marche].sort((a, b) => b.annee - a.annee)) {
    const p = m.postes_secteur ?? {};
    const v = (k: string) => toNumber(p[k]?.valeur ?? null);
    const r = toNumber(m.secteur.rendement_plac?.valeur ?? null);
    const pa = v("PA"), cs = v("CS"), fg = v("FG"), rplac = v("RPLAC");
    if (pa && cs !== null && fg !== null && rplac !== null && r) {
      return { annee: m.annee, societes: p.PA!.societes.length, pa, cs, fg, rplac, rendement: r };
    }
  }
  return null;
}

export default async function SimulatorPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getLot2Dict(locale).sim;
  const base = simBase();
  const primes = (getMarket().secteur?.parts ?? []).map((y) => ({ annee: y.annee, v: toNumber(y.total_dt) ?? 0 }));
  const g = Math.round((meanGrowth(primes) ?? 0) * 2) / 2;
  const ipc = getRates().IPC_GLISSEMENT?.derniere;
  const defaults: SimHyp = { croissance: g, inflation: Math.round((toNumber(ipc?.valeur ?? null) ?? 0) * 2) / 2, choc: 0, tmm: 0, repercussion: 50, frais: g };
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      {base === null ? <p className="text-sm text-ink-2">{t.na}</p>
        : <ScenarioSimulator locale={locale} base={base} defaults={defaults} ipcDate={fmtDate(ipc?.date ?? null, locale) ?? "—"} />}
    </>
  );
}
