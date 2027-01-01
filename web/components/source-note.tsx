import { ExternalLink } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import { fmtDate, fmtDateTime, colon } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { Badge } from "./ui/badge";

export const SOURCE_LABELS: Record<string, Record<SiteLocale, string>> = {
  bct_indicateurs: { fr: "BCT", ar: "البنك المركزي التونسي", en: "BCT" },
  bct_cours: { fr: "BCT", ar: "البنك المركزي التونسي", en: "BCT" },
  bct_tmm: { fr: "BCT", ar: "البنك المركزي التونسي", en: "BCT" },
  bct_taux_directeur: { fr: "BCT", ar: "البنك المركزي التونسي", en: "BCT" },
  ins_ipc: { fr: "INS", ar: "المعهد الوطني للإحصاء", en: "INS" },
  ins_pib: { fr: "INS, comptes de la Nation", ar: "المعهد الوطني للإحصاء، الحسابات القومية", en: "INS, national accounts" },
  bvmt: { fr: "Bourse de Tunis", ar: "بورصة تونس", en: "Tunis Stock Exchange" },
  cmf_indic_trim: { fr: "CMF", ar: "هيئة السوق المالية", en: "CMF" },
  cmf_rapports: { fr: "CMF", ar: "هيئة السوق المالية", en: "CMF" },
  cmf_communiques: { fr: "CMF, communiqués des sociétés", ar: "هيئة السوق المالية، بلاغات الشركات", en: "CMF, company announcements" },
  cmf_ape: { fr: "CMF", ar: "هيئة السوق المالية", en: "CMF" },
  cmf_etats: { fr: "CMF, états financiers", ar: "هيئة السوق المالية، القوائم المالية", en: "CMF, financial statements" },
  cga_stats: { fr: "CGA", ar: "الهيئة العامة للتأمين", en: "CGA" },
  cga_rapports: { fr: "CGA", ar: "الهيئة العامة للتأمين", en: "CGA" },
  cga_actualites: { fr: "CGA", ar: "الهيئة العامة للتأمين", en: "CGA" },
  ftusa_actualites: { fr: "FTUSA", ar: "الجامعة التونسية لشركات التأمين", en: "FTUSA" },
  societes_actualites: { fr: "Compagnies et courtiers", ar: "الشركات والوسطاء", en: "Insurers and brokers" },
  cga_agents: { fr: "CGA, rapport annuel", ar: "الهيئة العامة للتأمين، التقرير السنوي", en: "CGA, annual report" },
  cga_reglementation: { fr: "CGA, cadre légal", ar: "الهيئة العامة للتأمين، الإطار القانوني", en: "CGA, legal framework" },
  ftusa_reglementation: { fr: "FTUSA, cadre institutionnel", ar: "الجامعة التونسية لشركات التأمين، الإطار التشريعي", en: "FTUSA, institutional framework" },
  jibaya_codes: { fr: "jibaya.tn, ministère des Finances", ar: "jibaya.tn، وزارة المالية", en: "jibaya.tn, Ministry of Finance" },
  finances_lois: { fr: "Ministère des Finances, lois de finances", ar: "وزارة المالية، قوانين المالية", en: "Ministry of Finance, finance laws" },
  transport_reglementation: { fr: "Ministère du Transport", ar: "وزارة النقل", en: "Ministry of Transport" },
  bna_documents: { fr: "BNA (copie non officielle)", ar: "البنك الوطني الفلاحي (نسخة غير رسمية)", en: "BNA (unofficial copy)" },
  jort_lapresse: { fr: "JORT, copie mise en ligne par La Presse", ar: "الرائد الرسمي، نسخة نشرتها جريدة لابراس", en: "Official Gazette (JORT), copy posted by La Presse" },
  ftusa_rapport: { fr: "FTUSA", ar: "الجامعة التونسية لشركات التأمين", en: "FTUSA" },
  ftusa_secteur: { fr: "FTUSA, rapport annuel", ar: "الجامعة التونسية لشركات التأمين، التقرير السنوي", en: "FTUSA, annual report" },
  acaps_maroc: { fr: "ACAPS (Maroc)", ar: "هيئة مراقبة التأمينات والاحتياط الاجتماعي (المغرب)", en: "ACAPS (Morocco)" },
  fmi_algerie: { fr: "FMI, PIB de l'Algérie (communiqué de septembre 2026)", ar: "صندوق النقد الدولي، الناتج المحلي للجزائر (بيان سبتمبر 2026)", en: "IMF, GDP of Algeria (September 2026 press release)" },
  ons_algerie: { fr: "ONS (Algérie), comptes économiques", ar: "الديوان الوطني للإحصائيات (الجزائر)، الحسابات الاقتصادية", en: "ONS (Algeria), economic accounts" },
  cna_algerie: { fr: "CNA (Algérie), note de conjoncture", ar: "المجلس الوطني للتأمينات (الجزائر)، مذكرة الظرف", en: "CNA (Algeria), market note" },
  cna_chiffres: { fr: "CNA (Algérie), « L'assurance algérienne en chiffres »", ar: "المجلس الوطني للتأمينات (الجزائر)، «التأمين الجزائري بالأرقام»", en: "CNA (Algeria), “L'assurance algérienne en chiffres”" },
  sites_rapports: { fr: "Site de la société", ar: "موقع الشركة", en: "Company website" },
};

export function sourceLabel(id: string, locale: SiteLocale): string {
  return SOURCE_LABELS[id]?.[locale] ?? id;
}

/** Ligne de traçabilité : source, lien du document, dates de publication et de collecte. */
export function SourceNote({ locale, sourceId, url, published, collected, page, calculated }: {
  locale: SiteLocale; sourceId: string; url?: string | null; published?: string | null; collected?: string | null;
  page?: number | null; calculated?: boolean;
}) {
  const d = getDict(locale);
  const parts: string[] = [];
  if (published) parts.push(`${d.published} ${fmtDate(published, locale)}`);
  if (collected) parts.push(`${d.collected} ${fmtDateTime(collected, locale)}`);
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
      <span>{d.source}{colon(locale)}</span>
      {url ? (
        <a href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline">
          {sourceLabel(sourceId, locale)}{page ? ` (${d.page} ${page})` : ""}<ExternalLink size={12} aria-hidden />
        </a>
      ) : <span>{sourceLabel(sourceId, locale)}</span>}
      {parts.map((x) => <span key={x}>{x}</span>)}
      {calculated && <Badge variant="calc" title={d.calculatedTitle}>{d.calculated}</Badge>}
    </p>
  );
}
