"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";
import type { SiteLocale } from "@/lib/format";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
const CHECK_EVERY_MS = 5 * 60 * 1000;
const DISMISSED = "oat-update-dismissed";
const TRIED = "oat-update-tried";
const BUST = "maj";

export interface UpdateDict { title: string; body: string; bodyDate: string; action: string; busy: string; later: string }

interface Version { id: string; builtAt: string }

/** Version publiée en ce moment (jamais lue depuis un cache). */
async function latest(): Promise<Version | null> {
  try {
    const r = await fetch(`${BASE}/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return null;
    const v = (await r.json()) as Partial<Version>;
    return typeof v.id === "string" && v.id ? { id: v.id, builtAt: typeof v.builtAt === "string" ? v.builtAt : "" } : null;
  } catch { return null; }
}

function session(key: string, value?: string | null): string | null {
  try {
    if (value === undefined) return sessionStorage.getItem(key);
    if (value === null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, value);
  } catch { /* navigation privée stricte */ }
  return null;
}

/**
 * Carte « Nouvelle version disponible » : le site relit version.json au chargement, au retour sur l'onglet et
 * toutes les 5 minutes. Quand une version plus récente est publiée, la carte propose de l'afficher : mémoire du
 * site (service worker) vidée, page rechargée depuis le serveur. Remplace le Ctrl+F5.
 */
export function UpdatePrompt({ locale, d }: { locale: SiteLocale; d: UpdateDict }) {
  const [next, setNext] = useState<Version | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);

  const check = useCallback(async () => {
    if (checking.current || document.visibilityState !== "visible") return;
    checking.current = true;
    const v = await latest();
    checking.current = false;
    if (!v || v.id === BUILD_ID) { session(TRIED, null); return; }
    if (session(DISMISSED) === v.id) return;
    setLeaving(false);
    setNext(v);
  }, []);

  useEffect(() => {
    if (BUILD_ID === "dev") return;
    // retire le paramètre anti-cache ajouté lors d'une mise à jour forcée
    const url = new URL(window.location.href);
    if (url.searchParams.has(BUST)) { url.searchParams.delete(BUST); window.history.replaceState(window.history.state, "", url); }
    const first = window.setTimeout(check, 1500);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearTimeout(first); window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [check]);

  const update = async () => {
    if (!next || busy) return;
    setBusy(true);
    const secondTry = session(TRIED) === next.id;
    session(TRIED, next.id);
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update().catch(() => undefined);
      if ("caches" in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
      await fetch(window.location.href, { cache: "reload" }).catch(() => undefined);
    } catch { /* on recharge quand même */ }
    if (secondTry) {
      // le premier rechargement a encore reçu l'ancienne page : adresse unique pour contourner tout cache
      const url = new URL(window.location.href);
      url.searchParams.set(BUST, next.id);
      window.location.replace(url);
    } else {
      window.location.reload();
    }
  };

  const dismiss = () => {
    if (next) session(DISMISSED, next.id);
    setLeaving(true);
    window.setTimeout(() => setNext(null), 220);
  };

  if (!next) return null;
  const when = next.builtAt ? new Date(next.builtAt) : null;
  const date = when && !Number.isNaN(when.getTime())
    ? d.bodyDate.replace("{date}", when.toLocaleString(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR",
      { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn" }))
    : null;

  return (
    <div role="region" aria-live="polite" aria-label={d.title} data-testid="update-prompt"
      className={`no-print fixed inset-x-3 z-50 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] mx-auto max-w-md
        xl:inset-x-auto xl:end-6 xl:bottom-6 xl:mx-0 xl:w-[26rem] ${leaving ? "update-out" : "update-in"}`}>
      <div className="update-ring rounded-[20px] p-px shadow-panel">
        <div className="relative overflow-hidden rounded-[19px] border border-line bg-surface p-4">
          <div aria-hidden className="update-glow pointer-events-none absolute inset-x-0 -top-16 mx-auto h-32 w-48 rounded-full" />
          <div className="relative flex items-start gap-3">
            <span aria-hidden className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
              <span className="update-ping absolute inset-0 rounded-full bg-accent" />
              <Sparkles size={20} className="relative" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug text-ink">{d.title}</p>
              <p className="mt-0.5 text-sm leading-snug text-ink-2">{date ?? d.body}</p>
            </div>
            <button type="button" onClick={dismiss} aria-label={d.later} title={d.later} data-testid="update-later"
              className="-me-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink cursor-pointer">
              <X size={16} aria-hidden />
            </button>
          </div>
          <div className="relative mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={dismiss}
              className="h-11 rounded-full px-4 text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink cursor-pointer">
              {d.later}
            </button>
            <button type="button" onClick={update} disabled={busy} data-testid="update-now"
              className="update-btn group relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink
                transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97] disabled:cursor-progress cursor-pointer">
              <RefreshCw size={16} aria-hidden className={busy ? "animate-spin" : "transition-transform duration-500 group-hover:rotate-180"} />
              <span>{busy ? d.busy : d.action}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
