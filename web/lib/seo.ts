// Aperçu des liens partagés (LinkedIn, Facebook, X, WhatsApp) : balises Open Graph avec URL absolues.
import type { Metadata } from "next";
import type { Locale } from "./format";

/** Adresse publique du site (fournie par GitHub Pages au déploiement). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mohamed-ja.github.io/observatoire-assurance-tunisie")
  .replace(/\/+$/, "");

export const OG_IMAGE = { url: `${SITE_URL}/og-v2.png`, width: 2400, height: 1254, type: "image/png" } as const;

/**
 * Balises de partage. Avec `path` (relatif à la langue, ex. « analyse/ »), la page déclare aussi son adresse
 * canonique ; sans `path` (gabarit commun), aucune adresse n'est fixée, pour ne pas la transmettre à toutes les pages.
 */
export function shareMeta(locale: Locale, title: string, description: string, path?: string, siteName = title): Metadata {
  const url = path === undefined ? undefined : `${SITE_URL}/${locale}/${path}`;
  return {
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      type: "website", ...(url ? { url } : {}), title, description, siteName,
      locale: locale === "ar" ? "ar_TN" : "fr_TN",
      images: [{ ...OG_IMAGE, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
