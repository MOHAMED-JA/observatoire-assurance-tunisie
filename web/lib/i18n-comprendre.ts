// Textes FR/AR de « Comprendre une compagnie en 5 phrases ». Les chiffres sont entre ** ** (mis en gras par la page).
import type { Branch } from "./branches";
import { fmtNumber, type SiteLocale } from "./format";
import { fill, getPlusDict } from "./i18n-plus";
import type { Understanding } from "./understand";

export type Topic = keyof Understanding;
export const TOPICS: Topic[] = ["size", "mix", "growth", "technical", "result"];

const fr = {
  title: "Comprendre {nom} en 5 phrases",
  sub: "Des chiffres publiés, expliqués simplement. Dernier exercice disponible pour chaque sujet.",
  na: "Non disponible : cette société n'a pas de donnée publiée et lisible sur ce sujet.",
  q: {
    size: "Quelle est sa taille ?", mix: "Que vend-elle ?", growth: "Grandit-elle ?",
    technical: "Son métier d'assureur rapporte-t-il ?", result: "Gagne-t-elle de l'argent ?",
  } as Record<Topic, string>,
  read: {
    size: "Les primes émises sont les sommes facturées aux assurés dans l'année.",
    sizeRe: "C'est un réassureur : il assure les sociétés d'assurance, et ne figure donc pas dans leur classement.",
    mix: "Entre parenthèses, la même part pour l'ensemble du marché.",
    growth: "Une hausse plus forte que celle du marché veut dire que la société gagne des parts.",
    growthRe: "Évolution des primes inscrites dans ses états financiers.",
    combine: "C'est le ratio combiné, hors vie et avant réassurance. Au-dessus de 100, l'assurance seule coûte plus qu'elle ne rapporte ; les placements peuvent compenser.",
    rt: "C'est le résultat technique : primes moins sinistres, frais et réassurance, plus une part du revenu des placements.",
    sp: "C'est le rapport sinistres à primes, avant les frais de gestion. En vie, il comprend l'épargne mise de côté pour les assurés.",
    result: "C'est le résultat net, après impôt. Les capitaux propres sont l'argent des actionnaires et les réserves.",
  },
  size: "En {y}, {nom} a émis **{v} {mio}** de primes : **{r}** sur {n} sociétés, avec **{p} %** du marché.",
  sizeRe: "En {y}, {nom} a reçu **{v} {mio}** de primes.",
  mix1: "En {y}, la branche « {a} » représente **{pa} %** de ses primes (marché : {ma} %).",
  mix2: "Sur 100 dinars de primes en {y}, **{pa}** viennent de la branche « {a} » (marché : {ma}) et **{pb}** de la branche « {b} » (marché : {mb}).",
  up: "augmenté", down: "baissé",
  year: "En {y}, ses primes ont {s} de **{v} %**{m}",
  avgAfter: " ; depuis {f}, elles ont {s} de **{v} %** par an en moyenne{m}",
  avgOnly: "Depuis {f}, ses primes ont {s} de **{v} %** par an en moyenne jusqu'en {y}{m}",
  market: " (marché : {v} %)",
  combine: "En {y}, pour 100 dinars de primes, elle a dépensé **{v} {din}** en sinistres et en frais (marché : {m}).",
  rtUp: "En {y}, pour 100 dinars de primes, son activité d'assurance a dégagé un excédent de **{v} {din}** (marché : {m}).",
  rtDown: "En {y}, pour 100 dinars de primes, son activité d'assurance a perdu **{v} {din}** (marché : {m}).",
  sp: "En {y}, pour 100 dinars de primes, **{v} {din}** ont couvert les sinistres et les provisions (marché : {m}).",
  won: "En {y}, elle a gagné **{v} {mio}**", lost: "En {y}, elle a perdu **{v} {mio}**",
  roe: ", soit **{r} {din}** pour 100 dinars de capitaux propres{m}.", roeMarket: " (marché : {v})",
  negative: " ; ses capitaux propres étaient négatifs ({c} {mio}).",
  learn: "Apprendre le vocabulaire", method: "Phrases écrites automatiquement à partir des données ci-dessous ; parts, évolutions et rapports calculés par l'observatoire. Aucun avis sur la société.",
};
type Dict = typeof fr;

const ar: Dict = {
  title: "فهم {nom} في 5 جمل",
  sub: "أرقام منشورة، مشروحة ببساطة. آخر سنة مالية متوفرة لكل موضوع.",
  na: "غير متوفر: لا توجد لهذه الشركة معطيات منشورة ومقروءة حول هذا الموضوع.",
  q: {
    size: "ما حجمها؟", mix: "ماذا تبيع؟", growth: "هل تنمو؟", technical: "هل يدرّ نشاط التأمين أرباحًا؟", result: "هل تربح المال؟",
  },
  read: {
    size: "الأقساط الصادرة هي المبالغ المفوترة للمؤمَّن لهم خلال السنة.",
    sizeRe: "هي شركة إعادة تأمين: تؤمّن شركات التأمين، ولذلك لا تظهر في ترتيبها.",
    mix: "بين قوسين، نفس الحصة بالنسبة إلى كامل السوق.",
    growth: "نموّ أسرع من السوق يعني أن الشركة تكسب حصصًا.",
    growthRe: "تطور الأقساط المدرجة في قوائمها المالية.",
    combine: "هي النسبة المجمعة، دون التأمين على الحياة وقبل إعادة التأمين. فوق 100، يكلّف التأمين وحده أكثر مما يدرّ؛ ويمكن أن تعوّض التوظيفات ذلك.",
    rt: "هي النتيجة الفنية: الأقساط ناقص الحوادث والمصاريف وإعادة التأمين، زائد جزء من إيرادات التوظيفات.",
    sp: "هي نسبة الحوادث إلى الأقساط، قبل مصاريف التصرف. وتشمل في التأمين على الحياة الادخار المخصص للمؤمَّن لهم.",
    result: "هي النتيجة الصافية بعد الأداء. الأموال الذاتية هي أموال المساهمين والاحتياطيات.",
  },
  size: "في سنة {y}، أصدرت {nom} أقساطًا بقيمة **{v} مليون دينار**: المرتبة **{r}** من {n} شركة، بحصة **{p} %** من السوق.",
  sizeRe: "في سنة {y}، قبلت {nom} أقساطًا بقيمة **{v} مليون دينار**.",
  mix1: "في سنة {y}، يمثل فرع «{a}» **{pa} %** من أقساطها (السوق: {ma} %).",
  mix2: "من كل 100 دينار من الأقساط في سنة {y}، يأتي **{pa}** من فرع «{a}» (السوق: {ma}) و**{pb}** من فرع «{b}» (السوق: {mb}).",
  up: "ارتفعت", down: "انخفضت",
  year: "في سنة {y}، {s} أقساطها بنسبة **{v} %**{m}",
  avgAfter: "؛ ومنذ سنة {f}، {s} بنسبة **{v} %** سنويًا في المتوسط{m}",
  avgOnly: "منذ سنة {f} وإلى سنة {y}، {s} أقساطها بنسبة **{v} %** سنويًا في المتوسط{m}",
  market: " (السوق: {v} %)",
  combine: "في سنة {y}، من كل 100 دينار من الأقساط، أنفقت **{v} دينار** على الحوادث والمصاريف (السوق: {m}).",
  rtUp: "في سنة {y}، من كل 100 دينار من الأقساط، حقق نشاط التأمين فائضًا قدره **{v} دينار** (السوق: {m}).",
  rtDown: "في سنة {y}، من كل 100 دينار من الأقساط، خسر نشاط التأمين **{v} دينار** (السوق: {m}).",
  sp: "في سنة {y}، من كل 100 دينار من الأقساط، غطّى **{v} دينار** الحوادث والمدخرات (السوق: {m}).",
  won: "في سنة {y}، ربحت **{v} مليون دينار**", lost: "في سنة {y}، خسرت **{v} مليون دينار**",
  roe: "، أي **{r} دينار** لكل 100 دينار من الأموال الذاتية{m}.", roeMarket: " (السوق: {v})",
  negative: "؛ وكانت أموالها الذاتية سالبة ({c} مليون دينار).",
  learn: "تعلّم المصطلحات", method: "جمل تُكتب آليًا انطلاقًا من المعطيات أدناه؛ الحصص والتطور والنسب من حساب المرصد. لا تتضمن أي رأي في الشركة.",
};

const en: Dict = {
  title: "Understand {nom} in 5 sentences",
  sub: "Published figures, explained simply. Latest year available for each topic.",
  na: "Not available: this company has no published and readable data on this topic.",
  q: {
    size: "How big is it?", mix: "What does it sell?", growth: "Is it growing?", technical: "Does its insurance business pay?", result: "Does it make money?",
  },
  read: {
    size: "Written premiums are the amounts billed to policyholders during the year.",
    sizeRe: "It is a reinsurer: it insures insurance companies, so it does not appear in their ranking.",
    mix: "In brackets, the same share for the whole market.",
    growth: "Growth faster than the market means that the company is gaining market share.",
    growthRe: "Change in the premiums recorded in its financial statements.",
    combine: "This is the combined ratio, non-life and before reinsurance. Above 100, insurance alone costs more than it earns; investments can make up for it.",
    rt: "This is the technical result: premiums less claims, expenses and reinsurance, plus part of the investment income.",
    sp: "This is the ratio of claims to premiums, before management expenses. In life insurance, it includes the savings set aside for policyholders.",
    result: "This is the net result, after tax. Equity is the shareholders' money and the reserves.",
  },
  size: "In {y}, {nom} wrote **{v} {mio}** of premiums: **{r}** out of {n} companies, with **{p}%** of the market.",
  sizeRe: "In {y}, {nom} received **{v} {mio}** of premiums.",
  mix1: "In {y}, the “{a}” line made up **{pa}%** of its premiums (market: {ma}%).",
  mix2: "Out of 100 dinars of premiums in {y}, **{pa}** came from the “{a}” line (market: {ma}) and **{pb}** from the “{b}” line (market: {mb}).",
  up: "rose", down: "fell",
  year: "In {y}, its premiums {s} by **{v}%**{m}",
  avgAfter: "; since {f}, they {s} by **{v}%** a year on average{m}",
  avgOnly: "From {f} to {y}, its premiums {s} by **{v}%** a year on average{m}",
  market: " (market: {v}%)",
  combine: "In {y}, for every 100 dinars of premiums, it spent **{v} {din}** on claims and expenses (market: {m}).",
  rtUp: "In {y}, for every 100 dinars of premiums, its insurance business earned a surplus of **{v} {din}** (market: {m}).",
  rtDown: "In {y}, for every 100 dinars of premiums, its insurance business lost **{v} {din}** (market: {m}).",
  sp: "In {y}, for every 100 dinars of premiums, **{v} {din}** covered claims and provisions (market: {m}).",
  won: "In {y}, it made a profit of **{v} {mio}**", lost: "In {y}, it lost **{v} {mio}**",
  roe: ", or **{r} {din}** for every 100 dinars of equity{m}.", roeMarket: " (market: {v})",
  negative: "; its equity was negative ({c} {mio}).",
  learn: "Learn the vocabulary (in French)", method: "Sentences written automatically from the data below; shares, changes and ratios calculated by the observatory. No opinion on the company.",
};

export const getComprendreDict = (l: SiteLocale): Dict => (l === "en" ? en : l === "ar" ? ar : fr);

/** Nom d'une branche, comme sur le reste du site. */
const branchName = (l: SiteLocale, b: Branch) => (getPlusDict(l).branches.labels as Record<string, string>)[b] ?? b;

/** Accord français : « 1,6 million de dinars », « 1,2 dinar » (singulier sous 2). Sans effet en arabe. */
const units = (v: number, l: SiteLocale) => (l === "en" ? { mio: "million dinars", din: Number(v.toFixed(1)) === 1 ? "dinar" : "dinars" } : Math.abs(Number(v.toFixed(1))) < 2 ? { mio: "million de dinars", din: "dinar" } : { mio: "millions de dinars", din: "dinars" });

const enOrdinal = (r: number) => (r === 1 ? "largest" : `${r}${r % 100 >= 11 && r % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][r % 10] ?? "th"} largest`);
const ordinal = (r: number, l: SiteLocale) => (l === "en" ? enOrdinal(r) : l === "ar" ? String(r) : r === 1 ? "1re" : `${r}e`);

/** Phrase et aide de lecture d'un sujet ; phrase null si la donnée manque. */
export function sentence(topic: Topic, u: Understanding, nom: string, locale: SiteLocale, na: string): { text: string | null; read: string } {
  const t = getComprendreDict(locale);
  const n = (v: number | null, digits = 1) => fmtNumber(v, locale, digits) ?? na;
  const signed = (v: number | null) => (v === null ? na : `${v < 0 ? "−" : ""}${n(Math.abs(v))}`);
  const mkt = (v: number | null) => (v === null ? "" : fill(t.market, { v: signed(v) }));
  const dir = (v: number) => (v < 0 ? t.down : t.up);
  if (topic === "size") {
    const s = u.size;
    if (!s) return { text: null, read: t.read.size };
    return s.rank === null ? { text: fill(t.sizeRe, { ...units(s.primes, locale), y: s.annee, nom, v: n(s.primes) }), read: t.read.sizeRe }
      : { text: fill(t.size, { ...units(s.primes, locale), y: s.annee, nom, v: n(s.primes), r: ordinal(s.rank, locale), n: s.n ?? na, p: n(s.share) }), read: t.read.size };
  }
  if (topic === "mix") {
    const [a, b] = u.mix?.top ?? [];
    if (!u.mix || !a) return { text: null, read: t.read.mix };
    const v = { y: u.mix.annee, a: branchName(locale, a.branch), pa: n(a.share), ma: n(a.market) };
    return { read: t.read.mix, text: b ? fill(t.mix2, { ...v, b: branchName(locale, b.branch), pb: n(b.share), mb: n(b.market) }) : fill(t.mix1, v) };
  }
  if (topic === "growth") {
    const g = u.growth;
    const read = u.size?.rank === null ? t.read.growthRe : t.read.growth;
    if (!g) return { text: null, read };
    const part = (tpl: string, x: { value: number; market: number | null }, from = 0) =>
      fill(tpl, { y: g.annee, f: from, s: dir(x.value), v: n(Math.abs(x.value)), m: mkt(x.market) });
    const text = g.year ? part(t.year, g.year) + (g.avg ? part(t.avgAfter, g.avg, g.avg.from) : "") : part(t.avgOnly, g.avg!, g.avg!.from);
    return { text: `${text}.`, read };
  }
  if (topic === "technical") {
    const x = u.technical;
    if (!x) return { text: null, read: "" };
    const tpl = x.kind === "combine" ? t.combine : x.kind === "sp" ? t.sp : x.value < 0 ? t.rtDown : t.rtUp;
    return { text: fill(tpl, { ...units(x.value, locale), y: x.annee, v: n(Math.abs(x.value)), m: signed(x.market) }), read: t.read[x.kind] };
  }
  const r = u.result;
  if (!r) return { text: null, read: t.read.result };
  const head = fill(r.net < 0 ? t.lost : t.won, { ...units(r.net, locale), y: r.annee, v: n(Math.abs(r.net)) });
  const tail = r.equity !== null && r.equity < 0 ? fill(t.negative, { ...units(r.equity, locale), c: signed(r.equity) })
    : r.roe === null || r.net < 0 && r.roe >= 0 ? "." : fill(t.roe, { ...units(r.roe, locale), r: n(Math.abs(r.roe)), m: r.market === null ? "" : fill(t.roeMarket, { v: signed(r.market) }) });
  return { text: head + tail, read: t.read.result };
}
