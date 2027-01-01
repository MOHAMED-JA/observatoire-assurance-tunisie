/** Types et libellés du contexte d'une nouvelle, sans le plan du cours : ils partent dans le navigateur. */
import type { SiteLocale } from "./format";

export interface Repere { nom: string; label: string }
export interface PressContext { societe?: { id: number; nom: string; reperes: Repere[] }; chapitre?: { id: string; n: number; titre: string } }

export const CONTEXT_TXT: Record<SiteLocale, { primes: string; part: string; net: string; md: string; fiche: string; lire: string; }> = {
  fr: { primes: "Primes {y}", part: "Part de marché {y}", net: "Résultat net {y}", md: "{v} MD", fiche: "Tous les chiffres de {s}", lire: "Pour comprendre : chapitre {n}, {t}" },
  ar: { primes: "الأقساط {y}", part: "الحصة من السوق {y}", net: "النتيجة الصافية {y}", md: "{v} م.د", fiche: "كل أرقام {s}", lire: "للفهم: الفصل {n}، {t}" },
  en: { primes: "Premiums {y}", part: "Market share {y}", net: "Net result {y}", md: "TND {v}m", fiche: "All {s} figures", lire: "To understand: chapter {n}, {t}" },
};
