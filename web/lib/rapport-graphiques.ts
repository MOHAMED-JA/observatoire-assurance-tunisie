/** Graphiques du rapport d'analyse, dessinés en SVG : les mêmes dans la page imprimée, le PDF, le Word et le PowerPoint. */
import { xml } from "./docx";
import type { Graphique } from "./rapport";

export interface Teintes { fond: string; encre: string; encre2: string; trait: string; marque: string; ref: string; bon: string; mauvais: string }
export const TEINTES: Omit<Teintes, "marque"> = { fond: "#ffffff", encre: "#0b1630", encre2: "#4a5878", trait: "#d7deea", ref: "#9aa6bd", bon: "#1f8a4c", mauvais: "#c43d36" };
export const LARGEUR = 680;

/** Coupe un libellé en lignes d'au plus `max` signes, sur les espaces. */
export function couper(s: string, max: number, lignes = 3): string[] {
  const out: string[] = [];
  for (const mot of s.split(" ")) {
    const d = out.length - 1;
    if (d >= 0 && (out[d]!.length + mot.length + 1 <= max || out.length === lignes)) out[d] += ` ${mot}`;
    else out.push(mot);
  }
  return out;
}

export function hauteur(g: Graphique): number {
  return g.type === "rang" ? 34 + g.valeurs.length * 19 : g.type === "cascade" ? 290 : 236;
}

/** Image SVG complète d'un graphique. En arabe, tout se lit de droite à gauche. */
export function svgGraphique(g: Graphique, titre: string, c: Teintes, rtl = false, police = "Arial, Helvetica, sans-serif"): string {
  const W = LARGEUR, H = hauteur(g), out: string[] = [];
  const mir = (x: number, w = 0) => (rtl ? W - x - w : x);
  const rect = (x: number, y: number, w: number, h: number, fill: string, r = 2) =>
    out.push(`<rect x="${mir(x, w).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0.6, w).toFixed(1)}" height="${Math.max(0.6, h).toFixed(1)}" rx="${r}" fill="${fill}"/>`);
  const trait = (x1: number, y1: number, x2: number, y2: number, couleur: string, pointille = false) =>
    out.push(`<line x1="${mir(x1).toFixed(1)}" y1="${y1.toFixed(1)}" x2="${mir(x2).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${couleur}" stroke-width="1"${pointille ? ' stroke-dasharray="4 3"' : ""}/>`);
  // avec direction="rtl", « start » est le bord droit : le même ancrage sert dans les deux sens de lecture
  const texte = (x: number, y: number, s: string, o: { a?: "start" | "middle" | "end"; t?: number; gras?: boolean; fill?: string } = {}) =>
    out.push(`<text x="${mir(x).toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.t ?? 11}"${o.gras ? ' font-weight="700"' : ""} fill="${o.fill ?? c.encre}" text-anchor="${o.a ?? "start"}"${rtl ? ' direction="rtl"' : ""}>${xml(rtl && /^[+−-]?\d/.test(s.replace(/[\u200e\u2066]/g, "")) ? `\u2066${s}\u2069` : s)}</text>`); // un nombre garde son signe à gauche

  if (g.type === "rang") {
    const gauche = 190, droite = 92, larg = W - gauche - droite, haut = 24;
    const tri = g.valeurs.map(Math.abs).sort((p, q) => q - p);
    // une valeur hors norme est coupée (biseau) pour que les autres barres restent lisibles ; son chiffre exact est écrit
    const borne = tri.length > 3 && tri[0]! > 1.6 * tri[2]! ? 1.15 * tri[2]! : tri[0]!;
    const lim = (v: number) => Math.max(-borne, Math.min(borne, v));
    const lo = Math.min(0, ...g.valeurs.map(lim)), hi = Math.max(0, ...g.valeurs.map(lim), lim(g.ref ?? 0));
    const X = (v: number) => gauche + ((lim(v) - lo) / (hi - lo || 1)) * larg;
    g.valeurs.forEach((v, k) => {
      const y = haut + k * 19, moi = k === g.focus, a = X(0), z = X(v), fin = Math.max(a, z);
      texte(gauche - 8, y + 12, g.etiquettes[k]!.length > 30 ? `${g.etiquettes[k]!.slice(0, 29)}…` : g.etiquettes[k]!, { a: "end", t: 10.5, gras: moi, fill: moi ? c.encre : c.encre2 });
      rect(Math.min(a, z), y + 2, Math.abs(z - a), 13, moi || g.focus < 0 ? c.marque : c.ref);
      if (Math.abs(v) > borne) for (const d of [14, 20]) { const bx = mir(z - (v > 0 ? d : -d)); out.push(`<path d="M${(bx - 2).toFixed(1)} ${y + 17} l4 -17" stroke="${c.fond}" stroke-width="2.5"/>`); }
      texte(fin + 5, y + 12.5, g.textes[k]!, { t: 10.5, gras: moi });
    });
    if (g.ref !== null) {
      const x = X(g.ref);
      trait(x, 18, x, haut + g.valeurs.length * 19, c.encre, true);
      texte(Math.min(Math.max(x, 120), W - 120), 12, g.refTexte, { a: "middle", t: 10.5, fill: c.encre2 });
    }
  } else if (g.type === "barres") {
    const haut = 42, bas = H - 42, n = g.etiquettes.length, pas = (W - 20) / n, m = g.series.length;
    const vs = g.series.flatMap((s) => s.valeurs).filter((v): v is number => v !== null);
    const lo = Math.min(0, ...vs), hi = Math.max(0, ...vs), Y = (v: number) => bas - ((v - lo) / (hi - lo || 1)) * (bas - haut);
    const lb = Math.min(46, (pas * 0.74) / m);
    g.series.forEach((s, j) => {
      const coul = s.marque ? c.marque : c.ref, x0 = 10 + j * 230;
      if (m > 1) { rect(x0, 8, 11, 11, coul); texte(x0 + 17, 18, s.nom.length > 32 ? `${s.nom.slice(0, 31)}…` : s.nom, { fill: c.encre2 }); }
      s.valeurs.forEach((v, k) => {
        const x = 10 + pas * k + (pas - lb * m) / 2 + lb * j;
        if (v === null) { texte(x + lb / 2, Y(0) - 5, s.textes[k]!, { a: "middle", t: 9, fill: c.encre2 }); return; }
        rect(x + 1, Math.min(Y(v), Y(0)), lb - 2, Math.abs(Y(v) - Y(0)), coul);
        texte(x + lb / 2, (v >= 0 ? Y(v) : Y(0)) - 4, s.textes[k]!, { a: "middle", t: lb < 40 ? 9 : 10, gras: s.marque });
      });
    });
    trait(8, Y(0), W - 8, Y(0), c.encre2);
    g.etiquettes.forEach((e, k) => couper(e, 15, 2).forEach((l, q) => texte(10 + pas * (k + 0.5), H - 24 + q * 12, l, { a: "middle", fill: c.encre2, t: 10.5 })));
  } else {
    const haut = 22, bas = H - 52, n = g.valeurs.length, pas = (W - 12) / n;
    let cumul = 0;
    const pts = g.valeurs.map((v, k) => { const de = g.totaux[k] ? 0 : cumul; cumul = g.totaux[k] ? v : cumul + v; return [de, cumul] as const; });
    const lo = Math.min(0, ...pts.flat()), hi = Math.max(0, ...pts.flat()), Y = (v: number) => bas - ((v - lo) / (hi - lo || 1)) * (bas - haut);
    pts.forEach(([de, a], k) => {
      const x = 6 + pas * k, y = Math.min(Y(de), Y(a));
      rect(x + 4, y, pas - 8, Math.abs(Y(de) - Y(a)), g.totaux[k] ? c.marque : g.valeurs[k]! >= 0 ? c.bon : c.mauvais);
      if (k < n - 1) trait(x + 4, Y(a), x + pas + 4, Y(a), c.encre2, true);
      texte(x + pas / 2, y - 5, `${!g.totaux[k] && g.valeurs[k]! > 0 ? "+" : ""}${g.textes[k]!.replace(/\u200e/g, "")}`, { a: "middle", t: 10, gras: true });
      couper(g.etiquettes[k]!, Math.max(9, Math.round(pas / 5.4)), 4).forEach((l, q) => texte(x + pas / 2, H - 40 + q * 11, l, { a: "middle", t: 9, fill: c.encre2 }));
    });
    trait(4, Y(0), W - 4, Y(0), c.encre2);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(titre)}" font-family="${police}" style="direction:ltr;max-width:100%;height:auto"><rect width="${W}" height="${H}" fill="${c.fond}"/>${out.join("")}</svg>`;
}

/** Le même graphique en image PNG (Word, PowerPoint). Null hors navigateur. */
export async function pngGraphique(svg: string, echelle = 2): Promise<{ octets: Uint8Array<ArrayBuffer>; data: string } | null> {
  if (typeof document === "undefined") return null;
  const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg)!;
  const img = new Image();
  await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error("svg")); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
  const c = Object.assign(document.createElement("canvas"), { width: Number(w) * echelle, height: Number(h) * echelle });
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const data = c.toDataURL("image/png");
  return { data, octets: Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (z) => z.charCodeAt(0)) };
}
