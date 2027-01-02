import { rateLabel } from "@/lib/data-labels";
import { fmtDate, fmtMonth, fmtNumber, toNumber, type SiteLocale } from "@/lib/format";
import type { Rate, SourceStatus } from "@/lib/types";

/** Ce que chaque organisme alimente sur la page « Taux et économie ». */
const GROUPS = [
  { ids: ["bct_indicateurs", "bct_cours", "bct_tmm", "bct_taux_directeur"], codes: ["TMM", "TM_JOUR", "FX_EUR", "FX_USD"],
    name: { fr: "la Banque centrale de Tunisie (BCT)", ar: "البنك المركزي التونسي", en: "the Central Bank of Tunisia (BCT)" } },
  { ids: ["ins_ipc"], codes: ["IPC_GLISSEMENT"],
    name: { fr: "l'Institut national de la statistique (INS)", ar: "المعهد الوطني للإحصاء", en: "the National Institute of Statistics (INS)" } },
] as const;

const TEXT = {
  fr: { down: "Le site de {n} ne répond pas.", maint: "Le site de {n} est en maintenance.", last: "Dernière lecture réussie : {d}.", kept: "Dernières valeurs publiées :",
    auto: "L'observatoire réessaie automatiquement toutes les deux heures environ et se mettra à jour au retour du site." },
  ar: { down: "موقع {n} لا يستجيب.", maint: "موقع {n} في صيانة.", last: "آخر قراءة ناجحة: {d}.", kept: "آخر القيم المنشورة:",
    auto: "يعيد المرصد المحاولة تلقائيًا كل ساعتين تقريبًا، وسيُحدَّث عند عودة الموقع." },
  en: { down: "The website of {n} is not responding.", maint: "The website of {n} is under maintenance.", last: "Last successful reading: {d}.", kept: "Latest published values:",
    auto: "The observatory retries automatically about every two hours and will update when the website is back." },
} as const;

/** Prévient le lecteur quand une source officielle est fermée : les valeurs affichées sont alors les dernières connues. */
export function RatesOutage({ locale, rates, sources }: { locale: SiteLocale; rates: Record<string, Rate>; sources: SourceStatus[] }) {
  const x = TEXT[locale];
  const groups = GROUPS.flatMap((g) => {
    const down = sources.filter((s) => (g.ids as readonly string[]).includes(s.id) && (s.statut === "en_panne" || s.statut === "bloquee"));
    if (!down.length) return [];
    const ok = down.map((s) => s.dernier_succes).filter((s): s is string => Boolean(s)).sort()[0];
    const values = g.codes.flatMap((c) => {
      const l = rates[c]?.derniere;
      const v = fmtNumber(toNumber(l?.valeur), locale, c.startsWith("FX_") ? 4 : 2);
      return l && v ? [{ code: c, label: rateLabel(c, rates[c], locale) || c, value: v, unit: rates[c]?.unite === "%" ? "%" : "TND", date: rates[c]?.frequence === "mensuelle" ? fmtMonth(l.date, locale) : fmtDate(l.date, locale) }] : [];
    });
    return [{ name: g.name[locale], maint: down.some((s) => s.message?.startsWith("site en maintenance")), ok: fmtDate(ok, locale), values }];
  });
  if (!groups.length) return null;
  return (
    <aside role="note" data-testid="rates-outage" className="mb-6 space-y-3 rounded-xl border border-line bg-surface p-4 text-sm text-ink-2">
      {groups.map((g) => (
        <div key={g.name} className="space-y-1">
          <p className="font-semibold text-ink">{(g.maint ? x.maint : x.down).replace("{n}", g.name)}</p>
          <p>{g.ok ? `${x.last.replace("{d}", g.ok)} ` : ""}{x.kept}</p>
          <ul className="list-disc space-y-0.5 ps-5">
            {g.values.map((v) => <li key={v.code}>{v.label}{locale === "fr" ? "\u00a0: " : ": "}<bdi className="tabular font-semibold text-ink">{v.value}{"\u00a0"}{v.unit}</bdi> (<bdi>{v.date}</bdi>)</li>)}
          </ul>
        </div>
      ))}
      <p>{x.auto}</p>
    </aside>
  );
}
