// Données structurées schema.org (JSON-LD) : le site et son jeu de données ouvert, pour Google et Google Dataset
// Search. Rien n'y est ajouté qui ne figure pas déjà sur le site : la licence est celle de la page « Citer
// l'observatoire » (CC BY 4.0), les conditions d'usage celles de la page « Données ouvertes ».
import type { SiteLocale } from "./format";
import { DOI, LICENCE } from "./citation";
import { getDict } from "./i18n";
import { OPEN_FILES } from "./open-data";
import { PATHS, localeHref } from "./nav";
import { SITE_URL } from "./seo";
import type { Market, Meta } from "./types";

const SOURCES = [
  { name: "Comité Général des Assurances (CGA)", url: "https://www.cga.gov.tn/" },
  { name: "Fédération Tunisienne des Sociétés d'Assurances (FTUSA)", url: "https://www.ftusanet.org/" },
  { name: "Conseil du Marché Financier (CMF)", url: "https://www.cmf.tn/" },
  { name: "Banque Centrale de Tunisie (BCT)", url: "https://www.bct.gov.tn/" },
  { name: "Institut National de la Statistique (INS)", url: "https://www.ins.tn/" },
];

/** Première et dernière années couvertes par les séries du marché (CGA et FTUSA). */
export function coverage(market: Market): string | null {
  const years = [
    ...Object.values(market.series).flatMap((s) => s.serie.map((p) => Number(String(p.periode).slice(0, 4)))),
    ...(market.secteur?.primes_totales_md ?? []).map((v) => v.annee),
    ...(market.secteur?.branches?.annees ?? []).map((a) => a.annee),
  ].filter((y) => Number.isFinite(y) && y > 1900);
  return years.length ? `${Math.min(...years)}/${Math.max(...years)}` : null;
}

export function websiteLd(locale: SiteLocale, author: { name: string; url: string }) {
  const d = getDict(locale);
  return {
    "@context": "https://schema.org", "@type": "WebSite", name: d.site, url: `${SITE_URL}/${locale}/`,
    description: d.tagline, inLanguage: locale, license: LICENCE.url, author: { "@type": "Person", ...author },
  };
}

export function datasetLd(locale: SiteLocale, meta: Meta, market: Market, author: { name: string; url: string }) {
  const d = getDict(locale);
  const temporal = coverage(market);
  return {
    "@context": "https://schema.org", "@type": "Dataset",
    name: locale === "ar" ? `${d.site} : المعطيات المفتوحة` : locale === "en" ? `${d.site}: open data on the insurance sector` : `${d.site} : données ouvertes du secteur de l'assurance`,
    description: locale === "ar"
      ? "معطيات قطاع التأمين في تونس مستخرجة من المنشورات الرسمية (الهيئة العامة للتأمين، الجامعة التونسية لشركات التأمين، هيئة السوق المالية، البنك المركزي، المعهد الوطني للإحصاء): الأقساط، الحصص في السوق، القوائم المالية، النسب، الوكلاء، التشريع. كل قيمة مرتبطة بوثيقتها الأصلية."
      : locale === "en"
      ? "Data on the insurance sector in Tunisia taken from official publications (CGA, FTUSA, CMF, BCT, INS): premiums, market shares, financial statements and ratios of the companies, quarterly indicators, agents, rates, regulatory texts. Every value links to its original document; values calculated by the observatory are labelled as such."
      : "Données du secteur de l'assurance en Tunisie tirées des publications officielles (CGA, FTUSA, CMF, BCT, INS) : primes, parts de marché, états financiers et ratios des compagnies, indicateurs trimestriels, agents, taux, textes réglementaires. Chaque valeur est reliée à son document d'origine ; les valeurs calculées par l'observatoire sont signalées.",
    url: `${SITE_URL}${localeHref(locale, PATHS.api)}`,
    keywords: locale === "ar"
      ? ["التأمين", "تونس", "الأقساط", "الحصص في السوق", "القوائم المالية", "إعادة التأمين"]
      : locale === "en"
      ? ["insurance", "Tunisia", "premiums", "market shares", "financial statements", "ratios", "claims", "reinsurance"]
      : ["assurance", "Tunisie", "primes", "parts de marché", "états financiers", "ratios", "sinistres", "réassurance"],
    inLanguage: ["fr", "ar"], isAccessibleForFree: true, license: LICENCE.url, identifier: DOI.url,
    creator: { "@type": "Person", ...author },
    isBasedOn: SOURCES.map((s) => ({ "@type": "Organization", ...s })),
    spatialCoverage: { "@type": "Place", name: locale === "en" ? "Tunisia" : "Tunisie", address: { "@type": "PostalAddress", addressCountry: "TN" } },
    ...(temporal ? { temporalCoverage: temporal } : {}),
    dateModified: meta.genere_le,
    usageInfo: `${SITE_URL}${localeHref(locale, PATHS.api)}`,
    distribution: OPEN_FILES.map((f) => ({
      "@type": "DataDownload", name: f.fichier, ...(locale === "en" ? {} : { description: locale === "ar" ? f.ar : f.fr }),
      encodingFormat: "application/json", contentUrl: `${SITE_URL}/donnees/${f.fichier}`,
    })),
  };
}

/** Balise <script type="application/ld+json"> sûre (aucun « </script> » possible dans le contenu). */
export function ldJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
