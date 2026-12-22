// Référencement et aperçu des liens partagés (LinkedIn, Facebook, X, WhatsApp) : adresses canoniques, version
// dans l'autre langue (hreflang), balises Open Graph avec URL absolues et image propre à chaque rubrique.
import type { Metadata } from "next";
import type { SiteLocale } from "./format";
import { getDict } from "./i18n";
import { NAV, NAV_ABOUT, PATHS, hasEnglish, type NavKey } from "./nav";

/** Adresse publique du site (fournie par GitHub Pages au déploiement). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mohamed-ja.github.io/observatoire-assurance-tunisie")
  .replace(/\/+$/, "");

export const OG_IMAGE = { url: `${SITE_URL}/og-v2.png`, width: 2400, height: 1254, type: "image/png" } as const;

const OG_LOCALE: Record<SiteLocale, string> = { fr: "fr_TN", ar: "ar_TN", en: "en_GB" };

/** Rubriques ayant leur image d'aperçu (public/og/<rubrique>-<langue>.jpg, générées par scripts/og-images.mjs). */
export const OG_KEYS: readonly NavKey[] = [...NAV.filter((k) => k !== "home"), ...NAV_ABOUT];
export function ogImage(key: NavKey, locale: SiteLocale) {
  return { url: `${SITE_URL}/og/${key}-${locale}.jpg`, width: 1200, height: 630, type: "image/jpeg" } as const;
}

/** Adresses d'une page dans toutes ses langues (l'anglais seulement pour les pages traduites ; `path` relatif à la langue, ex. « analyse/ »). */
export function languageUrls(path: string) {
  return { fr: `${SITE_URL}/fr/${path}`, ar: `${SITE_URL}/ar/${path}`, ...(hasEnglish(path) ? { en: `${SITE_URL}/en/${path}` } : {}), "x-default": `${SITE_URL}/fr/${path}` };
}

/**
 * Balises de partage. Avec `path` (relatif à la langue, ex. « analyse/ »), la page déclare aussi son adresse
 * canonique et sa version dans l'autre langue ; sans `path` (gabarit commun), aucune adresse n'est fixée, pour ne
 * pas la transmettre à toutes les pages.
 */
export function shareMeta(locale: SiteLocale, title: string, description: string, path?: string, siteName = title,
  image: { url: string; width: number; height: number; type: string } = OG_IMAGE): Metadata {
  const url = path === undefined ? undefined : `${SITE_URL}/${locale}/${path}`;
  return {
    description,
    ...(path !== undefined ? { alternates: { canonical: url, languages: languageUrls(path) } } : {}),
    openGraph: {
      type: "website", ...(url ? { url } : {}), title, description, siteName,
      locale: OG_LOCALE[locale], alternateLocale: (Object.keys(OG_LOCALE) as SiteLocale[])
        .filter((l) => l !== locale && (l !== "en" || (path !== undefined && hasEnglish(path)))).map((l) => OG_LOCALE[l]),
      images: [{ ...image, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** Métadonnées d'une rubrique : titre de la page, description de la rubrique, image et adresses. `description`
 *  remplace la description courte du menu quand la page en a une plus complète. */
export function sectionMeta(locale: SiteLocale, key: NavKey, title: string, description?: string, sub = ""): Metadata {
  const d = getDict(locale);
  const desc = description ?? `${d.navDesc[key as keyof typeof d.navDesc] ?? d.tagline}. ${d.tagline}`;
  return { title, ...shareMeta(locale, `${title} · ${d.site}`, desc, `${PATHS[key]}${sub}`, d.site,
    OG_KEYS.includes(key) ? ogImage(key, locale) : OG_IMAGE) };
}
