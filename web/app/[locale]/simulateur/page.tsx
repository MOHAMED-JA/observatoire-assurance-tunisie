import type { Metadata } from "next";
import { Moved } from "@/components/moved";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { PATHS } from "@/lib/nav";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(locale).nav.simulator, robots: { index: false, follow: true } };
}

export default async function MovedPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  return <Moved locale={locale} to={PATHS.simulator} />;
}
