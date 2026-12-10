"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, FileSpreadsheet } from "lucide-react";
import { ViewPanel, ViewTabs } from "./view-tabs";
import type { Locale } from "@/lib/format";
import { getVeilleDict } from "@/lib/i18n-veille";

type View = "cmf" | "societes";

/** Onglet « États financiers » de la veille : documents déposés au CMF (avec chiffres clés) ou rapports annuels
 *  publiés par les sociétés elles-mêmes (CMF ou site de la société). */
export function EtatsPanel({ locale, cmf, societes }: { locale: Locale; cmf: ReactNode; societes: ReactNode }) {
  const v = getVeilleDict(locale);
  const [view, setView] = useState<View>("cmf");
  return (
    <div>
      <ViewTabs id="etats" label={v.efViews.label} value={view} locale={locale} onChange={setView} bleed="-mx-4 px-4"
        options={[{ value: "cmf", label: v.efViews.cmf, icon: FileSpreadsheet }, { value: "societes", label: v.efViews.societes, icon: BookOpen }]} />
      <ViewPanel key={view} id="etats" value={view}>{view === "cmf" ? cmf : societes}</ViewPanel>
    </div>
  );
}
