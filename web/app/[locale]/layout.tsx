import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource-variable/unbounded/wght.css";
import "../globals.css";
import { Analytics } from "@/components/analytics";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { UpdatePrompt } from "@/components/update-prompt";
import { getCompanies, getMeta } from "@/lib/data";
import { SITE_URL, shareMeta } from "@/lib/seo";
import { LOCALES } from "@/lib/format";
import { getDict, isLocale } from "@/lib/i18n";

export const dynamicParams = false;

// chemin du site sur GitHub Pages (« /observatoire-assurance-tunisie »), vide en local
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const viewport = {
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f3f6fa" }, { media: "(prefers-color-scheme: dark)", color: "#070f22" }],
} satisfies Viewport;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDict(locale);
  return {
    title: { default: d.site, template: `%s · ${d.site}` },
    description: d.tagline,
    robots: { index: true, follow: true },
    metadataBase: new URL(`${SITE_URL}/`),
    icons: {
      icon: [{ url: `${BASE}/favicon.svg`, type: "image/svg+xml" }, { url: `${BASE}/favicon-32.png`, sizes: "32x32", type: "image/png" },
        { url: `${BASE}/favicon-16.png`, sizes: "16x16", type: "image/png" }],
      shortcut: `${BASE}/favicon.ico`,
      apple: { url: `${BASE}/apple-touch-icon.png`, sizes: "180x180" },
    },
    manifest: `${BASE}/manifest.webmanifest`,
    ...shareMeta(locale, d.site, d.shareDescription, undefined, d.site),
  };
}

// Par défaut l'apparence suit le système ; un choix « Clair » ou « Sombre » mémorisé est appliqué avant l'affichage.
const themeScript = `try{var r=document.documentElement,t=localStorage.getItem("theme");if(t==="dark"||t==="light")r.dataset.theme=t;if(t==="cosmos"){r.dataset.theme="dark";r.dataset.cosmos="1"}if(localStorage.getItem("contrast")==="high")r.dataset.contrast="high";if(localStorage.getItem("simple")==="1")r.dataset.simple="1"}catch(e){}`;

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDict(locale);
  const meta = getMeta();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-page text-ink">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3 focus:shadow-panel">{d.skip}</a>
        <SiteHeader locale={locale} companies={companies}
          d={{ nav: d.nav, site: d.site, siteShort: d.siteShort, siteCountry: d.siteCountry, menu: d.menu, language: d.language, languageShort: d.languageShort, languageLabel: d.languageLabel, ui: d.ui, tabBar: d.tabBar, theme: d.theme, navGroups: d.navGroups, navDesc: d.navDesc }} />
        <main id="contenu" className="mx-auto max-w-7xl px-4 pb-10 pt-6">{children}</main>
        <SiteFooter locale={locale} meta={meta} />
        <UpdatePrompt locale={locale} d={d.ui.update} />
        <Analytics />
      </body>
    </html>
  );
}
