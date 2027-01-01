import type { SiteLocale } from "./format";

/** Actualité publiée par la FTUSA, le CGA, une compagnie, un courtier ou un cabinet (data/public/actualites.json) : l'article complet reste chez l'éditeur. */
export interface PressItem {
  source_id: "ftusa_actualites" | "cga_actualites" | "cmf_communiques" | "societes_actualites"; cle: string; titre: string; titre_ar: string | null; langue: string;
  date: string | null; extrait: string | null; url: string; image: string | null; largeur: number | null; hauteur: number | null; avis: boolean;
  /** instant de la première lecture par le collecteur */
  vu_le?: string;
  /** compagnie, courtier ou cabinet qui publie la nouvelle, et son site */
  editeur?: string; site?: string;
  /** compagnie du référentiel concernée, et son logo, montré à la place d'une photo */
  societe_id?: number; logo?: string | null;
  /** la photo de la cérémonie vient d'un autre site que l'annonce */
  credit_photo?: string;
  /** document publié en entier sur le site avec l'autorisation de son auteur : PDF, nombre de pages, auteur et mention des droits */
  document?: string; pages?: number; auteur?: string; droits?: string;
}
export const PRESS_FILTERS = ["tout", "ftusa", "cga", "societes", "avis"] as const;
export type PressFilter = (typeof PRESS_FILTERS)[number];

export const pressOrg = (n: Pick<PressItem, "source_id">) => (n.source_id === "ftusa_actualites" ? "FTUSA" : n.source_id === "cga_actualites" ? "CGA" : "SOCIETES");
/** Nom affiché sur la carte : l'organisme, ou la compagnie qui publie. */
export const pressName = (n: PressItem, org: Record<string, string>) => n.editeur ?? org[pressOrg(n)]!;
/** Site de l'éditeur, affiché sur le lien. */
export const pressSite = (n: Pick<PressItem, "source_id" | "site">) => n.site ?? (n.source_id === "ftusa_actualites" ? "ftusanet.org" : "cga.gov.tn");

/** « Avis » isole les consultations, appels d'offres et concours ; les autres filtres les laissent de côté, sauf « Tout ». */
export function filterPress(items: PressItem[], f: PressFilter): PressItem[] {
  if (f === "tout") return items;
  if (f === "avis") return items.filter((n) => n.avis);
  return items.filter((n) => !n.avis && pressOrg(n).toLowerCase() === f);
}

/** À la une : la nouvelle la plus récente de la FTUSA, avec photo et hors avis ; à défaut, celle du CGA, celle d'une société, puis la plus récente. */
export const headline = (items: PressItem[]): PressItem | undefined =>
  items.find((n) => !n.avis && n.image && pressOrg(n) === "FTUSA") ?? items.find((n) => !n.avis && n.image && pressOrg(n) !== "SOCIETES") ?? items.find((n) => !n.avis && n.image) ?? items[0];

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
