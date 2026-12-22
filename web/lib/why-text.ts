// Phrases de « Pourquoi ce chiffre a changé ? », communes à la page et au copilote vocal.
import { fmtNumber, pctSign, unitM, type SiteLocale } from "./format";
import { getDuelDict } from "./i18n-duel";
import { fill } from "./i18n-plus";
import { mainCounter, mainDriver, type Measure, type Why } from "./why";

export function whySentences({ w, measure, who, y0, y1, locale, name }: {
  w: Why; measure: Measure; who: string; y0: number; y1: number; locale: SiteLocale; name: (key: string, nom?: string) => string;
}): string[] {
  const t = getDuelDict(locale).why;
  const u = unitM(locale), pc = pctSign(locale);
  const n = (v: number, dg = 1) => fmtNumber(v, locale, dg) ?? "";
  const sg = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
  if (Math.abs(w.delta) < 0.05) return [t.none];
  const out = [fill(t.head, {
    a: y0, b: y1, m: t.mNames[measure], s: who, v: w.delta > 0 ? t.up : t.down, d: `${n(Math.abs(w.delta))} ${u}`,
    g: w.growth === null ? "" : `${sg(w.growth)}${n(Math.abs(w.growth))}${pc}`, x: `${n(w.from)} ${u}`, z: `${n(w.to)} ${u}`,
  })];
  const m = mainDriver(w), c = mainCounter(w);
  if (m && m.share !== null) out.push(fill(t.main, { nom: name(m.key, m.nom), d: `${sg(m.delta)}${n(Math.abs(m.delta))} ${u}`, p: `${n(m.share, 0)}${pc}` }));
  if (c) out.push(fill(t.counter, { nom: name(c.key, c.nom), d: `${sg(c.delta)}${n(Math.abs(c.delta))} ${u}` }));
  return out;
}
