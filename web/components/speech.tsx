"use client";

// Recherche vocale et lecture audio : uniquement les API du navigateur (Web Speech), aucun service payant.
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Pause, Play, Square, Volume2 } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLot3Dict } from "@/lib/i18n-lot3";
import { cn } from "@/lib/utils";

interface RecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecognitionCtor = new () => RecognitionLike;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SPEECH_LANG: Record<SiteLocale, string> = { fr: "fr-FR", ar: "ar-TN", en: "en-GB" };

/** Bouton micro : dicte dans un champ. `onText(texte, final)` ; rien n'est affiché si le navigateur ne sait pas dicter. */
export function VoiceInput({ locale, onText, className, listen = 0, onSilence }: {
  locale: SiteLocale; className?: string;
  /** `heard` : les autres phrases que le navigateur croit avoir entendues, la plus probable en tête */
  onText: (text: string, final: boolean, heard?: string[]) => void;
  /** changer ce nombre (non nul) ouvre le micro sans clic : conversation mains libres */
  listen?: number;
  /** le micro s'est fermé sans rien entendre */
  onSilence?: () => void;
}) {
  const v = getLot3Dict(locale).voice;
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const rec = useRef<RecognitionLike | null>(null);
  const cb = useRef(onText);
  cb.current = onText;
  const quiet = useRef(onSilence);
  quiet.current = onSilence;

  useEffect(() => { setSupported(!!recognitionCtor()); return () => rec.current?.abort(); }, []);

  const toggle = () => {
    if (on) { rec.current?.stop(); return; }
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = SPEECH_LANG[locale];
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 5;
    let heardOnce = false;
    r.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i]![0]!.transcript;
        if (e.results[i]!.isFinal) final = true;
      }
      const only = e.results.length === 1 ? e.results[0]! : null;
      if (final) heardOnce = true;
      cb.current(text.trim(), final, final && only ? Array.from({ length: only.length }, (_, i) => only[i]!.transcript.trim()).filter(Boolean) : undefined);
    };
    r.onerror = (e) => {
      setMsg(e.error === "not-allowed" || e.error === "service-not-allowed" ? v.denied : e.error === "no-speech" || e.error === "aborted" ? null : t(v.failed, { e: e.error }));
    };
    r.onend = () => { setOn(false); if (!heardOnce) quiet.current?.(); };
    rec.current = r;
    setMsg(null);
    setOn(true);
    try { r.start(); } catch { setOn(false); }
  };

  const start = useRef(toggle);
  start.current = toggle;
  useEffect(() => { if (listen && !on) start.current(); /* seul un nouveau numéro ouvre le micro */ }, [listen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!supported) return null;
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? v.stop : v.dictate} title={v.privacy} data-testid="voice-input"
        className={cn("grid size-11 shrink-0 place-items-center rounded-xl border cursor-pointer transition-colors",
          on ? "animate-pulse border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink-2 hover:border-accent hover:text-ink", className)}>
        {on ? <MicOff size={17} aria-hidden /> : <Mic size={17} aria-hidden />}
      </button>
      {(on || msg) && (
        <span role="status" className="absolute top-full z-20 mt-1 w-64 rounded-lg border border-line bg-surface p-2 text-xs text-ink-2 shadow-panel end-0">
          {on ? v.listening : msg}
        </span>
      )}
    </span>
  );
}

/** Découpe un texte en phrases de 220 caractères au plus (certains navigateurs coupent les longues lectures). */
export function speechChunks(text: string, max = 220): string[] {
  const out: string[] = [];
  for (const s of text.replace(/\s+/g, " ").split(/(?<=[.!?؟;:])\s+/)) {
    let rest = s.trim();
    while (rest.length > max) {
      const cut = rest.lastIndexOf(" ", max);
      const k = cut > max / 2 ? cut : max;
      out.push(rest.slice(0, k).trim());
      rest = rest.slice(k).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

/** Lecture en cours sur le site : une seule à la fois. La changer rend caduques les phrases encore en file. */
let current = 0;
/** Arrête la voix. Le numéro change AVANT `cancel()` : cette coupure déclenche la fin de la phrase en cours, qui
 *  lançait sinon la phrase suivante, même après un changement de page. `resume()` lève une pause restée active. */
function silence(): number {
  const id = ++current;
  if (typeof window !== "undefined" && "speechSynthesis" in window) { window.speechSynthesis.cancel(); window.speechSynthesis.resume(); }
  return id;
}

/** Arrête toute lecture en cours (changement de partie dans une page). */
export const stopSpeech = () => { silence(); };

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

/** Dit des phrases (copilote). Rend la fonction qui les arrête, sans effet si une autre lecture a pris la suite. */
export function speak(parts: string[], locale: SiteLocale, onEnd?: () => void): () => void {
  if (!canSpeak()) { onEnd?.(); return () => {}; }
  const id = silence();
  const synth = window.speechSynthesis;
  // la voix la plus naturelle de l'appareil dans cette langue
  const voice = synth.getVoices().filter((x) => x.lang.toLowerCase().startsWith(locale))
    .sort((a, b) => Number(/natural|premium|enhanced|neural|google/i.test(b.name)) - Number(/natural|premium|enhanced|neural|google/i.test(a.name)))[0] ?? null;
  const queue = parts.flatMap((p) => speechChunks(p));
  let k = 0;
  const next = () => {
    if (id !== current || k >= queue.length) { onEnd?.(); return; }
    const u = new SpeechSynthesisUtterance(queue[k++]!);
    u.lang = SPEECH_LANG[locale];
    if (voice) u.voice = voice;
    u.onend = next;
    u.onerror = next;
    synth.speak(u);
  };
  next();
  return () => { if (id === current) silence(); };
}
/** Safari n'autorise la voix qu'après un geste : une phrase vide, dite au clic, l'autorise pour la réponse. */
export function unlockSpeech() {
  if (canSpeak() && !window.speechSynthesis.speaking) window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}

/** Lecture à voix haute par la synthèse vocale de l'appareil. `getParts()` rend les passages à lire, dans l'ordre ;
 *  `onPart(i)` signale le passage en cours (pour le faire défiler). */
export function ReadAloud({ locale, lang, getParts, onPart, className }: {
  locale: SiteLocale; lang: SiteLocale; getParts: () => string[]; onPart?: (i: number | null) => void; className?: string;
}) {
  const l = getLot3Dict(locale).listen;
  const langs = getLot3Dict(locale).mt.langs;
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [noVoice, setNoVoice] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    // quitter la rubrique (ou le site) arrête la lecture lancée ici, sans toucher à celle d'un autre bouton
    const quit = () => { if (run.current && run.current === current) silence(); run.current = 0; };
    const leave = () => { quit(); setState("idle"); };
    window.addEventListener("pagehide", leave);
    return () => { window.removeEventListener("pagehide", leave); quit(); };
  }, []);

  const stop = useCallback(() => {
    silence();
    run.current = 0;
    setState("idle");
    onPart?.(null);
  }, [onPart]);

  useEffect(() => { if (state !== "idle") stop(); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => {
    const synth = window.speechSynthesis;
    if (state === "paused") { synth.resume(); setState("playing"); return; }
    if (state === "playing") { synth.pause(); setState("paused"); return; }
    const id = silence();
    run.current = id;
    const voices = synth.getVoices();
    const voice = voices.find((x) => x.lang.toLowerCase().startsWith(lang)) ?? null;
    setNoVoice(voices.length > 0 && !voice);
    const queue = getParts().flatMap((p, i) => speechChunks(p).map((c) => ({ c, i })));
    if (!queue.length) return;
    let k = 0;
    const next = () => {
      // une autre lecture a commencé, ou celle-ci a été arrêtée
      if (id !== current) { if (run.current === id) { run.current = 0; setState("idle"); onPart?.(null); } return; }
      if (k >= queue.length) { setState("idle"); onPart?.(null); return; }
      const { c, i } = queue[k++]!;
      const u = new SpeechSynthesisUtterance(c);
      u.lang = SPEECH_LANG[lang];
      if (voice) u.voice = voice;
      u.onstart = () => { if (id === current) onPart?.(i); };
      u.onend = next;
      u.onerror = () => { next(); };
      synth.speak(u);
    };
    setState("playing");
    next();
  };

  if (!supported) return null;
  return (
    <span className={cn("inline-flex items-center gap-1", className)} data-testid="read-aloud">
      <button type="button" onClick={play} title={l.note} data-testid="read-aloud-play" data-state={state}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-sm hover:border-accent cursor-pointer">
        {state === "playing" ? <Pause size={15} aria-hidden /> : state === "paused" ? <Play size={15} aria-hidden /> : <Volume2 size={15} aria-hidden />}
        {state === "playing" ? l.pause : state === "paused" ? l.resume : l.play}
      </button>
      {state !== "idle" && (
        <button type="button" onClick={stop} aria-label={l.stop} data-testid="read-aloud-stop"
          className="grid size-9 place-items-center rounded-lg border border-line hover:border-accent cursor-pointer"><Square size={14} aria-hidden /></button>
      )}
      {noVoice && state !== "idle" && <span role="status" className="text-xs text-ink-2">{t(l.noVoice, { lang: langs[lang] })}</span>}
    </span>
  );
}
