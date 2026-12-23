"use client";

import { useSearchParams } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { stopSpeech } from "./speech";
import { ViewTabs } from "./view-tabs";
import type { SiteLocale } from "@/lib/format";
import { getSpacesDict } from "@/lib/i18n-spaces";

const PARAM = "onglet";
const ID = "partie";
const Ctx = createContext<{ value: string; go: (v: string, scroll?: boolean) => void } | null>(null);

export interface PageTabDef {
  id: string; label: string;
  /** paramètres d'adresse propres à cette partie : un ancien lien qui en porte un ouvre directement la bonne partie */
  params?: string[];
}

/** Suit l'adresse (lien reçu, bouton Précédent, lien vers une autre partie de la même page). */
function Watch({ onChange }: { onChange: (q: string) => void }) {
  const q = useSearchParams().toString();
  useEffect(() => onChange(q), [q, onChange]);
  return null;
}

/** Page longue découpée en parties : une seule est affichée, choisie en haut. Les autres restent dans le HTML,
 *  simplement masquées ; l'adresse garde la partie ouverte et une ancre (#…) ouvre celle qui la contient. */
export function PageTabs({ locale, tabs, children, className }: { locale: SiteLocale; tabs: PageTabDef[]; children: ReactNode; className?: string }) {
  const first = tabs[0]!.id;
  const [value, setValue] = useState(first);
  const root = useRef<HTMLDivElement>(null);
  const defs = useRef(tabs);
  defs.current = tabs;

  const fromQuery = useCallback((q: string) => {
    const p = new URLSearchParams(q), raw = p.get(PARAM);
    const hit = defs.current.find((x) => x.id === raw) ?? (raw === null ? defs.current.find((x) => x.params?.some((k) => p.has(k))) : undefined);
    if (hit) setValue(hit.id); else if (!window.location.hash) setValue(defs.current[0]!.id);
  }, []);

  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      const panel = el?.closest<HTMLElement>("[data-page-tab]");
      if (!el || !panel || !root.current?.contains(panel)) return;
      setValue(panel.dataset.pageTab!);
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => el.scrollIntoView()));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  const go = useCallback((v: string, scroll = true) => {
    setValue(v);
    stopSpeech();
    const p = new URLSearchParams(window.location.search);
    // la première partie n'est pas écrite, sauf si un autre paramètre en ouvrirait une autre
    const other = defs.current.some((x) => x.id !== v && x.params?.some((k) => p.has(k)));
    if (v === defs.current[0]!.id && !other) p.delete(PARAM); else p.set(PARAM, v);
    const q = p.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
    // onglets collés en haut : la nouvelle partie s'affiche depuis son début
    const el = root.current;
    if (scroll && el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  }, []);

  return (
    <Ctx.Provider value={{ value, go }}>
      <Suspense fallback={null}><Watch onChange={fromQuery} /></Suspense>
      <div ref={root} className={className ?? "scroll-mt-16"} data-testid="page-tabs">
        <div className="sticky top-16 z-20 -mx-4 mb-4 bg-page/95 px-4 py-2 backdrop-blur-sm no-print">
          <ViewTabs id={ID} bleed="-mx-4 px-4" label={getSpacesDict(locale).tabs.label!} value={value} locale={locale} onChange={go}
            options={tabs.map((x) => ({ value: x.id, label: x.label }))} />
        </div>
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function PageTab({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const on = useContext(Ctx)?.value === id;
  return (
    <div id={`${ID}-panel-${id}`} role="tabpanel" aria-labelledby={`${ID}-tab-${id}`} data-page-tab={id} hidden={!on} className={className}>
      {children}
    </div>
  );
}

/** Ouvre une autre partie de la page depuis un composant qu'elle contient. */
export const usePageTab = () => useContext(Ctx)?.go;
