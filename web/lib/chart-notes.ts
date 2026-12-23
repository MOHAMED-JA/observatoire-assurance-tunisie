/** Notes posées sur un graphique : ancrées à un point (période et série), gardées sur l'appareil seulement. */
export interface NotePoint { x: string; series: string; value: number; /** hauteur tracée, cumul compris pour les barres empilées */ at: number }
export interface ChartNote { x: string; series: string; text: string }
interface S { name: string; data: (number | null)[] | [string, number][]; stack?: string }

export const NOTES_MAX = 6;
export const NOTE_LEN = 90;
const KEY = "oat.notes";

export function chartPoints(series: S[], categories?: string[]): NotePoint[] {
  const base = new Map<string, number>();
  return series.flatMap((s) => (s.data as (number | null | [string, number])[]).flatMap((d, i) => {
    const x = Array.isArray(d) ? d[0] : categories?.[i];
    const value = Array.isArray(d) ? d[1] : d;
    if (x === undefined || typeof value !== "number") return [];
    const k = `${s.stack}|${value < 0}|${x}`;
    const at = s.stack ? (base.get(k) ?? 0) + value : value;
    if (s.stack) base.set(k, at);
    return [{ x, series: s.name, value, at }];
  }));
}

type All = Record<string, ChartNote[]>;
const readAll = (): All => {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
export const readNotes = (id: string): ChartNote[] => { const n = readAll()[id]; return Array.isArray(n) ? n : []; };
export function writeNotes(id: string, notes: ChartNote[]): boolean {
  try {
    const all = readAll();
    if (notes.length) all[id] = notes; else delete all[id];
    localStorage.setItem(KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}

export interface NoteBox { px: number; py: number; x: number; y: number; w: number; h: number; lines: string[] }
export const NOTE_LINE = 16;

/** Place chaque bulle près de son point, dans le cadre, sans recouvrir une bulle déjà placée tant qu'il reste de la place. */
export function layoutNotes(items: { px: number; py: number; text: string }[], w: number, h: number, measure: (s: string) => number): NoteBox[] {
  const out: NoteBox[] = [];
  const max = Math.min(170, w * 0.45);
  for (const it of items) {
    const lines: string[] = [];
    for (const word of it.text.split(/\s+/).filter(Boolean)) {
      const next = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && measure(next) <= max) lines[lines.length - 1] = next; else lines.push(word);
    }
    const bw = Math.max(24, ...lines.map(measure)) + 16, bh = lines.length * NOTE_LINE + 10;
    const px = Math.max(0, Math.min(w, it.px)), py = Math.max(0, Math.min(h, it.py));
    const spots = [28, 70, 112].flatMap((d) => [[px - bw / 2, py - d - bh], [px + 24, py - d - bh / 2], [px - 24 - bw, py - d - bh / 2], [px - bw / 2, py + d]])
      .map(([x, y]) => ({ x: Math.max(0, Math.min(w - bw, x!)), y: Math.max(0, Math.min(h - bh, y!)) }));
    const hit = (p: { x: number; y: number }) => out.reduce((n, b) => n + Math.max(0, Math.min(p.x + bw, b.x + b.w) - Math.max(p.x, b.x)) * Math.max(0, Math.min(p.y + bh, b.y + b.h) - Math.max(p.y, b.y)), 0)
      + (px > p.x && px < p.x + bw && py > p.y && py < p.y + bh ? 1e6 : 0);
    const best = spots.reduce((a, b) => (hit(b) < hit(a) ? b : a));
    out.push({ px, py, ...best, w: bw, h: bh, lines });
  }
  return out;
}

/** Départ de la flèche : point du bord de la bulle le plus proche du point visé. */
export const arrowFrom = (b: NoteBox) => ({ x: Math.max(b.x, Math.min(b.x + b.w, b.px)), y: Math.max(b.y, Math.min(b.y + b.h, b.py)) });
