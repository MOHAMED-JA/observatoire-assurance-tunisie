"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { CompanyLogo } from "./company-logo";
import { Select } from "./ui/select";
import { pctSign, fmtDate, fmtNumber, pctChange, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getVeilleDict } from "@/lib/i18n-veille";
import type { EfDocument, ReadStatus, TrimDocument } from "@/lib/types";
import { useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

export interface VeilleCompany { id: number; nom: string; cle: string; logo: string | null }

type Props =
  | { kind: "ef"; docs: EfDocument[]; locale: Locale; companies: VeilleCompany[] }
  | { kind: "trim"; docs: TrimDocument[]; locale: Locale; companies: VeilleCompany[] };

type Reading = "all" | "read" | "unread";
type Nature = "all" | "annuel" | "intermediaire";
const PAGE = 60;
const EF_KEYS = ["primes_emises", "resultat_technique", "resultat_net", "fonds_propres", "total_bilan"] as const;
const TRIM_KEYS = ["primes_emises", "primes_cedees", "sinistres_regles", "produits_placements"] as const;

const STATUS_TONE: Record<ReadStatus, string> = {
  lu: "bg-good/12 text-good-ink",
  partiel: "bg-[color-mix(in_oklab,var(--series-3)_16%,transparent)] text-ink",
  non_lu: "bg-surface-2 text-ink-2 ring-1 ring-line",
  non_repris: "bg-surface-2 text-ink-2 ring-1 ring-line",
};
const STATUS_ICON: Record<ReadStatus, string> = { lu: "✓", partiel: "◐", non_lu: "–", non_repris: "–" };
const hasFigures = (s: ReadStatus) => s === "lu" || s === "partiel";

/** Liste filtrable des documents déposés au CMF : états financiers annuels ou indicateurs trimestriels.
 *  Tous les documents sont listés (lien officiel) ; les chiffres affichés sont ceux lus dans chaque document. */
export function CmfDocsExplorer(props: Props) {
  const { kind, locale, companies } = props;
  const docs: (EfDocument | TrimDocument)[] = props.docs;
  const d = getDict(locale);
  const v = getVeilleDict(locale);
  // filtres gardés dans l'adresse (préfixe ef- ou trim- : les deux listes partagent la page Veille)
  const any = (r: string) => (/^(all|[\w-]+)$/.test(r) ? r : undefined);
  const [company, setCompany] = useUrlState(`${kind}-societe`, "all", any);
  const [year, setYear] = useUrlState(`${kind}-annee`, "all", any);
  const [quarter, setQuarter] = useUrlState(`${kind}-trimestre`, "all", any);
  const [reading, setReading] = useUrlState<Reading>(`${kind}-lecture`, "all", (r) => (["all", "read", "unread"].includes(r) ? r as Reading : undefined));
  const [nature, setNature] = useUrlState<Nature>(`${kind}-nature`, "all", (r) => (["all", "annuel", "intermediaire"].includes(r) ? r as Nature : undefined));
  const [limit, setLimit] = useState(PAGE);

  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const withDocs = useMemo(() => companies.filter((c) => docs.some((x) => x.company_id === c.id))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr")), [companies, docs]);
  const years = useMemo(() => [...new Set(docs.map((x) => x.annee).filter((y): y is number => y !== null))]
    .sort((a, b) => b - a), [docs]);
  const shown = useMemo(() => docs.filter((x) =>
    (company === "all" || String(x.company_id) === company)
    && (year === "all" || String(x.annee) === year)
    && (quarter === "all" || ("trimestre" in x && String(x.trimestre) === quarter))
    && (nature === "all" || ("nature" in x && x.nature === nature))
    && (reading === "all" || (reading === "read" ? hasFigures(x.statut) : !hasFigures(x.statut)))), [docs, company, year, quarter, nature, reading]);
  const page = shown.slice(0, limit);
  // chiffres du même semestre de l'année précédente, pour comparer un semestre à un semestre
  const semesters = useMemo(() => {
    const m = new Map<string, Record<string, string | undefined>>();
    for (const x of docs) if ("nature" in x && x.nature === "intermediaire" && hasFigures(x.statut))
      m.set(`${x.company_id}|${x.periode}|${x.annee}`, x.chiffres as Record<string, string | undefined>);
    return m;
  }, [docs]);
  const groups = useMemo(() => {
    const g = new Map<number, (EfDocument | TrimDocument)[]>();
    for (const x of page) g.set(x.annee ?? 0, [...(g.get(x.annee ?? 0) ?? []), x]);
    return [...g.entries()];
  }, [page]);
  const active = company !== "all" || year !== "all" || quarter !== "all" || nature !== "all" || reading !== "all";
  const filter = (fn: () => void) => { fn(); setLimit(PAGE); };
  const id = `veille-${kind}`;

  // montants publiés en dinars (états financiers) ou en milliers de dinars (indicateurs) → millions de dinars
  const mdt = (raw: string | undefined) => {
    const n = toNumber(raw);
    return n === null ? null : fmtNumber(n / (kind === "ef" ? 1e6 : 1e3), locale, 1);
  };
  const readingOptions: [Reading, string, number][] = [
    ["all", v.readingAll, docs.length],
    ["read", v.readingRead, docs.filter((x) => hasFigures(x.statut)).length],
    ["unread", v.readingUnread, docs.filter((x) => !hasFigures(x.statut)).length],
  ];
  const natureOptions: [Nature, string, number][] = [
    ["all", v.natureAll, docs.length],
    ["annuel", v.natureAnnual, docs.filter((x) => "nature" in x && x.nature === "annuel").length],
    ["intermediaire", v.natureInterim, docs.filter((x) => "nature" in x && x.nature === "intermediaire").length],
  ];
  const chips = <T extends string>(label: string, options: [T, string, number][], value: T, set: (v: T) => void) => (
    <div role="radiogroup" aria-label={label} className="col-span-2 space-y-1.5">
      <span className="text-xs font-medium text-ink-2">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([val, l, n]) => (
          <button key={val} type="button" role="radio" aria-checked={value === val} onClick={() => filter(() => set(val))}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors cursor-pointer",
              value === val ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink hover:border-accent")}>
            {l}<span className={cn("tabular text-xs", value === val ? "opacity-80" : "text-ink-2")}>{n}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="grid grid-cols-2 gap-x-3 gap-y-4 lg:sticky lg:top-24 lg:block lg:space-y-5 lg:self-start" aria-label={v.tabs[kind === "ef" ? "etats" : "indicateurs"]}>
        <Select id={`${id}-company`} label={v.company} value={company} onChange={(e) => filter(() => setCompany(e.target.value))} className="w-full">
          <option value="all">{v.allCompanies}</option>
          {withDocs.map((c) => <option key={c.id} value={String(c.id)}>{c.nom}</option>)}
        </Select>
        <Select id={`${id}-year`} label={v.year} value={year} onChange={(e) => filter(() => setYear(e.target.value))} className="w-full">
          <option value="all">{v.allYears}</option>
          {years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
        </Select>
        {kind === "trim" && (
          <Select id={`${id}-quarter`} label={v.quarter} value={quarter} onChange={(e) => filter(() => setQuarter(e.target.value))} className="w-full">
            <option value="all">{v.allQuarters}</option>
            {[1, 2, 3, 4].map((q) => <option key={q} value={String(q)}>T{q}</option>)}
          </Select>
        )}
        {kind === "ef" && chips(v.nature, natureOptions, nature, setNature)}
        {chips(v.reading, readingOptions, reading, setReading)}
        <button type="button" disabled={!active} data-testid={`${id}-reset`}
          onClick={() => filter(() => { setCompany("all"); setYear("all"); setQuarter("all"); setNature("all"); setReading("all"); })}
          className={cn("h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm transition-colors hover:border-accent disabled:opacity-40 cursor-pointer disabled:cursor-default",
            active ? "inline-flex" : "hidden lg:inline-flex")}>
          <RotateCcw size={14} aria-hidden />{v.reset}
        </button>
      </aside>

      <div className="min-w-0">
        <p className="mb-3 text-sm text-ink-2" aria-live="polite" data-testid={`${id}-count`}>{t(v.count, { n: shown.length })}</p>
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-2">{v.noMatch}</p>
        ) : (
          <div className="space-y-6" data-testid={`${id}-list`}>
            {groups.map(([annee, list]) => (
              <section key={annee} aria-label={annee ? `${v.year} ${annee}` : d.na}>
                <h2 className="mb-2 flex items-center gap-3 font-display text-sm font-medium text-ink-2">
                  <span className="tabular">{annee || "—"}</span><span className="h-px flex-1 bg-line" aria-hidden />
                </h2>
                <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                  {list.map((x) => {
                    const c = x.company_id ? byId.get(x.company_id) : undefined;
                    const nom = c?.nom ?? x.societe;
                    const isTrim = "trimestre" in x;
                    const title = isTrim ? t(v.trimTitle, { t: x.trimestre, annee: x.annee })
                      : x.nature === "intermediaire"
                        ? (x.annee ? t(v.efInterimTitle, { periode: x.periode, annee: x.annee }) : t(v.efInterimNoYear, { periode: x.periode }))
                        : x.annee ? t(v.efTitle, { annee: x.annee }) : v.efNoYear;
                    // sinistres : réglés si le document les donne, sinon la charge de sinistres (notion différente,
                    // libellé propre), sinon « sinistres réglés : non disponible »
                    const keys: readonly string[] = !isTrim ? EF_KEYS
                      : TRIM_KEYS.map((k) => k === "sinistres_regles" && !x.chiffres.sinistres_regles && x.chiffres.charges_sinistres ? "charges_sinistres" : k);
                    const labels: Record<string, string> = isTrim ? v.trim : v.ef;
                    const figures = x.chiffres as Record<string, string | undefined>;
                    const semester = !isTrim && x.nature === "intermediaire";
                    const prev = semester && x.annee ? semesters.get(`${x.company_id}|${x.periode}|${x.annee - 1}`) : undefined;
                    return (
                      <li key={x.url} className="px-4 py-3" data-testid={`${id}-item`}>
                        <div className="flex items-start gap-3">
                          {c ? <CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size="sm" />
                            : <CompanyLogo nom={nom} cle={x.societe} logo={null} size="sm" />}
                          <div className="min-w-0 flex-1">
                            <p className="font-medium leading-snug">{nom}</p>
                            <a href={x.url} target="_blank" rel="noopener" title={v.openPdf}
                              className="group inline-flex items-start gap-1 text-sm text-accent hover:underline">
                              <span>{title}</span>
                              <span className="sr-only"> — {v.openPdf}</span>
                              <ArrowUpRight size={14} className="mt-0.5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
                            </a>
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
                              <span title={v.statusHint[x.statut]}
                                className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium", STATUS_TONE[x.statut])}>
                                <span aria-hidden>{STATUS_ICON[x.statut]}</span>{v.status[x.statut]}
                              </span>
                              <span>{x.date_publication ? t(v.published, { date: fmtDate(x.date_publication, locale) ?? "" }) : v.noDate}</span>
                            </p>
                          </div>
                        </div>
                        {!hasFigures(x.statut) ? (
                          <p className="mt-2 text-xs text-ink-2 sm:ms-15">{v.statusHint[x.statut]}</p>
                        ) : (
                          <div className="mt-2 sm:ms-15">
                            {isTrim && <p className="mb-1 text-xs text-ink-2">{t(v.cumul, { fin: v.quarterEnd[x.trimestre] ?? "", annee: x.annee })}</p>}
                            {semester && <p className="mb-1 text-xs text-ink-2" data-testid={`${id}-semestre`}>{t(v.semester, { fin: v.semesterEnd[x.periode] ?? x.periode, annee: x.annee ?? "" })}</p>}
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3 xl:grid-cols-5">
                              {keys.map((k) => {
                                const val = mdt(figures[k]);
                                const ch = prev && x.annee ? pctChange(toNumber(figures[k]), toNumber(prev[k])) : null;
                                return (
                                  <div key={k} className="min-w-0">
                                    <dt className="truncate text-xs text-ink-2">{labels[k]}</dt>
                                    <dd className={cn("tabular text-sm", val === null ? "text-ink-2" : "font-medium")}>
                                      {val === null ? d.na : <>{val} <abbr title={v.unitLong} className="text-xs font-normal text-ink-2 no-underline">{v.unit}</abbr></>}
                                    </dd>
                                    {ch !== null && val !== null && x.annee && (
                                      <dd className="tabular text-xs text-ink-2">
                                        {t(v.vsPrevSemester, { pct: `${ch > 0 ? "+" : ch < 0 ? "−" : ""}${fmtNumber(Math.abs(ch), locale, 1)}${pctSign(locale)}`, annee: x.annee - 1 })}
                                      </dd>
                                    )}
                                  </div>
                                );
                              })}
                            </dl>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            {shown.length > limit && (
              <button type="button" onClick={() => setLimit((l) => l + PAGE)} data-testid={`${id}-more`}
                className="mx-auto flex h-10 items-center rounded-xl border border-line px-4 text-sm transition-colors hover:border-accent cursor-pointer">
                {t(v.more, { n: Math.min(PAGE, shown.length - limit) })}
              </button>
            )}
          </div>
        )}
        <p className="mt-4 text-xs text-ink-2">{v.source}</p>
      </div>
    </div>
  );
}
