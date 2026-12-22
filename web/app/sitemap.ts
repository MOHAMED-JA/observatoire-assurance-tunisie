// Plan du site (sitemap.xml) : chaque page dans ses langues (français, arabe, et anglais pour les pages principales).
// À déclarer dans Google Search Console (le fichier robots.txt d'un site de projet GitHub Pages n'est pas lu).
import type { MetadataRoute } from "next";
import { getMeta } from "@/lib/data";
import { languageUrls, sitemapPaths } from "@/lib/seo-pages";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = getMeta();
  const lastModified = meta.derniere_collecte_reussie ?? meta.genere_le;
  return sitemapPaths().flatMap((path) => {
    const { "x-default": _, ...languages } = languageUrls(path);
    return Object.values(languages).map((url) => ({
      url, lastModified, changeFrequency: "daily" as const, priority: path === "" ? 1 : 0.6,
      alternates: { languages },
    }));
  });
}
