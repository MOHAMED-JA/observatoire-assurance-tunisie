"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Mode = "auto" | "light" | "dark";
const ICONS: Record<Mode, LucideIcon> = { auto: Monitor, light: Sun, dark: Moon };

function readMode(): Mode {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : "auto";
  } catch { return "auto"; }
}

/** Applique le mode : « auto » suit le réglage du système (par défaut), « clair » et « sombre » le forcent. */
function applyMode(m: Mode) {
  const root = document.documentElement;
  if (m === "auto") delete root.dataset.theme; else root.dataset.theme = m;
}

/** Menu « Apparence » : Automatique (système), Clair, Sombre. Le choix est mémorisé sur l'appareil. */
export function ThemeMenu({ d, locale }: { d: Dict["theme"]; locale: string }) {
  const [mode, setMode] = useState<Mode>("auto");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Au chargement et à chaque changement de langue (Next reconstruit <html> sans data-theme).
  useLayoutEffect(() => { const m = readMode(); setMode(m); applyMode(m); }, [locale]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const choose = (m: Mode) => {
    try { if (m === "auto") localStorage.removeItem("theme"); else localStorage.setItem("theme", m); } catch { /* non mémorisé */ }
    applyMode(m); setMode(m); setOpen(false);
    ref.current?.querySelector("button")?.focus();
  };
  const Icon = ICONS[mode];
  const label = { auto: d.auto, light: d.light, dark: d.dark };
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu-theme"
        aria-label={`${d.toggle} : ${label[mode]}`} title={d.toggle} data-testid="theme-menu"
        className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface-2 cursor-pointer xl:h-9 xl:w-9">
        <Icon size={18} aria-hidden />
      </button>
      {open && (
        <div id="menu-theme" role="group" aria-label={d.toggle}
          className="pop-in absolute end-0 top-full z-50 mt-2 min-w-60 rounded-[14px] border border-line bg-surface p-1.5 shadow-panel">
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-ink-2">{d.toggle}</p>
          {(["auto", "light", "dark"] as const).map((m) => {
            const I = ICONS[m];
            return (
              <button key={m} type="button" onClick={() => choose(m)} aria-pressed={mode === m} data-testid={`theme-${m}`}
                className={cn("flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-start text-[15px] hover:bg-surface-2 cursor-pointer",
                  mode === m && "font-semibold text-accent")}>
                <I size={17} aria-hidden />
                <span className="flex-1 whitespace-nowrap">{label[m]}</span>
                {mode === m && <Check size={16} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
