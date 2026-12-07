import type { Metadata } from "next";
import Link from "next/link";
import { CircleX } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getCompanies, getSources } from "@/lib/data";
import { fmtDate, fmtDateTime, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).stock.title };
}

export default async function StockPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const bvmt = getSources().find((s) => s.id === "bvmt");
  const reachable = bvmt?.couleur === "vert";
  const listed = getCompanies().filter((c) => c.cotee).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const listedAt = listed.find((c) => c.cotee_verifiee_le);
  return (
    <>
      <PageTitle title={d.stock.title} />
      <Card data-testid="stock-na">
        <div className="flex items-start gap-3">
          <CircleX className="mt-0.5 shrink-0 text-critical-ink" size={22} aria-hidden />
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">{reachable ? d.stock.title : d.stock.naTitle}</h2>
            <p className="text-ink-2">{d.stock.naText}</p>
            <p className="text-sm">{t(d.stock.probe, {
              date: fmtDateTime(bvmt?.derniere_verification, locale) ?? d.na,
              msg: bvmt?.message ?? d.na,
            })}</p>
          </div>
        </div>
        <SourceNote locale={locale} sourceId="bvmt" url={bvmt?.url} />
      </Card>
      <Card className="mt-6" data-testid="stock-listed">
        <h2 className="text-lg font-semibold">{d.stock.listTitle}</h2>
        {listed.length ? (
          <>
            <ul className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {listed.map((c) => (
                <li key={c.id}>
                  <Link href={`/${locale}/compagnies/${c.id}/`} className="font-medium text-accent hover:underline">{c.nom}</Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-ink-2">{t(d.stock.listNote, { date: fmtDate(listedAt?.cotee_verifiee_le, locale) ?? d.na })}</p>
          </>
        ) : (
          <p className="mt-2 text-ink-2">{d.na}</p>
        )}
        <SourceNote locale={locale} sourceId="cmf_ape" url={listedAt?.cotee_url ?? undefined} />
      </Card>
    </>
  );
}
