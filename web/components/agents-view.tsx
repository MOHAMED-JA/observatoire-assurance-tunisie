"use client";

import { useState } from "react";
import { AgentsExplorer, type AgentsCompanyRef } from "./agents-explorer";
import { SourceNote } from "./source-note";
import type { Locale } from "@/lib/format";
import type { Agents } from "@/lib/types";

/** Page « Agents » : choix de l'exercice (chaque rapport annuel du CGA lu), carte et tableau de cet exercice. */
export function AgentsView({ locale, data, companies }: {
  locale: Locale; data: Required<Agents> & { annee: number }; companies: AgentsCompanyRef[];
}) {
  const exercices = data.exercices.length ? data.exercices : [data];
  const [year, setYear] = useState(exercices[0]!.annee);
  const ex = exercices.find((e) => e.annee === year) ?? exercices[0]!;
  const shown = { ...data, ...ex };
  return (
    <>
      <AgentsExplorer key={ex.annee} locale={locale} data={shown} companies={companies}
        years={exercices.map((e) => e.annee)} onYear={setYear} />
      <SourceNote locale={locale} sourceId="cga_agents" url={ex.url_document} page={ex.page} collected={ex.date_collecte} />
    </>
  );
}
