/**
 * Export d'une sélection de sociétés en présentation PowerPoint (graphiques natifs, modifiables) ou en
 * classeur Excel. Tout est fabriqué dans le navigateur à partir des chiffres publiés déjà affichés par
 * le site : primes émises, parts et rangs (FTUSA), ratios calculés sur les états financiers (CMF).
 * Une valeur absente reste une case vide (Excel) ou « non disponible » (PowerPoint) : rien n'est estimé.
 */
import { fmtTarget, pctSign, unitM, withUnit, fmtDate, fmtNumber, type Locale } from "./format";
import { getSelectionDict, type SelectionDict } from "./i18n-selection";
import { ratioLabel } from "./data-labels";

export interface SeriePoint { annee: number; primes: number | null; part: number | null; rang: number | null; n: number | null }

export interface CompanySummary {
  id: number; nom: string; cle: string; logo: string | null; type: string | null; cotee: boolean | null;
  annee: number | null; primes: number | null; part: number | null; rang: number | null; n: number | null;
  croissance: number | null; trend: [number, number][];
  exercice: number | null; roe: string | null; combine: string | null;
  /** toutes les années FTUSA où la société figure (primes en MDT, part en %) */
  serie: SeriePoint[];
  /** dernier exercice lu au CMF : ratios en fraction (0,09 = 9 %) ou en multiple */
  ex: { annee: number; url: string; ratios: Record<string, number | null> } | null;
}

export interface ExportContext {
  site: string;
  ratios: { code: string; fr: string; ar: string; cible: string | null; multiple: boolean }[];
  /** année → code → valeur du secteur (même unité que les ratios des sociétés) */
  secteur: Record<string, Record<string, number | null>>;
  ftusa: { annee: number; url: string; page: number | null; rapport: number }[];
}

/** Types officiels : c'est sur eux, pas sur l'extension, que les téléphones choisissent l'application. */
export const MIME = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
} as const;

export interface ExportOptions { summary: boolean; primes: boolean; ratios: boolean; perCompany: boolean }

/** Palette catégorielle du site (thème clair), dans l'ordre fixe des séries. */
export const SERIES = ["257DE0", "F47230", "00B894", "F2A600", "EE7FAC", "008A17", "6A4CE2", "EC4647"];
const INK = "0B1A33", INK2 = "52617D", LINE = "D7DEEA", ACCENT = "1550E0", SOFT = "EEF2FA";

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
const today = () => new Date().toISOString().slice(0, 10);

/** Années couvertes par la sélection (FTUSA), de la plus ancienne à la plus récente. */
function years(sel: CompanySummary[]): number[] {
  return [...new Set(sel.flatMap((c) => c.serie.map((p) => p.annee)))].sort((a, b) => a - b);
}
const at = (c: CompanySummary, y: number) => c.serie.find((p) => p.annee === y) ?? null;

/** Exercice des ratios présentés : le plus récent parmi les sociétés sélectionnées. */
function ratioYear(sel: CompanySummary[]): number | null {
  const ys = sel.map((c) => c.ex?.annee).filter((y): y is number => typeof y === "number");
  return ys.length ? Math.max(...ys) : null;
}

export function fileName(kind: "pptx" | "xlsx", locale: Locale): string {
  return `${getSelectionDict(locale).file}-${locale}-${today()}.${kind}`;
}

/* ------------------------------------------------------------------ Excel */

type XCell = { value: string | number | null; type?: unknown; format?: string; fontWeight?: "bold"; textColor?: string;
  backgroundColor?: string; wrap?: boolean; align?: "left" | "center" | "right" } | null;

export async function buildXlsx(sel: CompanySummary[], ctx: ExportContext, locale: Locale, opts: ExportOptions): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const t = getSelectionDict(locale);
  const head = (v: string): XCell => ({ value: v, fontWeight: "bold", backgroundColor: "#EEF2FA", wrap: true });
  const num = (v: number | null | undefined, format = "#,##0.0"): XCell => (v === null || v === undefined ? null : { value: v, type: Number, format });
  const txt = (v: string | null | undefined): XCell => (v ? { value: v, type: String } : null);
  const link = (url: string, label: string): XCell => ({ value: `HYPERLINK("${url.replace(/"/g, "%22")}","${label.replace(/"/g, "'")}")`, type: "Formula", textColor: "#1550E0" });
  const ys = years(sel);
  const rtl = locale === "ar";
  const sheets: { sheet: string; data: XCell[][]; columns?: { width: number }[]; stickyRowsCount?: number; rightToLeft?: boolean }[] = [];

  if (opts.summary) {
    sheets.push({
      sheet: t.sheetSummary, stickyRowsCount: 1, rightToLeft: rtl,
      columns: [{ width: 34 }, { width: 10 }, { width: 18 }, { width: 14 }, { width: 10 }, { width: 16 }, { width: 12 }, { width: 12 }, { width: 14 }],
      data: [
        [head(t.company), head(t.year), head(t.primes), head(t.share), head(t.rank), head(t.growth), head(t.exercise), head("ROE"), head(ratioLabel({ code: "combine", fr: "Ratio combiné", ar: "النسبة المجمعة" }, locale))],
        ...sel.map((c) => [txt(c.nom), num(c.annee, "0"), num(c.primes), num(c.part, "0.00"), num(c.rang, "0"),
          num(c.croissance === null ? null : c.croissance * 100, "+0.0;-0.0;0.0"), num(c.ex?.annee, "0"),
          num(c.ex?.ratios.roe, "0.0%"), num(c.ex?.ratios.combine, "0.0%")]),
      ],
    });
  }
  if (opts.primes && ys.length) {
    const grid = (pick: (p: SeriePoint) => number | null, format: string): XCell[][] => [
      [head(t.year), ...sel.map((c) => head(c.nom))],
      ...ys.map((y) => [num(y, "0"), ...sel.map((c) => { const p = at(c, y); return num(p ? pick(p) : null, format); })]),
    ];
    const cols = [{ width: 8 }, ...sel.map(() => ({ width: 18 }))];
    sheets.push({ sheet: t.sheetPrimes, stickyRowsCount: 1, rightToLeft: rtl, columns: cols, data: grid((p) => p.primes, "#,##0.0") });
    sheets.push({ sheet: t.sheetShares, stickyRowsCount: 1, rightToLeft: rtl, columns: cols, data: grid((p) => p.part, "0.00") });
  }
  const ry = ratioYear(sel);
  if (opts.ratios && ry) {
    sheets.push({
      sheet: t.sheetRatios, stickyRowsCount: 1, rightToLeft: rtl,
      columns: [{ width: 40 }, ...sel.map(() => ({ width: 16 })), { width: 14 }, { width: 14 }],
      data: [
        [head(`${t.ratio} (${ry})`), ...sel.map((c) => head(c.ex && c.ex.annee !== ry ? `${c.nom} (${c.ex.annee})` : c.nom)), head(`${t.sector} ${ry}`), head(t.target)],
        ...ctx.ratios.map((r) => {
          const f = r.multiple ? "0.00\" x\"" : "0.0%";
          return [txt(ratioLabel(r, locale)), ...sel.map((c) => num(c.ex?.ratios[r.code], f)),
            num(ctx.secteur[String(ry)]?.[r.code], f), txt(fmtTarget(r.cible, locale))];
        }),
      ],
    });
  }
  // sources : toujours présentes
  const usedYears = new Set(sel.flatMap((c) => c.serie.map((p) => p.annee)));
  sheets.push({
    sheet: t.sheetSources, rightToLeft: rtl, columns: [{ width: 60 }, { width: 80 }],
    data: [
      [head(t.sources), head("URL")],
      [{ value: t.srcList, wrap: true }, null],
      [txt(t.srcSite), link(ctx.site, ctx.site)],
      ...ctx.ftusa.filter((f) => usedYears.has(f.annee))
        .map((f) => [txt(fill(t.srcFtusaYear, { r: f.rapport, y: f.annee })), link(f.page ? `${f.url}#page=${f.page}` : f.url, f.url)]),
      ...sel.filter((c) => c.ex).map((c) => [txt(fill(t.srcCmfCompany, { y: c.ex!.annee, n: c.nom })), link(c.ex!.url, c.ex!.url)]),
    ],
  });
  return conformXlsx(await writeXlsxFile(sheets as never).toBlob());
}

/**
 * Remet chaque feuille dans l'ordre exigé par le schéma Office Open XML, qu'Excel vérifie strictement
 * (sinon : « Nous avons rencontré un problème dans le contenu… ») : write-excel-file place `<sheetViews>`
 * avant `<dimension>`. `<dimension>` est facultatif et Excel le recalcule : on le retire. Le volet figé
 * sur des lignes seulement s'appelle `bottomLeft` (`bottomRight` n'existe qu'avec des colonnes figées).
 */
/** Retire les entrées « dossier » de l'archive : certains services en ligne refusent d'ouvrir le fichier avec elles. */
export const sansDossiers = (zip: { files: Record<string, { dir: boolean }> }) => { for (const k of Object.keys(zip.files)) if (zip.files[k]!.dir) delete zip.files[k]; };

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

/* ------------------------------------------------------------- PowerPoint */

export async function buildPptx(sel: CompanySummary[], ctx: ExportContext, locale: Locale, opts: ExportOptions): Promise<Blob> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const t = getSelectionDict(locale);
  const rtl = locale === "ar";
  const lang = rtl ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR";
  const font = rtl ? "Arial" : "Calibri";
  const align = rtl ? "right" : "left";
  const na = t.na;
  // arabe : nombres signés, pourcentages et noms latins isolés pour garder leur ordre de lecture
  const num = (x: string) => (rtl ? `\u2066${x}\u2069` : x);
  const name = (x: string) => (rtl ? `\u202A${x}\u202C` : x);
  const fmt = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? null : fmtNumber(v, locale, d));
  const n = (v: number | null | undefined, d = 1) => { const f = fmt(v, d); return f === null ? na : num(f); };
  const unit = (v: number | null | undefined, u: string, d = 1) => { const f = fmt(v, d); return f === null ? na : num(withUnit(f, u, locale)); };
  const signed = (v: number | null) => (v === null ? na : num(`${v >= 0 ? "+" : "−"}${fmtNumber(Math.abs(v * 100), locale, 1)}${pctSign(locale)}`));
  const rank = (r: number | null, of: number | null) => (r === null ? na : rtl ? num(`${r}`) + " من " + num(`${of ?? "?"}`) : locale === "en" ? `${r} of ${of ?? "?"}` : `${r} / ${of ?? "?"}`);
  const ratio = (code: string, v: number | null | undefined) => {
    if (v === null || v === undefined) return na;
    return num(ctx.ratios.find((r) => r.code === code)?.multiple ? `${fmtNumber(v, locale, 2)} x` : `${fmtNumber(v * 100, locale, 1)}${pctSign(locale)}`);
  };

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13,33 × 7,5 pouces
  pptx.rtlMode = rtl;
  pptx.title = t.deckTitle;
  pptx.company = t.site;
  pptx.author = t.site;
  const W = 13.33;
  const base = { fontFace: font, lang, rtlMode: rtl, align } as const;

  const slide = (title: string, src: string) => {
    const s = pptx.addSlide();
    s.background = { color: "FFFFFF" };
    s.addShape("rect", { x: 0, y: 0, w: W, h: 0.12, fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText(title, { ...base, x: 0.5, y: 0.3, w: W - 1, h: 0.7, fontSize: 24, bold: true, color: INK });
    s.addText(fill(t.footer, { src }), { ...base, x: 0.5, y: 7.0, w: W - 1, h: 0.3, fontSize: 9, color: INK2 });
    return s;
  };

  // couverture
  const cover = pptx.addSlide();
  cover.background = { color: INK };
  cover.addText(t.site, { ...base, x: 0.7, y: 0.6, w: W - 1.4, h: 0.5, fontSize: 16, color: "A9B8D8" });
  cover.addText(t.deckTitle, { ...base, x: 0.7, y: 2.2, w: W - 1.4, h: 1.2, fontSize: 40, bold: true, color: "FFFFFF" });
  cover.addText(fill(t.deckSub, { n: sel.length, d: fmtDate(today(), locale) ?? today() }), { ...base, x: 0.7, y: 3.5, w: W - 1.4, h: 0.5, fontSize: 18, color: "E8EEFB" });
  cover.addText(sel.map((c) => c.nom).join(" · "), { ...base, x: 0.7, y: 4.3, w: W - 1.4, h: 1.6, fontSize: 14, color: "A9B8D8", valign: "top" });
  cover.addText(ctx.site, { ...base, x: 0.7, y: 6.6, w: W - 1.4, h: 0.4, fontSize: 12, color: "A9B8D8", hyperlink: { url: ctx.site } });

  const lastYear = Math.max(0, ...sel.map((c) => c.annee ?? 0));
  const chartBase = { catAxisLabelColor: INK2, valAxisLabelColor: INK2, catAxisLabelFontFace: font, valAxisLabelFontFace: font,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, valGridLine: { color: LINE, size: 0.75 }, catAxisLineShow: false,
    legendFontFace: font, legendFontSize: 11, legendColor: INK2, dataLabelFontFace: font, dataLabelFontSize: 10, dataLabelColor: INK } as const;

  if (opts.summary) {
    // classement des primes de la dernière année, puis tableau de synthèse
    const s = slide(t.summary, t.srcFtusa);
    const ranked = sel.filter((c) => c.annee === lastYear && c.primes !== null).sort((a, b) => b.primes! - a.primes!);
    if (ranked.length) {
      s.addChart("bar", [{ name: fill(t.primesChart, { y: lastYear }), labels: ranked.map((c) => c.nom), values: ranked.map((c) => Math.round(c.primes! * 10) / 10) }], {
        ...chartBase, x: 0.5, y: 1.15, w: 6.2, h: 5.7, barDir: "bar", chartColors: [SERIES[0]!], catAxisOrientation: "maxMin" as "minMax",
        showValue: true, dataLabelFormatCode: "#,##0.0", valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
        showTitle: true, title: fill(t.primesChart, { y: lastYear }), titleFontFace: font, titleFontSize: 13, titleColor: INK,
      });
    }
    const hdr = (v: string) => ({ text: v, options: { bold: true, color: INK, fill: { color: SOFT } } });
    const rows = [
      [hdr(t.company), hdr(t.primes), hdr(t.share), hdr(t.rank), hdr(t.growth)],
      ...sel.map((c) => [name(c.nom), n(c.primes), n(c.part, 2), rank(c.rang, c.n),
        c.croissance === null ? na : num(`${c.croissance >= 0 ? "+" : "−"}${fmtNumber(Math.abs(c.croissance * 100), locale, 1)}`)]
        .map((v) => ({ text: v, options: {} }))),
    ];
    s.addTable(rows, { ...base, x: 6.9, y: 1.2, w: 5.95, fontSize: sel.length > 12 ? 9 : 11, color: INK, border: { type: "solid", pt: 0.5, color: LINE },
      colW: [1.9, 1.0, 1.0, 1.05, 1.0], autoPage: false });
  }

  if (opts.primes) {
    // évolution : au plus 8 séries (palette fixe), les plus grosses ; les autres sont dans le classeur
    const ys = years(sel).slice(-12);
    const top = sel.filter((c) => c.serie.some((p) => p.primes !== null && ys.includes(p.annee)))
      .sort((a, b) => (b.primes ?? 0) - (a.primes ?? 0)).slice(0, 8);
    if (ys.length > 1 && top.length) {
      const s = slide(fill(t.evolChart, { a: ys[0]!, b: ys.at(-1)! }), t.srcFtusa);
      s.addChart("line", top.map((c) => ({ name: c.nom, labels: ys.map(String), values: ys.map((y) => { const p = at(c, y); return p?.primes === null || p === null ? null : Math.round(p.primes * 10) / 10; }) as number[] })), {
        ...chartBase, x: 0.5, y: 1.15, w: W - 1, h: 5.5, chartColors: top.map((c) => SERIES[sel.indexOf(c) % 8]!), lineSize: 2,
        lineDataSymbol: "circle", lineDataSymbolSize: 6, showLegend: true, legendPos: "b", valAxisLabelFormatCode: "#,##0",
      });
      const withData = sel.filter((c) => c.serie.some((p) => p.primes !== null && ys.includes(p.annee))).length;
      if (withData > top.length) s.addText(fill(t.evolNote, { n: top.length }), { ...base, x: 0.5, y: 6.65, w: W - 1, h: 0.3, fontSize: 10, color: INK2, italic: true });
    }
  }

  if (opts.perCompany) {
    for (const [i, c] of sel.entries()) {
      const s = slide(c.nom, `${t.srcFtusa} · ${t.srcCmf}`);
      const kpis: [string, string][] = [
        [fill(t.kpiPrimes, { y: c.annee ?? "" }), unit(c.primes, rtl ? "م.د" : unitM(locale))],
        [fill(t.kpiShare, { y: c.annee ?? "" }), unit(c.part, "%", 2)],
        [fill(t.kpiRank, { y: c.annee ?? "" }), rank(c.rang, c.n)],
        [t.kpiGrowth, signed(c.croissance)],
      ];
      kpis.forEach(([label, value], k) => {
        const x = 0.5 + k * 3.1;
        s.addShape("roundRect", { x, y: 1.15, w: 2.9, h: 1.15, fill: { color: SOFT }, line: { color: LINE }, rectRadius: 0.08 });
        s.addText(label, { ...base, x: x + 0.15, y: 1.2, w: 2.6, h: 0.4, fontSize: 11, color: INK2 });
        s.addText(value, { ...base, x: x + 0.15, y: 1.6, w: 2.6, h: 0.6, fontSize: 22, bold: true, color: INK });
      });
      const pts = c.serie.slice(-12);
      if (pts.length > 1) {
        s.addChart("line", [{ name: t.primes, labels: pts.map((p) => String(p.annee)), values: pts.map((p) => p.primes === null ? null : Math.round(p.primes * 10) / 10) as number[] }], {
          ...chartBase, x: 0.5, y: 2.55, w: 6.3, h: 4.3, chartColors: [SERIES[i % 8]!], lineSize: 2, lineDataSymbol: "circle", lineDataSymbolSize: 6,
          showTitle: true, title: t.primes, titleFontFace: font, titleFontSize: 13, titleColor: INK, valAxisLabelFormatCode: "#,##0",
        });
      }
      if (c.ex) {
        const sect = ctx.secteur[String(c.ex.annee)] ?? {};
        const hdr = (v: string) => ({ text: v, options: { bold: true, color: INK, fill: { color: SOFT } } });
        const rows = [[hdr(fill(t.ratiosOf, { y: c.ex.annee })), hdr(t.value), hdr(t.sector), hdr(t.target)],
          ...ctx.ratios.map((r) => [ratioLabel(r, locale), ratio(r.code, c.ex!.ratios[r.code]), ratio(r.code, sect[r.code]), fmtTarget(r.cible, locale) ?? "—"]
            .map((v) => ({ text: v, options: {} })))];
        s.addTable(rows, { ...base, x: 7.0, y: 2.55, w: 5.85, fontSize: 9, color: INK, border: { type: "solid", pt: 0.5, color: LINE },
          colW: [3.15, 0.95, 0.95, 0.8], rowH: 0.3, margin: 0.04, autoPage: false });
      } else {
        s.addText(t.noRatios, { ...base, x: 7.0, y: 2.6, w: 5.85, h: 0.8, fontSize: 12, color: INK2, italic: true });
      }
    }
  }

  if (opts.ratios && !opts.perCompany) {
    // tableau comparatif des ratios (au plus 6 sociétés par diapositive pour rester lisible)
    const ry = ratioYear(sel);
    const withEx = sel.filter((c) => c.ex);
    for (let k = 0; ry && k < withEx.length; k += 6) {
      const group = withEx.slice(k, k + 6);
      const s = slide(`${t.ratiosEx} (${ry})`, t.srcCmf);
      const hdr = (v: string) => ({ text: v, options: { bold: true, color: INK, fill: { color: SOFT } } });
      const rows = [[hdr(t.ratio), ...group.map((c) => hdr(name(c.ex!.annee !== ry ? `${c.nom} (${c.ex!.annee})` : c.nom))), hdr(t.sector), hdr(t.target)],
        ...ctx.ratios.map((r) => [ratioLabel(r, locale), ...group.map((c) => ratio(r.code, c.ex!.ratios[r.code])),
          ratio(r.code, ctx.secteur[String(ry)]?.[r.code]), fmtTarget(r.cible, locale) ?? "—"].map((v) => ({ text: v, options: {} })))];
      const first = 3.2, rest = (W - 1 - first) / (group.length + 2);
      s.addTable(rows, { ...base, x: 0.5, y: 1.2, w: W - 1, fontSize: 10, color: INK, border: { type: "solid", pt: 0.5, color: LINE },
        colW: [first, ...group.map(() => rest), rest, rest], autoPage: false });
    }
  }

  // sources (liens cliquables)
  const s = slide(t.sources, t.srcList);
  const usedYears = new Set(sel.flatMap((c) => c.serie.map((p) => p.annee)));
  const lines: { text: string; url?: string }[] = [
    { text: t.srcList },
    { text: rtl ? t.srcSite : `${t.srcSite} — ${ctx.site}`, url: ctx.site },
    ...ctx.ftusa.filter((f) => usedYears.has(f.annee)).slice(-12).map((f) => ({ text: fill(t.srcFtusaYear, { r: f.rapport, y: f.annee }), url: f.page ? `${f.url}#page=${f.page}` : f.url })),
    ...sel.filter((c) => c.ex).map((c) => ({ text: fill(t.srcCmfCompany, { y: c.ex!.annee, n: name(c.nom) }), url: c.ex!.url })),
  ];
  // tableau : libellé en texte simple, lien « Ouvrir » à part (rendu fiable des liens en arabe)
  const [intro, ...refs] = lines;
  s.addText(intro!.text, { ...base, x: 0.5, y: 1.1, w: W - 1, h: 0.4, fontSize: 11, color: INK });
  s.addTable(refs.map((l) => [
    { text: l.text, options: { color: INK } },
    { text: t.open, options: { color: ACCENT, hyperlink: { url: l.url! } } },
  ]), { ...base, x: 0.5, y: 1.6, w: W - 1, colW: [W - 2.6, 1.6], fontSize: 10, rowH: 0.26, margin: 0.04,
    border: { type: "solid", pt: 0.5, color: LINE }, autoPage: true, autoPageRepeatHeader: false, newSlideStartY: 1.1 });

  // pptxgenjs livre un Blob « application/zip » : Android l'ouvre alors comme une archive.
  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  return new Blob([blob], { type: MIME.pptx });
}

export type { SelectionDict };
