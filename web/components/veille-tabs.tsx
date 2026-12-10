"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, FileSearch, FileSpreadsheet, FileText } from "lucide-react";
import { ViewPanel, ViewTabs } from "./view-tabs";
import type { Locale } from "@/lib/format";
import { getVeilleDict } from "@/lib/i18n-veille";

const TABS = ["rapports", "etats", "indicateurs", "recherche"] as const;
type Tab = (typeof TABS)[number];
// l'onglet est porté par l'ancre de l'adresse : un lien partagé ouvre la bonne rubrique
const HASH: Record<Tab, string> = { rapports: "", etats: "#etats-financiers", indicateurs: "#indicateurs-trimestriels", recherche: "#recherche-rapports" };
const ICONS = { rapports: FileText, etats: FileSpreadsheet, indicateurs: BarChart3, recherche: FileSearch };

function fromHash(h: string): Tab {
  return (TABS.find((t) => HASH[t] && HASH[t] === h) ?? "rapports");
}

export function VeilleTabs({ locale, panels }: { locale: Locale; panels: Record<Tab, ReactNode> }) {
  const v = getVeilleDict(locale);
  const [tab, setTab] = useState<Tab>("rapports");
  useEffect(() => {
    const sync = () => setTab(fromHash(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const change = (next: Tab) => {
    setTab(next);
    // les filtres d'un onglet (?source=…) ne s'appliquent pas à l'autre
    const url = `${window.location.pathname}${HASH[next]}`;
    window.history.replaceState(null, "", url);
  };
  return (
    <div>
      <ViewTabs id="veille" bleed="-mx-4 px-4" label={v.tabsLabel} value={tab} locale={locale} onChange={change}
        options={TABS.map((t) => ({ value: t, label: v.tabs[t], icon: ICONS[t] }))} />
      <ViewPanel key={tab} id="veille" value={tab} hint={v.hints[tab]}>{panels[tab]}</ViewPanel>
    </div>
  );
}
