import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, GitCompareArrows, Pin } from "lucide-react";
import { Moved } from "@/components/moved";
import { PageTitle } from "@/components/page-title";
import { RegOutdated } from "@/components/reg-outdated";
import { sourceLabel } from "@/components/source-note";
import { TextReader } from "@/components/text-reader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import { colon, fmtDate, type Locale } from "@/lib/format";
import { CODE_SLUG } from "@/lib/code-provisions";
import { getCodeDict } from "@/lib/i18n-code";
import { getVersionsDict } from "@/lib/i18n-versions";
import { comparisonId, versionLabel } from "@/lib/versions";
import { getDict, t } from "@/lib/i18n";
import { PATHS } from "@/lib/nav";
import { disposition, trLabel } from "@/lib/data-labels";
import { blockAnchor, blockAnchors, docTitle, docTitleLang, refLine, textLangFor } from "@/lib/reglementation";
import { getLot3Dict } from "@/lib/i18n-lot3";
import { getSummaries, regSummary } from "@/lib/resumes";
import type { RegBlock } from "@/lib/types";
import type { MachineTranslation, RegDocument, RegVersion } from "@/lib/types";

let mtIndex: Record<string, MachineTranslation> | null = null;
/** Traductions automatiques publiées (public/traductions/index.json, produit par la collecte). */
function machineTranslations(doc: RegDocument): Partial<Record<"fr" | "ar", MachineTranslation>> {
  if (!mtIndex) {
    const f = join(process.cwd(), "public", "traductions", "index.json");
    mtIndex = existsSync(f) ? (JSON.parse(readFileSync(f, "utf-8")) as Record<string, MachineTranslation>) : {};
  }
  const out: Partial<Record<"fr" | "ar", MachineTranslation>> = {};
  for (const l of ["fr", "ar"] as const) {
    const src = doc.versions[l === "fr" ? "ar" : "fr"]?.fichier;
    const m = src ? mtIndex[src] : undefined;
    if (!doc.versions[l]?.fichier && m && m.langue === l) out[l] = m;
  }
  return out;
}

export function generateStaticParams() {
  const { documents, anciennes_adresses } = getReglementation();
  const slugs = [...(documents ?? []).map((doc) => doc.slug), ...Object.keys(anciennes_adresses ?? {})];
  // un export statique exige au moins un paramètre
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "aucun" }];
}

function findDoc(slug: string): RegDocument | undefined {
  return getReglementation().documents?.find((doc) => doc.slug === slug);
}
/** Page actuelle d'un texte dont l'adresse a changé (référence mieux lue, copies réunies). */
const movedTo = (slug: string): string | undefined => getReglementation().anciennes_adresses?.[slug];

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const to = movedTo(slug), doc = findDoc(to ?? slug);
  if (!doc) return {};
  if (to) return { title: docTitle(doc, locale), robots: { index: false, follow: true } };
  const title = docTitle(doc, locale);
  return sectionMeta(locale, "regulation", title, `${title}. ${getDict(locale).regulation.shareDescription}`, `${slug}/`);
}

function versionText(v: RegVersion, locale: Locale): string {
  const r = getDict(locale).regulation;
  const { annee, date, base } = v.version;
  if (base === "source" && (date || annee)) return t(r.versionSource, { date: fmtDate(date, locale) ?? String(annee) });
  if (base === "modificatifs" && annee) return t(r.versionModifs, { y: annee });
  if (annee) return t(r.versionText, { y: annee });
  return r.versionUnknown;
}

/** Blocs publiés d'une version (fichier textes/…json). */
function blocksOf(file: string | null | undefined): RegBlock[] {
  if (!file) return [];
  const path = join(process.cwd(), "public", file);
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as { blocs: RegBlock[] }).blocs : [];
}

/** Articles signalés : résumé, publication et lien vers l'article dans le lecteur (repère calculé comme le lecteur). */
function KeyProvisions({ doc, locale }: { doc: RegDocument; locale: Locale }) {
  const list = doc.dispositions ?? [];
  if (!list.length) return null;
  const r = getDict(locale).regulation;
  return (
    <section className="mb-6 rounded-2xl border border-accent/40 bg-[color-mix(in_oklab,var(--accent)_7%,var(--surface))] p-4" aria-labelledby="reg-key" data-testid="reg-key">
      <h2 id="reg-key" className="flex items-center gap-2 font-display text-base font-semibold">
        <Pin size={16} className="text-accent" aria-hidden />{r.keyTitle}
      </h2>
      {list.map((k) => {
        const v = doc.versions[k.langue], x = disposition(doc.slug, k, locale);
        const anchor = k.bloc !== null ? blockAnchors(blocksOf(v?.fichier))[k.bloc] : undefined;
        return (
          <div key={`${k.langue}-${k.num}`} className="mt-2 space-y-1.5 text-sm leading-relaxed" data-testid="reg-key-item" data-num={k.num}>
            <p lang={x.lang}>{x.resume}</p>
            <p className="text-ink-2"><span>{r.keyPub}{colon(locale)}{" "}</span><span lang={x.lang}>{x.publication}</span></p>
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              {anchor && (
                <a href={`?langue=${k.langue}#${anchor}`} className="font-medium text-accent hover:underline" data-testid="reg-key-link">
                  {t(r.keyRead, { n: x.etiquette })}
                </a>
              )}
              {v && (
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  <FileText size={14} aria-hidden />{r.pdf}
                </a>
              )}
            </p>
          </div>
        );
      })}
      <p className="mt-2 text-xs text-ink-2">{r.keyNote}</p>
    </section>
  );
}

/** Résumé automatique dans la langue de la page si possible, avec l'ancre de chaque passage dans le lecteur. */
function summaryOf(doc: RegDocument, locale: Locale) {
  const first = textLangFor(locale);
  for (const l of [first, first === "fr" ? "ar" : "fr"] as const) {
    const s = regSummary(doc.slug, l);
    const file = doc.versions[l]?.fichier;
    if (!s?.resume?.length || !file) continue;
    const path = join(process.cwd(), "public", file);
    const blocs = existsSync(path) ? ((JSON.parse(readFileSync(path, "utf-8")) as { blocs: RegBlock[] }).blocs) : [];
    return { lang: l, lines: s.resume.map((r) => ({ x: r.x, anchor: blocs[r.unite] ? blockAnchor(blocs[r.unite]!, r.unite) : null })) };
  }
  return null;
}

export default async function RegulationDocPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const to = movedTo(slug);
  if (to) return <Moved locale={locale} to={`${PATHS.regulation}${to}/`} depth={2} />;
  const doc = findDoc(slug);
  if (!doc) notFound();
  const d = getDict(locale);
  const r = d.regulation;
  const data = getReglementation();
  const th = data.themes[doc.theme], theme = th ? trLabel(th, locale) : doc.theme;
  const langs = (["fr", "ar"] as const).filter((l) => doc.versions[l]);
  const readable = langs.some((l) => doc.versions[l]?.fichier);
  const modifs = langs.flatMap((l) => doc.versions[l]?.modificatifs ?? []);
  const seen = new Set<string>();
  const amendments = modifs.filter((m) => { const k = `${m.type}:${m.annee}:${m.numero}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.annee - a.annee || b.numero - a.numero);

  return (
    <>
      <Link href={`/${locale}/${PATHS.regulation}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-accent">
        <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden />{r.back}
      </Link>
      <PageTitle locale={locale} title={docTitle(doc, locale)} titleLang={docTitleLang(doc, locale)} intro={`${refLine(doc, locale)} · ${theme}`} />

      <div className="mb-6 grid gap-4 md:grid-cols-2" data-testid="reg-meta">
        {langs.map((l) => {
          const v = doc.versions[l]!;
          return (
            <Card key={l} className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{r[l]}</Badge>
                <Badge variant={v.fichier ? "neutral" : "outline"}>{v.fichier ? r.textAvailable : r.pdfOnly}</Badge>
                {v.ocr && <Badge variant="outline" data-testid="reg-ocr">{r.ocrBadge}</Badge>}
                {v.pages ? <span className="text-ink-2">{t(r.pages, { n: v.pages })}</span> : null}
              </div>
              <p><span className="text-ink-2">{r.version}{colon(locale)}{" "}</span>{versionText(v, locale)}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  <FileText size={14} aria-hidden />{v.url.toLowerCase().includes(".pdf") || v.url.includes("drive.") ? r.pdf : r.page}
                </a>
                <a href={v.page} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  <ExternalLink size={14} aria-hidden />{r.sourceOf}{colon(locale)} {sourceLabel(v.source_id, locale)}
                </a>
              </p>
              {v.ocr && <p className="text-ink-2">{r.ocrNote}</p>}
              {v.relu_le && <p className="text-ink-2" data-testid="reg-relu">{t(v.relu_integral ? r.reluIntegral : r.reluNote, { date: fmtDate(v.relu_le, locale) ?? "" })}</p>}
              {!v.fichier && v.motif && <p className="text-ink-2">{r.notText[v.motif] ?? r.notText.erreur}</p>}
              <p className="text-xs text-ink-2">{t(r.collectedOn, { date: fmtDate(v.date_collecte, locale) ?? "" })}</p>
            </Card>
          );
        })}
      </div>

      <RegOutdated doc={doc} locale={locale} blocksOf={blocksOf} />
      <KeyProvisions doc={doc} locale={locale} />
      {doc.slug === CODE_SLUG && (
        <p className="mb-6 text-sm">
          <Link href={`/${locale}/${PATHS.regulation}code-essentiel/`} data-testid="code-link" className="inline-flex items-center gap-1.5 text-accent underline underline-offset-2">
            <Pin size={15} aria-hidden />{getCodeDict(locale).link}
          </Link>
        </p>
      )}
      {doc.comparaisons?.map((c) => (
        <p key={c.fichier} className="mb-6 text-sm">
          <Link href={`/${locale}/${PATHS.regulation}comparer/?texte=${comparisonId(c)}`} data-testid="versions-link" className="inline-flex items-center gap-1.5 text-accent underline underline-offset-2">
            <GitCompareArrows size={15} aria-hidden />{t(getVersionsDict(locale).docLink, { lang: r[c.langue], a: versionLabel(c.ancienne, locale), b: versionLabel(c.recente, locale) })}
          </Link>
        </p>
      ))}
      {(() => {
        const sm = summaryOf(doc, locale);
        if (!sm) return null;
        const ts = getLot3Dict(locale).sum;
        return (
          <section className="mb-6 rounded-2xl border border-line bg-surface p-4" aria-labelledby="reg-summary" data-testid="reg-summary">
            <h2 id="reg-summary" className="font-display text-base font-semibold">{ts.regTitle}</h2>
            <p className="mt-0.5 text-xs text-ink-2">{t(ts.regHint, { model: getSummaries()?.modeles.resume ?? "" })}</p>
            <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-relaxed" dir={sm.lang === "ar" ? "rtl" : "ltr"} lang={sm.lang}>
              {sm.lines.map((l, i) => (
                <li key={i}>{l.x}{l.anchor && <> <a href={`?langue=${sm.lang}#${l.anchor}`} className="whitespace-nowrap text-xs text-accent hover:underline">({ts.goTo})</a></>}</li>
              ))}
            </ul>
          </section>
        );
      })()}
      {readable && <TextReader locale={locale} doc={doc} machine={machineTranslations(doc)} />}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card className="text-sm">
          <h2 className="mb-2 font-semibold">{r.amendments}</h2>
          {amendments.length ? (
            <ul className="list-disc space-y-0.5 ps-5" data-testid="reg-amendments">
              {amendments.map((m) => (
                <li key={`${m.type}:${m.annee}:${m.numero}`}>{t(r.amendment, { type: r.types[m.type] ?? r.types.autre!, num: m.numero, y: m.annee })}</li>
              ))}
            </ul>
          ) : <p className="text-ink-2">{r.amendmentsNone}</p>}
        </Card>
        {doc.doublons.length > 0 && (
          <Card className="text-sm">
            <h2 className="mb-2 font-semibold">{r.duplicates}</h2>
            <ul className="space-y-1" data-testid="reg-duplicates">
              {doc.doublons.map((x) => (
                <li key={x.url}>
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    {t(r.duplicate, { source: sourceLabel(x.source_id, locale), lang: r[x.langue as "fr" | "ar"] ?? x.langue, y: x.version_annee ? `, ${x.version_annee}` : "" })}
                  </a>
                  <span className="text-ink-2"> — {r.reasons[x.raison] ?? x.raison}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      <p className="mt-6 text-xs text-ink-2">{r.noteVersion}</p>
    </>
  );
}
