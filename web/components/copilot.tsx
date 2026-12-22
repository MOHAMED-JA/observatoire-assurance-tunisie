"use client";

import { ArrowUpRight, AudioLines, Headphones, Send, Sparkles, Square, Trash2, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { VoiceInput, speak, unlockSpeech } from "./speech";
import type { Kb } from "@/lib/assistant-kb";
import type { Classifier } from "@/lib/copilot-ai";
import type { Embed } from "@/lib/embedder";
import { colon, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { SEMANTIC_MODEL_MB } from "@/lib/semantic";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const MUTE = "oat-copilote-muet";
const AI = "oat-copilote-ia";
export const OPEN_EVENT = "oat:copilote";

export interface Reply { ok: boolean; text: string; list?: string[]; sources: { url: string; label: string }[]; href?: string; say?: string[]; /** langue de la réponse, si ce n'est pas celle de la page */ lang?: SiteLocale; suggest?: string[]; /** aucune règle ne comprend la question */ unsure?: boolean; /** question comprise par le modèle de sens */ read?: string; /** question affichée → question posée au moteur */ ask?: Record<string, string> }
export interface CopilotProps { locale: SiteLocale; bench: number[]; benchYears: number[]; branchIds: number[] }

/** Un échange : la demande et la réponse (absente pendant le calcul). */
interface Turn { id: number; q: string; r?: Reply }
const KEPT = 20;

/** Copilote présent sur toutes les pages. Il vit dans le gabarit : le panneau et la voix survivent au changement de page
 *  qu'il a lui-même demandé ; si le visiteur change de page de son côté, la voix s'arrête. */
export function Copilot({ locale, ...scope }: CopilotProps) {
  const t = getCopilotDict(locale);
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mute, setMute] = useState(false);
  const [mic, setMic] = useState(true);
  const [hands, setHands] = useState(false);
  const [listen, setListen] = useState(0);
  const handsRef = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const expected = useRef<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const run = useRef(0);
  const ctx = useRef<unknown>(undefined);

  /** Compréhension avancée : option du visiteur, rien n'est téléchargé avant son clic. */
  const [ai, setAi] = useState<"off" | "loading" | "ready" | "error">("off");
  const [pct, setPct] = useState(0);
  const brain = useRef<{ embed: Embed; classifier: Classifier } | null>(null);
  const aiRun = useRef(0);
  const remember = (v: boolean) => { try { if (v) localStorage.setItem(AI, "1"); else localStorage.removeItem(AI); } catch { /* stockage refusé */ } };
  const aiOff = () => { aiRun.current++; brain.current = null; setAi("off"); remember(false); };
  const aiOn = async (replay?: string) => {
    const id = ++aiRun.current;
    setAi("loading"); setPct(0);
    try {
      const [{ loadEmbedder }, { prepareModel }] = await Promise.all([import("@/lib/embedder"), import("@/lib/copilot-ai")]);
      const [embed, classifier] = await Promise.all([
        loadEmbedder((p) => { if (id === aiRun.current) setPct(p); }),
        fetch(`${BASE}/semantique/copilote.json`).then((r) => { if (!r.ok) throw new Error(`copilote.json : ${r.status}`); return r.json(); }).then(prepareModel),
      ]);
      if (id !== aiRun.current) return;
      brain.current = { embed, classifier };
      setAi("ready"); remember(true);
      if (replay) { setTurns((l) => (l.at(-1)?.q === replay ? l.slice(0, -1) : l)); void submit(replay); }   // la question restée sans réponse
    } catch (e) {
      if (id !== aiRun.current) return;
      console.error(e);
      setAi("error");
    }
  };

  const hush = () => { stopRef.current(); stopRef.current = () => {}; setSpeaking(false); };
  const free = (v: boolean) => { handsRef.current = v; setHands(v); };
  const close = () => { run.current++; hush(); setBusy(false); free(false); setOpen(false); };
  /** Mains libres : le micro se rouvre une fois la réponse dite (jamais pendant, il s'entendrait parler). */
  const again = () => { if (handsRef.current) setListen((n) => n + 1); };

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
    if (open && !wasOpen.current && ai === "off") { try { if (localStorage.getItem(AI) === "1") void aiOn(); } catch { /* stockage refusé */ } }
    if (open) input.current?.focus({ preventScroll: true });
    else if (wasOpen.current) button.current?.focus({ preventScroll: true });   // le bouton vient de réapparaître
    wasOpen.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (expected.current !== null && expected.current === path.replace(/\/$/, "")) return;
    expected.current = null;
    hush();
  }, [path]);

  // la dernière demande vient en haut de la zone visible, sa réponse dessous
  useEffect(() => {
    const box = log.current, last = box?.querySelector<HTMLElement>("[data-last]");
    if (box && last) box.scrollTop = last.offsetTop - box.offsetTop;
  }, [turns, open]);

  /** `ask` : question type en français, choisie parmi les propositions du modèle de sens. */
  const submit = async (raw: string, heard?: string[], ask?: string) => {
    let text = raw.trim();
    if (!text) return;
    const id = ++run.current;
    hush();
    setQ(""); setBusy(true);
    const put = (t: Turn) => setTurns((l) => [...l.filter((x) => x.r && x.id !== t.id), t].slice(-KEPT));
    put({ id, q: text });
    let r: Reply;
    try {
      const engine = await import("@/lib/copilot-engine");
      const kb = (await engine.json("assistant.json", BASE)) as Kb;
      if (heard && heard.length > 1) text = engine.pickHeard(heard, kb, locale);
      const go = (s: string, lang?: SiteLocale) => engine.run(s, { kb, locale, base: BASE, prev: ctx.current as never, lang, ...scope });
      let out = await go(ask ?? text, ask ? locale : undefined);
      if (out.reply.unsure && brain.current && id === run.current) {
        const { understand } = await import("@/lib/copilot-ai");
        const g = await understand(text, { kb, locale, prev: ctx.current as never, ...brain.current }).catch(() => null);
        if (g?.kind === "sure") {
          const o = await go(g.question.ask, locale), read = fill(t.ai.read, { q: g.question.show });
          if (!o.reply.unsure) out = { ...o, reply: { ...o.reply, read, say: [read, ...(o.reply.say ?? [o.reply.text])] } };
        } else if (g?.kind === "maybe") {
          out = { ...out, reply: { ...out.reply, unsure: false, text: t.ai.maybe, say: [t.ai.maybe, ...g.questions.map((x) => x.show)], lang: locale, suggest: g.questions.map((x) => x.show), ask: Object.fromEntries(g.questions.map((x) => [x.show, x.ask])) } };
        }
      }
      if (id !== run.current) return;
      if (out.stop) { setBusy(false); free(false); put({ id, q: text, r: { ok: true, text: t.stopped, sources: [] } }); return; }
      ctx.current = out.ctx;
      r = out.reply;
      if (out.back) { expected.current = null; router.back(); }
      else if (out.go) { expected.current = out.go.split("?")[0]!.replace(/\/$/, ""); router.push(out.go); }
    } catch {
      if (id !== run.current) return;
      r = { ok: false, text: t.failed, sources: [] };
    }
    setBusy(false);
    put({ id, q: text, r });
    if (mute) { again(); return; }
    setSpeaking(true);
    stopRef.current = speak(r.say ?? [r.text], r.lang ?? locale, () => { if (id === run.current) { setSpeaking(false); again(); } });
  };

  const pick = (e: string, ask?: string) => { if (!mute) unlockSpeech(); void submit(e, undefined, ask); };
  const chip = "rounded-full border border-line px-3 py-1.5 text-start text-xs hover:border-accent cursor-pointer";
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
          className={cn(place, "flex max-h-[min(74vh,38rem)] w-[min(26rem,calc(100vw-1.5rem))] flex-col rounded-2xl border border-line bg-surface shadow-panel")}>
          <header className="flex items-center gap-1 border-b border-line py-1 ps-4 pe-1">
            <h2 className="flex-1 font-display text-sm font-semibold">{t.title}</h2>
            {speaking && <button type="button" onClick={hush} aria-label={t.stop} title={t.stop} data-testid="copilot-hush" className={cn(icon, "text-accent")}><Square size={15} aria-hidden /></button>}
            {turns.length > 0 && <button type="button" onClick={() => { run.current++; hush(); setBusy(false); setTurns([]); ctx.current = undefined; input.current?.focus(); }} aria-label={t.clear} title={t.clear} data-testid="copilot-clear" className={icon}><Trash2 size={15} aria-hidden /></button>}
            {mic && (
              <button type="button" aria-pressed={hands} aria-label={t.hands} title={hands ? t.handsOn : t.hands} data-testid="copilot-hands" className={cn(icon, hands && "bg-accent text-accent-ink hover:bg-accent hover:text-accent-ink")}
                onClick={() => { const v = !hands; free(v); if (v) { if (!mute) unlockSpeech(); hush(); setListen((n) => n + 1); } }}><Headphones size={17} aria-hidden /></button>
            )}
            <button type="button" aria-pressed={!mute} aria-label={mute ? t.voiceOff : t.voiceOn} title={mute ? t.voiceOff : t.voiceOn} data-testid="copilot-mute" className={icon}
              onClick={() => { const m = !mute; setMute(m); if (m) hush(); try { localStorage.setItem(MUTE, m ? "1" : "0"); } catch { /* stockage refusé */ } }}>
              {mute ? <VolumeX size={17} aria-hidden /> : <Volume2 size={17} aria-hidden />}
            </button>
            <button type="button" onClick={close} aria-label={t.close} title={t.close} data-testid="copilot-close" className={icon}><X size={17} aria-hidden /></button>
          </header>
          <div ref={log} className="min-h-0 flex-1 overflow-y-auto px-4 py-3" tabIndex={0} role="group" aria-label={t.title}>
            {turns.length === 0 && (
              <>
                {!mic && <p className="mb-2 text-xs text-ink-2">{t.noMic}</p>}
                <p className="text-xs font-medium text-ink-2">{t.tryIt}</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">{t.groups.slice(0, -1).map((g) => g.e[0]!).reverse().map((e) => (
                  <li key={e}><button type="button" onClick={() => pick(e)} data-testid="copilot-example" className={chip}>{e}</button></li>
                ))}</ul>
              </>
            )}
            <ol className="space-y-4" aria-live="polite">
              {turns.map((x, i) => {
                const last = i === turns.length - 1, r = x.r;
                return (
                  <li key={x.id} data-last={last ? "" : undefined}>
                    <p className="ms-auto w-fit max-w-[85%] rounded-2xl bg-surface-2 px-3 py-1.5 text-sm" dir="auto"><span className="sr-only">{t.you}{colon(locale)} </span>{x.q}</p>
                    <div className="mt-2" lang={r?.lang} dir={r?.lang ? (r.lang === "ar" ? "rtl" : "ltr") : undefined} data-testid={last ? "copilot-reply" : undefined} data-ok={r ? r.ok : undefined}>
                      {!r && busy && <p className="text-sm text-ink-2">{t.loading}</p>}
                      {r && (
                        <>
                          {r.read && <p className="mb-1 flex items-start gap-1.5 text-xs text-ink-2" data-testid={last ? "copilot-read" : undefined}><Sparkles size={13} aria-hidden className="mt-0.5 shrink-0 text-accent" />{r.read}</p>}
                          <p className="whitespace-pre-line text-sm leading-relaxed" data-testid={last ? "copilot-text" : undefined}>{r.text}</p>
                          {r.list && r.list.length > 0 && <ul className="mt-2 list-disc space-y-0.5 ps-5 text-sm">{r.list.slice(0, 8).map((y) => <li key={y}>{y}</li>)}</ul>}
                          {r.sources.length > 0 && <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-ink-2" data-testid={last ? "copilot-sources" : undefined}><span>{t.source}{colon(locale)}</span>{r.sources.slice(0, 4).map((s) => <a key={s.url + s.label} href={s.url} target="_blank" rel="noopener" className="text-accent hover:underline">{s.label}</a>)}</p>}
                          {r.href && <Link href={r.href} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">{t.details}<ArrowUpRight size={14} aria-hidden className="rtl:-scale-x-100" /></Link>}
                          {last && r.suggest && r.suggest.length > 0 && <ul aria-label={t.also} className="mt-3 flex flex-wrap gap-1.5">{r.suggest.map((y) => <li key={y}><button type="button" onClick={() => pick(y, r.ask?.[y])} data-testid="copilot-suggest" className={chip}>{y}</button></li>)}</ul>}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            {(turns.length === 0 || ai === "loading" || ai === "error" || (ai === "off" && turns.at(-1)?.r?.unsure)) && (
              <div className="mt-4 rounded-xl bg-surface-2 p-3 text-xs" data-testid="copilot-ai" data-state={ai}>
                <p className="flex items-center gap-1.5 font-medium"><Sparkles size={14} aria-hidden className="text-accent" />{t.ai.name}</p>
                <p className="mt-1 text-ink-2" role="status">{ai === "loading" ? fill(t.ai.loading, { p: pct }) : ai === "ready" ? t.ai.ready : ai === "error" ? t.ai.error : `${turns.length ? `${t.ai.hint} ` : ""}${fill(t.ai.offer, { mb: SEMANTIC_MODEL_MB })}`}</p>
                {ai === "loading" && <progress max={100} value={pct} aria-label={t.ai.name} className="mt-2 h-1.5 w-full accent-accent" />}
                <button type="button" data-testid="copilot-ai-toggle" className={cn(chip, "mt-2 bg-surface font-medium")} onClick={() => { if (ai === "off" || ai === "error") void aiOn(turns.at(-1)?.r?.unsure ? turns.at(-1)!.q : undefined); else aiOff(); }}>
                  {ai === "off" ? fill(t.ai.on, { mb: SEMANTIC_MODEL_MB }) : ai === "error" ? t.ai.retry : t.ai.off}
                </button>
              </div>
            )}
            {turns.length === 0 && <p className="mt-3 text-[11px] leading-snug text-ink-2">{t.privacy}</p>}
          </div>
          <form className="flex items-start gap-2 border-t border-line p-3" onClickCapture={() => { if (!mute) unlockSpeech(); }} onSubmit={(e) => { e.preventDefault(); void submit(q); }}>
            <label htmlFor="copilot-q" className="sr-only">{t.label}</label>
            <input ref={input} id="copilot-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder} autoComplete="off" enterKeyHint="send" data-testid="copilot-input"
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-base sm:text-sm" />
            <VoiceInput locale={locale} listen={listen} onSilence={() => free(false)} onText={(s, final, heard) => { setQ(s); if (final) void submit(s, heard); }} />
            <button type="submit" aria-label={t.send} disabled={!q.trim()} className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink disabled:opacity-40 cursor-pointer"><Send size={16} aria-hidden className="rtl:-scale-x-100" /></button>
          </form>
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
