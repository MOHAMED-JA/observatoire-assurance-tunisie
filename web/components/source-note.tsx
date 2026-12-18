import { ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/format";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { Badge } from "./ui/badge";

export const SOURCE_LABELS: Record<string, { fr: string; ar: string }> = {
  bct_indicateurs: { fr: "BCT", ar: "البنك المركزي التونسي" },
  bct_cours: { fr: "BCT", ar: "البنك المركزي التونسي" },
  bct_tmm: { fr: "BCT", ar: "البنك المركزي التونسي" },
  bct_taux_directeur: { fr: "BCT", ar: "البنك المركزي التونسي" },
  ins_ipc: { fr: "INS", ar: "المعهد الوطني للإحصاء" },
  ins_pib: { fr: "INS, comptes de la Nation", ar: "المعهد الوطني للإحصاء، الحسابات القومية" },
  bvmt: { fr: "Bourse de Tunis", ar: "بورصة تونس" },
  cmf_indic_trim: { fr: "CMF", ar: "هيئة السوق المالية" },
  cmf_rapports: { fr: "CMF", ar: "هيئة السوق المالية" },
  cmf_ape: { fr: "CMF", ar: "هيئة السوق المالية" },
  cmf_etats: { fr: "CMF, états financiers", ar: "هيئة السوق المالية، القوائم المالية" },
  cga_stats: { fr: "CGA", ar: "الهيئة العامة للتأمين" },
  cga_rapports: { fr: "CGA", ar: "الهيئة العامة للتأمين" },
  cga_agents: { fr: "CGA, rapport annuel", ar: "الهيئة العامة للتأمين، التقرير السنوي" },
  cga_reglementation: { fr: "CGA, cadre légal", ar: "الهيئة العامة للتأمين، الإطار القانوني" },
  ftusa_reglementation: { fr: "FTUSA, cadre institutionnel", ar: "الجامعة التونسية لشركات التأمين، الإطار التشريعي" },
  jibaya_codes: { fr: "jibaya.tn, ministère des Finances", ar: "jibaya.tn، وزارة المالية" },
  finances_lois: { fr: "Ministère des Finances, lois de finances", ar: "وزارة المالية، قوانين المالية" },
  transport_reglementation: { fr: "Ministère du Transport", ar: "وزارة النقل" },
  bna_documents: { fr: "BNA (copie non officielle)", ar: "البنك الوطني الفلاحي (نسخة غير رسمية)" },
  jort_lapresse: { fr: "JORT, copie mise en ligne par La Presse", ar: "الرائد الرسمي، نسخة نشرتها جريدة لابراس" },
  ftusa_rapport: { fr: "FTUSA", ar: "الجامعة التونسية لشركات التأمين" },
  ftusa_secteur: { fr: "FTUSA, rapport annuel", ar: "الجامعة التونسية لشركات التأمين، التقرير السنوي" },
  acaps_maroc: { fr: "ACAPS (Maroc)", ar: "هيئة مراقبة التأمينات والاحتياط الاجتماعي (المغرب)" },
  ons_algerie: { fr: "ONS (Algérie), comptes économiques", ar: "الديوان الوطني للإحصائيات (الجزائر)، الحسابات الاقتصادية" },
  cna_algerie: { fr: "CNA (Algérie), note de conjoncture", ar: "المجلس الوطني للتأمينات (الجزائر)، مذكرة الظرف" },
  cna_chiffres: { fr: "CNA (Algérie), « L'assurance algérienne en chiffres »", ar: "المجلس الوطني للتأمينات (الجزائر)، «التأمين الجزائري بالأرقام»" },
  sites_rapports: { fr: "Site de la société", ar: "موقع الشركة" },
};

export function sourceLabel(id: string, locale: Locale): string {
  return SOURCE_LABELS[id]?.[locale] ?? id;
}

/** Ligne de traçabilité : source, lien du document, dates de publication et de collecte. */
export function SourceNote({ locale, sourceId, url, published, collected, page, calculated }: {
  locale: Locale; sourceId: string; url?: string | null; published?: string | null; collected?: string | null;
  page?: number | null; calculated?: boolean;
}) {
  const d = getDict(locale);
  const parts: string[] = [];
  if (published) parts.push(`${d.published} ${fmtDate(published, locale)}`);
  if (collected) parts.push(`${d.collected} ${fmtDateTime(collected, locale)}`);
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
      <span>{d.source} :</span>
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
