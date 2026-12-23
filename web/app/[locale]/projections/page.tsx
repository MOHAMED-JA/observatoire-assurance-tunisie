import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { SimulatorSection } from "@/components/simulator-section";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { sectionMeta } from "@/lib/seo";
import { FanExplorer, type FanSeries } from "@/components/fan-explorer";
import { PageTitle } from "@/components/page-title";
import { getMarket } from "@/lib/data";
import { fanFor } from "@/lib/fan";
import { toNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getProjectionsDict, type FanSeriesId } from "@/lib/i18n-projections";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "fan", getProjectionsDict(locale).title);
}

const H = 5;
const DIGITS: Record<FanSeriesId, number> = { primes: 0, penetration: 2, habitant: 0, auto: 0, vie: 0, sante: 0, incendie: 1, risques_divers: 1, transport: 1 };

/** Séries publiées par la FTUSA (rapports annuels et annexe par branche) et leurs éventails, calculés une fois. */
let cached: FanSeries[] | null = null;
function series(): FanSeries[] {
  if (cached) return cached;
  const sec = getMarket().secteur;
  const out: FanSeries[] = [];
  const push = (id: FanSeriesId, sourceId: string, pts: FanSeries["points"]) => {
    const points = pts.filter((p) => Number.isFinite(p.valeur) && p.valeur > 0).sort((a, b) => a.annee - b.annee);
    const fan = fanFor(id, points, H);
    if (fan) out.push({ id, sourceId, digits: DIGITS[id], points, fan });
  };
  if (sec) {
    const sv = (l: typeof sec.penetration) => l.map((p) => ({ annee: p.annee, valeur: toNumber(p.valeur) ?? NaN, url: p.url, page: p.page }));
    push("primes", sec.source_id, sv(sec.primes_totales_md));
    push("penetration", sec.source_id, sv(sec.penetration));
    push("habitant", sec.source_id, sv(sec.primes_par_habitant));
    const br = sec.branches;
    if (br) for (const b of ["auto", "vie", "sante", "incendie", "risques_divers", "transport"] as const) {
      push(b, br.source_id, br.annees.map((y) => ({ annee: y.annee, valeur: (toNumber(y.total[b] ?? "") ?? NaN) / 1e6, url: y.url, page: y.page })));
    }
  }
  cached = out;
  return out;
}

export default async function ProjectionsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getProjectionsDict(locale);
  const sp = getSpacesDict(locale);
  const list = series();
  const end = Math.max(...list.map((s) => s.fan.to)) + H;
  return (
    <>
      <PageTitle locale={locale} title={sp.pages.fan} />
      <PageTabs locale={locale} tabs={[{ id: "projections", label: sp.tabs.projections! },
        { id: "hypotheses", label: sp.tabs.hypotheses!, params: ["croissance", "inflation", "choc", "tmm", "repercussion", "frais"] }]}>
        <PageTab id="projections">
          <p className="mb-4 max-w-[68ch] text-sm text-ink-2">{fill(t.intro, { y: Number.isFinite(end) ? end : "" })}</p>
          {list.length ? <FanExplorer locale={locale} series={list} maxH={H} /> : <p className="text-sm text-ink-2">{getDict(locale).na}</p>}
        </PageTab>
        <PageTab id="hypotheses">
          <p className="mb-4 max-w-[68ch] text-sm text-ink-2">{getLot2Dict(locale).sim.intro}</p>
          <SimulatorSection locale={locale} />
        </PageTab>
      </PageTabs>
    </>
  );
}
