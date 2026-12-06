import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import "../globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getMeta } from "@/lib/data";
import { LOCALES } from "@/lib/format";
import { getDict, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDict(locale);
  return {
    title: { default: d.site, template: `%s · ${d.site}` },
    description: d.tagline,
    robots: { index: true, follow: true },
  };
}

// Applique le thème mémorisé avant l'affichage (évite un flash de couleurs).
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDict(locale);
  const meta = getMeta();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-page text-ink">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2">{d.skip}</a>
        <SiteHeader locale={locale} d={{ nav: d.nav, site: d.site, siteShort: d.siteShort, menu: d.menu, language: d.language, languageLabel: d.languageLabel, theme: d.theme }} />
        <main id="contenu" className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <SiteFooter locale={locale} meta={meta} />
      </body>
    </html>
  );
}
