// Nettoyage d'une photo de document avant lecture : ombres aplanies, traits de tableau effacés. Fonctions pures sur des niveaux de gris.

/** Aplanit l'éclairage : chaque point est rapporté à la clarté du papier autour de lui. */
export function flatten(gray: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const cell = Math.max(16, Math.round(Math.max(w, h) / 60)), cw = Math.ceil(w / cell), ch = Math.ceil(h / cell);
  const paper = new Float32Array(cw * ch), hist = new Uint32Array(256);
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    hist.fill(0);
    let n = 0;
    for (let y = cy * cell; y < Math.min(h, (cy + 1) * cell); y += 2) for (let x = cx * cell; x < Math.min(w, (cx + 1) * cell); x += 2) { hist[gray[y * w + x]!]!++; n++; }
    // clarté dépassée par un point sur dix : le papier, même dans une case pleine de texte
    let left = n * 0.1, v = 255;
    while (v > 0 && (left -= hist[v]!) > 0) v--;
    paper[cy * cw + cx] = v;
  }
  // moyenne des cases voisines, pour ne pas marquer de carreaux
  const soft = paper.map((_, i) => {
    const cx = i % cw, cy = (i - cx) / cw;
    let s = 0, n = 0;
    for (let y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) { s += paper[y * cw + x]!; n++; }
    return s / n;
  });
  const out = new Uint8ClampedArray(gray.length);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(ch - 1, Math.max(0, y / cell - 0.5)), y0 = Math.floor(fy), y1 = Math.min(ch - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(cw - 1, Math.max(0, x / cell - 0.5)), x0 = Math.floor(fx), x1 = Math.min(cw - 1, x0 + 1), tx = fx - x0;
      const p = (soft[y0 * cw + x0]! * (1 - tx) + soft[y0 * cw + x1]! * tx) * (1 - ty) + (soft[y1 * cw + x0]! * (1 - tx) + soft[y1 * cw + x1]! * tx) * ty;
      out[y * w + x] = (gray[y * w + x]! * 255) / Math.max(24, p);
    }
  }
  return out;
}

/** Efface (en blanc, sur place) les grands dessins maigres d'un seul tenant : quadrillages, filets, bords de page. Rend vrai si un quadrillage a été trouvé. */
export function eraseRules(gray: Uint8ClampedArray, w: number, h: number, dark = 170): boolean {
  const seen = new Uint8Array(w * h), stack = new Int32Array(w * h);
  const big = Math.max(w, h) * 0.12;
  let grid = false, rules = 0;
  for (let i = 0; i < gray.length; i++) {
    if (seen[i] || gray[i]! >= dark) continue;
    let top = 0, n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    stack[top++] = i; seen[i] = 1;
    const start = i;
    while (top) {
      const p = stack[--top]!, x = p % w, y = (p - x) / w;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (!seen[q] && gray[q]! < dark) { seen[q] = 1; stack[top++] = q; }
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (Math.max(bw, bh) < big || (n / (bw * bh) > 0.3 && Math.min(bw, bh) > Math.max(12, big / 12))) continue;
    // second parcours : le dessin et son liseré gris deviennent blancs
    const mark = 2;
    stack[top++] = start; seen[start] = mark;
    while (top) {
      const p = stack[--top]!, x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (seen[q] === 1 && gray[q]! < dark) { seen[q] = mark; stack[top++] = q; } else if (seen[q] !== mark) gray[q] = 255;
      }
      gray[p] = 255;
    }
    if (bw > w * 0.25 && bh > h * 0.08) grid = true;
    else if (bw > w * 0.25 || bh > h * 0.12) rules++;
  }
  // trait pâle ou coupé : un quadrillage en morceaux laisse au moins trois longs traits
  return grid || rules >= 3;
}

/** Inclinaison des lignes de texte en degrés (positive : le texte descend vers la droite), entre -15 et 15. */
export function skew(flat: Uint8ClampedArray, w: number, h: number, dark = 140): number {
  const xs: number[] = [], ys: number[] = [];
  let ink = 0;
  for (let i = 0; i < flat.length; i++) if (flat[i]! < dark) ink++;
  if (ink < 200) return 0;
  const every = Math.max(1, Math.floor(ink / 40000));
  let k = 0;
  for (let i = 0; i < flat.length; i++) if (flat[i]! < dark && k++ % every === 0) { const x = i % w; xs.push(x); ys.push((i - x) / w); }
  const bin = Math.max(2, Math.round(Math.max(w, h) / 700)), size = Math.ceil((h + w) / bin) + 2, rows = new Float64Array(size), base = w * 0.3;
  // des lignes bien droites donnent des rangées très pleines ou très vides
  const sharp = (deg: number) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
    rows.fill(0);
    for (let i = 0; i < xs.length; i++) rows[Math.min(size - 1, Math.max(0, Math.round((ys[i]! * c - xs[i]! * n + base) / bin)))]!++;
    let s = 0;
    for (let i = 1; i < size; i++) s += (rows[i]! - rows[i - 1]!) ** 2;
    return s;
  };
  let best = 0, top = sharp(0) * 1.02;   // à égalité, l'image reste telle quelle
  const look = (from: number, to: number, step: number) => { for (let d = from; d <= to + 1e-9; d += step) { const v = sharp(d); if (v > top) { top = v; best = d; } } };
  look(-15, 15, 0.5);
  const mid = best;
  look(mid - 0.4, mid + 0.4, 0.1);
  return Math.abs(best) < 0.3 ? 0 : best;
}
