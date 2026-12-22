"use client";

import { BookOpenText, Check, Contrast, Monitor, Moon, Sparkles, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { cn } from "@/lib/utils";
import { colon } from "@/lib/format";

type Mode = "auto" | "light" | "dark" | "cosmos";
const ICONS: Record<Mode, LucideIcon> = { auto: Monitor, light: Sun, dark: Moon, cosmos: Sparkles };

function readMode(): Mode {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" || t === "cosmos" ? t : "auto";
  } catch { return "auto"; }
}

/** Applique le mode : « auto » suit le réglage du système (par défaut), « clair » et « sombre » le forcent.
 * « Cosmos » est un thème sombre (data-theme="dark", donc graphiques et contrastes du mode sombre) avec un ciel étoilé. */
function applyMode(m: Mode) {
  const root = document.documentElement;
  if (m === "auto") delete root.dataset.theme; else root.dataset.theme = m === "cosmos" ? "dark" : m;
  if (m === "cosmos") root.dataset.cosmos = "1"; else delete root.dataset.cosmos;
}

type Pref = "contrast" | "simple";
const PREF_ON: Record<Pref, string> = { contrast: "high", simple: "1" };

/** Contraste élevé : actif par défaut, sauf s'il a été désactivé ici (« off » mémorisé). Le thème Cosmos garde son ciel
 *  tant que le contraste élevé n'a pas été demandé explicitement. Même règle dans le script de `site-shell.tsx`. */
function readPref(p: Pref): boolean {
  try {
    const v = localStorage.getItem(p);
    return v === PREF_ON[p] || (p === "contrast" && v !== "off" && readMode() !== "cosmos");
  } catch { return p === "contrast"; }
}
function applyPref(p: Pref, on: boolean) {
  const root = document.documentElement;
  if (on) root.dataset[p] = PREF_ON[p]; else delete root.dataset[p];
}

/** Menu « Apparence » : Automatique (système), Clair, Sombre. Le choix est mémorisé sur l'appareil. */
export function ThemeMenu({ d, locale }: { d: Dict["theme"]; locale: SiteLocale }) {
  const [mode, setMode] = useState<Mode>("auto");
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Record<Pref, boolean>>({ contrast: true, simple: false });
  const a = getLot4Dict(locale).a11y;
  const ref = useRef<HTMLDivElement>(null);
  // Au chargement et à chaque changement de langue (Next reconstruit <html> sans data-theme).
  useLayoutEffect(() => {
    const m = readMode(); setMode(m); applyMode(m);
    const p = { contrast: readPref("contrast"), simple: readPref("simple") };
    setPrefs(p); applyPref("contrast", p.contrast); applyPref("simple", p.simple);
  }, [locale]);
  const toggle = (p: Pref) => {
    const on = !prefs[p];
    try { if (on) localStorage.setItem(p, PREF_ON[p]); else if (p === "contrast") localStorage.setItem(p, "off"); else localStorage.removeItem(p); } catch { /* non mémorisé */ }
    applyPref(p, on); setPrefs((x) => ({ ...x, [p]: on }));
  };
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
    const contrast = readPref("contrast");
    applyPref("contrast", contrast); setPrefs((x) => ({ ...x, contrast }));
    ref.current?.querySelector("button")?.focus();
  };
  const Icon = ICONS[mode];
  const label = { auto: d.auto, light: d.light, dark: d.dark, cosmos: d.cosmos };
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu-theme"
        aria-label={`${d.toggle}${colon(locale)} ${label[mode]}`} title={d.toggle} data-testid="theme-menu"
        className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface-2 cursor-pointer xl:h-9 xl:w-9">
        <Icon size={18} aria-hidden />
      </button>
      {open && (
        <div id="menu-theme" role="group" aria-label={d.toggle}
          className="pop-in absolute end-0 top-full z-50 mt-2 w-72 rounded-[14px] border border-line bg-surface p-1.5 shadow-panel">
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-ink-2">{d.toggle}</p>
          {(["auto", "light", "dark", "cosmos"] as const).map((m) => {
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
          <div className="my-1.5 h-px bg-line" aria-hidden />
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-ink-2">{a.section}</p>
          {([["contrast", Contrast, a.contrast, a.contrastHint], ["simple", BookOpenText, a.simple, a.simpleHint]] as const).map(([p, I, label, hint]) => (
            <button key={p} type="button" role="switch" aria-checked={prefs[p]} onClick={() => toggle(p)} data-testid={`a11y-${p}`}
              className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-start hover:bg-surface-2 cursor-pointer">
              <I size={17} aria-hidden className="shrink-0" />
              <span className="flex-1">
                <span className="block text-[15px]">{label}</span>
                <span className="block text-xs text-ink-2">{hint}</span>
              </span>
              <span aria-hidden className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", prefs[p] ? "bg-accent" : "bg-surface-2 ring-1 ring-line")}>
                <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[inset-inline-start] duration-200 motion-reduce:transition-none",
                  prefs[p] ? "start-[1.125rem]" : "start-0.5")} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
