/**
 * Export d'une sélection de sociétés en présentation PowerPoint (graphiques natifs, modifiables) ou en
 * classeur Excel. Tout est fabriqué dans le navigateur à partir des chiffres publiés déjà affichés par
 * le site : primes émises, parts et rangs (FTUSA), ratios calculés sur les états financiers (CMF).
 * Une seule société : document à ses couleurs et à son logo ; plusieurs : charte de l'observatoire, chaque société gardant
 * la sienne sur sa diapositive et ses colonnes (habillage commun avec le Benchmark : charte-fichiers.ts).
 * Une valeur absente reste une case vide (Excel) ou « non disponible » (PowerPoint) : rien n'est estimé.
 */
import { fmtTarget, pctSign, unitM, withUnit, fmtDate, fmtNumber, type Locale } from "./format";
import type { Couleur } from "./benchmark";
import { conformXlsx, finirPptx, habillagePptx, hex, LOGO_SITE, logoData, outilsXlsx, palette, type FeuilleXlsx, type Palette, type Porteur, type XCell } from "./charte-fichiers";
import { getSelectionDict, type SelectionDict } from "./i18n-selection";
import { charteDe, type Couverture } from "./rapport-charte";
import { getRapportDict } from "./rapport-textes";
import { ratioLabel } from "./data-labels";

export interface SeriePoint { annee: number; primes: number | null; part: number | null; rang: number | null; n: number | null }

export interface CompanySummary {
  id: number; nom: string; cle: string; logo: string | null;
  /** Couleurs du logo (celles du Benchmark) ; absentes : charte de l'observatoire. */
  couleur?: Couleur | null;
  type: string | null; cotee: boolean | null;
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

export interface ExportOptions { summary: boolean; primes: boolean; ratios: boolean; perCompany: boolean }

/** Palette catégorielle du site (thème clair), dans l'ordre fixe des séries. */
export const SERIES = ["257DE0", "F47230", "00B894", "F2A600", "EE7FAC", "008A17", "6A4CE2", "EC4647"];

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

/* ------------------------------------------------------------ charte commune */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const NEUTRE: Couleur = { logo: "", sombre: "", clair: "", methode: "neutre" };

/**
 * Une seule société : la charte et le logo de cette société. Plusieurs : la charte de l'observatoire pour le document,
 * et celle de chaque société sur les pages et les colonnes qui la concernent.
 */
function habit(sel: CompanySummary[], t: SelectionDict) {
  const porteur = (c: CompanySummary): Porteur => ({ nom: c.nom, couleur: c.couleur ?? NEUTRE });
  const logoDe = (c: CompanySummary) => (c.logo ? `${BASE}/${c.logo}` : null);
  const seule = sel.length === 1 ? sel[0]! : null;
  const entite: Porteur = seule ? porteur(seule) : { nom: t.site, couleur: NEUTRE };
  return { entite, porteur, logoDe, logoUrl: seule ? logoDe(seule) : LOGO_SITE };
}

/** Textes, chiffres et dessin de la couverture : primes de chaque société, ou de chaque année quand elle est seule. */
function couvertureDe(sel: CompanySummary[], locale: Locale, t: SelectionDict): { cv: Couverture; titre: string; sous: string; mention: string } {
  const k = getRapportDict(locale).couv, rtl = locale === "ar";
  const nb = (v: number, d: number) => { const s = fmtNumber(v, locale, d)!; return rtl ? `\u2066${s}\u2069` : s; };
  const pct = (v: number, d: number) => { const s = `${fmtNumber(v, locale, d)}${pctSign(locale)}`; return rtl ? `\u2066${s}\u2069` : s; };
  const jour = fill(t.exported, { d: fmtDate(today(), locale) ?? today() });
  const seule = sel.length === 1 ? sel[0]! : null;
  if (seule) {
    const ch: [string, string | null][] = [
      [fill(t.kpiPrimes, { y: seule.annee ?? "" }), seule.primes === null ? null : `${nb(seule.primes, 1)} ${k.mdt}`],
      [k.part, seule.part === null ? null : pct(seule.part, 2)],
      [t.rank, seule.rang === null ? null : rtl ? `${seule.rang} من ${seule.n ?? "?"}` : `${seule.rang} / ${seule.n ?? "?"}`],
      [k.croissance, seule.croissance === null ? null : pct(seule.croissance * 100, 1)],
    ];
    const anneaux = seule.serie.slice().reverse().flatMap((p) => (p.primes ? [{ nom: String(p.annee), texte: nb(p.primes, 1), valeur: p.primes }] : [])).slice(0, 6);
    return { titre: seule.nom, sous: t.coverSub, mention: jour,
      cv: { chiffres: ch.filter((z): z is [string, string] => z[1] !== null).map(([nom, valeur]) => ({ nom, valeur })), anneaux, legende: anneaux.length ? k.annees : "", statut: fill(k.statut, { e: seule.nom }) } };
  }
  const y = Math.max(0, ...sel.map((c) => c.annee ?? 0));
  const avec = sel.filter((c) => c.annee === y && c.primes !== null).sort((a, b) => b.primes! - a.primes!);
  const somme = avec.reduce((s, c) => s + c.primes!, 0), parts = avec.every((c) => c.part !== null) ? avec.reduce((s, c) => s + c.part!, 0) : null;
  const noms = sel.map((c) => c.nom).join(rtl ? "، " : ", ");
  return { titre: t.deckTitle, sous: noms.length <= 46 ? noms : t.coverSub, mention: jour,
    cv: {
      chiffres: [{ nom: k.compagnies, valeur: nb(sel.length, 0) }, ...(avec.length ? [{ nom: fill(t.totalPrimes, { y }), valeur: `${nb(somme, 1)} ${k.mdt}` }] : []),
        ...(avec.length && parts !== null ? [{ nom: fill(t.totalShare, { y }), valeur: pct(parts, 1) }] : [])],
      anneaux: avec.slice(0, 6).map((c) => ({ nom: c.nom.length > 24 ? `${c.nom.slice(0, 23).trim()}…` : c.nom, texte: nb(c.primes!, 1), valeur: c.primes! })),
      legende: avec.length ? `${fill(t.coverDrawing, { y })}${avec.length < sel.length ? ` ${fill(t.coverMissing, { n: sel.length - avec.length, y })}` : ""}` : "", statut: t.coverStatus,
    } };
}

/* ------------------------------------------------------------------ Excel */

export async function buildXlsx(sel: CompanySummary[], ctx: ExportContext, locale: Locale, opts: ExportOptions): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const t = getSelectionDict(locale), tr = getRapportDict(locale), rtl = locale === "ar";
  const h = habit(sel, t), charte = charteDe(h.entite), p = palette(h.entite, "clair");
  const o = outilsXlsx({ p, rtl, logo: await logoData(h.logoUrl, 600), nom: h.entite.nom });
  type Cell = NonNullable<XCell>;
  const fond = (i: number): Partial<Cell> => ({ ...o.base, backgroundColor: o.c(i % 2 ? p.zebra : p.surface), bottomBorderColor: o.c(p.line), bottomBorderStyle: "thin" });
  const num = (v: number | null | undefined, i: number, format = "#,##0.0"): XCell => (v === null || v === undefined ? { value: null, ...fond(i) } : { value: v, type: Number, format, align: "right", ...fond(i) });
  // retour à la ligne : un long libellé reste lisible, et un texte arabe prend son sens de lecture
  const txt = (v: string | null | undefined, i: number, plus: Partial<Cell> = {}): XCell => ({ value: v || null, wrap: true, ...fond(i), ...plus });
  const link = (url: string, label: string, i: number): XCell => ({ value: `HYPERLINK("${url.replace(/"/g, "%22")}","${label.replace(/"/g, "'")}")`, type: "Formula", ...fond(i), textColor: o.c(p.brand) });
  /** En-tête d'une société : la couleur de son logo. */
  const tete = (c: CompanySummary, nom = c.nom): XCell => ({ ...o.head(nom)!, backgroundColor: charteDe(h.porteur(c)).fond, textColor: "#FFFFFF" });
  const sheets: FeuilleXlsx[] = [];
  const add = (nom: string, titre: string, source: string, lignes: XCell[][], largeurs: number[], fige = true) =>
    sheets.push(o.feuille(nom, [o.pad([o.title(titre)], largeurs.length), o.pad([o.sub(source)], largeurs.length), ...lignes], largeurs, fige ? { stickyRowsCount: 4 } : undefined));
  const ys = years(sel);

  if (opts.summary) {
    add(t.sheetSummary, t.summary, `${t.srcFtusa} · ${t.srcCmf}`, [
      [t.company, t.year, t.primes, t.share, t.rank, t.growth, t.exercise, "ROE", ratioLabel({ code: "combine", fr: "Ratio combiné", ar: "النسبة المجمعة" }, locale)].map((s) => o.head(s)),
      ...sel.map((c, i) => [txt(c.nom, i, { fontWeight: "bold", textColor: charteDe(h.porteur(c)).fond }), num(c.annee, i, "0"), num(c.primes, i), num(c.part, i, "0.00"), num(c.rang, i, "0"),
        num(c.croissance === null ? null : c.croissance * 100, i, "+0.0;-0.0;0.0"), num(c.ex?.annee, i, "0"), num(c.ex?.ratios.roe, i, "0.0%"), num(c.ex?.ratios.combine, i, "0.0%")]),
    ], [34, 10, 18, 14, 10, 16, 12, 12, 14]);
  }
  if (opts.primes && ys.length) {
    const grille = (pick: (q: SeriePoint) => number | null, format: string): XCell[][] => [
      [o.head(t.year), ...sel.map((c) => tete(c))],
      ...ys.map((y, i) => [num(y, i, "0"), ...sel.map((c) => { const q = at(c, y); return num(q ? pick(q) : null, i, format); })]),
    ];
    const cols = [sel.length < 3 ? 30 : 12, ...sel.map(() => (sel.length < 3 ? 30 : sel.length > 8 ? 13 : 18))];
    add(t.sheetPrimes, t.primesByYear, t.srcFtusa, grille((q) => q.primes, "#,##0.0"), cols);
    add(t.sheetShares, t.shareByYear, t.srcFtusa, grille((q) => q.part, "0.00"), cols);
  }
  const ry = ratioYear(sel);
  if (opts.ratios && ry) {
    add(t.sheetRatios, `${t.ratiosEx} (${ry})`, t.srcCmf, [
      [o.head(`${t.ratio} (${ry})`), ...sel.map((c) => tete(c, c.ex && c.ex.annee !== ry ? `${c.nom} (${c.ex.annee})` : c.nom)), o.head(`${t.sector} ${ry}`), o.head(t.target)],
      ...ctx.ratios.map((r, i) => {
        const f = r.multiple ? "0.00\" x\"" : "0.0%";
        return [txt(ratioLabel(r, locale), i), ...sel.map((c) => num(c.ex?.ratios[r.code], i, f)), num(ctx.secteur[String(ry)]?.[r.code], i, f), txt(fmtTarget(r.cible, locale), i, { align: "center", wrap: false })];
      }),
    ], [60, ...sel.map(() => (sel.length > 8 ? 13 : 16)), 14, 16]);
  }
  // sources : toujours présentes
  const utiles = new Set(ys);
  const refs: [string, string, string][] = [
    [t.srcSite, ctx.site, ctx.site],
    ...ctx.ftusa.filter((f) => utiles.has(f.annee)).map((f): [string, string, string] => [fill(t.srcFtusaYear, { r: f.rapport, y: f.annee }), f.page ? `${f.url}#page=${f.page}` : f.url, f.url]),
    ...sel.filter((c) => c.ex).map((c): [string, string, string] => [fill(t.srcCmfCompany, { y: c.ex!.annee, n: c.nom }), c.ex!.url, c.ex!.url]),
  ];
  add(t.sheetSources, t.sources, t.srcList, [[o.head(t.sources), o.head("URL")], ...refs.map(([nom, url, lu], i) => [txt(nom, i), link(url, lu, i)])], [60, 110]);
  const d = couvertureDe(sel, locale, t);
  sheets.unshift(await o.couverture(sheets.map((z) => z.sheet), { ...d, charte, notes: [t.srcList], site: t.site, sommaire: t.contents, propos: tr.couv.titre, feuille: tr.couv.feuille }));
  return conformXlsx(await writeXlsxFile(sheets as never, { fontFamily: rtl ? "Arial" : "Calibri", fontSize: 10 } as never).toBlob(), true, charte.fond, 1, rtl);
}

/* ------------------------------------------------------------- PowerPoint */

export async function buildPptx(sel: CompanySummary[], ctx: ExportContext, locale: Locale, opts: ExportOptions): Promise<Blob> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const t = getSelectionDict(locale), tr = getRapportDict(locale), rtl = locale === "ar", na = t.na;
  const h = habit(sel, t), p = palette(h.entite, "clair");
  const pptx = new PptxGenJS(), d = couvertureDe(sel, locale, t);
  pptx.title = sel.length === 1 ? `${t.deckTitle} — ${sel[0]!.nom}` : t.deckTitle;
  const { W, font, base, iso, sens, X, plat, partie, frame, couverture, sommaire } = habillagePptx(pptx, { locale, theme: "clair", entite: h.entite, logo: await logoData(h.logoUrl), site: t.site, pied: (src) => fill(t.footer, { src }) });
  // arabe : nombres signés, pourcentages et noms latins isolés pour garder leur ordre de lecture
  const name = (x: string) => (rtl ? `\u202A${x}\u202C` : x);
  const fmt = (v: number | null | undefined, dec = 1) => (v === null || v === undefined ? null : fmtNumber(v, locale, dec));
  const n = (v: number | null | undefined, dec = 1) => { const f = fmt(v, dec); return f === null ? na : iso(f); };
  const unit = (v: number | null | undefined, u: string, dec = 1) => { const f = fmt(v, dec); return f === null ? na : iso(withUnit(f, u, locale)); };
  const signed = (v: number | null, u = pctSign(locale)) => (v === null ? na : iso(`${v >= 0 ? "+" : "−"}${fmtNumber(Math.abs(v * 100), locale, 1)}${u}`));
  const rank = (r: number | null, of: number | null) => (r === null ? na : rtl ? iso(`${r}`) + " من " + iso(`${of ?? "?"}`) : locale === "en" ? `${r} of ${of ?? "?"}` : `${r} / ${of ?? "?"}`);
  const ratio = (code: string, v: number | null | undefined) => {
    if (v === null || v === undefined) return na;
    return iso(ctx.ratios.find((r) => r.code === code)?.multiple ? `${fmtNumber(v, locale, 2)} x` : `${fmtNumber(v * 100, locale, 1)}${pctSign(locale)}`);
  };
  const milieu = { valign: "middle" as const, rtlMode: rtl };
  const tete = (q: Palette) => (v: string, fondT = q.head, k = 1) => ({ text: v, options: { bold: true, color: q.headInk, fill: { color: fondT }, align: k ? ("center" as const) : base.align, ...milieu } });
  const ligne = (q: Palette) => (cells: string[], i: number) => cells.map((v, k) => ({ text: v, options: { color: v === na ? q.ink2 : q.ink, bold: k === 0, fill: { color: i % 2 ? q.zebra : q.surface }, align: k ? ("center" as const) : base.align, ...milieu } }));
  const tableau = { ...base, border: { type: "solid" as const, pt: 0.5, color: p.line }, autoPage: false };

  await couverture(d);
  const toc = frame(t.contents, d.titre, `${t.srcFtusa} · ${t.srcCmf}`);

  const lastYear = Math.max(0, ...sel.map((c) => c.annee ?? 0));
  const chartBase = { catAxisLabelColor: p.ink2, valAxisLabelColor: p.ink2, catAxisLabelFontFace: font, valAxisLabelFontFace: font,
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, valGridLine: { color: p.line, size: 0.75 }, catAxisLineShow: false,
    legendFontFace: font, legendFontSize: 11, legendColor: p.ink2, dataLabelFontFace: font, dataLabelFontSize: 10, dataLabelColor: p.ink } as const;

  // une seule société : sa diapositive donne déjà ces chiffres et l'histoire de ses primes
  const seule = sel.length === 1 && opts.perCompany;
  if (opts.summary && !seule) {
    // classement des primes de la dernière année, puis tableau de synthèse
    partie(t.summary);
    const ranked = sel.filter((c) => c.annee === lastYear && c.primes !== null).sort((a, b) => b.primes! - a.primes!);
    const graphe = ranked.length > 1, s = frame(t.summary, fill(t.primesChart, { y: lastYear }), t.srcFtusa);
    if (graphe) {
      s.addChart("bar", [{ name: fill(t.primesChart, { y: lastYear }), labels: ranked.map((c) => c.nom), values: ranked.map((c) => Math.round(c.primes! * 10) / 10) }], {
        ...chartBase, x: X(0.55, 5.9), y: 1.25, w: 5.9, h: Math.min(5.6, 0.9 + ranked.length * 0.95), barDir: "bar", chartColors: [p.brand], catAxisOrientation: "maxMin" as "minMax",
        showValue: true, dataLabelFormatCode: "#,##0.0", valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
      });
    }
    const w = graphe ? 6.1 : W - 1.1, H = tete(p), L = ligne(p), rowH = Math.min(0.5, 5.55 / (sel.length + 1));
    s.addTable([[H(t.company, p.head, 0), H(t.primes), H(t.share), H(t.rank), H(t.growth)],
      ...sel.map((c, i) => L([name(c.nom), n(c.primes), n(c.part, 2), rank(c.rang, c.n), signed(c.croissance, "")], i))],
    { ...tableau, x: X(W - 0.55 - w, w), y: 1.35, w, fontSize: sel.length > 18 ? 8 : sel.length > 12 ? 9 : graphe ? 11 : 13, colW: [0.34, 0.165, 0.165, 0.165, 0.165].map((z) => z * w), rowH, margin: 0.04 });
  }

  if (opts.primes) {
    // évolution : au plus 8 séries (palette fixe), les plus grosses ; les autres sont dans le classeur
    const ys = years(sel).slice(-12);
    const withData = sel.filter((c) => c.serie.some((q) => q.primes !== null && ys.includes(q.annee)));
    const top = withData.slice().sort((a, b) => (b.primes ?? 0) - (a.primes ?? 0)).slice(0, 8);
    if (ys.length > 1 && top.length) {
      const titre = seule ? t.shareByYear : t.primesByYear;
      partie(titre);
      const s = frame(titre, seule ? `${ys[0]}–${ys.at(-1)}` : fill(t.evolChart, { a: ys[0]!, b: ys.at(-1)! }), t.srcFtusa);
      s.addChart("line", top.map((c) => ({ name: c.nom, labels: ys.map(String), values: ys.map((y) => { const q = at(c, y), v = seule ? q?.part : q?.primes; return v === null || v === undefined ? null : Math.round(v * 100) / 100; }) as number[] })), {
        ...chartBase, x: 0.55, y: 1.25, w: W - 1.1, h: 5.4, chartColors: top.length === 1 ? [p.brand] : SERIES.slice(0, top.length), lineSize: 2.25,
        lineDataSymbol: "circle", lineDataSymbolSize: 6, showLegend: top.length > 1, legendPos: "b", valAxisLabelFormatCode: seule ? "#,##0.0" : "#,##0", ...(seule ? { showValue: true, dataLabelFormatCode: "#,##0.00", dataLabelPosition: "t" as const } : {}),
      });
      if (withData.length > top.length) s.addText(fill(t.evolNote, { n: top.length }), { ...base, x: 0.55, y: 6.68, w: W - 1.1, h: 0.3, margin: 0, fontSize: 10, color: p.ink2 });
    }
  }

  if (opts.ratios && (sel.length > 1 || !opts.perCompany)) {
    // tableau comparatif des ratios (au plus 6 sociétés par diapositive pour rester lisible)
    const ry = ratioYear(sel), withEx = sel.filter((c) => c.ex);
    if (ry) partie(t.ratiosEx);
    for (let k = 0; ry && k < withEx.length; k += 6) {
      const group = withEx.slice(k, k + 6), pages = Math.ceil(withEx.length / 6), H = tete(p), L = ligne(p);
      const s = frame(t.ratiosEx, `${ry}${pages > 1 ? ` (${k / 6 + 1}/${pages})` : ""}`, t.srcCmf);
      const first = 3.2, rest = Math.min(2.4, (W - 1.1 - first) / (group.length + 2)), w = first + rest * (group.length + 2);
      s.addTable([[H(t.ratio, p.head, 0), ...group.map((c) => H(name(c.ex!.annee !== ry ? `${c.nom} (${c.ex!.annee})` : c.nom), hex(charteDe(h.porteur(c)).fond))), H(t.sector), H(t.target)],
        ...ctx.ratios.map((r, i) => L([ratioLabel(r, locale), ...group.map((c) => ratio(r.code, c.ex!.ratios[r.code])), ratio(r.code, ctx.secteur[String(ry)]?.[r.code]), iso(fmtTarget(r.cible, locale) ?? "—")], i))],
      { ...tableau, x: X(0.55, w), y: 1.35, w, fontSize: 11, colW: [first, ...group.map(() => rest), rest, rest], rowH: [0.6, ...ctx.ratios.map(() => 0.4)], margin: 0.05 });
    }
  }

  if (opts.perCompany) {
    for (const c of sel) {
      // la diapositive d'une société porte son logo et ses couleurs
      const q = palette(h.porteur(c), "clair"), H = tete(q), L = ligne(q);
      partie(c.nom);
      const s = frame(c.nom, c.annee ? fill(t.kpiOf, { y: c.annee }) : undefined, `${t.srcFtusa} · ${t.srcCmf}`, { p: q, logo: await logoData(h.logoDe(c)), nom: c.nom });
      const kpis: [string, string][] = [
        [fill(t.kpiPrimes, { y: c.annee ?? "" }), c.primes !== null && rtl ? `${n(c.primes)} م.د` : unit(c.primes, unitM(locale))],
        [fill(t.kpiShare, { y: c.annee ?? "" }), unit(c.part, "%", 2)],
        [fill(t.kpiRank, { y: c.annee ?? "" }), rank(c.rang, c.n)],
        [t.kpiGrowth, signed(c.croissance)],
      ];
      kpis.forEach(([label, value], k) => {
        const w = 2.9, x = X(0.55 + k * 3.11, w);
        s.addShape("rect", { x, y: 1.3, w, h: 1.05, ...plat(q.brandSoft) });
        s.addShape("rect", { x: rtl ? x + w - 0.07 : x, y: 1.3, w: 0.07, h: 1.05, ...plat(q.brand2) });
        s.addText([{ text: label.trim(), options: { ...sens, fontSize: 11, color: q.ink2, breakLine: true } }, { text: value, options: { ...sens, fontSize: value === na ? 14 : 22, bold: true, color: value === na ? q.ink2 : q.brand } }],
          { ...base, x: x + 0.15, y: 1.3, w: w - 0.3, h: 1.05, margin: 0, valign: "middle" });
      });
      const pts = c.serie.filter((z) => z.primes !== null).slice(-12);
      if (pts.length > 1) {
        s.addChart("bar", [{ name: t.primes, labels: pts.map((z) => String(z.annee)), values: pts.map((z) => Math.round(z.primes! * 10) / 10) }], {
          ...chartBase, x: X(0.55, 5.9), y: 2.5, w: 5.9, h: 4.35, barDir: "col", chartColors: [q.brand], barGapWidthPct: 45, showValue: true, dataLabelFormatCode: "#,##0", valAxisHidden: true, valGridLine: { style: "none" },
          showTitle: true, title: t.primesByYear, titleFontFace: font, titleFontSize: 13, titleColor: q.ink,
        });
      } else s.addText(t.noPrimes, { ...base, x: X(0.55, 5.9), y: 2.6, w: 5.9, h: 0.8, fontSize: 12, color: q.ink2, valign: "top" });
      if (c.ex) {
        const sect = ctx.secteur[String(c.ex.annee)] ?? {}, w = 6.1;
        s.addTable([[H(fill(t.ratiosOf, { y: c.ex.annee }), q.head, 0), H(t.value), H(t.sector), H(t.target)],
          ...ctx.ratios.map((r, i) => L([ratioLabel(r, locale), ratio(r.code, c.ex!.ratios[r.code]), ratio(r.code, sect[r.code]), iso(fmtTarget(r.cible, locale) ?? "—")], i))],
        { ...tableau, x: X(W - 0.55 - w, w), y: 2.6, w, fontSize: 10, colW: [3.1, 1.0, 1.0, 1.0], rowH: 0.345, margin: 0.04 });
      } else s.addText(t.noRatios, { ...base, x: X(W - 6.65, 6.1), y: 2.6, w: 6.1, h: 0.8, fontSize: 12, color: q.ink2, valign: "top" });
    }
  }

  // sources (liens cliquables) : autant de diapositives que nécessaire, toutes dans le même cadre
  const utiles = new Set(years(sel));
  const refs: { text: string; url: string }[] = [
    { text: rtl ? t.srcSite : `${t.srcSite} — ${ctx.site}`, url: ctx.site },
    ...ctx.ftusa.filter((f) => utiles.has(f.annee)).slice(-12).map((f) => ({ text: fill(t.srcFtusaYear, { r: f.rapport, y: f.annee }), url: f.page ? `${f.url}#page=${f.page}` : f.url })),
    ...sel.filter((c) => c.ex).map((c) => ({ text: fill(t.srcCmfCompany, { y: c.ex!.annee, n: name(c.nom) }), url: c.ex!.url })),
  ];
  partie(t.sources);
  const PAR = Math.ceil(refs.length / Math.ceil(refs.length / 16)); // pages également remplies
  for (let k = 0; k < refs.length; k += PAR) {
    const s = frame(t.sources, t.srcList, `${t.srcFtusa} · ${t.srcCmf}`);
    // libellé en texte simple, lien « Ouvrir » à part (rendu fiable des liens en arabe)
    s.addTable(refs.slice(k, k + PAR).map((l, i) => [
      { text: l.text, options: { color: p.ink, fill: { color: i % 2 ? p.zebra : p.surface }, ...milieu } },
      { text: t.open, options: { color: p.brand, bold: true, align: "center" as const, fill: { color: i % 2 ? p.zebra : p.surface }, hyperlink: { url: l.url }, ...milieu } },
    ]), { ...tableau, x: 0.55, y: 1.3, w: W - 1.1, colW: [W - 2.6, 1.5], fontSize: 11, rowH: 0.34, margin: 0.04 });
  }
  sommaire(toc, tr.couv.titre, [d.cv.statut, d.cv.legende].filter(Boolean).join(" "));
  return finirPptx(pptx);
}

export type { SelectionDict };
export { conformSheetXml, MIME } from "./charte-fichiers";
