"use client";

import { useEffect, useState } from "react";
import { BellRing, Check, Minus, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Select } from "./ui/select";
import { type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getVisitDict } from "@/lib/i18n-visit";
import { acknowledge, fmtThreshold, parseLimit, RATES, readThresholds, SECTOR, THRESHOLDS_MAX, thresholdState, thresholdWhen, writeThresholds, type Threshold, type ThresholdData } from "@/lib/thresholds";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** « Mes seuils » : choix d'un chiffre, d'un sens et d'une limite ; état de chaque seuil face à la dernière valeur publiée. */
export function Thresholds({ locale }: { locale: SiteLocale }) {
  const t = getVisitDict(locale);
  const [data, setData] = useState<ThresholdData | null>(null);
  const [failed, setFailed] = useState(false);
  const [list, setList] = useState<Threshold[]>([]);
  const [sujet, setSujet] = useState(SECTOR);
  const [code, setCode] = useState("combine");
  const [dessus, setDessus] = useState(true);
  const [raw, setRaw] = useState("");
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    let live = true;
    fetch(`${BASE}/donnees/seuils.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d: ThresholdData) => {
      if (!live) return;
      setData(d);
      const mine = readThresholds(), next = acknowledge(mine, d);
      setList(next);
      if (mine.length) writeThresholds(next);
      // lien « Fixer un seuil » d'une fiche de compagnie
      const want = Number(new URLSearchParams(window.location.search).get("seuil"));
      if (want && d.sujets.some((s) => s.id === want)) setSujet(want);
      if (window.location.hash === "#seuils") document.getElementById("seuils")?.scrollIntoView();
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  if (failed) return <p className="mb-8 text-sm text-ink-2" role="alert">{t.failed}</p>;
  if (!data) return <p id="seuils" className="mb-8 scroll-mt-24 text-sm text-ink-2" role="status">{t.loading}</p>;

  const options = sujet === RATES ? data.taux.map((r) => ({ code: r.code, label: r[locale] }))
    : data.indicateurs.filter((i) => data.sujets.find((s) => s.id === sujet)?.v[i.code]).map((i) => ({ code: i.code, label: i[locale] }));
  const chosen = options.some((o) => o.code === code) ? code : options[0]!.code;
  const now = thresholdState({ sujet, code: chosen, dessus, limite: 0 }, data, locale, t.sector)!;
  const full = list.length >= THRESHOLDS_MAX;
  const save = (next: Threshold[]) => { setList(next); setSaved(writeThresholds(next)); };
  const add = () => {
    const limite = parseLimit(raw);
    if (limite === null) { setBad(true); return; }
    const id = `${sujet}.${chosen}.${dessus ? "h" : "b"}.${limite}`;
    if (!full && !list.some((x) => x.id === id)) save(acknowledge([...list, { id, sujet, code: chosen, dessus, limite, vu: false }], data));
    setRaw(""); setBad(false);
  };
  return (
    <section id="seuils" className="mb-8 scroll-mt-24 rounded-2xl border border-line bg-surface p-4 sm:p-5" data-testid="thresholds" aria-labelledby="seuils-t">
      <h2 id="seuils-t" className="flex items-center gap-2 font-display text-lg font-semibold"><BellRing size={18} className="text-accent" aria-hidden />{t.title}</h2>
      <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{t.intro}</p>
      <form noValidate className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,2fr)_minmax(0,1.3fr)_auto]" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Select id="seuil-s" label={t.subject} value={String(sujet)} onChange={(e) => setSujet(Number(e.target.value))}>
          <option value={SECTOR}>{t.sector}</option>
          <option value={RATES}>{t.rates}</option>
          {data.sujets.filter((s) => s.id !== SECTOR).map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
        </Select>
        <Select id="seuil-i" label={t.indicator} value={chosen} onChange={(e) => setCode(e.target.value)}>
          {options.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
        </Select>
        <Select id="seuil-d" label={t.direction} value={dessus ? "h" : "b"} onChange={(e) => setDessus(e.target.value === "h")}>
          <option value="h">{t.dirAbove}</option>
          <option value="b">{t.dirBelow}</option>
        </Select>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-2">{fill(t.limit, { u: now.unit })}
          <input value={raw} inputMode="decimal" onChange={(e) => { setRaw(e.target.value); setBad(false); }} aria-invalid={bad} aria-describedby={bad ? "seuil-bad" : undefined} data-testid="threshold-value"
            className={cn("h-10 w-full rounded-xl border bg-surface px-3 text-base text-ink hover:border-accent sm:text-sm", bad ? "border-critical-ink" : "border-line")} />
        </label>
        <Button type="submit" className="h-10" disabled={full} data-testid="threshold-add">{t.add}</Button>
      </form>
      {bad && <p id="seuil-bad" className="mt-2 text-sm text-critical-ink" role="alert">{t.bad}</p>}
      <p className="mt-2 text-sm text-ink-2" data-testid="threshold-now">{fill(t.now, { v: fmtThreshold(now.point[1], now.unit, locale), w: thresholdWhen(now.point, locale) })}</p>

      {list.length === 0 ? <p className="mt-4 text-sm text-ink-2">{t.empty}</p> : (
        <ul className="mt-4 divide-y divide-line border-y border-line" data-testid="threshold-list">
          {list.map((x) => {
            const s = thresholdState(x, data, locale, t.sector);
            const limit = s ? fmtThreshold(x.limite, s.unit, locale, true) : String(x.limite);
            const rule = fill(t.rule, { i: s ? [s.label, s.who].filter(Boolean).join(", ") : x.code, dir: x.dessus ? t.dirAbove : t.dirBelow, l: limit });
            return (
              <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{rule}</span>
                  <span className="text-ink-2">{s ? fill(t.now, { v: fmtThreshold(s.point[1], s.unit, locale), w: thresholdWhen(s.point, locale) }) : t.stateNa}</span>
                </span>
                {s && <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-semibold", s.crossed ? "text-critical-ink" : "text-ink-2")} data-testid="threshold-state">
                  {s.crossed ? <Check size={14} aria-hidden /> : <Minus size={14} aria-hidden />}{s.crossed ? t.stateCrossed : t.stateOk}</span>}
                <button type="button" onClick={() => save(list.filter((y) => y.id !== x.id))} aria-label={fill(t.remove, { n: rule })}
                  className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"><Trash2 size={16} aria-hidden /></button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-2" role="status">{full ? fill(t.full, { n: THRESHOLDS_MAX }) : saved ? t.local : t.off}</p>
    </section>
  );
}
