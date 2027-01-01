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
export function charteDe(e: Entite): Charte {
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

/** Fond de couverture A4 (840 × 1188) : bande blanche du logo, aplat de la marque, anneaux du portefeuille. */
export function svgCouverture(k: Couverture, c: Charte, rtl: boolean, police = "Arial, Helvetica, sans-serif"): string {
  const W = 840, H = 1188, cx = rtl ? W - 566 : 566, cy = 742, R = 222, e = 25, pas = 34, s = rtl ? -1 : 1;
  const pt = (r: number, a: number) => `${(cx + s * r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)}`;
  const arc = (r: number, a: number, couleur: string, o: number) => `<path d="M${pt(r, 0)} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} ${rtl ? 0 : 1} ${pt(r, a)}" fill="none" stroke="${couleur}" stroke-opacity="${o}" stroke-width="${e}"/>`;
  const plein = 1.5 * Math.PI, max = Math.max(...k.anneaux.map((a) => a.valeur), 1e-9);
  const opac = [1, 0.92, 0.74, 0.58, 0.44, 0.32];
  const anneaux = k.anneaux.slice(0, 6).map((a, i) => {
    const r = R - i * pas, x = cx - s * 20, y = cy - r + 5.5;
    return arc(r, plein, "#ffffff", 0.1) + arc(r, Math.max(0.03, (a.valeur / max) * plein), i ? "#ffffff" : c.accent, opac[i]!) +
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="16" fill="#ffffff" text-anchor="end"${rtl ? ' direction="rtl" ' : ""}>${xml(a.nom)}\u00a0\u00a0<tspan font-weight="700">${xml(rtl ? `\u2066${a.texte.replace(/\u200e/g, "")}\u2069` : a.texte)}</tspan></text>`;
  }).join("");
  const ondes = [300, 392, 498, 618].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="${0.11 - i * 0.02}" stroke-width="1.5"/>`).join("");
  // filets des chiffres clés : colonnes de même largeur entre les marges de 18 mm (4 unités par mm)
  const col = 696 / Math.max(1, k.chiffres.length), filets = k.chiffres.map((_, i) => `<rect x="${(rtl ? W - 72 - i * col - col + 20 : 72 + i * col).toFixed(1)}" y="992" width="${(col - 20).toFixed(1)}" height="2.5" fill="${c.accent}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(k.legende)}" font-family="${police}" style="direction:ltr"><defs><linearGradient id="fd" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${c.fond}"/><stop offset="1" stop-color="${c.sombre}"/></linearGradient><clipPath id="cl"><rect y="236" width="${W}" height="${H - 236}"/></clipPath></defs><rect width="${W}" height="${H}" fill="#ffffff"/><rect y="224" width="${W}" height="12" fill="${c.accent}"/><rect y="236" width="${W}" height="${H - 236}" fill="url(#fd)"/><g clip-path="url(#cl)">${ondes}</g>${anneaux}${filets}</svg>`;
}
