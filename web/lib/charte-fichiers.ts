/**
 * Habillage commun des fichiers PowerPoint et Excel (Benchmark et « Mon tableau de bord ») : couleurs et logo de la
 * compagnie, couverture, sommaire cliquable, en-têtes, et mise en conformité des archives Office.
 */
import { inkOn, type Entite } from "./benchmark";
import type { SiteLocale } from "./format";
import { charteDe, contraste, PAYSAGE, svgCouverture, svgCouverturePaysage, titrePaysage, type Charte, type Couverture } from "./rapport-charte";
import { pngGraphique } from "./rapport-graphiques";

export type Theme = "sombre" | "clair";
/** Ce dont la charte a besoin : un nom et les couleurs d'un logo. */
export type Porteur = Pick<Entite, "nom" | "couleur">;
export interface Logo { data: string; ratio: number; px: number }

// ------------------------------------------------------------------------------------------- couleurs
export const hex = (c: string) => c.replace("#", "").toUpperCase();
export function mix(a: string, b: string, w: number): string {
  const p = (c: string) => [0, 2, 4].map((i) => parseInt(hex(c).slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return x.map((c, i) => Math.round(c * (1 - w) + y[i]! * w).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export interface Palette {
  bg: string; surface: string; head: string; headInk: string; ink: string; ink2: string; line: string;
  brand: string; brandInk: string; brandSoft: string; brand2: string; good: string; mid: string; bad: string; heatInk: string;
  /** Colonne de la compagnie dans un en-tête ; ligne de référence ; une ligne sur deux. */
  focusHead: string; focusHeadInk: string; ref: string; refInk: string; zebra: string;
}

/** Encre d'un aplat : celle du site, ou noir/blanc quand une couleur moyenne ne lui laisse pas 4,5:1. */
export const encre = (fond: string) => hex([inkOn(fond), "#ffffff", "#000000"].find((c) => contraste(c, fond) >= 4.5) ?? "#000000");

/** Palette de l'export : la charte du logo (la même que le Word et le PDF), sur fond blanc ou sur fond sombre teinté. */
export function palette(e: Porteur, theme: Theme): Palette {
  const ch = charteDe(e), fond = hex(ch.fond), accent = hex(ch.accent), commun = { brand2: accent, focusHead: accent, focusHeadInk: encre(ch.accent) };
  if (theme === "clair") return { ...commun, bg: "FFFFFF", surface: "FFFFFF", head: fond, headInk: "FFFFFF", ink: "0B1630", ink2: "4A5878", line: "DFE5EF", brand: fond, brandInk: "FFFFFF",
    brandSoft: hex(ch.moyen), zebra: hex(ch.doux), ref: hex(ch.sombre), refInk: "FFFFFF", good: "CDEBD6", mid: "FFF0C2", bad: "F9CFCC", heatInk: "0B1630" };
  const surface = mix(fond, "0B0F19", 0.78);
  let brand = hex(e.couleur.sombre); // éclaircie au besoin : elle sert aussi aux titres
  while (contraste(`#${brand}`, `#${surface}`) < 4.6) brand = mix(brand, "FFFFFF", 0.06);
  const head = mix(fond, "000000", 0.3);
  return { ...commun, bg: mix(fond, "080B12", 0.88), surface, head, headInk: "F1F5FB", ink: "E8EEF8", ink2: "AAB6CF", line: mix(surface, "FFFFFF", 0.14), brand, brandInk: encre(`#${brand}`),
    brandSoft: mix(surface, brand, 0.28), zebra: mix(surface, "FFFFFF", 0.04), ref: head, refInk: "F1F5FB", good: "1E5A3A", mid: "5A4D17", bad: "6A2328", heatInk: "F1F5FB" };
}

/** Marque de l'observatoire (public/favicon.svg, sans fond) pour le rapport de toutes les compagnies. */
export const LOGO_SITE = `data:image/svg+xml,${encodeURIComponent('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#0a1a3f" d="M32 3 L57 12 V30 C57 46 46 56 32 61 C18 56 7 46 7 30 V12 Z"/><rect x="17" y="34" width="8" height="14" rx="2" fill="#6e9bff"/><rect x="28" y="26" width="8" height="22" rx="2" fill="#a9c2ff"/><rect x="39" y="17" width="8" height="31" rx="2" fill="#fff"/><circle cx="43" cy="12" r="4" fill="#e70013"/></svg>')}`;

/** Logo réduit (au plus 480 × 240 px, PNG) avec ses proportions ; null si l'image n'est pas lisible ou hors navigateur. */
export async function logoData(src: string | null, max = 480): Promise<{ data: string; ratio: number; px: number } | null> {
  if (!src || typeof document === "undefined") return null;
  try {
    const img = new Image();
    await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error("logo")); img.src = src; });
    const k = Math.min(1, max / img.naturalWidth, max / 2 / img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL("image/png"), ratio: c.width / c.height, px: c.width };
  } catch { return null; }
}

/** Position d'une image de proportions `ratio` centrée dans une boîte, sans déformation. */
export function fit(ratio: number, box: { x: number; y: number; w: number; h: number }) {
  const w = Math.min(box.w, box.h * ratio), h = w / ratio;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

// ------------------------------------------------------------------------------------- archives Office
/** Types officiels : c'est sur eux, pas sur l'extension, que les téléphones choisissent l'application. */
export const MIME = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
} as const;

/** Retire les entrées « dossier » de l'archive : certains services en ligne refusent d'ouvrir le fichier avec elles. */
export const sansDossiers = (zip: { files: Record<string, { dir: boolean }> }) => { for (const k of Object.keys(zip.files)) if (zip.files[k]!.dir) delete zip.files[k]; };

/**
 * Remet chaque feuille dans l'ordre exigé par le schéma Office Open XML, qu'Excel vérifie strictement
 * (sinon : « Nous avons rencontré un problème dans le contenu… ») : write-excel-file place `<sheetViews>`
 * avant `<dimension>`. `<dimension>` est facultatif et Excel le recalcule : on le retire. Le volet figé
 * sur des lignes seulement s'appelle `bottomLeft` (`bottomRight` n'existe qu'avec des colonnes figées).
 */

export async function conformXlsx(blob: Blob, paysage = false, onglet?: string, seulePage = 0, rtl = false): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  for (const name of Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f))) {
    const xml = await zip.file(name)!.async("string");
    zip.file(name, paysage ? impressionPaysage(conformSheetXml(xml), onglet, name.endsWith(`/sheet${seulePage}.xml`) ? 1 : 0) : conformSheetXml(xml));
  }
  if (rtl) { // textes arabes : sens de lecture de droite à gauche (les nombres, sans retour à la ligne, gardent le leur)
    const st = await zip.file("xl/styles.xml")!.async("string");
    zip.file("xl/styles.xml", st.replace(/<alignment (?=[^>]*wrapText="(?:1|true)")/g, '<alignment readingOrder="2" '));
  }
  sansDossiers(zip);
  return zip.generateAsync({ type: "blob", mimeType: MIME.xlsx, compression: "DEFLATE" });
}

/** À l'impression : A4 paysage, toutes les colonnes sur une largeur de page, autant de pages que nécessaire en hauteur. */
export const impressionPaysage = (xml: string, onglet?: string, pages = 0): string => /<sheetPr|<pageSetup/.test(xml) ? xml : xml
  .replace(/(<worksheet[^>]*>)/, `$1<sheetPr>${onglet ? `<tabColor rgb="FF${onglet.replace("#", "").toUpperCase()}"/>` : ""}<pageSetUpPr fitToPage="1"/></sheetPr>`)
  .replace(/(?=<(?:headerFooter|drawing|legacyDrawing|tableParts|extLst)\b|<\/worksheet>)/,
    `<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="${pages}"/>`);

export function conformSheetXml(xml: string): string {
  return xml
    .replace(/<dimension [^>]*\/>/g, "")
    .replace(/<pane ([^>]*)\/>/g, (m, attrs: string) => {
      const x = /xSplit="(\d+)"/.exec(attrs)?.[1];
      if (x && x !== "0") return m;
      return `<pane ${attrs.replace(/\s*xSplit="0"/, "").replace(/activePane="bottomRight"/, 'activePane="bottomLeft"')}/>`;
    });
}

// ------------------------------------------------------------------------------------------------ Excel
export type XCell = { value: string | number | null; type?: unknown; format?: string; fontWeight?: "bold"; textColor?: string; backgroundColor?: string;
  wrap?: boolean; align?: "left" | "center" | "right"; borderColor?: string; bottomBorderColor?: string; bottomBorderStyle?: "medium" | "thin"; alignVertical?: "center"; height?: number; fontSize?: number; span?: number } | null;
export interface FeuilleXlsx { sheet: string; data: XCell[][]; columns: { width: number }[]; rightToLeft?: boolean; showGridLines?: boolean; stickyRowsCount?: number; stickyColumnsCount?: number; images?: unknown[] }

/** Cellules, feuilles et couverture d'un classeur à la charte : un bandeau blanc avec le logo ouvre chaque feuille. */
export function outilsXlsx({ p, rtl, logo, nom }: { p: Palette; rtl: boolean; logo: Logo | null; nom: string }) {
  const c = (s: string) => `#${s}`;
  const octets = (data: string) => new Blob([Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (z) => z.charCodeAt(0))], { type: "image/png" });
  /** Logo à sa taille (px), dans une boîte ; un petit logo n'est pas agrandi jusqu'au flou. */
  const imageLogo = (l: number, h: number, o: { offsetX?: number; offsetY?: number }) => {
    const w = Math.min(l, h * logo!.ratio, logo!.px * 1.1), ht = w / logo!.ratio;
    return { content: octets(logo!.data), contentType: "image/png", width: Math.round(w), height: Math.round(ht), dpi: 96, anchor: { row: 1, column: 1 }, offsetX: o.offsetX ?? 0, offsetY: Math.round((o.offsetY ?? 0) + (h - ht) / 2), title: nom };
  };
  const base = { alignVertical: "center" as const, backgroundColor: c(p.surface), textColor: c(p.ink), borderColor: c(p.line) };
  const rlm = rtl ? "\u200f" : ""; // phrase arabe qui commence par un nom latin ou finit par un signe
  const title = (s: string): XCell => ({ value: s && rlm + s + rlm, fontWeight: "bold", fontSize: 14, backgroundColor: c(p.bg), textColor: c(p.brand),
    bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium", height: 24 });
  const sub = (s: string): XCell => ({ value: s && rlm + s + rlm, backgroundColor: c(p.bg), textColor: c(p.ink2) });
  const head = (s: string, focusCol = false): XCell => ({ value: s, fontWeight: "bold", wrap: true, align: "center", alignVertical: "center",
    backgroundColor: c(focusCol ? p.focusHead : p.head), textColor: c(focusCol ? p.focusHeadInk : p.headInk), borderColor: c(p.line), bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium" });
  const pad = (row: XCell[], n: number): XCell[] => { // le filet d'un titre court sur toute la largeur
    const f = row[0]?.bottomBorderStyle === "medium" && row[0].fontSize === 14 ? { bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium" as const } : {};
    return [...row, ...Array.from({ length: Math.max(0, n - row.length) }, () => ({ value: null, backgroundColor: c(p.bg), ...f }))];
  };
  /** Hauteur d'une ligne d'en-têtes : celle du texte le plus long, mot à mot, dans la largeur de ses colonnes. */
  const hauteTete = (row: XCell[], largeurs: number[]): XCell[] => {
    if (!row.some((z) => z?.fontWeight === "bold" && z.wrap && z.align === "center")) return row;
    const lignes = row.map((z, k) => {
      if (typeof z?.value !== "string") return 1;
      const max = largeurs.slice(k, k + (z.span ?? 1)).reduce((a, b) => a + b, 0) * 0.84;
      let n = 1, l = 0;
      for (const mot of z.value.split(" ")) { const m = mot.length + (l ? 1 : 0); if (l && l + m > max) { n++; l = mot.length; } else l += m; n += Math.max(0, Math.ceil(l / max) - 1); if (l > max) l %= max; }
      return n;
    });
    return [{ ...(row[0] ?? { value: null }), height: 8 + 13.5 * Math.max(...lignes) }, ...row.slice(1)];
  };
  const feuille = (name: string, data: XCell[][], largeurs: number[], fige?: { stickyRowsCount: number; stickyColumnsCount?: number }): FeuilleXlsx => {
    const n = largeurs.length;
    // une case « ND » est du texte : pas de format numérique (write-excel-file le refuse)
    const clean = [[{ value: null, height: 40, backgroundColor: c("FFFFFF") } as XCell, ...Array.from({ length: n - 1 }, () => ({ value: null, backgroundColor: c("FFFFFF") }) as XCell)], ...data.map((r) => hauteTete(r, largeurs))].map((r) => r.map((cell) => (cell && typeof cell.value === "string" && cell.type !== "Formula" ? { ...cell, type: String, format: undefined } : cell)));
    return { sheet: name.slice(0, 31), data: clean, rightToLeft: rtl, showGridLines: false, ...fige, ...(logo ? { images: [imageLogo(240, 42, { offsetX: 4, offsetY: 5 })] } : {}), columns: largeurs.map((width) => ({ width })) };
  };
  /** Première feuille : le dessin de la charte, puis le sommaire cliquable des feuilles et le statut du document. */
  const couverture = async (noms: string[], d: { charte: Charte; cv: Couverture; titre: string; sous: string; mention: string; notes: string[]; site: string; sommaire: string; propos: string; feuille: string }): Promise<FeuilleXlsx> => {
    const png = await pngGraphique(svgCouverturePaysage(d.cv, d.charte, rtl, d), 1.5);
    const blanc = (height?: number): XCell[] => [{ value: null, height, backgroundColor: c(p.bg) } as XCell, { value: null, backgroundColor: c(p.bg) } as XCell];
    const large = (s: string, o: Partial<NonNullable<XCell>> = {}): XCell[] => [{ value: s, type: String, wrap: true, span: 2, height: 15 * Math.ceil(s.length / 165), backgroundColor: c(p.bg), textColor: c(p.ink2), ...o } as XCell, null];
    const moitie = Math.ceil(noms.length / 2);
    const versFeuille = (nom: string | undefined, n: number): XCell => (nom === undefined ? blanc()[1]! : { value: `HYPERLINK("#'${nom.replace(/'/g, "''")}'!A1","${nom}")`, type: "Formula", height: 20, fontSize: 12, textColor: c(p.brand), backgroundColor: c(n % 2 ? p.zebra : p.bg),
      bottomBorderColor: c(p.line), bottomBorderStyle: "thin", alignVertical: "center" } as XCell);
    const couv: XCell[][] = [
      ...(png ? Array.from({ length: 32 }, () => blanc(15)) : [[{ value: d.titre, fontWeight: "bold", fontSize: 26, backgroundColor: c(p.head), textColor: c(p.headInk), height: 46 } as XCell, { value: null, backgroundColor: c(p.head) } as XCell], large(`${d.sous} · ${d.mention}`)]),
      blanc(12), [title(d.sommaire), title("")],
      ...Array.from({ length: moitie }, (_, k) => [versFeuille(noms[k], k), versFeuille(noms[k + moitie], k)]),
      blanc(12), [title(d.propos), title("")], ...d.notes.map((z) => large(z)), large(d.cv.statut), ...(png ? [large(d.cv.legende)] : []),
    ];
    const L = 1120;
    return { sheet: d.feuille, data: couv, rightToLeft: rtl, showGridLines: false, columns: [{ width: 80 }, { width: 80 }],
      ...(png ? { images: [{ content: octets(png.data), contentType: "image/png", width: L, height: 630, dpi: 96, anchor: { row: 1, column: 1 }, title: d.titre, description: `${d.titre}, ${d.sous}. ${d.cv.chiffres.map((z) => `${z.nom} : ${z.valeur}`).join(", ")}. ${d.cv.legende}` },
        ...(logo ? [imageLogo(300, 92, { offsetX: 51, offsetY: 14 })] : [])] } : {}) };
  };
  return { c, base, title, sub, head, pad, feuille, couverture };
}

// ------------------------------------------------------------------------------------------- PowerPoint
type Pptx = import("pptxgenjs").default;
type Diapo = ReturnType<Pptx["addSlide"]>;
/** Couleurs et logo d'une diapositive consacrée à une autre compagnie que celle de la couverture. */
export interface Tenue { p: Palette; logo: Logo | null; nom: string }

/** Couverture, sommaire cliquable et cadre des diapositives d'une présentation à la charte. */
export function habillagePptx(pptx: Pptx, { locale, theme, entite, logo, site, pied }: {
  locale: SiteLocale; theme: Theme; entite: Porteur; logo: Logo | null; site: string; pied: (src: string) => string;
}) {
  const rtl = locale === "ar";
  const font = rtl ? "Arial" : "Calibri";
  const base = { fontFace: font, lang: rtl ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", rtlMode: rtl, align: rtl ? "right" : "left" } as const;
  const iso = (s: string) => (rtl ? `\u2066${s}\u2069` : s);
  pptx.layout = "LAYOUT_WIDE";
  pptx.rtlMode = rtl;
  pptx.company = site;
  pptx.author = site;
  const principale = palette(entite, theme), W = 13.33, H = 7.5;
  let n = 0;

  /** Sens de lecture : à répéter sur chaque morceau de texte, sinon une phrase arabe se lit à l'envers. */
  const sens = { rtlMode: rtl, align: base.align };
  const ch = charteDe(entite), sections: { nom: string; page: number }[] = [];
  /** Nouvelle partie : numérotée dans le sommaire et sur chacune de ses diapositives. */
  const partie = (nom: string) => { sections.push({ nom, page: n + 1 }); };
  const X = (x0: number, w: number) => (rtl ? W - x0 - w : x0);
  const plat = (color: string) => ({ fill: { color }, line: { color, width: 0 } });
  /** Logo collé au bord de fin de lecture (ou de début), jamais agrandi jusqu'au flou. */
  const poseLogo = (s: Diapo, logo: Logo | null, nom: string, bord: number, yc: number, wMax: number, hMax: number, fin: boolean) => {
    if (!logo) return 0;
    const w = Math.min(wMax, hMax * logo.ratio, logo.px / 90), h = w / logo.ratio, x0 = X(fin ? W - bord - w : bord, w);
    if (theme === "sombre" && fin) s.addShape("rect", { x: x0 - 0.12, y: yc - h / 2 - 0.08, w: w + 0.24, h: h + 0.16, ...plat("FFFFFF") });
    s.addImage({ data: logo.data, x: x0, y: yc - h / 2, w, h, altText: nom });
    return w;
  };

  const frame = (title: string, subtitle: string | undefined, src: string, tenue?: Tenue) => {
    const p = tenue?.p ?? principale, l = tenue ? tenue.logo : logo, qui = tenue?.nom ?? entite.nom;
    const s = pptx.addSlide(), num = sections.length;
    n++;
    s.background = { color: p.bg };
    if (num) s.addText(iso(String(num)), { ...base, x: X(0.55, 0.52), y: 0.3, w: 0.52, h: 0.52, margin: 0, fontSize: 17, bold: true, color: p.headInk, fill: { color: p.head }, align: "center", valign: "middle" });
    const x0 = num ? 1.22 : 0.55, w = W - x0 - 3.1;
    s.addText(title, { ...base, x: X(x0, w), y: 0.2, w, h: 0.5, margin: 0, fontSize: 23, bold: true, color: p.brand, valign: "middle" });
    if (subtitle) s.addText(subtitle, { ...base, x: X(x0, w), y: 0.68, w, h: 0.28, margin: 0, fontSize: 12, color: p.ink2, valign: "middle" });
    poseLogo(s, l, qui, 0.55, 0.55, 2.3, 0.62, true);
    // filet aux deux couleurs du logo
    s.addShape("rect", { x: X(0.55, W - 1.1), y: 1.08, w: W - 1.1, h: 0.03, ...plat(p.brand) });
    s.addShape("rect", { x: X(0.55, 1.5), y: 1.06, w: 1.5, h: 0.07, ...plat(p.brand2) });
    s.addText(pied(src), { ...base, x: X(0.55, W - 2.2), y: H - 0.4, w: W - 2.2, h: 0.3, margin: 0, fontSize: 8, color: p.ink2 });
    s.addText(iso(String(n)), { ...base, x: X(W - 1.05, 0.5), y: H - 0.4, w: 0.5, h: 0.3, margin: 0, fontSize: 10, bold: true, color: p.brand, align: rtl ? "left" : "right" });
    return s;
  };

  /** La même couverture que celle du Word et du PDF, en paysage ; les textes restent modifiables. */
  const couverture = async ({ cv, titre, sous, mention }: { cv: Couverture; titre: string; sous: string; mention: string }) => {
    const cover = pptx.addSlide(), f = PAYSAGE, po = (u: number) => u / 96;
    n++;
    const fondCouv = await pngGraphique(svgCouverture(cv, ch, rtl, undefined, f), 1.5);
    if (fondCouv) cover.addImage({ data: fondCouv.data, x: 0, y: 0, w: W, h: H, altText: cv.legende });
    else { // hors navigateur : bande blanche, filet et aplat
      cover.addShape("rect", { x: 0, y: po(f.bande), w: W, h: po(f.filet), ...plat(hex(ch.accent)) });
      cover.addShape("rect", { x: 0, y: po(f.bande + f.filet), w: W, h: H - po(f.bande + f.filet), ...plat(hex(ch.fond)) });
    }
    const m0 = po(f.marge), blanc = { ...base, margin: 0, color: "FFFFFF" };
    poseLogo(cover, logo, entite.nom, m0, po(f.bande / 2), 3.3, 1.02, false);
    cover.addText(site, { ...base, margin: 0, x: X(W - m0 - 4, 4), y: po(f.bande / 2) - 0.2, w: 4, h: 0.4, fontSize: 13, color: "4A5878", align: rtl ? "left" : "right", valign: "middle" });
    const { lignes, taille } = titrePaysage(titre), hT = lignes.length * taille * 1.15 / 96;
    cover.addText(titre, { ...blanc, x: X(m0, 6.5), y: 1.72, w: 6.5, h: hT + 0.1, fontSize: Math.round(taille * 0.75), bold: true, valign: "top" });
    cover.addText([sous, mention].map((s) => ({ text: s, options: { ...sens, breakLine: true } })), { ...blanc, x: X(m0, 6), y: 1.95 + hT, w: 6, h: 0.75, fontSize: 16, valign: "top" });
    cv.chiffres.forEach((z, k) => {
      const pasC = po(f.chiffres.l) / cv.chiffres.length;
      cover.addText([{ text: z.nom, options: { ...sens, fontSize: 11, breakLine: true } }, { text: z.valeur, options: { ...sens, fontSize: 20, bold: true } }], { ...blanc, x: X(m0 + k * pasC, pasC - 0.1), y: po(f.chiffres.y) + 0.08, w: pasC - 0.1, h: 0.65, valign: "top" });
    });
    cover.addText(cv.statut, { ...blanc, x: X(m0, 6.5), y: 6.75, w: 6.5, h: 0.45, fontSize: 9, valign: "top" });
  };

  /** Remplit la diapositive du sommaire : deux colonnes, chaque ligne mène à sa partie ; puis le statut du document. */
  const sommaire = (toc: Diapo, propos: string, texte: string) => {
    const p = principale;
    const rangs = Math.ceil(sections.length / 2), hS = Math.min(0.46, 4.9 / rangs);
    sections.forEach((z, k) => {
      const x0 = 0.55 + Math.floor(k / rangs) * 6.3, y0 = 1.3 + (k % rangs) * hS, o = { ...base, margin: 0, y: y0, h: hS, fontSize: 13, valign: "middle" as const };
      toc.addText(iso(String(k + 1)), { ...o, x: X(x0, 0.5), w: 0.5, bold: true, color: p.brand });
      toc.addText(z.nom, { ...o, x: X(x0 + 0.5, 4.9), w: 4.9, color: p.ink, fit: "shrink" } as never);
      toc.addText(iso(String(z.page)), { ...o, x: X(x0 + 5.4, 0.5), w: 0.5, color: p.ink2, align: rtl ? "left" : "right" });
      toc.addShape("rect", { x: X(x0, 5.9), y: y0 + hS - 0.01, w: 5.9, h: 0.01, ...plat(p.line) });
      toc.addShape("rect", { x: X(x0, 5.9), y: y0, w: 5.9, h: hS - 0.02, fill: { color: p.bg, transparency: 100 }, line: { color: p.bg, transparency: 100 }, hyperlink: { slide: z.page, tooltip: z.nom } } as never);
    });
    toc.addText([{ text: propos, options: { ...sens, bold: true, color: p.ink, breakLine: true } }, { text: texte, options: { ...sens } }], { ...base, x: 0.55, y: 6.33, w: W - 1.1, h: 0.66, fontSize: 9, color: p.ink2, fill: { color: p.zebra }, valign: "middle" });
  };
  return { W, font, base, iso, sens, X, plat, partie, frame, couverture, sommaire };
}

/** pptxgenjs n'applique pas la compression à un Blob et le déclare « application/zip » (Android l'ouvre alors comme une archive) : on recompresse. */
export async function finirPptx(pptx: Pptx): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync((await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer);
  sansDossiers(zip);
  return zip.generateAsync({ type: "blob", mimeType: MIME.pptx, compression: "DEFLATE" });
}
