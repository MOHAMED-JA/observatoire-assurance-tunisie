"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2, Presentation } from "lucide-react";
import { Button } from "./ui/button";
import type { Locale } from "@/lib/format";
import { getSelectionDict } from "@/lib/i18n-selection";
import type { CompanySummary, ExportContext, ExportOptions } from "@/lib/selection-export";

/**
 * Export PowerPoint / Excel des sociétés épinglées. Les bibliothèques (≈ 400 Ko) ne sont téléchargées
 * qu'au clic ; le fichier est fabriqué sur l'appareil, rien n'est envoyé.
 */
export function SelectionExport({ locale, companies, context }: { locale: Locale; companies: CompanySummary[]; context: ExportContext }) {
  const t = getSelectionDict(locale);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [opts, setOpts] = useState<ExportOptions>({ summary: true, primes: true, ratios: true, perCompany: true });
  const [busy, setBusy] = useState<"pptx" | "xlsx" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const chosen = companies.filter((c) => !off.has(c.id));

  const run = async (kind: "pptx" | "xlsx") => {
    if (!chosen.length) { setNote(t.pickOne); return; }
    setBusy(kind); setNote(t.working);
    try {
      const mod = await import("@/lib/selection-export");
      const blob = kind === "pptx" ? await mod.buildPptx(chosen, context, locale, opts) : await mod.buildXlsx(chosen, context, locale, opts);
      const name = mod.fileName(kind, locale);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setNote(t.done.replace("{f}", name));
    } catch (e) {
      console.error(e);
      setNote(t.failed);
    } finally { setBusy(null); }
  };

  const box = "size-4 shrink-0 accent-[var(--accent)]";
  const option = (k: keyof ExportOptions, label: string) => (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className={`${box} mt-0.5`} checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} data-testid={`sel-opt-${k}`} />
      <span>{label}</span>
    </label>
  );

  return (
    <section className="rounded-2xl border border-line bg-surface p-4" data-testid="selection-export">
      <h2 className="font-display text-lg font-semibold">{t.title}</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-ink-2">{t.intro}</p>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between gap-2 text-sm font-semibold">
            <span>{t.companies} ({chosen.length}/{companies.length})</span>
            <span className="flex gap-3 text-xs font-normal">
              <button type="button" className="text-accent hover:underline cursor-pointer" onClick={() => setOff(new Set())}>{t.all}</button>
              <button type="button" className="text-accent hover:underline cursor-pointer" onClick={() => setOff(new Set(companies.map((c) => c.id)))}>{t.none}</button>
            </span>
          </legend>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {companies.map((c) => (
              <li key={c.id}>
                <label className="flex min-w-0 items-center gap-2 text-sm">
                  <input type="checkbox" className={box} checked={!off.has(c.id)} data-testid="sel-company"
                    onChange={(e) => { const n = new Set(off); if (e.target.checked) n.delete(c.id); else n.add(c.id); setOff(n); }} />
                  <span className="truncate">{c.nom}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <fieldset className="space-y-1.5">
          <legend className="mb-2 text-sm font-semibold">{t.content}</legend>
          {option("summary", t.cSummary)}
          {option("primes", t.cPrimes)}
          {option("ratios", t.cRatios)}
          {option("perCompany", t.cPerCompany)}
        </fieldset>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => run("pptx")} disabled={busy !== null} data-testid="sel-pptx">
          {busy === "pptx" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Presentation size={16} aria-hidden />}{t.pptx}
        </Button>
        <Button variant="outline" onClick={() => run("xlsx")} disabled={busy !== null} data-testid="sel-xlsx">
          {busy === "xlsx" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileSpreadsheet size={16} aria-hidden />}{t.xlsx}
        </Button>
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-ink-2" data-testid="sel-status">{note}</p>
      </div>
    </section>
  );
}
