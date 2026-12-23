import { ScenarioSimulator } from "@/components/scenario-simulator";
import { getAnalysis, getMarket, getRates } from "@/lib/data";
import { fmtDate, toNumber, type Locale } from "@/lib/format";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { meanGrowth, type SimBase, type SimHyp } from "@/lib/simulator";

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

/** Simulateur de scénarios : l'effet des hypothèses du visiteur sur le dernier exercice publié. */
export function SimulatorSection({ locale }: { locale: Locale }) {
  const base = simBase();
  const primes = (getMarket().secteur?.parts ?? []).map((y) => ({ annee: y.annee, v: toNumber(y.total_dt) ?? 0 }));
  const g = Math.round((meanGrowth(primes) ?? 0) * 2) / 2;
  const ipc = getRates().IPC_GLISSEMENT?.derniere;
  const defaults: SimHyp = { croissance: g, inflation: Math.round((toNumber(ipc?.valeur ?? null) ?? 0) * 2) / 2, choc: 0, tmm: 0, repercussion: 50, frais: g };
  if (base === null) return <p className="text-sm text-ink-2">{getLot2Dict(locale).sim.na}</p>;
  return <ScenarioSimulator locale={locale} base={base} defaults={defaults} ipcDate={fmtDate(ipc?.date ?? null, locale) ?? "—"} />;
}
