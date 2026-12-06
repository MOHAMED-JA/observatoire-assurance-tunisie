import type { Metadata } from "next";
import { CircleX } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getSources } from "@/lib/data";
import { fmtDateTime, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).stock.title };
}

export default async function StockPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const bvmt = getSources().find((s) => s.id === "bvmt");
  const reachable = bvmt?.couleur === "vert";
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
            <p className="text-sm text-ink-2">{d.stock.listNote}</p>
          </div>
        </div>
        <SourceNote locale={locale} sourceId="bvmt" url={bvmt?.url} />
      </Card>
    </>
  );
}
