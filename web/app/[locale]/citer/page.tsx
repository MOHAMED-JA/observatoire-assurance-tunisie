import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import { LINKEDIN } from "@/components/author-credit";
import { CopyBlock } from "@/components/copy-block";
import { PageTitle } from "@/components/page-title";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DOI, LICENCE, citeBibtex, citeRis, citeText } from "@/lib/citation";
import { getCompanies, getMarket, getMeta } from "@/lib/data";
import { fmtNumber, pctSign, type SiteLocale } from "@/lib/format";
import { getCiterDict } from "@/lib/i18n-citer";
import { coverage } from "@/lib/jsonld";
import { PATHS, localeHref } from "@/lib/nav";
import { SITE_URL, sectionMeta } from "@/lib/seo";

const ISSUES = "https://github.com/MOHAMED-JA/observatoire-assurance-tunisie/issues";
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getCiterDict(locale);
  return sectionMeta(locale, "cite", t.title, t.intro);
}

export default async function CitePage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getCiterDict(locale);
  const meta = getMeta();
  const version = (meta.derniere_collecte_reussie ?? meta.genere_le).slice(0, 10);
  const url = `${SITE_URL}/${locale}/`;
  const doc = { title: t.cite.titleDoc, url, version };
  // chaque langue a sa citation et sa présentation ; celle de la page vient en premier
  const frDoc = getCiterDict("fr").cite, enDoc = getCiterDict("en").cite;
  const textFr = citeText({ title: frDoc.titleDoc, url: `${SITE_URL}/fr/`, version }, frDoc.version, frDoc.licence);
  const textEn = citeText({ title: enDoc.titleDoc, url: `${SITE_URL}/en/`, version }, enDoc.version, enDoc.licence);
  const textAr = `الجوادي، محمد عزيز (${version.slice(0, 4)}). مرصد التأمين في تونس: معطيات قطاع التأمين. نسخة ${version}. ${SITE_URL}/ar/ — DOI ${DOI.id} — رخصة ${LICENCE.name}.`;

  const sec = getMarket().secteur;
  const last = <T,>(a: T[] | undefined) => (a && a.length ? a[a.length - 1]! : null);
  const primes = last(sec?.primes_totales_md);
  const pen = last(sec?.penetration);
  const pch = last(sec?.primes_par_habitant);
  const cov = coverage(getMarket());
  const src = (p: { url: string; page?: number | null; rapport_annee?: number | null } | null) => p && (
    <a href={p.url} target="_blank" rel="noopener" className="text-accent hover:underline">
      {fill(t.press.sourceFtusa, { rapport: p.rapport_annee ?? "", page: p.page ?? "" })}
    </a>
  );
  const figures: { label: string; value: string | null; source: React.ReactNode; testId: string }[] = [
    { label: `${t.press.premiums}${primes ? ` (${primes.annee})` : ""}`, value: primes && `${fmtNumber(primes.valeur, locale, 1)} ${t.press.premiumsUnit}`, source: src(primes), testId: "press-premiums" },
    { label: `${t.press.penetration}${pen ? ` (${pen.annee})` : ""}`, value: pen && `${fmtNumber(pen.valeur, locale, 2)}${pctSign(locale)}`, source: src(pen), testId: "press-penetration" },
    { label: `${t.press.perCapita}${pch ? ` (${pch.annee})` : ""}`, value: pch && `${fmtNumber(pch.valeur, locale, 0)} ${t.press.perCapitaUnit}`, source: src(pch), testId: "press-percapita" },
    { label: t.press.companies, value: String(getCompanies().length), source: t.press.sourceObs, testId: "press-companies" },
    { label: t.press.coverage, value: cov && cov.replace("/", "–"), source: null, testId: "press-coverage" },
  ];
  const sentence = primes && fill(t.figure.sentence, {
    annee: primes.annee, valeur: fmtNumber(primes.valeur, locale, 1) ?? "", rapport: primes.rapport_annee ?? primes.annee,
    page: primes.page ?? "", version,
  });
  const c = { copy: t.copy, copied: t.copied };
  const langs = [locale, ...(["fr", "ar", "en"] as const).filter((l) => l !== locale)];
  const press = { fr: [t.press.shortFr, t.press.longFr], ar: [t.press.shortAr, t.press.longAr], en: [t.press.shortEn, t.press.longEn] } as const;
  const h = "font-display text-sm font-semibold text-ink";

  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <div className="space-y-6">
        <Card data-testid="cite-licence">
          <CardHeader><CardTitle>{t.licence.title}</CardTitle></CardHeader>
          <p className="text-sm">{t.licence.can}</p>
          <p className="mt-1 text-sm">{t.licence.must}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <h3 className={h}>{t.licence.covered}</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">{t.licence.coveredItems.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h3 className={h}>{t.licence.notCovered}</h3>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-ink-2">{t.licence.notCoveredItems.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
          <a href={LICENCE.url} target="_blank" rel="noopener license" data-testid="licence-link"
            className="mt-4 inline-flex items-center gap-1 text-sm text-accent hover:underline">
            {t.licence.official}<ExternalLink size={12} aria-hidden />
          </a>
        </Card>

        <Card data-testid="cite-formats">
          <CardHeader><CardTitle>{t.cite.title}</CardTitle></CardHeader>
          <p className="mb-2 text-sm text-ink-2">{t.cite.hint}</p>
          <p className="mb-4 text-sm" data-testid="cite-doi">
            {t.cite.doi}{" "}
            <a href={DOI.url} target="_blank" rel="noopener" dir="ltr" className="font-medium text-accent underline underline-offset-2">{DOI.id}</a>
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {langs.map((l) => (
              <CopyBlock key={l} lang={l} label={{ fr: t.cite.text, ar: t.cite.textAr, en: t.cite.textEn }[l]} text={{ fr: textFr, ar: textAr, en: textEn }[l]}
                {...c} testId={l === "fr" ? "cite-text" : `cite-text-${l}`} />
            ))}
            <CopyBlock label={t.cite.bibtex} text={citeBibtex(doc)} mono ltr {...c} testId="cite-bibtex" />
            <CopyBlock label={t.cite.ris} text={citeRis(doc)} mono ltr {...c} testId="cite-ris" />
          </div>
        </Card>

        <Card data-testid="cite-figure">
          <CardHeader><CardTitle>{t.figure.title}</CardTitle></CardHeader>
          <p className="text-sm">
            {t.figure.rule}{" "}
            <Link href={localeHref(locale, PATHS.method)} className="text-accent underline underline-offset-2">{t.figure.method}</Link>
          </p>
          {sentence && <div className="mt-4"><CopyBlock label={t.figure.example} text={sentence} {...c} testId="cite-sentence" /></div>}
        </Card>

        <Card data-testid="press-kit">
          <CardHeader><CardTitle>{t.press.title}</CardTitle></CardHeader>
          <p className="mb-4 text-sm text-ink-2">{t.press.intro}</p>
          <div className="grid gap-4 lg:grid-cols-3">
            {langs.map((l) => (
              <div key={l} className="min-w-0 space-y-4">
                <CopyBlock lang={l} label={`${t.press.short} (${l.toUpperCase()})`} text={press[l][0]} {...c} testId={`press-short-${l}`} />
                <CopyBlock lang={l} label={`${t.press.long} (${l.toUpperCase()})`} text={press[l][1]} {...c} />
              </div>
            ))}
          </div>

          <h3 className={`${h} mt-6`}>{t.press.figures}</h3>
          <dl className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {figures.map((f) => (
              <div key={f.testId} className="rounded-xl border border-line p-3" data-testid={f.testId}>
                <dt className="text-xs text-ink-2">{f.label}</dt>
                <dd className="tabular mt-1 font-display text-xl font-semibold text-ink">{f.value ?? t.press.na}</dd>
                {f.source && <dd className="mt-1 text-xs">{f.source}</dd>}
              </div>
            ))}
          </dl>

          <h3 className={`${h} mt-6`}>{t.press.visuals}</h3>
          <ul className="mt-2 flex flex-wrap gap-2" data-testid="press-visuals">
            {[["favicon.svg", t.press.logoSvg], ["icon-512.png", t.press.logoPng], ["og-v2.png", t.press.og]].map(([f, label]) => (
              <li key={f}>
                <a href={`${SITE_URL}/${f}`} download className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 py-1.5 text-sm hover:border-accent">
                  <Download size={14} aria-hidden className="shrink-0" />{label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-2">{t.press.visualsNote}</p>

          <h3 className={`${h} mt-6`}>{t.press.contact}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            <li><a href={LINKEDIN} target="_blank" rel="noopener author" className="inline-flex items-center gap-1 text-accent hover:underline">{t.press.author}<ExternalLink size={12} aria-hidden /></a></li>
            <li><a href={ISSUES} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline">{t.press.issues}<ExternalLink size={12} aria-hidden /></a></li>
          </ul>
          <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm">{t.press.caution}</p>
        </Card>
      </div>
    </>
  );
}
