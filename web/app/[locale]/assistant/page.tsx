import type { Metadata } from "next";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { CopilotSection } from "@/components/copilot-section";
import { sectionMeta } from "@/lib/seo";
import { AssistantChat } from "@/components/assistant-chat";
import { PageTitle } from "@/components/page-title";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "assistant", getPlusDict(locale).assistant.title);
}

export default async function AssistantPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).assistant;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <AssistantChat locale={locale} />
      <CopilotSection locale={locale} title={getSpacesDict(locale).tabs.exemplesVoix!} />
    </>
  );
}
