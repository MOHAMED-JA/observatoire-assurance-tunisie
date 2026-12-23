"use client";

import { useState } from "react";
import { PencilLine, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Select } from "./ui/select";
import { setFocus } from "@/lib/chart-focus";
import { NOTE_LEN, NOTES_MAX, type ChartNote, type NotePoint } from "@/lib/chart-notes";
import type { GuessSeries } from "@/lib/chart-guess";
import { fmtDate, fmtNumber, withUnit, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getToolsDict } from "@/lib/i18n-tools";
import ChartDraw from "./chart-draw";

/** Panneau « Outils » d'un graphique : mise en couleur reliée, notes, « Dessinez la suite ». */
export default function ChartTools({ id, locale, title, names, focus, points, notes, saved, onNotes, picked, onPick, guess, unit, digits, time }: {
  id: string; locale: SiteLocale; title: string; names: string[]; focus: string | null; points: NotePoint[]; notes: ChartNote[]; saved: boolean;
  onNotes: (n: ChartNote[]) => void; picked: number; onPick: (i: number) => void; guess: GuessSeries[]; unit?: string; digits: number; time: boolean;
}) {
  const t = getToolsDict(locale);
  const [text, setText] = useState("");
  const [draw, setDraw] = useState(false);
  const many = new Set(points.map((p) => p.series)).size > 1;
  const label = (p: NotePoint) => `${time ? fmtDate(p.x, locale) ?? p.x : p.x}${many ? `, ${p.series}` : ""} (${withUnit(fmtNumber(p.value, locale, digits)!, unit, locale)})`;
  // longues séries quotidiennes : les derniers points et celui que l'on vient de toucher
  const from = Math.max(0, points.length - 150);
  const full = notes.length >= NOTES_MAX;
  const add = () => {
    const p = points[picked];
    if (!p || !text.trim() || full) return;
    onNotes([...notes, { x: p.x, series: p.series, text: text.trim().slice(0, NOTE_LEN) }]);
    setText("");
  };
  return (
    <div id={id} className="no-print mt-3 grid gap-4 rounded-xl border border-line bg-surface-2 p-3 text-sm sm:grid-cols-2 sm:p-4" data-testid="chart-tools">
      {names.length > 0 && (
        <div>
          <Select id={`${id}-f`} label={t.focus} value={names.includes(focus ?? "") ? focus! : ""} onChange={(e) => setFocus(e.target.value || null)} className="w-full">
            <option value="">{t.focusNone}</option>
            {names.map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
          <p className="mt-1.5 text-xs text-ink-2">{t.focusHint}</p>
        </div>
      )}
      {guess.length > 0 && (
        <div className="self-start sm:pt-6">
          <Button variant="outline" className="h-10" onClick={() => setDraw(true)} data-testid="draw-open"><PencilLine size={16} aria-hidden />{t.draw}</Button>
          {draw && <ChartDraw locale={locale} title={title} series={guess} unit={unit} digits={digits} onClose={() => setDraw(false)} />}
        </div>
      )}
      {points.length > 0 && (
        <form className="sm:col-span-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <p className="font-medium">{t.note}</p>
          <p className="text-xs text-ink-2">{t.noteHint}</p>
          <div className="mt-2 grid items-end gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
            <Select id={`${id}-p`} label={t.notePoint} value={String(picked)} onChange={(e) => onPick(Number(e.target.value))} className="w-full">
              {picked < from && <option value={picked}>{label(points[picked]!)}</option>}
              {points.slice(from).map((p, i) => <option key={i} value={from + i}>{label(p)}</option>).reverse()}
            </Select>
            <label className="block text-xs text-ink-2">{t.noteText}
              <input value={text} maxLength={NOTE_LEN} dir="auto" onChange={(e) => setText(e.target.value)} data-testid="note-text"
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink hover:border-accent sm:text-sm" />
            </label>
            <Button type="submit" className="h-10" disabled={!text.trim() || full} data-testid="note-add">{t.noteAdd}</Button>
          </div>
          {notes.length > 0 && (
            <ul className="mt-3 space-y-1" data-testid="note-list">
              {notes.map((n, i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg bg-surface px-3 py-1">
                  <span className="min-w-0 flex-1"><bdi>{n.text}</bdi> <span className="text-xs text-ink-2">({n.x})</span></span>
                  <button type="button" onClick={() => onNotes(notes.filter((_, j) => j !== i))} aria-label={fill(t.noteDelete, { n: n.text })}
                    className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"><Trash2 size={15} aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-ink-2" role="status">{full ? fill(t.noteFull, { n: NOTES_MAX }) : saved ? t.noteLocal : t.noteOff}</p>
        </form>
      )}
    </div>
  );
}
