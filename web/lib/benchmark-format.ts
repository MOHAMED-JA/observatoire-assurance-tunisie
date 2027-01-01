import { unitFormat, type Indicateur } from "./benchmark";
import { fmtNumber, type SiteLocale } from "./format";

/** Unité après le nombre : « 12,3 % », « 12.3% » en anglais. */
export const suffixed = (suffix: string, locale: SiteLocale) => (!suffix ? "" : locale === "en" && suffix === "%" ? suffix : ` ${suffix}`);

/** Valeur d'un indicateur à l'écran : pourcentage à une décimale, multiple à deux, effectif entier, montant en
 *  milliers de dinars. */
export function fmtInd(ind: Indicateur, v: number | null, locale: SiteLocale): string | null {
  if (v === null) return null;
  const f = unitFormat(ind.unite, locale);
  return `${fmtNumber(v * f.scale, locale, f.digits)}${suffixed(f.suffix, locale)}`;
}
