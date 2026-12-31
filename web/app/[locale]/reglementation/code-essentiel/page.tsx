import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, Clock, FileText, Info } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CODE_SLUG, delayRows, LF2025, provisionBlock, PROVISIONS, THEMES, type Delay, type Provision } from "@/lib/code-provisions";
import { getReglementation } from "@/lib/data";
import { colon, type Locale, type TextLang } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getCodeDict } from "@/lib/i18n-code";
import { getLfDict } from "@/lib/i18n-lf";
import { PATHS } from "@/lib/nav";
import { CalculDelais } from "@/components/delais";
import { SITUATIONS } from "@/lib/delais";
import { PROVISIONS_EN } from "@/lib/code-provisions-en";
import { disposition, quoted } from "@/lib/data-labels";
import { blockAnchors, docTitle, docTitleLang, textLangFor } from "@/lib/reglementation";
import { sectionMeta } from "@/lib/seo";
import type { RegBlock, RegDocument } from "@/lib/types";

const SUB = "code-essentiel/";

/** Fiches dans la langue de la page (l'anglais est rédigé à part, par numéro d'article). */
function texts(locale: Locale) {
  if (locale !== "en") return { titre: (p: Provision) => p.titre[locale], texte: (p: Provision) => p.texte[locale], delay: (_: string, x: Delay): [string, string] => [x.quoi[locale], x.delai[locale]] };
  return {
    titre: (p: Provision) => PROVISIONS_EN[p.num]!.titre, texte: (p: Provision) => PROVISIONS_EN[p.num]!.texte,
    delay: (num: string, x: Delay): [string, string] => PROVISIONS_EN[num]!.delais![PROVISIONS.find((p) => p.num === num)!.delais!.indexOf(x)]!,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = getCodeDict(locale);
  return sectionMeta(locale, "regulation", c.title, c.shareDescription, SUB);
}

function blocksOf(doc: RegDocument | undefined, l: TextLang): RegBlock[] {
  const file = doc?.versions[l]?.fichier;
  const path = file ? join(process.cwd(), "public", file) : null;
  return path && existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as { blocs: RegBlock[] }).blocs : [];
}

export default async function CodeEssentielPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const c = getCodeDict(locale);
  const tr = texts(locale);
  const d = getDict(locale);
  const docs = getReglementation().documents;
  const code = docs.find((x) => x.slug === CODE_SLUG);
  // les extraits cités restent dans la langue du texte officiel ; en anglais, la version française est citée
  const tl = textLangFor(locale);
  const version = code?.versions[tl];
  const blocks = blocksOf(code, tl);
  const anchors = blockAnchors(blocks);
  const reader = `/${locale}/${PATHS.regulation}${CODE_SLUG}/?langue=${tl}`;
  /** Lien vers l'article dans le lecteur du site ; aucun si l'extrait ne s'y trouve plus. */
  const href = (num: string) => {
    const p = PROVISIONS.find((x) => x.num === num);
    const i = p ? provisionBlock(blocks, num, p.extrait[tl]) : null;
    return i === null ? null : `${reader}#${anchors[i]}`;
  };
  const lfDoc = docs.find((x) => x.slug === LF2025.slug);
  const lfBlocks = blocksOf(lfDoc, "ar");
  const lfBlock = provisionBlock(lfBlocks, LF2025.num, LF2025.extrait);
  const lfHref = lfBlock === null ? null : `/${locale}/${PATHS.regulation}${LF2025.slug}/?langue=ar#${blockAnchors(lfBlocks)[lfBlock]}`;
  // articles d'autres textes déjà signalés dans la rubrique (attestation d'assurance, taxe de circulation…)
  const related = docs.filter((x) => x.slug !== CODE_SLUG).flatMap((doc) => (doc.dispositions ?? []).map((k) => ({ doc, k })));
  const year = (l: TextLang) => String(code?.versions[l]?.version.annee ?? c.unavailable);
  const link = "inline-flex items-center gap-1 text-accent underline underline-offset-2";

  return (
    <div className="space-y-8" data-testid="code-page">
      <div>
        <Link href={`/${locale}/${PATHS.regulation}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-accent">
          <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden />{d.regulation.back}
        </Link>
        <PageTitle locale={locale} title={c.title} intro={c.intro} />
        <div className="flex gap-3 rounded-2xl border border-line bg-surface p-4 text-sm leading-relaxed" data-testid="code-notice">
          <Info size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <div className="max-w-[85ch] space-y-1">
            <p>{c.notice}</p>
            <p className="text-ink-2">{t(c.versions, { fr: year("fr"), ar: year("ar") })}</p>
            <p><Link href={`/${locale}/${PATHS.regulation}lois-de-finances/#code`} className={link} data-testid="code-laws">{getLfDict(locale).codeLink}</Link></p>
          </div>
        </div>
      </div>

      <nav aria-label={c.toc} className="no-print">
        <ul className="flex flex-wrap gap-2">
          {THEMES.map((th) => (
            <li key={th}>
              <a href={`#${th}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm hover:border-accent">{c.themes[th]}</a>
            </li>
          ))}
        </ul>
      </nav>

      <CalculDelais locale={locale} articles={Object.fromEntries([...new Set(SITUATIONS.flatMap((s) => s.echeances.map((e) => e.num)))].map((n) => { const to = href(n); return [n, to && `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${to}`]; }))} />

      <Card data-testid="code-delays">
        <CardHeader><div><CardTitle>{c.delays}</CardTitle><CardDescription>{c.delaysSub}</CardDescription></div></CardHeader>
        <DataTable columns={[{ label: c.colWhat }, { label: c.colDelay }, { label: c.colArticle }]}
          rows={delayRows().map(({ num, delay }) => {
            const to = href(num);
            const [quoi, delai] = tr.delay(num, delay);
            return [
              { raw: quoi, text: quoi },
              { raw: delai, text: delai },
              { raw: num, text: t(c.article, { n: num }), ...(to ? { href: to, internal: true } : {}) },
            ];
          })}
          filename="delais-code-assurances" caption={c.delays} exportLabel={d.exportLabel} />
        <SourceNote locale={locale} sourceId={version?.source_id ?? "cga_reglementation"} url={version?.url} collected={version?.date_collecte} />
      </Card>

      {THEMES.map((th) => (
        <section key={th} id={th} className="scroll-mt-24" aria-labelledby={`${th}-title`} data-testid={`code-${th}`}>
          <h2 id={`${th}-title`} className="mb-4 font-display text-xl font-semibold tracking-tight">{c.themes[th]}</h2>
          <ul className="grid gap-4 lg:grid-cols-2">
            {PROVISIONS.filter((p) => p.theme === th).map((p) => {
              const to = href(p.num);
              return (
                <li key={p.num} className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid={`code-art-${p.num}`}>
                  <p className="text-sm text-ink-2">{t(c.article, { n: p.num })}</p>
                  <h3 className="mt-0.5 font-semibold leading-snug">{tr.titre(p)}</h3>
                  {p.delais && (
                    <p className="mt-2 flex flex-wrap items-center gap-2">
                      <Clock size={15} className="text-ink-2" aria-hidden />
                      {p.delais.map((x) => <Badge key={x.quoi.fr}>{tr.delay(p.num, x)[1]}</Badge>)}
                    </p>
                  )}
                  <p className="mt-2 text-sm leading-relaxed">{tr.texte(p)}</p>
                  {to && <blockquote className="mt-3 border-s-2 border-line ps-3 text-sm leading-relaxed text-ink-2" lang={tl}>{quoted(p.extrait[tl], locale)}</blockquote>}
                  {p.lf2025 && (
                    <div className="mt-3 space-y-1 rounded-xl border border-line p-3 text-sm leading-relaxed" data-testid="code-lf2025">
                      <p>{c.lf2025}</p>
                      {lfHref && <Link href={lfHref} className={link}>{c.lf2025Link}</Link>}
                    </div>
                  )}
                  <p className="mt-auto pt-3 text-sm">
                    {to ? <Link href={to} className={link} data-testid="code-read"><BookOpen size={14} aria-hidden />{t(c.read, { n: p.num })}</Link> : c.unavailable}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {related.length > 0 && (
        <Card data-testid="code-related">
          <CardHeader><CardTitle>{c.related}</CardTitle></CardHeader>
          <ul className="space-y-4 text-sm leading-relaxed">
            {related.map(({ doc, k }) => {
              const x = disposition(doc.slug, k, locale);
              return <li key={`${doc.slug}-${k.num}`}>
                <p className="font-medium" lang={docTitleLang(doc, locale)}>{docTitle(doc, locale)}</p>
                <p lang={x.lang}>{x.resume}</p>
                <Link href={`/${locale}/${PATHS.regulation}${doc.slug}/`} className={link}>{c.relatedOpen}</Link>
              </li>;
            })}
          </ul>
        </Card>
      )}

      <p className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href={reader} className={link}><BookOpen size={14} aria-hidden />{c.full}</Link>
        {version && <a href={version.url} target="_blank" rel="noopener" className={link}><FileText size={14} aria-hidden />{c.pdf}</a>}
      </p>
    </div>
  );
}
