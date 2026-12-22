"use client";

import { FileSpreadsheet, Loader2, Presentation } from "lucide-react";
import { useState } from "react";
import { Segmented } from "./ui/select";
import { peerSet, type Benchmark, type Entite, type Mode } from "@/lib/benchmark";
import type { SiteLocale } from "@/lib/format";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { fill } from "@/lib/i18n-plus";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Export PowerPoint / Excel du benchmark. Les bibliothèques ne sont téléchargées qu'au clic ; rien n'est envoyé. */
export function BenchmarkExport({ locale, b, e, year, mode, members }: {
  locale: SiteLocale; b: Benchmark; e: Entite; year: number; mode: Mode; members: Entite[];
}) {
  const t = getBenchDict(locale);
  const [theme, setTheme] = useState<"sombre" | "clair">("sombre");
  const [lang, setLang] = useState<SiteLocale>(locale);
  const [busy, setBusy] = useState<"pptx" | "xlsx" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ids = members.map((m) => m.id);

  const run = async (kind: "pptx" | "xlsx") => {
    setBusy(kind); setNote(t.exporting);
    try {
      const mod = await import("@/lib/benchmark-export");
      const input = {
        b, focus: e, year, mode, members, peerOf: (y: number) => peerSet(b, e, mode, y, ids), locale: lang, theme,
        site: `${window.location.origin}${BASE}/${lang}/benchmark/`,
      };
      const blob = kind === "pptx"
        ? await mod.buildBenchPptx({ ...input, logoUrl: e.logo ? `${BASE}/${e.logo}` : null })
        : await mod.buildBenchXlsx(input);
      const name = mod.fileName(kind, e, year, lang, theme);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setNote(fill(t.exportDone, { f: name }));
    } catch (err) {
      console.error(err);
      setNote(t.exportFailed);
    } finally { setBusy(null); }
  };

  const btn = "inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-60 cursor-pointer";
  return (
    <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-panel no-print" data-testid="bm-export">
      <h3 className="font-display text-lg font-semibold">{t.exportTitle}</h3>
      <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{t.exportIntro}</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Segmented label={t.exportTheme} value={theme} onChange={setTheme} options={[{ value: "sombre", label: t.exportDark }, { value: "clair", label: t.exportLight }]} />
        <Segmented label={t.exportLang} value={lang} onChange={setLang} options={[{ value: "fr", label: "Français", lang: "fr" }, { value: "ar", label: "العربية", lang: "ar" }, { value: "en", label: "English" }]} />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy !== null} onClick={() => run("pptx")} data-testid="bm-export-pptx"
            className={cn(btn, "bg-[var(--brand)] text-[var(--brand-ink)] shadow-[0_6px_20px_-8px_var(--brand)]")}>
            {busy === "pptx" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Presentation size={16} aria-hidden />}{t.exportPptx}
          </button>
          <button type="button" disabled={busy !== null} onClick={() => run("xlsx")} data-testid="bm-export-xlsx"
            className={cn(btn, "border border-[var(--brand)] text-ink hover:bg-[var(--brand-soft)]")}>
            {busy === "xlsx" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileSpreadsheet size={16} aria-hidden />}{t.exportXlsx}
          </button>
        </div>
      </div>
      <p className="mt-3 min-h-5 text-sm text-ink-2" role="status" aria-live="polite" data-testid="bm-export-note">{note}</p>
    </section>
  );
}
