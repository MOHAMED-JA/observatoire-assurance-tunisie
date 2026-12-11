/** Carte en relief : chaque gouvernorat devient un prisme dont la hauteur suit la valeur. Projection oblique
 *  simple (rotation, inclinaison, puis hauteur vers le haut), dessinée en SVG du fond vers l'avant. */

export type Pt = [number, number];

/** Polygones d'un tracé SVG fait uniquement de M, L et Z (la carte des gouvernorats est générée ainsi). */
export function parsePolys(d: string): Pt[][] {
  const polys: Pt[][] = [];
  let cur: Pt[] = [];
  for (const m of d.matchAll(/([MLZ])\s*(-?[\d.]+)?[ ,]?(-?[\d.]+)?/g)) {
    if (m[1] === "M") { if (cur.length > 2) polys.push(cur); cur = [[Number(m[2]), Number(m[3])]]; }
    else if (m[1] === "L") cur.push([Number(m[2]), Number(m[3])]);
    else { if (cur.length > 2) polys.push(cur); cur = []; }
  }
  if (cur.length > 2) polys.push(cur);
  return polys;
}

export function signedArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i]!; const [x2, y2] = p[(i + 1) % p.length]!; a += x1 * y2 - x2 * y1; }
  return a / 2;
}

export interface View { angle: number; tilt: number; cx: number; cy: number }

/** Point du plan de la carte (x, y), à la hauteur z, vers l'écran. */
export function project([x, y]: Pt, z: number, v: View): Pt {
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  const rx = c * (x - v.cx) - s * (y - v.cy), ry = s * (x - v.cx) + c * (y - v.cy);
  return [rx, ry * v.tilt - z];
}

export interface Face { code: string; kind: "wall" | "top"; points: string; shade: number; depth: number }

const fmt = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

/** Faces à dessiner dans l'ordre (peintre) : murs visibles puis dessus de chaque gouvernorat, du fond vers l'avant.
 *  `shade` (0 à 1) assombrit les murs selon leur orientation par rapport à une lumière venant du nord-ouest. */
export function buildScene(shapes: { code: string; d: string }[], heights: Record<string, number>, v: View): Face[] {
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  const rot = ([x, y]: Pt): Pt => [c * (x - v.cx) - s * (y - v.cy), s * (x - v.cx) + c * (y - v.cy)];
  const groups: { depth: number; faces: Face[] }[] = [];
  for (const sh of shapes) {
    const h = heights[sh.code] ?? 0;
    const polys = parsePolys(sh.d);
    let sy = 0, n = 0;
    const walls: Face[] = [];
    const tops: Face[] = [];
    for (const poly of polys) {
      const r = poly.map(rot);
      const sign = signedArea(r) > 0 ? 1 : -1;
      const m = r.length;
      // normales sortantes dans le plan tourné, puis ombrage lissé sur les arêtes voisines (côtes très découpées)
      const normals = r.map((a, i) => {
        const b = r[(i + 1) % m]!;
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        return [(sign * dy) / len, (-sign * dx) / len] as Pt;
      });
      const raw = normals.map(([nx, ny]) => 1 - Math.max(0, nx * 0.6 + ny * 0.8));
      const W = 4;
      const smooth = raw.map((_, i) => {
        let t = 0;
        for (let k = -W; k <= W; k++) t += raw[(i + k + m) % m]!;
        return t / (2 * W + 1);
      });
      for (let i = 0; i < m; i++) {
        const a = r[i]!, b = r[(i + 1) % m]!;
        sy += a[1]; n++;
        // un mur n'est visible que s'il regarde vers le spectateur (sud)
        if (normals[i]![1] <= 0 || h <= 0) continue;
        const pa = poly[i]!, pb = poly[(i + 1) % m]!;
        const pts = [project(pa, 0, v), project(pb, 0, v), project(pb, h, v), project(pa, h, v)];
        walls.push({ code: sh.code, kind: "wall", points: pts.map(fmt).join(" "), shade: Math.round((0.2 + 0.25 * smooth[i]!) * 20) / 20, depth: (a[1] + b[1]) / 2 });
      }
      tops.push({ code: sh.code, kind: "top", points: poly.map((p) => fmt(project(p, h, v))).join(" "), shade: 0, depth: 0 });
    }
    walls.sort((x, y) => x.depth - y.depth);
    groups.push({ depth: n ? sy / n : 0, faces: [...walls, ...tops] });
  }
  groups.sort((x, y) => x.depth - y.depth);
  return groups.flatMap((g) => g.faces);
}

/** Cadre (viewBox) qui contient la scène, hauteurs comprises. */
export function sceneBox(shapes: { d: string }[], maxH: number, v: View, pad = 8): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const sh of shapes) for (const poly of parsePolys(sh.d)) for (const p of poly) {
    for (const z of [0, maxH]) { const [x, y] = project(p, z, v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
}
