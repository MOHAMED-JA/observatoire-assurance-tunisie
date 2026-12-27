/** Dessins du cours : pièces communes aux 24 scènes. Tout est tracé ici, sans image extérieure ; chaque pièce rend un fragment SVG. */
export const C = {
  encre: "#22313f", ciel: "#cfe8f3", brume: "#e9f4f9", bleu: "#2f6fb7", bleuNuit: "#24364b", corail: "#e8543f", soleil: "#f7c548", olive: "#6f9155", feuille: "#5c7f46",
  sable: "#f3dfb8", dune: "#e9cf9f", mer: "#6fb3cf", ecume: "#a9d6e6", route: "#5a6570", chaux: "#fff", ombre: "#e3ecf2", creme: "#f7ede0", bois: "#a9764a", boisF: "#7a5a3c", gris: "#9fb0bf", grisF: "#5d7084",
} as const;
const P = { clair: "#f0c39d", mat: "#d99f73", brun: "#b97a50" };

export const r = (x: number, y: number, w: number, h: number, f: string, rx = 0, plus = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${plus}/>`;
export const p = (d: string, f: string, plus = "") => `<path d="${d}" fill="${f}" ${plus}/>`;
export const l = (d: string, c: string, e = 4, plus = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
export const o = (x: number, y: number, ray: number, f: string, plus = "") => `<circle cx="${x}" cy="${y}" r="${ray}" fill="${f}" ${plus}/>`;
export const g = (x: number, y: number, s: number, d: string, plus = "") => `<g transform="translate(${x} ${y}) scale(${s})" ${plus}>${d}</g>`;
/** Miroir gauche-droite autour de x. */
export const miroir = (x: number, y: number, s: number, d: string) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})">${d}</g>`;
export const t = (x: number, y: number, s: number, x_: string, f: string = C.encre, a = "middle", w = 700) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${a}" fill="${f}" font-family="'Bricolage Grotesque Variable','Bricolage Grotesque',sans-serif" letter-spacing="-.01em">${x_}</text>`;

export const maison = (x: number, y: number, w: number, h: number, q: { dome?: boolean; porte?: number; fen?: [number, number][]; nuit?: boolean } = {}) => {
  const a = q.nuit ? "#8fa3b8" : C.chaux, b = q.nuit ? "#7c91a7" : C.ombre, c = q.nuit ? "#34577f" : C.bleu, R = w * 0.36;
  return g(x, y, 1, r(0, 0, w, h, a) + r(w * 0.72, 0, w * 0.28, h, b)
    + (q.dome ? p(`M${w * 0.14} 0.5A${R} ${R} 0 0 1 ${w * 0.86} 0.5Z`, a) + p(`M${w * 0.62} 0.5V${-R * 0.94}A${R} ${R} 0 0 1 ${w * 0.86} 0.5Z`, b) : r(-4, -7, w + 8, 8, a) + r(w * 0.72, -7, w * 0.28 + 4, 8, b))
    + (q.porte ? p(`M${q.porte} ${h}V${h - 34}A12 12 0 0 1 ${q.porte + 24} ${h - 34}V${h}Z`, c) + o(q.porte + 18, h - 18, 1.8, C.soleil) : "")
    + (q.fen ?? []).map(([i, j]) => r(i, j, 17, 22, c, 1) + l(`M${i + 8.5} ${j}V${j + 22}M${i} ${j + 11}H${i + 17}`, a, 1.6)).join(""));
};
export const auto = (x: number, y: number, s = 1, c: string = C.soleil) => g(x, y, s, p("M8 38C8 28 14 25 26 24L42 8C45 4 49 3 54 3H88C94 3 98 5 102 9L116 24C130 25 138 29 138 38V46H8Z", c)
  + p("M36 24L48 11C49 10 51 9 53 9H68V24ZM74 9H87C91 9 94 10 97 13L107 24H74Z", "#eaf6fb") + roue(38, 46, 13) + roue(110, 46, 13) + r(130, 31, 8, 6, "#fff", 2) + r(8, 31, 6, 7, C.corail, 2) + l("M71 28V42M58 30H64M80 30H86", C.encre, 1.6, 'opacity=".5"'));
const roue = (x: number, y: number, R: number) => o(x, y, R, C.encre) + o(x, y, R * 0.42, "#fff");
export const camionnette = (x: number, y: number, s = 1, c: string = C.chaux, d = "") => g(x, y, s, p("M4 6A6 6 0 0 1 10 0H104C112 0 118 4 122 11L132 30L148 36C153 38 156 42 156 47V66H4Z", c) + p("M104 9H110C113 9 115 11 117 14L125 31H104Z", "#bfe0ee") + r(4, 56, 152, 10, C.grisF, 2) + roue(36, 68, 14) + roue(126, 68, 14) + r(149, 46, 7, 6, C.soleil, 2) + d);
export const camion = (x: number, y: number, s = 1, c: string = C.corail, d = "") => g(x, y, s, r(0, 0, 176, 84, C.creme, 3) + d + r(0, 84, 246, 9, C.encre, 2) + p("M184 22H222C228 22 231 25 233 30L242 54V88H184Z", c) + p("M194 31H219C222 31 224 33 225 36L231 54H194Z", "#bfe0ee") + r(234, 68, 9, 8, C.soleil, 2) + roue(36, 95, 16) + roue(72, 95, 16) + roue(210, 95, 16));
export const cargo = (x: number, y: number, s = 1) => g(x, y, s, [[26, 4, C.corail], [50, 4, C.soleil], [74, 4, C.bleu], [38, -14, C.olive], [62, -14, C.corail]].map(([a, b, c]) => r(a as number, b as number, 22, 16, c as string)).join("") + p("M104 20V-14H124V20Z", "#fff") + r(108, -9, 12, 6, C.bleu) + p("M0 20H138L128 42H14Z", C.encre));
export const barque = (x: number, y: number, s = 1, c: string = C.bleu) => g(x, y, s, p("M-30 0H34L24 15H-20Z", c) + r(-31, -3, 66, 4, C.chaux, 1) + r(-12, -19, 20, 17, C.chaux, 1) + r(-8, -15, 12, 7, C.bleuNuit, 1) + l("M14 -3V-32M14 -32L30 -5", C.encre, 1.8));
export const arbre = (x: number, y: number, s = 1) => g(x, y, s, l("M-4 0C-2 -18 -10 -26 -12 -38M2 0C2 -20 10 -28 14 -40", C.boisF, 6) + `<ellipse cx="-16" cy="-48" rx="24" ry="18" fill="${C.olive}"/><ellipse cx="16" cy="-52" rx="26" ry="20" fill="${C.feuille}"/><ellipse cx="0" cy="-66" rx="24" ry="17" fill="${C.olive}"/>`);
export const palmier = (x: number, y: number, s = 1) => g(x, y, s, l("M0 0C4 -30 2 -58 -4 -88", C.bois, 9) + [[-46, -78], [-34, -112], [0, -126], [34, -108], [40, -76]].map(([a, b], i) => p(`M-4 -88Q${a! * 0.45 - 6} ${b! - 14} ${a} ${b! + 6}Q${a! * 0.5} ${b! + 10} -4 -88Z`, i % 2 ? C.feuille : C.olive)).join("") + o(-8, -86, 5, C.soleil) + o(1, -83, 5, "#d99a2b"));
export const nuage = (x: number, y: number, s: number, c = "#fff") => g(x, y, s, o(40, 40, 28, c) + o(78, 28, 36, c) + o(118, 42, 27, c) + r(38, 40, 82, 29, c));
export const pluie = (xs: [number, number][], c = "#7fb4d3") => xs.map(([x, y]) => l(`M${x} ${y}l-8 26`, c, 4)).join("");
export const flamme = (x: number, y: number, s = 1) => g(x, y, s, p("M-44 0C-56 -30 -32 -36 -36 -64C-18 -50 -18 -34 -10 -30C-2 -48 -6 -60 6 -78C14 -52 28 -50 26 -30C34 -36 36 -44 38 -52C54 -34 50 -16 44 0Z", C.corail) + p("M-24 0C-30 -16 -16 -20 -14 -32C-4 -22 -2 -16 4 -20C8 -26 8 -32 10 -36C22 -22 26 -10 20 0Z", C.soleil));
export const fumee = (x: number, y: number, s = 1, c: string = C.grisF, a = 0.8) => g(x, y, s, p("M-20 0C-40 -22 2 -32 -20 -56C-30 -68 -14 -76 -20 -96H20C32 -80 6 -70 20 -50C30 -34 16 -22 18 0Z", c), `opacity="${a}"`);
export const parasol = (cx: number, haut: number, R: number, pied: number, crosse = true) => {
  const n = 6, y = haut + R * 0.72, xs = Array.from({ length: n + 1 }, (_, i) => cx - R + (2 * R * i) / n), e = Math.max(3.5, R / 43), k = (v: number) => cx + (v - cx) * 1.04;
  return (crosse ? l(`M${cx} ${haut}V${pied - 16}A16 16 0 0 0 ${cx + 32} ${pied - 16}`, C.encre, e) : l(`M${cx} ${haut}V${pied}`, C.encre, e))
    + xs.slice(0, n).map((a, i) => { const b = xs[i + 1]!; return p(`M${cx} ${haut}C${cx + (a - cx) * 0.62} ${haut + R * 0.02} ${k(a)} ${haut + R * 0.34} ${a} ${y}Q${(a + b) / 2} ${y - R * 0.073} ${b} ${y}C${k(b)} ${haut + R * 0.34} ${cx + (b - cx) * 0.62} ${haut + R * 0.02} ${cx} ${haut}Z`, i % 2 ? C.creme : C.corail); }).join("")
    + l(`M${cx} ${haut}V${haut - R * 0.066}`, C.encre, e);
};
/** Feuille imprimée : `n` lignes grises, puis ce qu'on y pose. */
export const feuille = (x: number, y: number, w: number, h: number, n: number, d = "", a = 0, fond: string = C.chaux) => `<g transform="translate(${x} ${y}) rotate(${a})">${r(0, 0, w, h, fond, 2)}${Array.from({ length: n }, (_, i) => r(w * 0.12, h * 0.14 + (i * h * 0.78) / n, w * (i % 3 === 2 ? 0.5 : 0.76), Math.max(1.6, h * 0.03), "#b9c6d2", 1)).join("")}${d}</g>`;
export const bulle = (x: number, y: number, w: number, h: number, vers: [number, number], d = "", f: string = C.chaux) => p(`M${x + w / 2 - 12} ${y + h - 2}L${vers[0]} ${vers[1]}L${x + w / 2 + 12} ${y + h - 2}Z`, f) + r(x, y, w, h, f, 14) + d;
export const bureau = (x: number, y: number, w: number, h: number, c: string = C.bois) => r(x + 12, y + 8, w - 24, h, C.boisF) + r(x + 12, y + 8, w - 24, 8, "#64482f") + r(x, y, w, 12, c, 3);
export const portable = (x: number, y: number, s = 1) => g(x, y, s, p("M-34 0L-28 -44A4 4 0 0 1 -24 -47H24A4 4 0 0 1 28 -44L34 0Z", "#8496a6") + o(0, -24, 4, "#dfe8ee") + r(-40, -3, 80, 5, C.grisF, 2));
export const horloge = (x: number, y: number, R: number, h: number, m: number) => { const b = (a: number, k: number) => `L${(x + R * k * Math.sin(a)).toFixed(1)} ${(y - R * k * Math.cos(a)).toFixed(1)}`, am = (m / 60) * 2 * Math.PI, ah = ((h % 12) / 12) * 2 * Math.PI + am / 12; return o(x, y, R, C.encre) + o(x, y, R * 0.84, "#fff") + l(`M${x} ${y}${b(ah, 0.45)}`, C.encre, R * 0.11) + l(`M${x} ${y}${b(am, 0.65)}`, C.corail, R * 0.08); };

type Bras = [number, number, number, number];
export interface Perso { peau?: keyof typeof P; tete?: "court" | "long" | "voile" | "gris" | "boucle" | "toque" | "chignon"; cheveux?: string; haut?: string; bas?: string; barbe?: boolean; lunettes?: boolean; assis?: boolean; g?: Bras; d?: Bras }
/** Personnage : (0, 0) est à la taille. `g` et `d` : coude puis main, relatifs à la taille. */
export const perso = (x: number, y: number, s: number, q: Perso, devant = "") => {
  const peau = P[q.peau ?? "mat"], h = q.haut ?? C.bleu, tete = q.tete ?? "court", ch = q.cheveux ?? (tete === "gris" ? "#a9b4be" : "#2b211c");
  const bras = ([a, b, c, d]: Bras, cote: number) => l(`M${cote * 21} -51L${a} ${b}L${c} ${d}`, h, 12) + l(`M${c} ${d}l0.1 0`, peau, 12);
  return g(x, y, s,
    (q.assis ? "" : l("M-11 -4L-12 62M11 -4L12 62", q.bas ?? C.encre, 16, 'stroke-linecap="butt"') + p("M-24 70V64A5 5 0 0 1 -19 59H-4V70ZM24 70V64A5 5 0 0 0 19 59H4V70Z", C.encre))
    + (tete === "long" ? r(-21, -106, 42, 52, ch, 18) : tete === "voile" ? p("M-24 -92A24 25 0 0 1 24 -92C24 -76 30 -62 32 -50H-32C-30 -62 -24 -76 -24 -92Z", ch) : tete === "chignon" ? o(0, -117, 11, ch) : "")
    + p("M-26 4V-46A18 18 0 0 1 -8 -64H8A18 18 0 0 1 26 -46V4Z", h) + r(-7, -76, 14, 17, peau, 6) + p("M-9 -64A9 8 0 0 0 9 -64Z", peau)
    + `<ellipse cx="0" cy="-90" rx="16.5" ry="18.5" fill="${peau}"/>`
    + (tete === "voile" ? p("M-19 -84C-20 -104 -12 -110 0 -110C12 -110 20 -104 19 -84C18 -98 12 -103 0 -103C-12 -103 -18 -98 -19 -84Z", ch) + p("M-17 -80C-13 -70 13 -70 17 -80L23 -58C10 -50 -10 -50 -23 -58Z", ch)
      : tete === "toque" ? r(-17, -112, 34, 12, "#fff", 2) + o(-12, -120, 11, "#fff") + o(12, -120, 11, "#fff") + o(0, -125, 13, "#fff")
      : tete === "boucle" ? [[-15, -98], [-9, -108], [2, -111], [12, -106], [17, -97]].map(([a, b]) => o(a!, b!, 8.5, ch)).join("")
      : p("M-18 -88C-20 -106 -10 -112 1 -112C13 -112 20 -104 18 -88C15 -92 14 -98 10 -101C2 -97 -10 -98 -13 -99C-15 -96 -16 -92 -18 -88Z", ch))
    + (q.barbe ? p("M-16.5 -88C-16 -66 16 -66 16.5 -88C12 -78 8 -80 0 -80C-8 -80 -12 -78 -16.5 -88Z", ch) : "")
    + (q.lunettes ? `<g fill="none" stroke="${C.encre}" stroke-width="1.8"><circle cx="-7" cy="-90" r="5.2"/><circle cx="7" cy="-90" r="5.2"/><path d="M-1.8 -90H1.8"/></g>` : "")
    + devant + bras(q.g ?? [-31, -28, -26, -4], -1) + bras(q.d ?? [31, -28, 26, -4], 1));
};
/** Tête et épaules vues de dos, pour un public. */
export const dos = (x: number, y: number, s: number, h: string, ch = "#2b211c") => g(x, y, s, p("M-34 40V10A20 20 0 0 1 -14 -10H14A20 20 0 0 1 34 10V40Z", h) + r(-7, -20, 14, 14, P.mat) + `<ellipse cx="0" cy="-34" rx="18" ry="20" fill="${ch}"/>`);
