"use client";

import { Sparkles } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { Ctx } from "@/lib/assistant";
import type { Kb } from "@/lib/assistant-kb";
import type { Classifier, Guess } from "@/lib/copilot-ai";
import type { Embed } from "@/lib/embedder";
import type { SiteLocale } from "@/lib/format";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { fill } from "@/lib/i18n-plus";
import { SEMANTIC_MODEL_MB } from "@/lib/semantic";

// Compréhension avancée : une seule activation pour tout le site (copilote et page Assistant).
// Rien n'est téléchargé avant le clic du visiteur ; son choix est gardé sur son appareil.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const KEY = "oat-copilote-ia";

export interface AdvancedState { state: "off" | "loading" | "ready" | "error"; pct: number }
const OFF: AdvancedState = { state: "off", pct: 0 };
let now = OFF, brain: { embed: Embed; classifier: Classifier } | null = null, turn = 0;
let pending: Promise<boolean> | null = null;
const listeners = new Set<() => void>();
const set = (s: AdvancedState) => { now = s; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const remember = (v: boolean) => { try { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* stockage refusé */ } };
const chosen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };

export const useAdvanced = () => useSyncExternalStore(subscribe, () => now, () => OFF);

/** Télécharge (ou relit du cache) le modèle ; vrai quand il est prêt. */
export function turnOn(): Promise<boolean> {
  if (brain) return Promise.resolve(true);
  if (pending) return pending;
  const id = ++turn;
  set({ state: "loading", pct: 0 });
  const p = (async () => {
    try {
      const [{ loadEmbedder }, { prepareModel }] = await Promise.all([import("@/lib/embedder"), import("@/lib/copilot-ai")]);
      const [embed, classifier] = await Promise.all([
        loadEmbedder((pct) => { if (id === turn) set({ state: "loading", pct }); }),
        fetch(`${BASE}/semantique/copilote.json`).then((r) => { if (!r.ok) throw new Error(`copilote.json : ${r.status}`); return r.json(); }).then(prepareModel),
      ]);
      if (id !== turn) return false;
      brain = { embed, classifier };
      remember(true);
      set({ state: "ready", pct: 100 });
      return true;
    } catch (e) {
      if (id === turn) { console.error(e); set({ state: "error", pct: 0 }); }
      return false;
    } finally {
      if (id === turn) pending = null;
    }
  })();
  pending = p;
  return p;
}
export function turnOff() { turn++; brain = null; pending = null; remember(false); set(OFF); }
/** Recharge le modèle si le visiteur l'avait activé lors d'une visite précédente. */
export const resume = () => { if (now.state === "off" && chosen()) void turnOn(); };

/** Ce que le modèle comprend de la phrase ; `null` si l'option n'est pas prête. */
export async function guess(text: string, o: { kb: Kb; locale: SiteLocale; prev?: Ctx }): Promise<Guess | null> {
  if (!brain) return null;
  const b = brain, { understand } = await import("@/lib/copilot-ai");
  return understand(text, { ...o, ...b }).catch(() => null);
}

/** Question telle que le modèle l'a comprise, au-dessus de la réponse. */
export function ReadAs({ text, testId }: { text: string; testId?: string }) {
  return <p className="mb-1 flex items-start gap-1.5 text-xs text-ink-2" data-testid={testId}><Sparkles size={13} aria-hidden className="mt-0.5 shrink-0 text-accent" />{text}</p>;
}

/** Encadré d'activation. `hint` : une question vient de rester sans réponse. */
export function AdvancedCard({ locale, hint, onReady, className = "", testId }: { locale: SiteLocale; hint: boolean; onReady?: () => void; className?: string; testId: string }) {
  const t = getCopilotDict(locale).ai, { state, pct } = useAdvanced();
  return (
    <div className={`rounded-xl bg-surface-2 p-3 text-xs ${className}`} data-testid={testId} data-state={state}>
      <p className="flex items-center gap-1.5 font-medium"><Sparkles size={14} aria-hidden className="text-accent" />{t.name}</p>
      <p className="mt-1 text-ink-2" role="status">{state === "loading" ? fill(t.loading, { p: pct }) : state === "ready" ? t.ready : state === "error" ? t.error : `${hint ? `${t.hint} ` : ""}${fill(t.offer, { mb: SEMANTIC_MODEL_MB })}`}</p>
      {state === "loading" && <progress max={100} value={pct} aria-label={t.name} className="mt-2 h-1.5 w-full accent-accent" />}
      <button type="button" data-testid={`${testId}-toggle`} className="mt-2 rounded-full border border-line bg-surface px-3 py-1.5 text-start text-xs font-medium hover:border-accent cursor-pointer"
        onClick={() => { if (state === "off" || state === "error") void turnOn().then((ok) => { if (ok) onReady?.(); }); else turnOff(); }}>
        {state === "off" ? fill(t.on, { mb: SEMANTIC_MODEL_MB }) : state === "error" ? t.retry : t.off}
      </button>
    </div>
  );
}
