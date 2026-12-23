"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellRing, History } from "lucide-react";
import { fmtDayLong, glue, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getVisitDict } from "@/lib/i18n-visit";
import { localeHref, PATHS } from "@/lib/nav";
import { fmtThreshold, newlyCrossed, readThresholds, thresholdState, type ThresholdData } from "@/lib/thresholds";
import { sinceVisit, takeVisit, type VisitData } from "@/lib/visit";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
interface Line { text: string; href: string; alert?: boolean }
const get = async <T,>(file: string): Promise<T | null> => {
  try { const r = await fetch(`${BASE}/donnees/${file}`); return r.ok ? await r.json() as T : null; } catch { return null; }
};

/** Accueil : une ligne pour qui revient, seulement s'il y a du nouveau. Rien n'est chargé ni affiché à la première visite. */
export function VisitStrip({ locale, taux }: { locale: SiteLocale; taux: { code: string; label: string; value: string }[] }) {
  const t = getVisitDict(locale);
  const [state, setState] = useState<{ since: string | null; lines: Line[] } | null>(null);
  useEffect(() => {
    let live = true;
    const now = Object.fromEntries(taux.map((x) => [x.code, x.value]));
    const prev = takeVisit(now), mine = readThresholds();
    if (!prev && !mine.length) return;
    void Promise.all([prev ? get<VisitData>("visite.json") : null, mine.length ? get<ThresholdData>("seuils.json") : null]).then(([visit, data]) => {
      if (!live) return;
      const lines: Line[] = [];
      // le fichier garde les plus récentes : au plafond, le total réel est plus grand
      const count = (n: number, total: number, words: [string, string], href: string) => { if (n > 0) lines.push({ text: fill(words[n === 1 ? 0 : 1], { n: n === total && n >= 100 ? `${n}+` : n }), href }); };
      if (data) {
        const hits = newlyCrossed(mine, data), href = `${localeHref(locale, PATHS.updates)}?vue=suivi#seuils`;
        for (const x of hits.slice(0, 2)) {
          const s = thresholdState(x, data, locale, t.sector)!;
          lines.push({ alert: true, href, text: `${fill(t.crossed, { i: [s.label, s.who].filter(Boolean).join(", "), v: fmtThreshold(s.point[1], s.unit, locale) })} (${fill(x.dessus ? t.above : t.below, { l: fmtThreshold(x.limite, s.unit, locale, true) })})` });
        }
        if (hits.length > 2) lines.push({ alert: true, href, text: fill(t.more, { n: hits.length - 2 }) });
      }
      if (prev && visit) {
        const s = sinceVisit(prev, visit, now);
        count(s.publications, visit.publications.length, t.publications, localeHref(locale, PATHS.updates));
        count(s.corrections, visit.corrections.length, t.corrections, `${localeHref(locale, PATHS.updates)}?vue=revisions`);
        count(s.actualites, visit.actualites.length, t.actualites, localeHref(locale, PATHS.press));
        for (const r of s.taux) lines.push({ href: localeHref(locale, PATHS.rates), text: fill(t.rate, { t: taux.find((x) => x.code === r.code)!.label, v: fmtThreshold(Number(r.valeur), "%", locale), a: fmtThreshold(Number(r.avant), "%", locale) }) });
      }
      if (lines.length) setState({ since: prev ? fill(t.since, { d: fmtDayLong(prev.at.slice(0, 10), locale) ?? "" }) : null, lines });
    });
    return () => { live = false; };
    // une seule fois à l'ouverture de la page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!state) return null;
  const alert = state.lines.some((l) => l.alert);
  return (
    <div className="mt-3 max-w-xl rounded-2xl bg-white/10 px-4 py-3 text-sm text-white ring-1 ring-white/25" data-testid="visit-strip" role="status">
      <p className="flex items-center gap-2 font-semibold">{alert ? <BellRing size={16} aria-hidden /> : <History size={16} aria-hidden />}{state.since ?? t.title}</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
        {state.lines.map((l) => <li key={l.text}><Link href={l.href} className="inline-block py-1 underline decoration-white/50 underline-offset-4 hover:decoration-white">{glue(l.text)}</Link></li>)}
      </ul>
    </div>
  );
}
