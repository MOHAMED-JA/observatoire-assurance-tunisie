"use client";

import { Download, FileSpreadsheet, Lock, PencilLine, Trash2 } from "lucide-react";
import { useMemo, useState, type DragEvent } from "react";
import { DataTable } from "./data-table";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { ratioLabel } from "@/lib/data-labels";
import { colon, fmtNumber, pctSign, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { fill } from "@/lib/i18n-plus";
import { DOWN, FIELDS, MAX_BYTES, amount, rankAmong, ratioOf, readCsv, readLines, readXlsx, type Field, type Line, type MyMarket } from "@/lib/my-figures";
import { cn } from "@/lib/utils";

const SCALE = { dt: 1, kdt: 1e3, mdt: 1e6 } as const;
type Unit = keyof typeof SCALE;

export function MyFigures({ locale, market, names, demo }: { locale: SiteLocale; market: MyMarket; names: Record<number, string>; demo: { id: number; postes: Partial<Record<Field, number>> } }) {
  const t = getLab2Dict(locale).myfigures, d = getDict(locale);
  const [lines, setLines] = useState<Line[]>([]);
  const [heads, setHeads] = useState<string[]>([]);
  const [col, setCol] = useState(0);
  const [unit, setUnit] = useState<Unit>("dt");
  const [note, setNote] = useState("");
  const [self, setSelf] = useState<number | null>(null);   // exemple : la compagnie ne se compare pas à elle-même
  const [over, setOver] = useState(false);
  const n = (v: number, dg = 1) => fmtNumber(v, locale, dg)!;
  const pct = (v: number, dg = 1) => `${n(v * 100, dg)}${pctSign(locale)}`;
  const open = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) { setNote(t.tooBig); return; }
    try {
      const grid = /\.csv$|\.txt$/i.test(f.name) ? readCsv(await f.text()) : await readXlsx(await f.arrayBuffer());
      const r = readLines(grid);
      if (!r.lines.length) { setNote(t.nothing); return; }
      setLines(r.lines); setHeads(r.heads); setCol(0); setNote(""); setSelf(null);
    } catch { setNote(t.unreadable); }
  };
  const blank = (v: Partial<Record<Field, number>>) => { setLines(FIELDS.map((f) => ({ label: t.fields[f]!, field: f, values: [v[f] ?? null] }))); setHeads([""]); setCol(0); };
  const template = async () => {
    const { default: write } = await import("write-excel-file/browser");
    await write([[{ value: t.label, fontWeight: "bold" }, { value: t.value, fontWeight: "bold" }], ...FIELDS.map((f) => [{ value: t.fields[f] }, null])] as never, { columns: [{ width: 45 }, { width: 20 }] } as never).toFile("mes-chiffres.xlsx");
  };
  const v = useMemo(() => Object.fromEntries(lines.flatMap((l) => (l.field && l.values[col] != null ? [[l.field, l.values[col]! * SCALE[unit]]] : []))) as Partial<Record<Field, number>>, [lines, col, unit]);
  const rows = market.ratios.map((r, i) => ({ r, row: { ...market.rows[i]!, valeurs: market.rows[i]!.valeurs.filter((x) => x.id !== self) }, v: ratioOf(r, v), miss: [...new Set([...r.num, ...r.moins, ...r.den])].filter((k) => v[k as Field] === undefined) }));
  const known = rows.filter((x) => x.v !== null);
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void open(e.dataTransfer.files[0]); };
  const share = v.CA && market.primes ? v.CA / market.primes : null;
  return (
    <div className="space-y-6" data-testid="myfigures">
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="my-privacy"><Lock size={17} aria-hidden className="mt-0.5 shrink-0" />{t.privacy}</p>
      <Card>
        <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center focus-within:border-accent hover:border-accent", over ? "border-accent bg-accent-soft" : "border-line")}>
          <FileSpreadsheet size={34} aria-hidden className="text-accent" /><span className="font-semibold">{t.drop}</span><span className="text-sm text-ink-2">{t.dropHint}</span>
          <input type="file" accept=".xlsx,.csv,.txt" className="sr-only" data-testid="my-file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" className="h-10" onClick={template} data-testid="my-template"><Download size={15} aria-hidden />{t.template}</Button>
          <Button variant="outline" className="h-10" onClick={() => { blank({}); setNote(""); setSelf(null); }} data-testid="my-manual"><PencilLine size={15} aria-hidden />{t.manual}</Button>
          <Button variant="outline" className="h-10" onClick={() => { blank(demo.postes); setSelf(demo.id); setUnit("dt"); setNote(fill(t.demoNote, { nom: names[demo.id]!, y: market.annee })); }} data-testid="my-demo">{t.demo}</Button>
          {lines.length > 0 && <Button variant="ghost" className="h-10" onClick={() => { setLines([]); setNote(""); }}><Trash2 size={15} aria-hidden />{t.clear}</Button>}
        </div>
        <p role="status" className="mt-3 text-sm font-medium empty:hidden" data-testid="my-note">{note}</p>
      </Card>
      {lines.length > 0 && (
        <Card>
          <CardHeader><div><CardTitle>{t.lines}</CardTitle><CardDescription>{t.linesSub}</CardDescription></div>
            <div className="flex flex-wrap items-end gap-3">
              {heads.length > 1 && <Select id="my-col" label={t.column} value={col} onChange={(e) => setCol(Number(e.target.value))} data-testid="my-col">{heads.map((h, i) => <option key={i} value={i}>{h}</option>)}</Select>}
              <Segmented label={t.unit} value={unit} onChange={setUnit} options={(["dt", "kdt", "mdt"] as const).map((u) => ({ value: u, label: t.units[u]! }))} />
            </div></CardHeader>
          <ul className="divide-y divide-line" data-testid="my-lines">
            {lines.map((l, i) => (
              <li key={i} className="grid gap-2 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem] sm:items-center">
                <span className="min-w-0 break-words text-sm font-medium"><bdi>{l.label}</bdi></span>
                <select aria-label={`${t.post}${colon(locale)} ${l.label}`} value={l.field ?? ""} onChange={(e) => { const f = (e.target.value || null) as Field | null; setLines((x) => x.map((y, j) => (j === i ? { ...y, field: f } : f && y.field === f ? { ...y, field: null } : y))); }} className="h-10 min-w-0 rounded-xl border border-line bg-surface px-2 text-sm text-ink">
                  <option value="">{t.ignore}</option>{FIELDS.map((f) => <option key={f} value={f}>{t.fields[f]}</option>)}
                </select>
                <input key={`${i}-${col}-${l.values[col]}`} aria-label={`${t.value}${colon(locale)} ${l.label}`} inputMode="decimal" dir="ltr" defaultValue={l.values[col] == null ? "" : String(l.values[col])}
                  onBlur={(e) => { const a = amount(e.target.value); setLines((x) => x.map((y, j) => (j === i ? { ...y, values: y.values.map((z, k) => (k === col ? a : z)) } : y))); }} className="h-10 min-w-0 rounded-xl border border-line bg-surface px-3 text-end text-sm text-ink tabular" />
              </li>
            ))}
          </ul>
        </Card>
      )}
      {lines.length > 0 && (
        <Card data-testid="my-results">
          <CardHeader><div><CardTitle>{fill(t.results, { y: market.annee })}</CardTitle><CardDescription>{t.resultsSub}</CardDescription></div><Badge variant="calc">{d.calculated}</Badge></CardHeader>
          {share !== null && <p className="mb-4 font-medium" data-testid="my-share">{fill(t.share, { p: pct(share, share < 0.01 ? 2 : 1), y: market.annee, t: "FTUSA" })} {market.primesUrl && <a href={pageUrl(market.primesUrl, market.primesPage)} target="_blank" rel="noopener" className="text-xs font-normal text-accent hover:underline">{d.source}</a>}</p>}
          {!known.length ? <p className="text-sm">{t.need}</p> : (
            <>
              <p className="mb-3 text-xs text-ink-2">{t.scale}</p>
              <ul className="space-y-5">
                {known.map(({ r, row, v: x }) => {
                  const k = rankAmong(row, x!), s = row.secteur, better = s === null ? null : Math.abs(x! - s) < 0.0005 ? 0 : (DOWN.has(r.code) ? x! < s : x! > s) ? 1 : -1;
                  // échelle : du 5e au 95e centile des compagnies, élargie au secteur ; ce qui dépasse est posé au bord
                  const all = [...row.valeurs.map((y) => y.v)].sort((a, b) => a - b), q = (p: number) => all[Math.min(all.length - 1, Math.max(0, Math.round(p * (all.length - 1))))]!;
                  const lo = Math.min(q(0.05), s ?? Infinity), hi = Math.max(q(0.95), s ?? -Infinity), pos = (y: number) => 3 + 94 * Math.min(1, Math.max(0, (y - lo) / (hi - lo || 1)));
                  return (
                    <li key={r.code} data-testid={`my-${r.code}`}>
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span className="font-medium">{ratioLabel(r, locale)}</span>
                        <span><strong className="tabular"><bdi>{pct(x!)}</bdi></strong> <span className="text-ink-2">({t.sector}{colon(locale)} <bdi>{s === null ? d.na : pct(s)}</bdi>) · {k.rang === 1 ? fill(t.rank1, { n: k.sur }) : fill(t.rank, { r: k.rang, n: k.sur })}</span></span></p>
                      <div aria-hidden dir="ltr" className="relative mt-1.5 h-6 rounded-lg bg-surface-2">
                        {row.valeurs.map((y) => <span key={y.id} title={`${names[y.id]} : ${pct(y.v)}`} className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-2 opacity-60" style={{ left: `${pos(y.v)}%` }} />)}
                        {s !== null && <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${pos(s)}%` }} />}
                        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-surface bg-accent" style={{ left: `${pos(x!)}%` }} />
                      </div>
                      <p className={cn("mt-1 text-xs", better === 1 ? "text-good-ink" : better === -1 ? "text-critical-ink" : "text-ink-2")}>{better === null ? "" : better === 0 ? t.same : better > 0 ? t.better : t.worse}{x! < lo || x! > hi ? ` · ${t.outside}` : ""}</p>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-6"><DataTable caption={t.resultsSub} exportLabel={d.exportLabel} filename="mes-chiffres-face-au-marche" columns={[{ label: t.ratio }, { label: `${t.you} (%)`, numeric: true }, { label: `${t.sector} (%)`, numeric: true }]}
                rows={known.map(({ r, row, v: x }) => [{ text: ratioLabel(r, locale), raw: ratioLabel(r, locale) }, { text: pct(x!), raw: Math.round(x! * 1e4) / 100 }, { text: row.secteur === null ? d.na : pct(row.secteur), raw: row.secteur === null ? null : Math.round(row.secteur * 1e4) / 100 }])} /></div>
            </>
          )}
          {rows.length > known.length && <ul className="mt-4 space-y-1 text-xs text-ink-2">{rows.filter((x) => x.v === null).map(({ r, miss }) => <li key={r.code}>{ratioLabel(r, locale)}{colon(locale)} {miss.length ? fill(t.missing, { l: miss.map((k) => t.fields[k] ?? k).join(", ") }) : d.na}</li>)}</ul>}
        </Card>
      )}
      <p className="max-w-3xl text-xs text-ink-2">{t.method}</p>
    </div>
  );
}
