/** Charte graphique d'un rapport : les couleurs du logo de la compagnie, et une couverture dessinée à partir de ses vrais chiffres. */
import { xml } from "./docx";
import type { Entite } from "./benchmark";

export interface Charte {
  /** Couleur pleine de la marque : texte blanc lisible dessus (4,5:1 au moins). */
  fond: string;
  /** Deuxième couleur du logo, telle quelle : filets et dessin, jamais du texte. */
  accent: string;
  sombre: string; moyen: string; doux: string;
}
export interface Anneau { nom: string; texte: string; valeur: number }
export interface Couverture {
  chiffres: { nom: string; valeur: string }[]; anneaux: Anneau[];
  /** Ce que montre le dessin de couverture, et le statut du document. */
  legende: string; statut: string;
}

const rvb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** Mélange de deux couleurs : part `k` de la seconde. */
export const melange = (a: string, b: string, k: number) => { const y = rvb(b); return hex(rvb(a).map((v, i) => v * (1 - k) + y[i]! * k)); };
const lum = (h: string) => { const [r, v, b] = rvb(h).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * v! + 0.0722 * b!; };
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

/** La couleur principale du logo sert de fond si le blanc y est lisible ; sinon la seconde ; sinon la principale assombrie. */
export function charteDe(e: Pick<Entite, "couleur">): Charte {
  const c = e.couleur, s = c.secondaire;
  const de = (fond: string, accent: string | null): Charte => ({
    fond, accent: accent && contraste(accent, fond) >= 1.25 ? accent : melange(fond, "#ffffff", 0.55),
    sombre: melange(fond, "#000000", 0.32), moyen: melange(fond, "#ffffff", 0.84), doux: melange(fond, "#ffffff", 0.945),
  });
  if (!c.logo) return de("#0a1a3f", "#6e9bff"); // toutes les compagnies : couleurs de l'observatoire
  if (contraste(c.logo, "#ffffff") >= 4.5) return de(c.logo, s?.logo ?? null);
  if (s && contraste(s.logo, "#ffffff") >= 4.5) return de(s.logo, c.logo);
  return de(s ? s.clair : c.clair, c.logo);
}

/** Anneaux du portefeuille : un arc par branche (ou par exercice), le plus grand fait trois quarts de tour. */
function anneaux(k: Couverture, c: Charte, rtl: boolean, g: { cx: number; cy: number; r: number; e: number; pas: number; police: number }): string {
  const s = rtl ? -1 : 1, { cx, cy, e } = g;
  const pt = (r: number, a: number) => `${(cx + s * r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)}`;
  const arc = (r: number, a: number, couleur: string, o: number) => `<path d="M${pt(r, 0)} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} ${rtl ? 0 : 1} ${pt(r, a)}" fill="none" stroke="${couleur}" stroke-opacity="${o}" stroke-width="${e}"/>`;
  const plein = 1.5 * Math.PI, max = Math.max(...k.anneaux.map((a) => a.valeur), 1e-9), opac = [1, 0.92, 0.74, 0.58, 0.44, 0.32];
  return k.anneaux.slice(0, 6).map((a, i) => {
    const r = g.r - i * g.pas, x = cx - s * 20, y = cy - r + 5.5;
    return arc(r, plein, "#ffffff", 0.1) + arc(r, Math.max(0.03, (a.valeur / max) * plein), i ? "#ffffff" : c.accent, opac[i]!) +
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${g.police}" fill="#ffffff" text-anchor="end"${rtl ? ' direction="rtl" ' : ""}>${xml(a.nom)}\u00a0\u00a0<tspan font-weight="700">${xml(rtl ? `\u2066${a.texte.replace(/\u200e/g, "")}\u2069` : a.texte)}</tspan></text>`;
  }).join("");
}

interface Fond { W: number; H: number; bande: number; filet: number; marge: number; cx: number; cy: number; r: number; e: number; pas: number; police: number; ondes: number[]; chiffres: { y: number; l: number } }
const A4: Fond = { W: 840, H: 1188, bande: 224, filet: 12, marge: 72, cx: 566, cy: 742, r: 222, e: 25, pas: 34, police: 16, ondes: [300, 392, 498, 618], chiffres: { y: 992, l: 696 } };
/** Diapositive 13,33 × 7,5 pouces : 96 unités par pouce. */
export const PAYSAGE: Fond = { W: 1280, H: 720, bande: 138, filet: 9, marge: 58, cx: 1000, cy: 436, r: 208, e: 23, pas: 31, police: 15, ondes: [290, 380, 486, 606], chiffres: { y: 556, l: 640 } };

/** Fond de couverture : bande blanche du logo, aplat de la marque, anneaux du portefeuille. `dessus` : textes ajoutés au dessin. */
export function svgCouverture(k: Couverture, c: Charte, rtl: boolean, police = "Arial, Helvetica, sans-serif", f: Fond = A4, dessus = ""): string {
  const { W, H } = f, cx = rtl ? W - f.cx : f.cx, haut = f.bande + f.filet;
  const ondes = f.ondes.map((r, i) => `<circle cx="${cx}" cy="${f.cy}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="${0.11 - i * 0.02}" stroke-width="1.5"/>`).join("");
  // filets des chiffres clés : colonnes de même largeur
  const col = f.chiffres.l / Math.max(1, k.chiffres.length), filets = k.chiffres.map((_, i) => `<rect x="${(rtl ? W - f.marge - i * col - col + 20 : f.marge + i * col).toFixed(1)}" y="${f.chiffres.y}" width="${(col - 20).toFixed(1)}" height="2.5" fill="${c.accent}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(k.legende)}" font-family="${police}" style="direction:ltr"><defs><linearGradient id="fd" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${c.fond}"/><stop offset="1" stop-color="${c.sombre}"/></linearGradient><clipPath id="cl"><rect y="${haut}" width="${W}" height="${H - haut}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#ffffff"/><rect y="${f.bande}" width="${W}" height="${f.filet}" fill="${c.accent}"/><rect y="${haut}" width="${W}" height="${H - haut}" fill="url(#fd)"/><g clip-path="url(#cl)">${ondes}</g>${anneaux(k, c, rtl, { ...f, cx })}${filets}${dessus}</svg>`;
}

/** Titre de couverture en paysage, coupé en deux lignes au plus. */
export function titrePaysage(titre: string): { lignes: string[]; taille: number } {
  const taille = titre.length > 30 ? 34 : titre.length > 16 ? 42 : 58, max = Math.floor(600 / (taille * 0.6));
  const lignes: string[] = [""];
  for (const mot of titre.split(" ")) { const l = `${lignes.at(-1)} ${mot}`.trim(); if (l.length > max && lignes.at(-1) && lignes.length < 2) lignes.push(mot); else lignes[lignes.length - 1] = l; }
  return { lignes, taille };
}

/** Couverture paysage complète, textes compris (feuille Excel : rien ne peut s'écrire par-dessus une image). */
export function svgCouverturePaysage(k: Couverture, c: Charte, rtl: boolean, x: { titre: string; sous: string; mention: string; site: string }): string {
  const f = PAYSAGE, X = (v: number) => (rtl ? f.W - v : v);
  const tx = (v: number, y: number, s: string, t: number, o = "", fill = "#ffffff") => `<text x="${X(v)}" y="${y}" font-size="${t}" fill="${fill}"${rtl ? ' direction="rtl"' : ""} ${o}>${xml(s)}</text>`;
  const { lignes, taille } = titrePaysage(x.titre), y1 = 218, y2 = y1 + (lignes.length - 1) * taille * 1.12, col = f.chiffres.l / Math.max(1, k.chiffres.length);
  const mots = k.statut.split(" "), st: string[] = [""];
  for (const m of mots) { const l = `${st.at(-1)} ${m}`.trim(); if (l.length > 105) st.push(m); else st[st.length - 1] = l; }
  const dessus = tx(f.W - f.marge, 76, x.site, 17, 'text-anchor="end"', "#4a5878") + lignes.map((l, i) => tx(f.marge, y1 + i * taille * 1.12, l, taille, 'font-weight="700"')).join("") +
    tx(f.marge, y2 + 40, x.sous, 21) + tx(f.marge, y2 + 70, x.mention, 21) +
    k.chiffres.map((z, i) => tx(f.marge + i * col, 582, z.nom, 14) + tx(f.marge + i * col, 612, rtl ? `\u200f${z.valeur}` : z.valeur, 25, 'font-weight="700"')).join("") +
    st.map((l, i) => tx(f.marge, 664 + i * 16, l, 11.5)).join("");
  return svgCouverture(k, c, rtl, undefined, f, dessus);
}
