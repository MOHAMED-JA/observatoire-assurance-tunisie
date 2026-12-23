"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "./ui/button";
import { Select } from "./ui/select";
import type { SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getPhotoDict } from "@/lib/i18n-photo";
import { docLang, readPhoto, type DocLang } from "@/lib/photo-read";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
type State = { s: "idle" } | { s: "reading"; p: number } | { s: "done"; doubts: string[] } | { s: "empty" } | { s: "failed" };

/** Photo d'un article ou d'un tableau : le texte lu est proposé dans la zone de saisie, jamais vérifié sans relecture. */
export default function PhotoReader({ locale, check, onText }: { locale: SiteLocale; check: string; onText: (s: string) => void }) {
  const t = getPhotoDict(locale);
  const [lang, setLang] = useState<DocLang>(docLang(locale));
  const [src, setSrc] = useState<string | null>(null);
  const [state, setState] = useState<State>({ s: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  useEffect(() => () => { turn.current = -1; }, []);
  const read = async (f: File) => {
    const mine = ++turn.current;
    setSrc(URL.createObjectURL(f)); setState({ s: "reading", p: 0 });
    try {
      const r = await readPhoto(f, lang, BASE, (p) => { if (turn.current === mine) setState({ s: "reading", p }); });
      if (turn.current !== mine) return;
      if (!r.text) { setState({ s: "empty" }); return; }
      onText(r.text); setState({ s: "done", doubts: r.doubts });
    } catch { if (turn.current === mine) setState({ s: "failed" }); }
  };
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3 sm:p-4" data-testid="photo-reader">
      <div className="flex flex-wrap items-end gap-3">
        <Select id="photo-lang" label={t.lang} value={lang} onChange={(e) => setLang(e.target.value as DocLang)} className="w-44">
          {(["fr", "ar", "en"] as const).map((l) => <option key={l} value={l}>{t.langs[l]}</option>)}
        </Select>
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={t.choose} data-testid="photo-file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void read(f); }} />
        <Button className="h-10" disabled={state.s === "reading"} onClick={() => input.current?.click()} data-testid="photo-choose"><Camera size={16} aria-hidden />{t.choose}</Button>
      </div>
      <p className="mt-2 max-w-[75ch] text-xs text-ink-2">{t.hint}</p>
      {src && (
        <div className="relative mt-3">
          {/* image locale de l'appareil : pas d'optimisation possible */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={t.alt} className="max-h-96 w-full rounded-lg bg-surface object-contain" />
          <Button variant="outline" size="icon" className="absolute end-2 top-2" aria-label={t.remove} onClick={() => { turn.current++; setSrc(null); setState({ s: "idle" }); }}><X size={16} aria-hidden /></Button>
        </div>
      )}
      <div role="status" className="mt-2 text-sm" data-testid="photo-status" data-state={state.s}>
        {state.s === "reading" && <>{fill(t.reading, { p: Math.round(state.p * 100) })}<span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${state.p * 100}%` }} /></span></>}
        {state.s === "done" && <><span className="font-medium">{fill(t.done, { b: check })}</span>{state.doubts.length > 0 && <span className="mt-1 block text-critical-ink">{fill(t.doubts, { l: state.doubts.join(" · ") })}</span>}</>}
        {state.s === "empty" && t.empty}{state.s === "failed" && t.failed}
      </div>
    </div>
  );
}
