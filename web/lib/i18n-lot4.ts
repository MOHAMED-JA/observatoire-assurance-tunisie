// Textes FR/AR du lot 4 : intégration, présentation, récit, carte 3D, accessibilité.
import type { Locale } from "./format";

const fr = {
  embed: {
    title: "Intégrer ce graphique",
    hint: "Copiez ce code dans une page web (site, blog, intranet) : le graphique s'affiche avec ses sources et se met à jour à chaque publication de l'observatoire. Gratuit, sans compte ; aucune donnée n'est collectée sur les visiteurs.",
    copy: "Copier le code",
    copied: "Code copié",
    preview: "Aperçu",
    credit: "Observatoire Assurance Tunisie : voir les données",
  },
};

const ar: typeof fr = {
  embed: {
    title: "تضمين هذا الرسم البياني",
    hint: "انسخ هذه الشيفرة في صفحة ويب (موقع، مدوّنة، شبكة داخلية): يظهر الرسم البياني مع مصادره ويُحدَّث مع كل نشر للمرصد. مجاني ودون حساب؛ ولا تُجمع أي معطيات عن الزوار.",
    copy: "نسخ الشيفرة",
    copied: "تم نسخ الشيفرة",
    preview: "معاينة",
    credit: "مرصد التأمين في تونس: عرض المعطيات",
  },
};

export function getLot4Dict(locale: Locale) {
  return locale === "ar" ? ar : fr;
}
