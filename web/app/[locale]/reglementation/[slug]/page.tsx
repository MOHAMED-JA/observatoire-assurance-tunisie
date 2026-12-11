import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { sourceLabel } from "@/components/source-note";
import { TextReader } from "@/components/text-reader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import { fmtDate, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { PATHS } from "@/lib/nav";
import { docTitle, refLine } from "@/lib/reglementation";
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
  const docs = getReglementation().documents ?? [];
  // un export statique exige au moins un paramètre
  return docs.length ? docs.map((doc) => ({ slug: doc.slug })) : [{ slug: "aucun" }];
}

function findDoc(slug: string): RegDocument | undefined {
  return getReglementation().documents?.find((doc) => doc.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const doc = findDoc(slug);
  return { title: doc ? docTitle(doc, locale) : "" };
}

function versionText(v: RegVersion, locale: Locale): string {
  const r = getDict(locale).regulation;
  const { annee, date, base } = v.version;
  if (base === "source" && (date || annee)) return t(r.versionSource, { date: fmtDate(date, locale) ?? String(annee) });
  if (base === "modificatifs" && annee) return t(r.versionModifs, { y: annee });
  if (annee) return t(r.versionText, { y: annee });
  return r.versionUnknown;
}

export default async function RegulationDocPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const doc = findDoc(slug);
  if (!doc) notFound();
  const d = getDict(locale);
  const r = d.regulation;
  const data = getReglementation();
  const theme = data.themes[doc.theme]?.[locale] ?? doc.theme;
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
      <PageTitle locale={locale} title={docTitle(doc, locale)} intro={`${refLine(doc, locale)} · ${theme}`} />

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
              <p><span className="text-ink-2">{r.version} : </span>{versionText(v, locale)}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  <FileText size={14} aria-hidden />{v.url.toLowerCase().includes(".pdf") || v.url.includes("drive.") ? r.pdf : r.page}
                </a>
                <a href={v.page} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  <ExternalLink size={14} aria-hidden />{r.sourceOf} : {sourceLabel(v.source_id, locale)}
                </a>
              </p>
              {v.ocr && <p className="text-ink-2">{r.ocrNote}</p>}
              {!v.fichier && v.motif && <p className="text-ink-2">{r.notText[v.motif] ?? r.notText.erreur}</p>}
              <p className="text-xs text-ink-2">{t(r.collectedOn, { date: fmtDate(v.date_collecte, locale) ?? "" })}</p>
            </Card>
          );
        })}
      </div>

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
