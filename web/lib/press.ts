import type { SiteLocale } from "./format";

/** Actualité publiée par la FTUSA ou le CGA (data/public/actualites.json) : l'article complet reste chez l'éditeur. */
export interface PressItem {
  source_id: "ftusa_actualites" | "cga_actualites"; cle: string; titre: string; titre_ar: string | null; langue: string;
  date: string | null; extrait: string | null; url: string; image: string | null; largeur: number | null; hauteur: number | null; avis: boolean;
  /** instant de la première lecture par le collecteur */
  vu_le?: string;
}
export const PRESS_FILTERS = ["tout", "ftusa", "cga", "avis"] as const;
export type PressFilter = (typeof PRESS_FILTERS)[number];

export const pressOrg = (n: Pick<PressItem, "source_id">) => (n.source_id === "ftusa_actualites" ? "FTUSA" : "CGA");
/** Site de l'éditeur, affiché sur le lien. */
export const pressSite = (n: Pick<PressItem, "source_id">) => (n.source_id === "ftusa_actualites" ? "ftusanet.org" : "cga.gov.tn");

/** « Avis » isole les consultations, appels d'offres et concours ; les autres filtres les laissent de côté, sauf « Tout ». */
export function filterPress(items: PressItem[], f: PressFilter): PressItem[] {
  if (f === "tout") return items;
  if (f === "avis") return items.filter((n) => n.avis);
  return items.filter((n) => !n.avis && pressOrg(n).toLowerCase() === f);
}

/** À la une : l'actualité la plus récente qui n'est pas un avis et qui a une photo ; à défaut, la plus récente. */
export const headline = (items: PressItem[]): PressItem | undefined => items.find((n) => !n.avis && n.image) ?? items[0];

/** Titre dans la langue de la page quand l'éditeur l'a publié ainsi, sinon le titre d'origine (jamais une traduction). */
export function pressTitle(n: PressItem, locale: SiteLocale): { text: string; lang: string } {
  return locale === "ar" && n.titre_ar ? { text: n.titre_ar, lang: "ar" } : { text: n.titre, lang: n.langue };
}

/** Une photo de paysage remplit son cadre ; une affiche, une couverture ou un avis numérisé reste entier. */
export const fillsFrame = (n: PressItem) => !n.avis && (n.largeur ?? 0) / (n.hauteur || 1) >= 1.2;

/** Publié depuis moins de `days` jours (dates du calendrier de Tunis). */
export function isRecent(date: string | null, now: Date, days = 7): boolean {
  if (!date) return false;
  const age = now.getTime() - new Date(`${date}T00:00:00+01:00`).getTime();
  return age >= 0 && age < days * 86_400_000;
}
