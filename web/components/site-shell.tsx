import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource-variable/unbounded/wght.css";
import "@/app/globals.css";
import { Analytics } from "@/components/analytics";
import { Mots } from "@/components/mots";
import { SiteFooter } from "@/components/site-footer";
import { SpaceTabs } from "@/components/space-tabs";
import { SiteHeader } from "@/components/site-header";
import { Copilot } from "@/components/copilot";
import { UpdatePrompt } from "@/components/update-prompt";
import { getBenchmark, getCompanies, getMarket, getMeta } from "@/lib/data";
import { SITE_URL, shareMeta } from "@/lib/seo";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

// chemin du site sur GitHub Pages (« /observatoire-assurance-tunisie »), vide en local
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const siteViewport = {
  viewportFit: "cover",
  // le site a ses propres versions claire et sombre : le navigateur n'a pas à en fabriquer une
  colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f3f6fa" }, { media: "(prefers-color-scheme: dark)", color: "#070f22" }],
} satisfies Viewport;

/** Titre, icônes et partage communs à toutes les pages d'une langue. */
export function siteMetadata(locale: SiteLocale): Metadata {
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

// Contraste élevé par défaut (attribut écrit dans la page) : retiré si le visiteur l'a désactivé.
// Par défaut l'apparence suit le système ; un choix « Clair » ou « Sombre » mémorisé est appliqué avant l'affichage.
const themeScript = `try{var r=document.documentElement,t=localStorage.getItem("theme");if(t==="dark"||t==="light")r.dataset.theme=t;if(t==="cosmos"){r.dataset.theme="dark";r.dataset.cosmos="1"}var c=localStorage.getItem("contrast");if(c==="off"||(t==="cosmos"&&c!=="high"))delete r.dataset.contrast;if(localStorage.getItem("simple")==="1")r.dataset.simple="1"}catch(e){}`;

/** Gabarit commun aux trois langues : en-tête, contenu, pied de page. */
export function SiteShell({ children, locale }: { children: ReactNode; locale: SiteLocale }) {
  const d = getDict(locale);
  const meta = getMeta();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  // périmètre du copilote : compagnies et exercices réellement comparables
  const bm = getBenchmark();
  const branchIds = [...new Set((getMarket().secteur?.branches?.annees ?? []).flatMap((y) => y.societes.map((s) => s.company_id)))].filter((x): x is number => x !== null);
  const bench = bm.entites.filter((e) => e.type === "societe").map((e) => e.membres[0]!);
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} data-contrast="high" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-page text-ink">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3 focus:shadow-panel">{d.skip}</a>
        <SiteHeader locale={locale} companies={companies}
          d={{ nav: d.nav, site: d.site, siteShort: d.siteShort, siteCountry: d.siteCountry, menu: d.menu, ui: d.ui, tabBar: d.tabBar, theme: d.theme, navGroups: d.navGroups, navDesc: d.navDesc }} />
        <main id="contenu" className="mx-auto max-w-7xl px-4 pb-10 pt-6"><SpaceTabs locale={locale} nav={d.nav} />{children}</main>
        <Mots locale={locale} />
        <SiteFooter locale={locale} meta={meta} />
        <Copilot locale={locale} bench={bench} benchYears={bm.annees} branchIds={branchIds} />
        <UpdatePrompt locale={locale} d={d.ui.update} />
        <Analytics />
      </body>
    </html>
  );
}
