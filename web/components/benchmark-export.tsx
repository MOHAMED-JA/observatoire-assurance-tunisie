"use client";

import { FileSpreadsheet, FileText, Loader2, Presentation, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Segmented } from "./ui/select";
import { peerSet, type Benchmark, type Entite, type Mode } from "@/lib/benchmark";
import type { SiteLocale } from "@/lib/format";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { fill } from "@/lib/i18n-plus";
import { getRapportDict } from "@/lib/rapport-textes";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
type Sorte = "docx" | "pdf" | "pptx" | "xlsx";
const SORTES: { k: Sorte; icone: LucideIcon }[] = [{ k: "docx", icone: FileText }, { k: "pdf", icone: FileText }, { k: "pptx", icone: Presentation }, { k: "xlsx", icone: FileSpreadsheet }];

/** Export du rapport d'analyse : Word, PDF, PowerPoint et Excel, pour la compagnie choisie ou pour toutes. Les fichiers
 *  sont fabriqués sur l'appareil ; le PDF du dernier exercice est prêt d'avance, les autres s'impriment depuis leur page. */
export function BenchmarkExport({ locale, b, e, year, mode, members, formules }: {
  locale: SiteLocale; b: Benchmark; e: Entite; year: number; mode: Mode; members: Entite[]; formules: string;
}) {
  const t = getBenchDict(locale), r = getRapportDict(locale);
  const [theme, setTheme] = useState<"sombre" | "clair">("clair");
  const [lang, setLang] = useState<SiteLocale>(locale);
  const [portee, setPortee] = useState<"une" | "toutes">("une");
  const [busy, setBusy] = useState<Sorte | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ids = members.map((m) => m.id);

  const enregistrer = (url: string, nom: string) => {
    const a = Object.assign(document.createElement("a"), { href: url, download: nom });
    document.body.appendChild(a); a.click(); a.remove();
  };

  const run = async (kind: Sorte) => {
    setBusy(kind); setNote(t.exporting);
    try {
      const mod = await import("@/lib/benchmark-export");
      const tout = portee === "toutes", focus = tout ? mod.entiteMarche(lang) : e, m: Mode = tout ? "marche" : mode;
      const input = {
        b, focus, year, mode: m, members, peerOf: (y: number) => (tout ? [] : peerSet(b, e, mode, y, ids)), locale: lang, theme,
        site: `${window.location.origin}${BASE}/${lang}/benchmark/`,
      };
      const name = mod.fileName(kind, focus, year, lang, theme);
      if (kind === "pdf") {
        const pret = `${BASE}/analyses/rapport-${tout ? "marche" : e.id}-${lang}.pdf`;
        if (year === Math.max(...b.annees) && m === "marche" && !formules && (await fetch(pret, { method: "HEAD" }).catch(() => null))?.ok) enregistrer(pret, name);
        else {
          const q = new URLSearchParams({ ...(tout ? {} : { e: e.id, m }), y: String(year), ...(m === "pairs" ? { p: ids.join(",") } : {}), ...(formules ? { f: formules } : {}) });
          setNote(r.ui.pdfOuvert); setBusy(null);
          window.location.assign(`${BASE}/${lang}/benchmark/rapport/?${q}`);
          return;
        }
      } else {
        const d = mod.exportDict(lang);
        const logoUrl = focus.logo ? `${BASE}/${focus.logo}` : mod.LOGO_SITE;
        const motWord = async () => {
          const [{ construireWord }, { charteDe }, img] = await Promise.all([import("@/lib/rapport-word"), import("@/lib/rapport-charte"), mod.logoData(logoUrl, 1000)]);
          const logo = img && { ratio: img.ratio, px: img.px, octets: Uint8Array.from(atob(img.data.slice(img.data.indexOf(",") + 1)), (z) => z.charCodeAt(0)) };
          return construireWord(mod.rapportDe(input), { locale: lang, charte: charteDe(focus), logo, nomSite: d.site, sommaire: d.summary, propos: r.couv.titre });
        };
        const blob = kind === "pptx" ? await mod.buildBenchPptx({ ...input, logoUrl })
          : kind === "xlsx" ? await mod.buildBenchXlsx({ ...input, logoUrl })
            : await motWord();
        const url = URL.createObjectURL(blob);
        enregistrer(url, name);
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      setNote(fill(t.exportDone, { f: name }));
    } catch (err) {
      console.error(err);
      setNote(t.exportFailed);
    } finally { setBusy(null); }
  };

  const noms: Record<Sorte, string> = { docx: r.ui.word, pdf: r.ui.pdf, pptx: t.exportPptx, xlsx: t.exportXlsx };
  return (
    <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-panel no-print" data-testid="bm-export">
      <h3 className="font-display text-lg font-semibold">{r.ui.titre}</h3>
      <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{r.ui.intro}</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Segmented label={r.ui.contenu} value={portee} onChange={setPortee} options={[{ value: "une", label: r.ui.une }, { value: "toutes", label: r.ui.toutes }]} />
        <Segmented label={t.exportLang} value={lang} onChange={setLang} options={[{ value: "fr", label: "Français", lang: "fr" }, { value: "ar", label: "العربية", lang: "ar" }, { value: "en", label: "English" }]} />
        <Segmented label={`${t.exportTheme} (PowerPoint, Excel)`} value={theme} onChange={setTheme} options={[{ value: "clair", label: t.exportLight }, { value: "sombre", label: t.exportDark }]} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SORTES.map(({ k, icone: Icone }) => (
          <button key={k} type="button" disabled={busy !== null} onClick={() => run(k)} data-testid={`bm-export-${k}`}
            className={cn("flex min-h-11 cursor-pointer flex-col items-start gap-1 rounded-xl px-4 py-3 text-start transition active:scale-[0.97] disabled:opacity-60",
              k === "docx" ? "bg-[var(--brand)] text-[var(--brand-ink)]" : "border border-[var(--brand)] text-ink hover:bg-[var(--brand-soft)]")}>
            <span className="inline-flex items-center gap-2 text-sm font-semibold">{busy === k ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Icone size={16} aria-hidden />}{noms[k]}</span>
            <span className={cn("text-xs", k !== "docx" && "text-ink-2")}>{r.ui.aide[k]}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-5 text-sm text-ink-2" role="status" aria-live="polite" data-testid="bm-export-note">{note}</p>
    </section>
  );
}
