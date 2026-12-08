/** Pavage « squarified » (Bruls, Huizing, van Wijk) : des rectangles aussi carrés que possible, d'aire
 *  proportionnelle à chaque valeur. Coordonnées en pourcentage du cadre (0–100). */
export interface Rect { x: number; y: number; w: number; h: number }

function worst(row: number[], side: number): number {
  const s = row.reduce((a, b) => a + b, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
}

/** `last` : indice placé en dernier quelle que soit sa valeur (tuile « Autres », en bas à droite). */
export function squarify(values: number[], width = 100, height = 100, last?: number): Rect[] {
  const total = values.reduce((a, b) => a + (b > 0 ? b : 0), 0);
  const out: Rect[] = values.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  if (total <= 0) return out;
  // ordre décroissant, en gardant l'indice d'origine
  const items = values.map((v, i) => ({ i, a: (Math.max(v, 0) / total) * width * height }))
    .filter((it) => it.a > 0).sort((p, q) => (p.i === last ? 1 : 0) - (q.i === last ? 1 : 0) || q.a - p.a);
  let x = 0, y = 0, w = width, h = height;
  let row: typeof items = [];
  const layout = (r: typeof items) => {
    const s = r.reduce((acc, it) => acc + it.a, 0);
    if (w >= h) { // colonne à gauche
      const cw = s / h;
      let cy = y;
      for (const it of r) { const ch = it.a / cw; out[it.i] = { x, y: cy, w: cw, h: ch }; cy += ch; }
      x += cw; w -= cw;
    } else { // ligne en haut
      const rh = s / w;
      let cx = x;
      for (const it of r) { const rw = it.a / rh; out[it.i] = { x: cx, y, w: rw, h: rh }; cx += rw; }
      y += rh; h -= rh;
    }
  };
  for (const it of items) {
    const side = Math.min(w, h);
    if (row.length === 0 || worst([...row.map((r) => r.a), it.a], side) <= worst(row.map((r) => r.a), side)) {
      row.push(it);
    } else {
      layout(row);
      row = [it];
    }
  }
  if (row.length) layout(row);
  return out;
}
