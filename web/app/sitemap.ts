// Plan du site (sitemap.xml) : chaque page dans ses trois langues (français, arabe, anglais).
// À déclarer dans Google Search Console (le fichier robots.txt d'un site de projet GitHub Pages n'est pas lu).
import type { MetadataRoute } from "next";
import { EDITION } from "@/content/cours/edition";
import { getMeta } from "@/lib/data";
import { coursPaths, languageUrls, sitemapPaths } from "@/lib/seo-pages";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = getMeta();
  const lastModified = meta.derniere_collecte_reussie ?? meta.genere_le;
  const cours = coursPaths().map((p) => ({ url: languageUrls(p).fr, lastModified: EDITION, changeFrequency: "yearly" as const, priority: 0.7 }));
  return [...cours, ...sitemapPaths().flatMap((path) => {
    const { "x-default": _, ...languages } = languageUrls(path);
    return Object.values(languages).map((url) => ({
      url, lastModified, changeFrequency: "daily" as const, priority: path === "" ? 1 : 0.6,
      alternates: { languages },
    }));
  })];
}
