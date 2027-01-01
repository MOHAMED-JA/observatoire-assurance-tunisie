"use client";

import { ChevronDown, FileSpreadsheet, Lock, Trash2 } from "lucide-react";
import { useMemo, useState, type DragEvent } from "react";
import { BenchmarkPreuve } from "./benchmark-preuve";
import { DataTable, type Cell, type Column } from "./data-table";
import { Button } from "./ui/button";
import { Segmented } from "./ui/select";
import { label, type Benchmark, type Entite } from "@/lib/benchmark";
import { comparer, type Cause, type Comparaison } from "@/lib/benchmark-fichier";
import { causeTexte, FICHIER_TXT } from "@/lib/benchmark-fichier-txt";
import { fmtInd } from "@/lib/benchmark-format";
import { appliquer, ecrireChoix, FORMULES_TXT, type Axe, type Choix } from "@/lib/benchmark-formules";
import { fmtNumber, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { MAX_BYTES, readBook, readCsv, type Sheet } from "@/lib/my-figures";
import { cn } from "@/lib/utils";

type Vue = "ecarts" | "verifier" | "tous";
const PAS = 40;

/** Bandeau replié : un benchmark Excel ou CSV déposé est comparé cellule par cellule ; il ne quitte pas l'appareil. */
export function BenchmarkFichier({ b, e, year, locale, choix, onChoix }: { b: Benchmark; e: Entite; year: number; locale: SiteLocale; choix: Choix; onChoix: (c: Choix) => void }) {
  const t = FICHIER_TXT[locale];
  const [book, setBook] = useState<{ nom: string; feuilles: Sheet[]; e: string; annee: number } | null>(null);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const [vue, setVue] = useState<Vue>("ecarts");
  const [max, setMax] = useState(PAS);
  const [preuve, setPreuve] = useState<Comparaison | null>(null);
  const r = useMemo(() => (book ? comparer(b, choix, book.feuilles, book) : null), [b, book, choix]);
  const open = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) { setNote(t.tooBig); return; }
    try {
      const feuilles = /\.(csv|txt)$/i.test(f.name) ? [{ nom: f.name.replace(/\.\w+$/, ""), lignes: readCsv(await f.text()) }] : await readBook(await f.arrayBuffer());
      const lu = comparer(b, choix, feuilles, { e: e.id, annee: year });
      if (!lu.lignes.length) { setBook(null); setNote(t.nothing); return; }
      setBook({ nom: f.name, feuilles, e: e.id, annee: year }); setNote(""); setMax(PAS); setVue("ecarts");
    } catch { setBook(null); setNote(t.unreadable); }
  };
  const drop = (ev: DragEvent) => { ev.preventDefault(); setOver(false); void open(ev.dataTransfer.files[0]); };
  const nom = (id: string) => b.entites.find((x) => x.id === id)?.nom ?? id;
  const nb = (n: number) => fmtNumber(n, locale, 0) ?? "";
  const ecart = (l: Comparaison) => {
    if (l.obs === null) return "";
    const d = l.fichier - l.obs, s = d > 0 ? "+" : d < 0 ? "−" : "";
    return l.ind.unite === "%" ? `${s}${fmtNumber(Math.abs(d) * 100, locale, 1)} ${t.pt}` : `${s}${fmtInd(l.ind, Math.abs(d), locale)}`;
  };
  const montant = (l: Comparaison, v: number | null) => (v === null ? t.na : l.ind.section === "montant" ? `${fmtNumber(v / 1e6, locale, 3)} ${t.mdt}` : fmtInd(l.ind, v, locale)!);
  const de = (l: Comparaison) => (l.ind.section === "montant" && l.obs !== null ? `${l.fichier > l.obs ? "+" : "−"}${fmtNumber(Math.abs(l.fichier - l.obs) / 1e6, locale, 3)} ${t.mdt}` : ecart(l));
  const lignes = r?.lignes ?? [], parStatut = (s: string) => lignes.filter((l) => l.statut === s).length;
  const ecarts = lignes.filter((l) => l.statut === "ecart"), averifier = ecarts.filter((l) => l.cause?.type === "inconnu");
  const vues = vue === "ecarts" ? ecarts : vue === "verifier" ? averifier : lignes;
  // définitions du fichier : celles qui expliquent le plus d'écarts d'un coup
  const definitions = useMemo(() => {
    const m = new Map<string, { choix: Partial<Choix>; n: number }>();
    for (const l of r?.lignes ?? []) if (l.cause?.type === "formule") {
      const utile = Object.fromEntries(Object.entries(l.cause.choix).filter(([a, v]) => choix[a as Axe] !== v)) as Partial<Choix>;
      const k = ecrireChoix({ ...choix, ...utile }), x = m.get(k) ?? { choix: utile, n: 0 };
      x.n++; m.set(k, x);
    }
    return [...m.values()].sort((x, y) => y.n - x.n).slice(0, 4);
  }, [r, choix]);
  const cause = (l: Comparaison) => (l.statut === "egal" ? t.equal : l.statut === "absent" ? t.absent : causeTexte(l.cause as Cause, { b, locale, nom }));
  const columns: Column[] = [{ label: t.cell }, { label: t.company }, { label: t.year }, { label: t.indicator }, { label: t.file, numeric: true },
    { label: t.observatory, numeric: true }, { label: t.gap, numeric: true }, { label: t.cause }];
  const txt = (s: string) => ({ raw: s, text: s });
  const rows = vues.map((l): Cell[] => [
    txt(`${l.feuille}!${l.cellule}`), txt(nom(l.e)), { raw: l.annee, text: `${l.annee}${l.deduite ? " *" : ""}` }, txt(label(l.ind, locale)), { raw: l.fichier, text: montant(l, l.fichier) },
    { raw: l.obs, text: montant(l, l.obs), ...(l.obs === null ? {} : { onClick: () => setPreuve(l), hint: t.proof }) },
    { raw: l.obs === null ? null : l.fichier - l.obs, text: l.statut === "ecart" ? de(l) : "" }, txt(cause(l)),
  ]);
  const eP = preuve && appliquer(b, choix).entites.find((x) => x.id === preuve.e);
  return (
    <details className="group/x mt-4 rounded-2xl border border-line bg-surface shadow-panel no-print" data-testid="bm-fichier">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><span className="block font-semibold">{t.title}</span><span className="block text-sm text-ink-2">{book ? <bdi className="break-all">{book.nom}</bdi> : t.sub}</span></span>
        <ChevronDown size={20} aria-hidden className="shrink-0 text-accent transition-transform group-open/x:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-4 border-t border-line p-4">
        <p role="note" className="flex items-start gap-2 text-sm"><Lock size={16} aria-hidden className="mt-0.5 shrink-0" />{t.privacy}</p>
        <label onDragOver={(ev) => { ev.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed p-6 text-center focus-within:border-accent hover:border-accent", over ? "border-accent bg-accent-soft" : "border-line")}>
          <FileSpreadsheet size={30} aria-hidden className="text-accent" /><span className="font-semibold">{t.drop}</span><span className="max-w-[65ch] text-sm text-ink-2">{t.hint}</span>
          <input type="file" accept=".xlsx,.csv,.txt" className="sr-only" data-testid="bm-fichier-input" onChange={(ev) => { void open(ev.target.files?.[0]); ev.target.value = ""; }} />
        </label>
        <p role="status" className="text-sm font-medium empty:hidden" data-testid="bm-fichier-note">{note}</p>
        {r && (
          <div className="space-y-4" data-testid="bm-fichier-resultat">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([["equal", t.nEqual, parStatut("egal")], ["explained", t.nExplained, ecarts.length - averifier.length], ["check", t.nCheck, averifier.length], ["absent", t.nAbsent, parStatut("absent")]] as const).map(([k, l, n]) => (
                <div key={k} className="rounded-xl bg-surface-2 p-3"><dt className="text-xs text-ink-2">{l}</dt><dd className="tabular font-display text-2xl font-semibold" data-testid={`bm-fichier-${k}`}>{nb(n)}</dd></div>
              ))}
            </dl>
            {definitions.length > 0 && (
              <section><h3 className="text-sm font-semibold">{t.definitions}</h3>
                <ul className="mt-1 divide-y divide-line">{definitions.map((d) => (
                  <li key={JSON.stringify(d.choix)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
                    <span>{Object.entries(d.choix).map(([a, v]) => { const ax = FORMULES_TXT[locale].axes[a as Axe]; return `${ax.label}${locale === "fr" ? " :" : ":"} ${ax.options[v]}`; }).join(", ")} <span className="text-ink-2">({fill(t.nGaps, { n: nb(d.n) })})</span></span>
                    <Button variant="outline" className="h-10" onClick={() => onChoix({ ...choix, ...d.choix })} data-testid="bm-fichier-appliquer">{t.apply}</Button>
                  </li>))}</ul></section>
            )}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Segmented label={t.show} value={vue} onChange={(v) => { setVue(v); setMax(PAS); }} options={[{ value: "ecarts", label: t.views.gaps }, { value: "verifier", label: t.views.check }, { value: "tous", label: t.views.all }]} />
              <Button variant="ghost" className="h-10" onClick={() => { setBook(null); setNote(""); }}><Trash2 size={15} aria-hidden />{t.clear}</Button>
            </div>
            {rows.length ? <DataTable columns={columns} rows={rows} filename="ecarts-benchmark" caption={t.title} exportLabel={t.export} shown={max} /> : <p className="text-sm">{t.noGap}</p>}
            {vues.length > max && <Button variant="outline" className="h-11" onClick={() => setMax((m) => m + 200)}>{fill(t.more, { n: nb(vues.length - max) })}</Button>}
            {lignes.some((l) => l.deduite) && <p className="text-xs text-ink-2">{t.deduced}</p>}
            {r.ignores > 0 && <p className="text-xs text-ink-2">{fill(t.ignored, { n: nb(r.ignores) })}{r.exemples.length > 0 && <> <bdi>{r.exemples.slice(0, 5).join(" ; ")}</bdi></>}</p>}
          </div>
        )}
        {preuve && eP && <BenchmarkPreuve b={b} e={eP} ind={preuve.ind} year={preuve.annee} locale={locale} onClose={() => setPreuve(null)} />}
      </div>
    </details>
  );
}
