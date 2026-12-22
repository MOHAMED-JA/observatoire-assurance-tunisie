/**
 * Phrase de tendance écrite automatiquement sous un graphique de série temporelle.
 *
 * Tout est calculé à partir des seuls points tracés : première et dernière valeur connues, variation
 * sur la période, croissance annuelle moyenne (années pleines seulement), plus haut et plus bas,
 * dernière variation et périodes sans donnée. Aucune valeur n'est inventée ni extrapolée : les séries
 * marquées `estimate` (prévisions de l'observatoire) sont laissées de côté.
 */
import { colon, fmtDate, numberFormat, pctSign, withUnit, type SiteLocale } from "./format";

export interface TrendSeries {
  name: string;
  data: (number | null)[] | [string, number][];
  stack?: string;
  estimate?: boolean;
}

export interface TrendInput {
  kind: "line" | "bar" | "hbar";
  categories?: string[];
  xType?: "category" | "time";
  series: TrendSeries[];
  digits?: number;
  unit?: string;
  locale: SiteLocale;
}

interface Pt { x: string; v: number }

const T = {
  fr: {
    lead: "Tendance",
    span: "De {a} à {b}",
    spanD: "Du {a} au {b}",
    up: "en hausse", down: "en baisse", flat: "quasi stable",
    from: "{dir} : de {v0} à {v1} ({chg}{cagr})",
    cagr: ", soit {v} par an en moyenne",
    pts: "{v} {u}",
    hi: "Plus haut : {v} ({x})", lo: "plus bas : {v} ({x})",
    last: "Dernière variation ({a} → {b}) : {v}",
    gaps: "Sans donnée : {list}",
    gapsN: "{n} périodes sans donnée",
    multiUp: "Plus forte hausse : {name} ({v})",
    multiDown: "plus forte baisse : {name} ({v})",
    allUp: "Toutes les séries progressent",
    allDown: "Toutes les séries reculent",
    top: "En {x}, valeur la plus élevée : {name} ({v})",
    topD: "Au {x}, valeur la plus élevée : {name} ({v})",
    share: "En {x}, {name} représente {v} du total ({t})",
    total: "Le total passe de {v0} ({a}) à {v1} ({b}), {chg}",
  },
  ar: {
    lead: "الاتجاه",
    span: "من {a} إلى {b}",
    spanD: "من {a} إلى {b}",
    up: "في ارتفاع", down: "في انخفاض", flat: "شبه مستقر",
    from: "{dir}: من {v0} إلى {v1} ({chg}{cagr})",
    cagr: "، أي {v} سنويًا في المتوسط",
    pts: "{v} {u}",
    hi: "الأعلى: {v} ({x})", lo: "الأدنى: {v} ({x})",
    last: "آخر تغيّر (بين {a} و{b}): {v}",
    gaps: "دون بيانات: {list}",
    gapsN: "{n} فترات دون بيانات",
    multiUp: "أكبر ارتفاع: {name} ({v})",
    multiDown: "أكبر انخفاض: {name} ({v})",
    allUp: "كل السلاسل في ارتفاع",
    allDown: "كل السلاسل في انخفاض",
    top: "في {x}، أعلى قيمة: {name} ({v})",
    topD: "في {x}، أعلى قيمة: {name} ({v})",
    share: "في {x}، يمثل {name} {v} من المجموع ({t})",
    total: "ينتقل المجموع من {v0} ({a}) إلى {v1} ({b})، {chg}",
  },
  en: {
    lead: "Trend",
    span: "From {a} to {b}",
    spanD: "From {a} to {b}",
    up: "up", down: "down", flat: "almost stable",
    from: "{dir}: from {v0} to {v1} ({chg}{cagr})",
    cagr: ", or {v} a year on average",
    pts: "{v} {u}",
    hi: "Highest: {v} ({x})", lo: "lowest: {v} ({x})",
    last: "Latest change ({a} → {b}): {v}",
    gaps: "No data: {list}",
    gapsN: "{n} periods without data",
    multiUp: "Largest increase: {name} ({v})",
    multiDown: "largest decrease: {name} ({v})",
    allUp: "All series are rising",
    allDown: "All series are falling",
    top: "In {x}, highest value: {name} ({v})",
    topD: "On {x}, highest value: {name} ({v})",
    share: "In {x}, {name} makes up {v} of the total ({t})",
    total: "The total goes from {v0} ({a}) to {v1} ({b}), {chg}",
  },
} as const;

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
/** Isolement bidirectionnel : un nombre signé reste lisible dans une phrase arabe. */
const iso = (s: string, locale: SiteLocale) => (locale === "ar" ? `⁦${s}⁩` : s);

/** Unités exprimées en pourcentage ou en indice sur 100 : les variations se lisent en points. */
function isRate(unit?: string) { return unit === "%" || unit === "/100"; }

function points(s: TrendSeries, cats: string[] | undefined, time: boolean): Pt[] {
  const out: Pt[] = [];
  s.data.forEach((d, i) => {
    if (Array.isArray(d)) {
      const [x, v] = d;
      if (typeof v === "number" && Number.isFinite(v)) out.push({ x, v });
    } else if (typeof d === "number" && Number.isFinite(d)) {
      const x = time ? String(i) : cats?.[i];
      if (x !== undefined) out.push({ x, v: d });
    }
  });
  return out;
}

/** Le graphique décrit-il une évolution dans le temps ? (axe des dates, ou périodes qui contiennent une année) */
export function isTimeSeries(input: Pick<TrendInput, "kind" | "categories" | "xType" | "series">): boolean {
  if (input.kind === "hbar") return false;
  if (input.xType === "time") return input.series.some((s) => s.data.length > 1 && Array.isArray(s.data[0]));
  const c = input.categories ?? [];
  return c.length >= 2 && c.every((x) => /(^|\D)(19|20)\d{2}(\D|$)/.test(x));
}

export function trendSentence(input: TrendInput): string | null {
  if (!isTimeSeries(input)) return null;
  const { locale, unit, categories } = input;
  const time = input.xType === "time";
  const t = T[locale];
  const digits = input.digits ?? 1;
  const rate = isRate(unit);
  const nf = numberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sf = numberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero" });
  const pf = numberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const sharef = numberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const val = (v: number) => iso(withUnit(nf.format(v), unit, locale), locale);
  const label = (x: string) => (time ? fmtDate(x, locale) ?? x : x);
  const years = !time && (categories ?? []).every((c) => /^\d{4}$/.test(c));
  // variation entre deux valeurs : en points pour un taux, en % si les deux valeurs sont positives,
  // sinon en écart absolu (une variation en % d'une valeur négative ou nulle n'a pas de sens)
  const change = (a: number, b: number): { text: string; rel: number } => {
    if (rate) {
      const u = locale === "ar" ? "نقطة" : locale === "en" ? "points" : Math.abs(b - a) < 2 ? "point" : "points";
      return { text: iso(fill(t.pts, { v: sf.format(b - a), u }), locale), rel: b - a };
    }
    if (a > 0 && b >= 0) { const r = (b / a - 1) * 100; return { text: iso(`${pf.format(r)}${pctSign(locale)}`, locale), rel: r }; }
    return { text: iso(withUnit(sf.format(b - a), unit, locale), locale), rel: b - a };
  };
  const dirOf = (a: number, b: number) => {
    const scale = Math.max(Math.abs(a), Math.abs(b));
    // « quasi stable » : moins de 0,1 point pour un taux, moins de 1 % de la valeur sinon
    const tiny = rate ? Math.abs(b - a) < 0.1 : scale === 0 || Math.abs(b - a) / scale < 0.01;
    return tiny ? t.flat : b > a ? t.up : t.down;
  };

  const plotted = input.series.filter((s) => !s.estimate);
  if (!plotted.length) return null;
  const parts: string[] = [];

  // séries empilées : on décrit le total, puis la part de chaque composante la dernière année
  const stacked = plotted.length > 1 && plotted.every((s) => s.stack && s.stack === plotted[0]!.stack);
  if (stacked && !time && categories) {
    const tot: Pt[] = [];
    categories.forEach((x, i) => {
      const vs = plotted.map((s) => s.data[i]);
      if (vs.every((v) => typeof v === "number" && Number.isFinite(v))) tot.push({ x, v: (vs as number[]).reduce((a, b) => a + b, 0) });
    });
    if (tot.length < 2) return null;
    const a = tot[0]!, b = tot.at(-1)!;
    parts.push(fill(t.total, { v0: val(a.v), a: a.x, v1: val(b.v), b: b.x, chg: change(a.v, b.v).text }));
    const i = categories.indexOf(b.x);
    const big = plotted.map((s) => ({ name: s.name, v: s.data[i] as number })).sort((p, q) => q.v - p.v)[0]!;
    if (b.v > 0) parts.push(fill(t.share, { x: b.x, name: big.name, v: iso(`${sharef.format((big.v / b.v) * 100)}${pctSign(locale)}`, locale), t: val(b.v) }));
    return `${t.lead}${colon(locale)} ${parts.join(". ")}.`;
  }

  if (plotted.length === 1) {
    const pts = points(plotted[0]!, categories, time);
    if (pts.length < 2) return null;
    const a = pts[0]!, b = pts.at(-1)!;
    const c = change(a.v, b.v);
    let cagr = "";
    const n = Number(b.x) - Number(a.x);
    if (years && !rate && a.v > 0 && b.v > 0 && n >= 3) {
      cagr = fill(t.cagr, { v: iso(`${pf.format(((b.v / a.v) ** (1 / n) - 1) * 100)}${pctSign(locale)}`, locale) });
    }
    parts.push(`${fill(time ? t.spanD : t.span, { a: label(a.x), b: label(b.x) })}${locale === "ar" ? "، " : ", "}${fill(t.from, { dir: dirOf(a.v, b.v), v0: val(a.v), v1: val(b.v), chg: c.text, cagr })}`);
    const max = pts.reduce((m, p) => (p.v > m.v ? p : m));
    const min = pts.reduce((m, p) => (p.v < m.v ? p : m));
    const ends = (p: Pt) => p === a || p === b;
    if (pts.length >= 3 && (!ends(max) || !ends(min))) {
      parts.push(`${fill(t.hi, { v: val(max.v), x: label(max.x) })}${locale === "ar" ? "؛ " : locale === "en" ? "; " : " ; "}${fill(t.lo, { v: val(min.v), x: label(min.x) })}`);
    }
    if (pts.length >= 3) {
      const p = pts.at(-2)!;
      parts.push(fill(t.last, { a: label(p.x), b: label(b.x), v: change(p.v, b.v).text }));
    }
    if (!time && categories) {
      const i0 = categories.indexOf(a.x), i1 = categories.indexOf(b.x);
      const gaps = categories.slice(i0, i1 + 1).filter((x) => !pts.some((p) => p.x === x));
      if (gaps.length) parts.push(gaps.length <= 4 ? fill(t.gaps, { list: gaps.join(locale === "ar" ? "، " : ", ") }) : fill(t.gapsN, { n: String(gaps.length) }));
    }
  } else {
    // plusieurs séries : la plus forte hausse, la plus forte baisse, et la plus élevée au dernier point
    const rows = plotted.map((s) => {
      const pts = points(s, categories, time);
      if (pts.length < 2) return null;
      const a = pts[0]!, b = pts.at(-1)!;
      return { name: s.name, a, b, c: change(a.v, b.v) };
    }).filter((r): r is NonNullable<typeof r> => r !== null);
    if (!rows.length) return null;
    const sameSpan = rows.every((r) => r.a.x === rows[0]!.a.x && r.b.x === rows[0]!.b.x);
    const span = (r: (typeof rows)[number]) => {
      if (sameSpan) return "";
      const txt = fill(time ? t.spanD : t.span, { a: label(r.a.x), b: label(r.b.x) });
      return locale === "ar" ? `، ${txt}` : `, ${txt.charAt(0).toLowerCase()}${txt.slice(1)}`;
    };
    const lead = sameSpan ? `${fill(time ? t.spanD : t.span, { a: label(rows[0]!.a.x), b: label(rows[0]!.b.x) })}${locale === "ar" ? "، " : ", "}` : "";
    const ups = rows.filter((r) => r.b.v > r.a.v).sort((p, q) => q.c.rel - p.c.rel);
    const downs = rows.filter((r) => r.b.v < r.a.v).sort((p, q) => p.c.rel - q.c.rel);
    const bits: string[] = [];
    if (rows.length > 1 && ups.length === rows.length) bits.push(t.allUp);
    if (rows.length > 1 && downs.length === rows.length) bits.push(t.allDown);
    if (ups[0]) bits.push(fill(t.multiUp, { name: ups[0].name, v: `${ups[0].c.text}${span(ups[0])}` }));
    if (downs[0]) bits.push(fill(t.multiDown, { name: downs[0].name, v: `${downs[0].c.text}${span(downs[0])}` }));
    if (bits.length) {
      const low = (x: string) => (locale !== "ar" ? x.charAt(0).toLowerCase() + x.slice(1) : x);
      const s = bits.map((b, i) => (i ? low(b) : b)).join(locale === "ar" ? "؛ " : locale === "en" ? "; " : " ; ");
      parts.push(lead ? `${lead}${locale !== "ar" ? s.charAt(0).toLowerCase() + s.slice(1) : s}` : s);
    }
    const lastX = rows.map((r) => r.b.x).sort().at(-1)!;
    const atLast = rows.filter((r) => r.b.x === lastX).sort((p, q) => q.b.v - p.b.v);
    if (atLast.length > 1) parts.push(fill(time ? t.topD : t.top, { x: label(lastX), name: atLast[0]!.name, v: val(atLast[0]!.b.v) }));
  }
  if (!parts.length) return null;
  return `${t.lead}${colon(locale)} ${parts.join(". ")}.`;
}
