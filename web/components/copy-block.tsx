"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Bloc de texte à copier (citation, description) : le texte reste sélectionnable, le bouton le copie. `lang` : langue du
 *  texte quand elle peut différer de celle de la page (règle aussi le sens de lecture). */
export function CopyBlock({ label, text, copy, copied, mono = false, ltr = false, lang, testId }: {
  label: string; text: string; copy: string; copied: string; mono?: boolean; ltr?: boolean; lang?: "fr" | "ar" | "en"; testId?: string;
}) {
  const [done, setDone] = useState(false);
  const onCopy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2500); } catch { /* refus */ }
  };
  return (
    <div data-testid={testId} className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink-2">{label}</p>
        <button type="button" onClick={onCopy} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs text-ink hover:border-accent cursor-pointer">
          {done ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
          <span aria-live="polite">{done ? copied : copy}</span><span className="sr-only"> ({label})</span>
        </button>
      </div>
      <pre tabIndex={0} lang={lang} dir={lang ? (lang === "ar" ? "rtl" : "ltr") : ltr ? "ltr" : undefined}
        className={`mt-1 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-3 text-sm ${mono ? "font-mono text-xs" : "font-sans"}`}>{text}</pre>
    </div>
  );
}
