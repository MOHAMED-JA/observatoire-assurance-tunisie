// Diapositives (mode présentation) et étapes (récit) construites à partir des chiffres de `storyFacts`.
// Objets simples, sérialisables : la page serveur les calcule, les composants clients les affichent.
import { trLabel, unitLabel } from "./data-labels";
import { fmtNumber, pctSign, type Locale } from "./format";
import { getDict } from "./i18n";
import { fill } from "./i18n-plus";
import { getLot4Dict } from "./i18n-lot4";
import { companyName } from "./company-name";
import { BRANCH_FR } from "./long-data";
import { PATHS } from "./nav";
import type { StoryFacts } from "./story";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export interface SlideChart {
  kind: "line" | "bar" | "hbar";
  categories: string[];
  series: { name: string; data: (number | null)[]; slot?: number }[];
  unit: string;
  digits: number;
}

export interface Slide {
  id: string;
  kicker: string;
  title: string;
  big?: string;
  bigNote?: string;
  text: string;
  chart?: SlideChart;
  links?: { label: string; href: string }[];
}

const signed = (v: number, locale: Locale) => `${v > 0 ? "+" : ""}${fmtNumber(v, locale, 1)}${pctSign(locale)}`;

export function buildSlides(f: StoryFacts, locale: Locale): Slide[] {
  const d = getDict(locale);
  const t = getLot4Dict(locale).slides;
  const na = d.na;
  const num = (v: number | null, digits = 1) => (v === null ? na : fmtNumber(v, locale, digits)!);
  const branchName = (k: string) => trLabel({ fr: BRANCH_FR[k]?.[0] ?? k, ar: BRANCH_FR[k]?.[1] ?? k }, locale);
  const href = (k: keyof typeof PATHS) => `${BASE}/${locale}/${PATHS[k]}`;
  const src = (url: string | null) => (url ? [{ label: t.source, href: url }] : []);
  const slides: Slide[] = [];

  slides.push({ id: "couverture", kicker: t.brand, title: fill(t.coverTitle, { y: f.annee }), text: t.coverText });

  slides.push({
    id: "primes", kicker: t.activity, title: t.primesTitle,
    big: f.primes === null ? na : `${num(f.primes)} ${d.unitMDT}`,
    bigNote: f.croissance !== null && f.anneePrec !== null ? fill(t.primesNote, { g: signed(f.croissance, locale), p: f.anneePrec }) : undefined,
    text: f.tcam !== null && f.depuis !== null ? fill(t.primesText, { t: signed(f.tcam, locale), d: f.depuis }) : "",
    chart: { kind: "line", categories: f.serie.map((p) => String(p.annee)), series: [{ name: t.primes, data: f.serie.map((p) => p.valeur) }], unit: d.unitMDT, digits: 1 },
    links: src(f.sources.primes),
  });

  if (f.penetration !== null) {
    slides.push({
      id: "penetration", kicker: t.economy, title: t.penTitle, big: `${num(f.penetration, 2)}${pctSign(locale)}`, bigNote: t.penNote,
      text: f.primeParHabitant !== null ? fill(t.penText, { h: `${num(f.primeParHabitant, 0)} ${unitLabel("DT", locale)}` }) : "",
      chart: { kind: "line", categories: f.penetrationSerie.map((p) => String(p.annee)), series: [{ name: t.pen, data: f.penetrationSerie.map((p) => p.valeur) }], unit: "%", digits: 2 },
      links: src(f.sources.primes),
    });
  }

  if (f.branches.length > 0 && f.anneeBranches !== null) {
    const first = f.branches[0]!;
    slides.push({
      id: "branches", kicker: t.branchesK, title: fill(t.branchesTitle, { y: f.anneeBranches }),
      big: `${num(first.part)}${pctSign(locale)}`, bigNote: fill(t.branchesNote, { b: branchName(first.key) }), text: t.branchesText,
      chart: { kind: "hbar", categories: f.branches.map((b) => branchName(b.key)), series: [{ name: t.share, data: f.branches.map((b) => Math.round(b.part * 10) / 10) }], unit: "%", digits: 1 },
      links: src(f.sources.branches),
    });
    const grow = f.branches.filter((b) => b.croissance !== null).sort((a, b) => b.croissance! - a.croissance!);
    if (grow.length > 0) {
      slides.push({
        id: "croissance-branches", kicker: t.branchesK, title: fill(t.growthTitle, { y: f.anneeBranches }),
        text: fill(t.growthText, { p: f.anneeBranches - 1 }),
        chart: { kind: "hbar", categories: grow.map((b) => branchName(b.key)), series: [{ name: t.growth, data: grow.map((b) => Math.round(b.croissance! * 10) / 10) }], unit: "%", digits: 1 },
        links: src(f.sources.branches),
      });
    }
  }

  slides.push({
    id: "concentration", kicker: t.marketK, title: t.concTitle, big: f.hhi === null ? na : num(f.hhi, 0), bigNote: t.concNote,
    text: fill(t.concText, { c: f.cr3 === null ? na : `${num(f.cr3)}${pctSign(locale)}`, n: f.nbSocietes ?? na }),
    chart: f.top.length ? { kind: "hbar", categories: f.top.map((c) => companyName(c.nom)), series: [{ name: t.share, data: f.top.map((c) => c.part) }], unit: "%", digits: 1 } : undefined,
    links: src(f.sources.primes),
  });

  if (f.sante) {
    slides.push({
      id: "sante", kicker: t.healthK, title: fill(t.healthTitle, { y: f.sante.annee }), big: num(f.sante.indice, 0), bigNote: t.healthNote,
      text: t.healthText, links: [{ label: getDict(locale).nav.dashboards, href: href("dashboards") }],
    });
  }

  slides.push({
    id: "sources", kicker: t.endK, title: t.endTitle, text: t.endText,
    links: [{ label: t.method, href: href("method") }, { label: t.data, href: href("api") }, { label: getDict(locale).nav.sources, href: href("sources") }],
  });
  return slides;
}
