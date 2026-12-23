"use client";

import { Info } from "lucide-react";
import { useId, useState } from "react";
import type { SiteLocale } from "@/lib/format";

/** Indicateurs au sigle peu connu : une explication en mots simples, au toucher ou au clavier. */
const HINTS: Record<string, Record<SiteLocale, string>> = {
  ror: {
    fr: "Pour 100 dinars de primes acquises, ce qui reste en bénéfice une fois payés les sinistres, les frais et l'impôt, revenus des placements compris. ROR vient de l'anglais « Return on Revenue ».",
    ar: "ما يبقى ربحًا من كل 100 دينار من الأقساط المكتسبة بعد دفع الحوادث والمصاريف والضريبة، بما في ذلك مداخيل التوظيفات. وROR اختصار للعبارة الإنجليزية Return on Revenue.",
    en: "Out of every 100 dinars of earned premiums, what is left as profit once claims, expenses and tax are paid, investment income included. ROR stands for “Return on Revenue”.",
  },
  roe: {
    fr: "Ce que rapportent 100 dinars apportés par les actionnaires ou laissés dans la compagnie : le bénéfice net de l'année, divisé par la moyenne des capitaux propres du début et de la fin de l'année. Un ROE élevé peut aussi venir de capitaux propres faibles : lisez-le avec la solvabilité. ROE vient de l'anglais « Return on Equity ».",
    ar: "ما تدرّه كل 100 دينار وضعها المساهمون في الشركة أو أبقوها فيها: الربح الصافي للسنة مقسومًا على متوسط الأموال الذاتية بين بداية السنة ونهايتها. وقد ترتفع هذه النسبة أيضًا بسبب ضعف الأموال الذاتية، لذلك تُقرأ مع الملاءة. ويُرمز إليها بالإنجليزية بـ ROE (Return on Equity).",
    en: "What every 100 dinars put in by shareholders, or left in the company, bring in: the net profit for the year divided by average equity between the start and the end of the year. A high ROE can also come from low equity, so read it together with solvency. ROE stands for “Return on Equity”.",
  },
  combine: {
    fr: "Pour 100 dinars de primes acquises, ce que coûtent les sinistres et les frais (acquisition et gestion). Sous 100 %, l'assurance gagne de l'argent par elle-même ; au-dessus, elle en perd, avant les revenus des placements. Plus il est bas, mieux c'est. « Brut » veut dire avant réassurance.",
    ar: "ما تكلّفه الحوادث والمصاريف (الاقتناء والتصرف) من كل 100 دينار من الأقساط المكتسبة. تحت 100 % يحقق نشاط التأمين ربحًا بذاته، وفوقها يخسر، قبل احتساب مداخيل التوظيفات. وكلما انخفضت النسبة كان ذلك أفضل. و«الخام» يعني قبل إعادة التأمين.",
    en: "Out of every 100 dinars of earned premiums, what claims and expenses (acquisition and management) cost. Below 100%, insurance makes money on its own; above, it loses money, before investment income. The lower, the better. “Gross” means before reinsurance.",
  },
  sp_brut: {
    fr: "S/P veut dire « sinistres sur primes » : pour 100 dinars de primes acquises, ce que coûtent les sinistres, payés ou mis en provision, sans compter les frais. Plus il est bas, moins les sinistres pèsent. « Brut » veut dire avant réassurance.",
    ar: "نسبة الحوادث إلى الأقساط: ما تكلّفه الحوادث، المدفوعة أو المرصودة لها مدخرات، من كل 100 دينار من الأقساط المكتسبة، دون احتساب المصاريف. وكلما انخفضت النسبة خفّ عبء الحوادث. و«الخام» يعني قبل إعادة التأمين.",
    en: "Loss ratio: out of every 100 dinars of earned premiums, what claims cost, whether paid or set aside in provisions, not counting expenses. The lower it is, the lighter the burden of claims. “Gross” means before reinsurance.",
  },
  sp_net: {
    fr: "Le même calcul que le S/P brut (sinistres sur primes), mais sur ce que la compagnie garde pour elle : on retire les sinistres pris en charge par les réassureurs et les primes qui leur sont versées. Plus il est bas, moins les sinistres pèsent.",
    ar: "الحساب نفسه المعتمد في نسبة الحوادث الخام، لكن على ما تحتفظ به الشركة لنفسها: تُطرح الحوادث التي يتحملها معيدو التأمين والأقساط المدفوعة لهم. وكلما انخفضت النسبة خفّ عبء الحوادث.",
    en: "The same calculation as the gross loss ratio, but on what the company keeps for itself: claims borne by reinsurers and the premiums paid to them are taken out. The lower it is, the lighter the burden of claims.",
  },
  sp_vie: {
    fr: "Pour 100 dinars de primes d'assurance vie, les prestations versées et l'argent mis de côté pour les assurés. L'épargne des clients y compte : un taux élevé n'est donc pas forcément mauvais, et il ne se compare pas à celui des autres branches. « Brut » : avant réassurance ; « net » : après.",
    ar: "من كل 100 دينار من أقساط التأمين على الحياة: المنافع المدفوعة والأموال المرصودة للمؤمَّن لهم. وتدخل فيها مدخرات الحرفاء، لذلك لا تعني النسبة المرتفعة بالضرورة نتيجة سيئة، ولا تُقارن بنسب الفروع الأخرى. «الخام»: قبل إعادة التأمين، و«الصافية»: بعدها.",
    en: "Out of every 100 dinars of life insurance premiums, the benefits paid and the money set aside for policyholders. Customers' savings count here, so a high ratio is not necessarily bad, and it cannot be compared with other lines. “Gross”: before reinsurance; “net”: after.",
  },
  cession: {
    fr: "Pour 100 dinars de primes émises, la part que la compagnie verse à ses réassureurs pour qu'ils prennent en charge une partie des risques. Un taux élevé protège mieux contre les gros sinistres, mais la compagnie garde moins de primes. Il n'y a donc pas de bon niveau unique : il dépend de la branche, par exemple l'incendie ou le transport.",
    ar: "من كل 100 دينار من الأقساط المصدرة، الجزء الذي تدفعه الشركة لمعيدي التأمين ليتحملوا قسمًا من الأخطار. النسبة المرتفعة تحمي أكثر من الحوادث الكبيرة، لكن الشركة تحتفظ بأقساط أقل. لذلك لا يوجد مستوى مثالي واحد: فهو يختلف حسب الفرع، مثل الحريق أو النقل.",
    en: "Out of every 100 dinars of written premiums, the share the company pays its reinsurers to take on part of the risks. A high rate gives more protection against large claims, but the company keeps less of the premiums. There is therefore no single right level: it depends on the line of business, for example fire or marine.",
  },
  solvabilite: {
    fr: "Les fonds dont la compagnie dispose pour faire face aux imprévus, comparés au minimum exigé. À 100 %, elle a juste le minimum ; à 200 %, le double. Plus il est élevé, plus la marge de sécurité est grande. C'est une estimation de l'observatoire à partir des comptes publiés, pas un chiffre officiel.",
    ar: "الأموال التي تملكها الشركة لمواجهة الطوارئ مقارنةً بالحد الأدنى المطلوب. عند 100 % تملك الحد الأدنى فقط، وعند 200 % ضعفه. وكلما ارتفعت النسبة كبر هامش الأمان. وهي تقدير من المرصد انطلاقًا من الحسابات المنشورة، وليست رقمًا رسميًا.",
    en: "The funds the company holds to cope with the unexpected, compared with the required minimum. At 100% it holds just the minimum; at 200%, twice as much. The higher it is, the larger the safety margin. This is the observatory's estimate from published accounts, not an official figure.",
  },
};
const ASK: Record<SiteLocale, string> = { fr: "Que veut dire cet indicateur ?", ar: "ماذا يعني هذا المؤشر؟", en: "What does this indicator mean?" };

/** Nom court ajouté au bouton : plusieurs explications peuvent se trouver sur la même page. */
const NAMES: Record<string, Record<SiteLocale, string>> = {
  ror: { fr: "Marge nette", ar: "الهامش الصافي", en: "Net margin" },
  roe: { fr: "ROE", ar: "مردودية الأموال الذاتية", en: "ROE" },
  combine: { fr: "Ratio combiné", ar: "النسبة المجمعة", en: "Combined ratio" },
  sp_brut: { fr: "S/P brut", ar: "نسبة الحوادث الخام", en: "Gross loss ratio" },
  sp_net: { fr: "S/P net", ar: "نسبة الحوادث الصافية", en: "Net loss ratio" },
  sp_vie: { fr: "S/P vie", ar: "نسبة الحوادث في التأمين على الحياة", en: "Life loss ratio" },
  cession: { fr: "Taux de cession", ar: "نسبة الإسناد", en: "Cession rate" },
  solvabilite: { fr: "Solvabilité", ar: "الملاءة", en: "Solvency" },
};

export function IndHint({ code, locale }: { code: string; locale: SiteLocale }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  // « combine.auto », « combine.nv » : même explication ; en vie, le S/P contient l'épargne des assurés
  const key = /^sp_.*\.vie$/.test(code) ? "sp_vie" : code.split(".")[0]!;
  const text = HINTS[key]?.[locale];
  if (!text) return null;
  return (
    <>
      <button type="button" aria-label={`${ASK[locale]} ${NAMES[key]![locale]}`} aria-expanded={open} aria-controls={id} data-testid={`hint-${code}`} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="ms-0.5 inline-grid h-8 w-8 cursor-pointer place-items-center rounded-full align-middle text-accent hover:bg-surface-2"><Info size={16} aria-hidden /></button>
      <span id={id} hidden={!open} className="mx-auto mb-2 mt-1 max-w-[min(28rem,calc(100vw-7.5rem))] rounded-lg bg-surface-2 p-3 text-start text-xs leading-relaxed text-ink [&:not([hidden])]:block">{text}</span>
    </>
  );
}
