"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { AgentsExplorer, type AgentsCompanyRef, type AgentsMeasure } from "./agents-explorer";
import { SourceNote } from "./source-note";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import type { Agents } from "@/lib/types";
import { intIn, oneOf, useUrlState } from "@/lib/url-state";

/** Page « Agents » : choix de l'exercice (chaque rapport annuel du CGA lu), mesure (nombre ou densité pour
 *  100 000 habitants) et lecture de l'évolution, exercice après exercice. */
export function AgentsView({ locale, data, companies }: {
  locale: SiteLocale; data: Required<Agents> & { annee: number }; companies: AgentsCompanyRef[];
}) {
  const a = getDict(locale).agents;
  const exercices = data.exercices.length ? data.exercices : [data];
  const chrono = exercices.map((e) => e.annee).sort((x, y) => x - y);
  const [year, setYear] = useUrlState("annee", exercices[0]!.annee, intIn(chrono));
  const [measure, setMeasure] = useUrlState<AgentsMeasure>("mesure", "count", oneOf(["count", "density"] as const));
  const [playing, setPlaying] = useState(false);
  const ex = exercices.find((e) => e.annee === year) ?? exercices[0]!;
  const pop = data.population?.valeurs;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setYear((y) => {
        const i = chrono.indexOf(y);
        if (i >= chrono.length - 1) { setPlaying(false); return y; }
        return chrono[i + 1]!;
      });
    }, 1600);
    return () => clearInterval(id);
  }, [playing, chrono]);

  const play = () => {
    if (playing) { setPlaying(false); return; }
    setYear(chrono[0]!);
    setPlaying(true);
  };

  const toolbar = chrono.length > 1 ? (
    <button type="button" onClick={play} aria-pressed={playing} data-testid="agents-play"
      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm transition-colors hover:border-accent cursor-pointer">
      {playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden className="rtl:rotate-180" />}
      {playing ? a.pause : `${a.play} ${chrono[0]}–${chrono.at(-1)}`}
    </button>
  ) : null;

  return (
    <>
      <AgentsExplorer locale={locale} data={{ ...data, ...ex }} companies={companies}
        years={exercices.map((e) => e.annee)} onYear={(y) => { setPlaying(false); setYear(y); }}
        measure={measure} onMeasure={setMeasure} population={pop} toolbar={toolbar} />
      <SourceNote locale={locale} sourceId="cga_agents" url={ex.url_document} page={ex.page} collected={ex.date_collecte} />
      {pop && data.population && (
        <p className="mt-2 text-xs text-ink-2">
          {a.popSource}{" "}
          <a href={data.population.url} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">ins.tn</a>
        </p>
      )}
    </>
  );
}
