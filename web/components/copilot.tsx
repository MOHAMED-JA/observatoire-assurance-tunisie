"use client";

import { ArrowUpRight, AudioLines, Send, Square, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { VoiceInput, speak, unlockSpeech } from "./speech";
import type { Kb } from "@/lib/assistant-kb";
import { colon, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const MUTE = "oat-copilote-muet";
export const OPEN_EVENT = "oat:copilote";

export interface Reply { ok: boolean; text: string; list?: string[]; sources: { url: string; label: string }[]; href?: string; say?: string[] }
export interface CopilotProps { locale: SiteLocale; bench: number[]; benchYears: number[]; branchIds: number[] }

/** Copilote présent sur toutes les pages. Il vit dans le gabarit : le panneau et la voix survivent au changement de page
 *  qu'il a lui-même demandé ; si le visiteur change de page de son côté, la voix s'arrête. */
export function Copilot({ locale, ...scope }: CopilotProps) {
  const t = getCopilotDict(locale);
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mute, setMute] = useState(false);
  const [mic, setMic] = useState(true);
  const stopRef = useRef<() => void>(() => {});
  const expected = useRef<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const run = useRef(0);
  const ctx = useRef<unknown>(undefined);

  const hush = () => { stopRef.current(); stopRef.current = () => {}; setSpeaking(false); };
  const close = () => { run.current++; hush(); setBusy(false); setOpen(false); };

  useEffect(() => {
    try { setMute(localStorage.getItem(MUTE) === "1"); } catch { /* stockage refusé */ }
    setMic("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
    const show = (e: Event) => { setOpen(true); const text = (e as CustomEvent<string | undefined>).detail; if (text) setQ(text); };
    const quit = () => stopRef.current();
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("pagehide", quit);
    return () => { window.removeEventListener(OPEN_EVENT, show); window.removeEventListener("pagehide", quit); quit(); };
  }, []);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
    else if (wasOpen.current) button.current?.focus({ preventScroll: true });   // le bouton vient de réapparaître
    wasOpen.current = open;
  }, [open]);
  useEffect(() => {
    if (expected.current !== null && expected.current === path.replace(/\/$/, "")) return;
    expected.current = null;
    hush();
  }, [path]);

  const submit = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const id = ++run.current;
    hush();
    setAsked(text); setQ(""); setBusy(true); setReply(null);
    let r: Reply;
    try {
      const engine = await import("@/lib/copilot-engine");
      const kb = (await engine.json("assistant.json", BASE)) as Kb;
      const out = await engine.run(text, { kb, locale, base: BASE, prev: ctx.current as never, ...scope });
      if (id !== run.current) return;
      if (out.stop) { setBusy(false); setReply({ ok: true, text: t.stopped, sources: [] }); return; }
      ctx.current = out.ctx;
      r = out.reply;
      if (out.back) { expected.current = null; router.back(); }
      else if (out.go) { expected.current = out.go.split("?")[0]!.replace(/\/$/, ""); router.push(out.go); }
    } catch {
      if (id !== run.current) return;
      r = { ok: false, text: t.failed, sources: [] };
    }
    setBusy(false);
    setReply(r);
    if (!mute) { setSpeaking(true); stopRef.current = speak(r.say ?? [r.text], locale, () => { if (id === run.current) setSpeaking(false); }); }
  };

  const icon = "grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink cursor-pointer";
  const place = "no-print fixed z-30 end-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] xl:end-6 xl:bottom-6";
  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen(true)} aria-label={t.open} title={t.open} data-testid="copilot-open" hidden={open}
        className={cn(place, !open && "grid", "size-12 place-items-center rounded-full border-2 border-surface bg-accent text-accent-ink shadow-panel transition-transform hover:scale-105 cursor-pointer")}>
        <AudioLines size={20} aria-hidden />
      </button>
      {open && (
        <section role="dialog" aria-label={t.title} data-testid="copilot" onKeyDown={(e) => { if (e.key === "Escape") close(); }}
          className={cn(place, "flex max-h-[min(70vh,34rem)] w-[min(24rem,calc(100vw-1.5rem))] flex-col rounded-2xl border border-line bg-surface shadow-panel")}>
          <header className="flex items-center gap-1 border-b border-line py-1 ps-4 pe-1">
            <h2 className="flex-1 font-display text-sm font-semibold">{t.title}</h2>
            {speaking && <button type="button" onClick={hush} aria-label={t.stop} title={t.stop} data-testid="copilot-hush" className={cn(icon, "text-accent")}><Square size={15} aria-hidden /></button>}
            <button type="button" aria-pressed={!mute} aria-label={mute ? t.voiceOff : t.voiceOn} title={mute ? t.voiceOff : t.voiceOn} data-testid="copilot-mute" className={icon}
              onClick={() => { const m = !mute; setMute(m); if (m) hush(); try { localStorage.setItem(MUTE, m ? "1" : "0"); } catch { /* stockage refusé */ } }}>
              {mute ? <VolumeX size={17} aria-hidden /> : <Volume2 size={17} aria-hidden />}
            </button>
            <button type="button" onClick={close} aria-label={t.close} title={t.close} data-testid="copilot-close" className={icon}><X size={17} aria-hidden /></button>
          </header>
          <form className="flex items-start gap-2 p-3" onClickCapture={() => { if (!mute) unlockSpeech(); }} onSubmit={(e) => { e.preventDefault(); void submit(q); }}>
            <label htmlFor="copilot-q" className="sr-only">{t.label}</label>
            <input ref={input} id="copilot-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder} autoComplete="off" enterKeyHint="send" data-testid="copilot-input"
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm" />
            <VoiceInput locale={locale} onText={(s, final) => { setQ(s); if (final) void submit(s); }} />
            <button type="submit" aria-label={t.send} disabled={!q.trim()} className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink disabled:opacity-40 cursor-pointer"><Send size={16} aria-hidden className="rtl:-scale-x-100" /></button>
          </form>
          <div className="min-h-0 overflow-y-auto px-4 pb-3" tabIndex={0} role="group" aria-label={t.title}>
            {asked && <p className="mb-1 text-xs text-ink-2" dir="auto">« {asked} »</p>}
            <div aria-live="polite" data-testid="copilot-reply" data-ok={reply ? reply.ok : undefined}>
              {busy && <p className="text-sm text-ink-2">{t.loading}</p>}
              {reply && (
                <>
                  <p className="whitespace-pre-line text-sm" data-testid="copilot-text">{reply.text}</p>
                  {reply.list && reply.list.length > 0 && <ul className="mt-2 list-disc space-y-0.5 ps-5 text-sm">{reply.list.slice(0, 8).map((x) => <li key={x}>{x}</li>)}</ul>}
                  {reply.sources.length > 0 && <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-ink-2" data-testid="copilot-sources"><span>{t.source}{colon(locale)}</span>{reply.sources.slice(0, 4).map((s) => <a key={s.url + s.label} href={s.url} target="_blank" rel="noopener" className="text-accent hover:underline">{s.label}</a>)}</p>}
                  {reply.href && <Link href={reply.href} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">{t.details}<ArrowUpRight size={14} aria-hidden className="rtl:-scale-x-100" /></Link>}
                </>
              )}
            </div>
            {!asked && (
              <>
                {!mic && <p className="mb-2 text-xs text-ink-2">{t.noMic}</p>}
                <p className="text-xs font-medium text-ink-2">{t.tryIt}</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">{t.groups.map((g) => g.e[0]!).slice(0, 5).map((e) => (
                  <li key={e}><button type="button" onClick={() => { if (!mute) unlockSpeech(); void submit(e); }} data-testid="copilot-example" className="rounded-full border border-line px-3 py-1.5 text-xs hover:border-accent cursor-pointer">{e}</button></li>
                ))}</ul>
              </>
            )}
            <p className="mt-3 text-[11px] leading-snug text-ink-2">{t.privacy}</p>
          </div>
        </section>
      )}
    </>
  );
}

/** Bouton de la page du copilote (et exemples cliquables). */
export function CopilotLauncher({ label, text }: { label: string; text?: string }) {
  return (
    <button type="button" data-testid={text ? "copilot-prefill" : "copilot-launch"} onClick={() => { unlockSpeech(); window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: text })); }}
      className={text ? "rounded-xl border border-line bg-surface px-3 py-2 text-start text-sm hover:border-accent cursor-pointer" : "inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 font-medium text-accent-ink hover:opacity-90 cursor-pointer"}>
      {!text && <AudioLines size={17} aria-hidden />}{text ? `« ${label} »` : label}
    </button>
  );
}
