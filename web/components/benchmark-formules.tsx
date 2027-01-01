"use client";

import { ChevronDown, RotateCcw } from "lucide-react";
import { Segmented } from "./ui/select";
import { label, valueOf, type Benchmark, type Entite } from "@/lib/benchmark";
import { fmtInd } from "@/lib/benchmark-format";
import { appliquer, AXE_IDS, AXES, DEFAUT, FORMULES_TXT, isDefault, TOUCHES, type Axe, type Choix } from "@/lib/benchmark-formules";
import type { SiteLocale } from "@/lib/format";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { fill } from "@/lib/i18n-plus";

/** Bandeau replié : chaque définition à choisir, avec l'effet de chaque réponse sur la compagnie affichée. `b` : données d'origine. */
export function BenchmarkFormules({ b, e, year, locale, choix, onChange }: { b: Benchmark; e: Entite; year: number; locale: SiteLocale; choix: Choix; onChange: (c: Choix) => void }) {
  const t = FORMULES_TXT[locale], na = getBenchDict(locale).na;
  const n = AXE_IDS.filter((a) => choix[a] !== DEFAUT[a]).length;
  // exemple : le premier ratio touché que la compagnie publie ; chaque réponse est calculée, les autres choix inchangés
  const exemple = (a: Axe) => {
    const code = TOUCHES[a].find((c) => valueOf(e, c, year) !== null);
    if (!code) return null;
    return { nom: label(b.indicateurs.find((i) => i.code === code)!, locale).replace(/\s*\(.*\)/, ""), valeurs: AXES[a].map((v) => {
      const seul = { ...b, entites: b.entites.filter((x) => x.id === e.id) };
      const bb = appliquer(seul, { ...choix, [a]: v } as Choix);
      return { v, texte: fmtInd(bb.indicateurs.find((i) => i.code === code)!, valueOf(bb.entites[0]!, code, year), locale) ?? na };
    }) };
  };
  return (
    <details className="group/f mt-4 rounded-2xl border border-line bg-surface shadow-panel no-print" data-testid="bm-formules">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><span className="block font-semibold">{t.title}</span>
          <span className={n ? "block text-sm font-medium text-accent" : "block text-sm text-ink-2"} data-testid="bm-formules-etat">{n ? fill(t.changed, { n }) : t.default}</span></span>
        <ChevronDown size={20} aria-hidden className="shrink-0 text-accent transition-transform group-open/f:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="border-t border-line p-4">
        <p className="max-w-[75ch] text-sm text-ink-2">{t.intro}</p>
        <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">
          {AXE_IDS.map((a) => {
            const x = exemple(a), ax = t.axes[a];
            return (
              <div key={a} data-testid={`bm-axe-${a}`}>
                <Segmented label={ax.label} value={choix[a]} options={AXES[a].map((v) => ({ value: v as string, label: ax.options[v]! }))} onChange={(v) => onChange({ ...choix, [a]: v } as Choix)} />
                <p className="mt-1.5 text-xs text-ink-2">{ax.help}</p>
                {x && <p className="tabular mt-1 text-xs">{fill(t.example, { i: x.nom, e: e.nom, y: year })}<br />{x.valeurs.map((v, i) => <span key={v.v}>{i > 0 && " / "}{ax.options[v.v]} <strong>{v.texte}</strong></span>)}</p>}
              </div>
            );
          })}
        </div>
        {!isDefault(choix) && (
          <button type="button" onClick={() => onChange(DEFAUT)} className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm hover:border-accent"><RotateCcw size={15} aria-hidden />{t.reset}</button>
        )}
      </div>
    </details>
  );
}
