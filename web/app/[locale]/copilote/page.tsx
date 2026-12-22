import type { Metadata } from "next";
import { CopilotLauncher } from "@/components/copilot";
import { PageTitle } from "@/components/page-title";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { SiteLocale } from "@/lib/format";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getCopilotDict(locale);
  return sectionMeta(locale, "copilot", t.title, t.intro);
}

export default async function CopilotPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getCopilotDict(locale);
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <div className="flex flex-wrap items-center gap-4">
        <CopilotLauncher label={t.start} />
        <p className="text-sm text-ink-2">{t.where}</p>
      </div>
      <h2 className="mb-4 mt-8 font-display text-lg font-medium">{t.examplesTitle}</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {t.groups.map((g) => (
          <Card key={g.t}>
            <CardHeader><CardTitle>{g.t}</CardTitle></CardHeader>
            <ul className="space-y-2">{g.e.map((e) => <li key={e}><CopilotLauncher label={e} text={e} /></li>)}</ul>
          </Card>
        ))}
      </div>
      <p className="mt-6 max-w-3xl text-sm text-ink-2">{t.limits}</p>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">{t.privacy}</p>
    </>
  );
}
