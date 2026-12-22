import type { Metadata } from "next";
import Link from "next/link";
import { Brain, GitCompareArrows, Landmark, Scale } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { RegulationList } from "@/components/regulation-list";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCodeDict } from "@/lib/i18n-code";
import { getLfDict } from "@/lib/i18n-lf";
import { getPlusDict } from "@/lib/i18n-plus";
import { getVersionsDict } from "@/lib/i18n-versions";
import { PATHS } from "@/lib/nav";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const d = getDict(locale);
  return sectionMeta(locale, "regulation", d.regulation.title, d.regulation.shareDescription);
}

export default async function RegulationPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const data = getReglementation();
  return (
    <>
      <PageTitle locale={locale} title={d.regulation.title} intro={d.regulation.intro} />
      <p className="-mt-2 mb-5 text-sm">
        <Link href={`/${locale}/${PATHS.search}`} className="inline-flex items-center gap-1.5 text-accent hover:underline" data-testid="semantic-link">
          <Brain size={15} aria-hidden />{getPlusDict(locale).semantic.title}
        </Link>
      </p>
      <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          { to: "code-essentiel/", id: "code-link", Icon: Scale, title: getCodeDict(locale).link, sub: getCodeDict(locale).linkSub },
          { to: "lois-de-finances/", id: "lf-link", Icon: Landmark, title: getLfDict(locale).link, sub: getLfDict(locale).linkSub },
          { to: "comparer/", id: "versions-link", Icon: GitCompareArrows, title: getVersionsDict(locale).link, sub: getVersionsDict(locale).linkSub },
        ].map(({ to, id, Icon, title, sub }) => (
          <Link key={id} href={`/${locale}/${PATHS.regulation}${to}`} data-testid={id}
            className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel transition-colors hover:border-accent">
            <Icon size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <span>
              <span className="block font-medium">{title}</span>
              <span className="block text-sm text-ink-2">{sub}</span>
            </span>
          </Link>
        ))}
      </div>
      {!data.documents?.length ? (
        <Card><p className="text-ink-2">{d.regulation.noData}</p></Card>
      ) : (
        <RegulationList locale={locale} data={data} />
      )}
    </>
  );
}
