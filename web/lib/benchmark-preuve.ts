/** Preuve d'un ratio : chaque montant, sa page dans le document officiel, et le calcul écrit en entier. */
import { evaluate, type Benchmark, type Entite, type Indicateur, type SourceRef } from "./benchmark";
import { POSTE_EN } from "./data-labels";
import type { SiteLocale } from "./format";
import { exportEn } from "./benchmark-export-en";
import { benchBranchEn } from "./i18n-benchmark-en";

export interface LignePreuve { code: string; cote: "haut" | "bas"; signe: 1 | -1; nom: string; annee: number; montant: number | null; unite: "dt" | "nb"; sources: SourceRef[] }
export interface Preuve { lignes: LignePreuve[]; haut: number | null; bas: number | null; coef: number; resultat: number | null }

const PREC = /_1$/;
const DIVERS: Record<string, [string, string, string]> = {
  EFF: ["Effectif", "عدد الأعوان", "Headcount"],
  PERS: ["Charges de personnel", "أعباء الأعوان", "Personnel expenses"],
  CPN: ["Total des charges par nature", "مجموع الأعباء حسب الطبيعة", "Total expenses by nature"],
  "SOL.C": ["Marge de solvabilité constituée (estimation)", "هامش الملاءة المكوَّن (تقدير)", "Available solvency margin (estimate)"],
  "SOL.E": ["Marge de solvabilité minimale (estimation)", "هامش الملاءة الأدنى (تقدير)", "Minimum solvency margin (estimate)"],
};
const MARCHE: [string, string, string] = ["Primes du marché, FTUSA", "أقساط السوق، الجامعة", "Market premiums, FTUSA"];
const SOCIETE: [string, string, string] = ["Primes de la société, FTUSA", "أقساط الشركة، الجامعة", "Company premiums, FTUSA"];
const LANG: Record<SiteLocale, 0 | 1 | 2> = { fr: 0, ar: 1, en: 2 };

/** Nom d'un poste dans la langue de la page ; le code si aucun libellé n'est connu. */
export function nomPoste(b: Benchmark, code: string, locale: SiteLocale): string {
  const k = code.replace(PREC, ""), i = LANG[locale];
  if (DIVERS[k]) return DIVERS[k][i];
  const marche = k.startsWith("M.");
  if (marche || k.startsWith("F.")) {
    const br = k.replace(/^(M\.)?F\./, "");
    const nom = locale === "en" ? benchBranchEn(br) : b.libelles[`F.${br}`]?.[locale]?.split(" — ")[1];
    return `${(marche ? MARCHE : SOCIETE)[i]}${nom ? ` — ${nom}` : ""}`;
  }
  if (locale !== "en") return b.libelles[k]?.[locale] ?? k;
  if (POSTE_EN[k]) return POSTE_EN[k][0];
  const [br, el] = k.split(".") as [string, string | undefined];
  const rows = exportEn.rows as Record<string, string>;
  return el ? `${el === "chc" ? "Ceded claims" : rows[el] ?? el} — ${benchBranchEn(br) ?? br}` : k;
}

export function preuve(b: Benchmark, e: Entite, ind: Indicateur, year: number, locale: SiteLocale): Preuve {
  const a = e.annees[String(year)], v: Record<string, number | undefined> = { ...(b.marche[String(year)] ?? {}), ...(a?.v ?? {}) };
  const srcDe = (code: string): SourceRef[] => {
    const prec = PREC.test(code), k = code.replace(PREC, "");
    const src = e.annees[String(prec ? year - 1 : year)]?.src ?? {};
    // le total du marché et les primes de la société viennent de la même page du rapport de la FTUSA
    const refs = src[k.replace(/^M\./, "")] ?? [];
    return refs.flatMap(([d, p]) => (b.documents[d] ? [{ url: b.documents[d]!, page: p }] : []));
  };
  const ligne = (cote: "haut" | "bas", signe: 1 | -1) => (code: string): LignePreuve => ({
    code, cote, signe, nom: nomPoste(b, code, locale), annee: PREC.test(code) ? year - 1 : year, montant: v[code] ?? null,
    unite: code.startsWith("EFF") ? "nb" : "dt", sources: srcDe(code),
  });
  const lignes = [...ind.num.map(ligne("haut", 1)), ...ind.moins.map(ligne("haut", -1)), ...ind.den.map(ligne("bas", 1)), ...ind.den_moins.map(ligne("bas", -1))];
  const somme = (c: "haut" | "bas") => {
    const l = lignes.filter((x) => x.cote === c);
    return !l.length || l.some((x) => x.montant === null) ? null : l.reduce((s, x) => s + x.signe * x.montant!, 0);
  };
  const bas = somme("bas");
  return { lignes, haut: somme("haut"), bas: bas === null ? null : bas * ind.coef, coef: ind.coef, resultat: evaluate(ind, v) };
}

export interface PreuveDict { open: string; title: string; top: string; bottom: string; half: string; result: string; formula: string; doc: string; noDoc: string; missing: string; zero: string; estimate: string; close: string; dt: string; copy: string; copied: string; previous: string; group: string }
export const PREUVE_TXT: Record<SiteLocale, PreuveDict> = {
  fr: { open: "Voir la preuve du calcul", title: "Preuve du calcul", top: "On divise", bottom: "Par", half: "moyenne de deux exercices : total divisé par 2", result: "Résultat", formula: "Calcul", doc: "Document officiel", noDoc: "calculé à partir des montants publiés", missing: "non disponible", zero: "activité non exercée par la société", estimate: "Estimation de l'observatoire : la méthode est dans l'onglet Méthode.", close: "Fermer", dt: "DT", copy: "Copier la preuve", copied: "Copié", previous: "exercice {y}", group: "Groupe : somme des comptes publiés de chaque société, un document par société." },
  ar: { open: "عرض إثبات الحساب", title: "إثبات الحساب", top: "نقسم", bottom: "على", half: "معدل سنتين: المجموع مقسوم على 2", result: "النتيجة", formula: "الحساب", doc: "الوثيقة الرسمية", noDoc: "محسوب من المبالغ المنشورة", missing: "غير متوفر", zero: "نشاط لا تمارسه الشركة", estimate: "تقدير المرصد: المنهجية في خانة المنهجية.", close: "إغلاق", dt: "د.ت", copy: "نسخ الإثبات", copied: "تم النسخ", previous: "سنة {y}", group: "مجمع: مجموع الحسابات المنشورة لكل شركة، وثيقة لكل شركة." },
  en: { open: "See the proof of the calculation", title: "Proof of the calculation", top: "Divide", bottom: "By", half: "average of two years: total divided by 2", result: "Result", formula: "Calculation", doc: "Official document", noDoc: "calculated from the published amounts", missing: "not available", zero: "business not written by the company", estimate: "Estimate by the observatory: see the Method tab.", close: "Close", dt: "TND", copy: "Copy the proof", copied: "Copied", previous: "year {y}", group: "Group: sum of each company's published accounts, one document per company." },
};
