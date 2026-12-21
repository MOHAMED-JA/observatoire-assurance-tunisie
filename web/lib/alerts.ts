// Alertes : adresses des flux Atom statiques et fichier OPML qui regroupe plusieurs flux (un par société suivie),
// à importer en une fois dans un lecteur de flux. Tout est fait dans le navigateur : rien n'est envoyé au site.
import type { Locale } from "./format";

export function feedUrl(siteUrl: string, locale: Locale, companyId: number | null): string {
  return `${siteUrl}/flux/${locale}${companyId === null ? "" : `-${companyId}`}.xml`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** OPML 2.0 : un dossier contenant un abonnement par flux. */
export function opml(title: string, feeds: { title: string; url: string }[], created = new Date()): string {
  const items = feeds.map((f) => `      <outline type="rss" text="${esc(f.title)}" title="${esc(f.title)}" xmlUrl="${esc(f.url)}"/>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>${esc(title)}</title>
    <dateCreated>${created.toUTCString()}</dateCreated>
  </head>
  <body>
    <outline text="${esc(title)}" title="${esc(title)}">
${items.join("\n")}
    </outline>
  </body>
</opml>
`;
}
