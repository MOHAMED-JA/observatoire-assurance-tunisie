import type { Metadata } from "next";
import { AssistantChat } from "@/components/assistant-chat";
import { PageTitle } from "@/components/page-title";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getPlusDict((await params).locale).assistant.title };
}

export default async function AssistantPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).assistant;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <AssistantChat locale={locale} />
    </>
  );
}
