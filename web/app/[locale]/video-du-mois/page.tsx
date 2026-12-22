import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Clapperboard, Download, FileText } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VideoChapters } from "@/components/video-chapters";
import { fmtDate, fmtNumber, type Locale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getVideoDict } from "@/lib/i18n-video";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const DIR = join(process.cwd(), "public", "videos");

interface VideoMeta { mois: string; libelle: string; titre: string; genere_le: string; duree_s: number; fichier: string; voix: string[]; chapitres?: { debut_s: number; titre: string }[]; sources: { libelle: string; url: string }[] }

/** Vidéos fabriquées par le workflow « Vidéo du mois » (fiche JSON enregistrée avec le site), de la plus récente à la plus ancienne. */
function videos(): VideoMeta[] {
  if (!existsSync(DIR)) return [];
  return readdirSync(DIR).filter((f) => /^video-\d{4}-\d{2}\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")) as VideoMeta).sort((a, b) => b.mois.localeCompare(a.mois));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "video", getVideoDict(locale).title);
}

export default async function VideoPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getVideoDict(locale);
  const list = videos();
  const v = list[0];
  const src = (f: string) => `${BASE}/videos/${f}`;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      {!v ? <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="video-none">{t.none}</p> : (
        <div className="space-y-6">
          <Card className="overflow-hidden p-0" data-testid="video-latest">
            {/* preload="none" : le fichier (≈ 40 Mo) n'est chargé qu'à la lecture */}
            <video id="video-du-mois" controls preload="none" poster={src(`video-${v.mois}.jpg`)} className="block aspect-video w-full bg-night" data-testid="video-player" lang="fr">
              <source src={src(v.fichier)} type="video/mp4" />
              <track kind="subtitles" srcLang="fr" label="Français" src={src(`video-${v.mois}.vtt`)} default />
            </video>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 p-4 text-sm">
              <h2 className="me-auto font-display text-lg font-semibold" lang="fr">{v.titre}</h2>
              <span className="text-ink-2">{fill(t.duration, { m: fmtNumber(Math.floor(Math.round(v.duree_s) / 60), locale, 0) ?? "", s: fmtNumber(Math.round(v.duree_s) % 60, locale, 0) ?? "" })}</span>
              <span className="text-ink-2">{fill(t.generated, { d: fmtDate(v.genere_le, locale) ?? "" })}</span>
              <a href={src(v.fichier)} download className="inline-flex items-center gap-1.5 text-accent underline underline-offset-2" data-testid="video-download"><Download size={16} aria-hidden />{t.download}</a>
              <a href={src(`video-${v.mois}.vtt`)} className="text-accent underline underline-offset-2">{t.subtitles}</a>
            </div>
            {t.lang && <p className="px-4 pb-4 text-xs text-ink-2">{t.lang}</p>}
          </Card>
          {v.chapitres && v.chapitres.length > 1 && (
            <Card>
              <CardHeader><div><CardTitle>{t.chapters}</CardTitle><CardDescription>{t.chaptersHint}</CardDescription></div></CardHeader>
              <VideoChapters videoId="video-du-mois" chapters={v.chapitres} />
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t.script}</CardTitle></CardHeader>
              <div className="space-y-2 text-sm" lang="fr" dir="ltr" data-testid="video-script">{v.voix.map((p) => <p key={p}>{p}</p>)}</div>
            </Card>
            <Card>
              <CardHeader><CardTitle>{t.sources}</CardTitle></CardHeader>
              <ul className="space-y-1 text-sm" lang="fr" dir="ltr">
                {v.sources.map((s) => <li key={s.libelle}><a href={s.url} className="text-accent underline underline-offset-2">{s.libelle}</a></li>)}
              </ul>
            </Card>
          </div>
          {list.length > 1 && (
            <Card>
              <CardHeader><CardTitle>{t.archive}</CardTitle></CardHeader>
              <ul className="space-y-1 text-sm" data-testid="video-archive">
                {list.slice(1, 12).map((a) => (
                  <li key={a.mois}><a href={src(a.fichier)} download className="inline-flex items-center gap-1.5 text-accent underline underline-offset-2"><FileText size={14} aria-hidden /><span lang="fr">{a.titre}</span></a></li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
      <Card className="mt-6">
        <CardHeader><CardTitle className="inline-flex items-center gap-2"><Clapperboard size={18} aria-hidden />{t.how}</CardTitle></CardHeader>
        <p className="text-sm text-ink-2">{t.howText}</p>
      </Card>
    </>
  );
}
