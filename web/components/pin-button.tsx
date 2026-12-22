"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Pin as PinIcon } from "lucide-react";
import { Button } from "./ui/button";
import type { SiteLocale } from "@/lib/format";
import { getPinsDict, type PinButtonsDict } from "@/lib/i18n-pins";
import { fill } from "@/lib/i18n-plus";
import { addPin, hasPin, pinsServerSnapshot, pinsSnapshot, PINS_MAX, removePin, subscribePins, viewPath, writePins, type Pin } from "@/lib/pins";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function usePins(): Pin[] {
  return useSyncExternalStore(subscribePins, pinsSnapshot, pinsServerSnapshot);
}

/** Message court sous le bouton (limite atteinte, stockage refusé), effacé après quelques secondes. */
function useFlash(): [string | null, (m: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(null), 4000);
    return () => window.clearTimeout(t);
  }, [msg]);
  return [msg, setMsg];
}

function toggle(pins: Pin[], pin: Pin, key: string, d: PinButtonsDict, flash: (m: string) => void) {
  if (hasPin(pins, key)) { writePins(removePin(pins, key)); return; }
  if (pins.length >= PINS_MAX) { flash(fill(d.full, { n: PINS_MAX })); return; }
  if (!writePins(addPin(pins, pin))) flash(d.storageOff);
}

function PinToggle({ on, onClick, label, onLabel, msg, testid }: {
  on: boolean; onClick: () => void; label: string; onLabel: string; msg: string | null; testid: string;
}) {
  return (
    <span className="no-print relative inline-flex">
      <Button variant={on ? "default" : "outline"} size="sm" onClick={onClick} aria-pressed={on} data-testid={testid}
        title={on ? `${onLabel} — ${label}` : label}>
        {on ? <PinIcon size={14} aria-hidden className="pin-pop fill-current" /> : <PinIcon size={14} aria-hidden />}
        <span>{on ? onLabel : label}</span>
      </Button>
      {msg && <span role="status" className="absolute end-0 top-full z-20 mt-1 w-64 rounded-lg border border-line bg-surface p-2 text-xs shadow-panel">{msg}</span>}
    </span>
  );
}

/** « Épingler cette vue » : garde l'adresse affichée (avec ses filtres) dans le tableau de bord personnel. */
export function PinViewButton({ locale, title }: { locale: SiteLocale; title: string }) {
  const d = getPinsDict(locale);
  const pins = usePins();
  const [path, setPath] = useState<string | null>(null);
  const [msg, flash] = useFlash();
  // l'adresse change quand on modifie un filtre (sans rechargement) : relue à chaque interaction
  const read = () => setPath(viewPath(window.location.pathname, window.location.search, BASE));
  useEffect(() => {
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const on = path !== null && hasPin(pins, `v:${path}`);
  return (
    <span onPointerEnter={read} onFocus={read}>
      <PinToggle on={on} label={d.pinView} onLabel={d.pinnedView} msg={msg} testid="pin-view" onClick={() => {
        const p = viewPath(window.location.pathname, window.location.search, BASE);
        setPath(p);
        toggle(pins, { kind: "view", path: p, title: document.title.split(" · ")[0] || title, at: new Date().toISOString() },
          `v:${p}`, d, flash);
      }} />
    </span>
  );
}

/** « Épingler la société » : carte de chiffres clés dans le tableau de bord personnel. */
export function PinCompanyButton({ locale, id }: { locale: SiteLocale; id: number }) {
  const d = getPinsDict(locale);
  const pins = usePins();
  const [msg, flash] = useFlash();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const on = ready && hasPin(pins, `c:${id}`);
  return (
    <PinToggle on={on} label={d.pinCompany} onLabel={d.pinnedCompany} msg={msg} testid="pin-company"
      onClick={() => toggle(pins, { kind: "company", id, at: new Date().toISOString() }, `c:${id}`, d, flash)} />
  );
}

