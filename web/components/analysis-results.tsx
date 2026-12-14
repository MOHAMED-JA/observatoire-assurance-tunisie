"use client";

// Vue « Résultats vie et non vie » : montants publiés tels quels, chacun relié à sa page du PDF.
import { DataTable, type Cell } from "./data-table";
import { Select } from "./ui/select";
import type { MarketViewProps } from "./analysis-market";
import { fmtMDT, pageUrl } from "@/lib/analysis";
import { toNumber } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getToolsDict } from "@/lib/i18n-analysis";
import { SPLIT_CODES, splitCells } from "@/lib/result-split";
import type { AnalysisExercise } from "@/lib/types";
import { intIn, useUrlState } from "@/lib/url-state";

export function ResultsSplit({ locale, data, year, companies }: MarketViewProps) {
  const d = getDict(locale);
  const s = getToolsDict(locale).split;
  const listed = data.societes.filter((x) => companies.has(x.company_id) && x.exercices.length)
    .sort((a, b) => companies.get(a.company_id)!.nom.localeCompare(companies.get(b.company_id)!.nom, "fr"));
  const [cid, setCid] = useUrlState<number>("resultats-societe", 0, intIn([0, ...listed.map((x) => x.company_id)]), String);
  const one = listed.find((x) => x.company_id === cid);

  const amounts = (ex: AnalysisExercise): Cell[] => {
    const c = splitCells(ex);
    return SPLIT_CODES.map((k) => {
      const v = c[k];
      if (v === "none") return { raw: s.none, text: s.none };
      if (v === null) return { raw: null, text: d.na };
      const n = toNumber(v.valeur);
      return { raw: n === null ? null : Math.round(n / 1e3) / 1e3, text: `${fmtMDT(v.valeur, locale)} · ${s.page} ${v.page ?? "?"}`,
        href: pageUrl(ex.url_document, v.page) };
    });
  };
  const nom = (id: number) => companies.get(id)!.nom;
  const rows: Cell[][] = one
    ? [...one.exercices].sort((a, b) => b.annee - a.annee).map((ex) => [{ raw: ex.annee, text: String(ex.annee) }, ...amounts(ex)])
    : listed.flatMap((x) => {
      const ex = x.exercices.find((e) => e.annee === year);
      return ex ? [[{ raw: nom(x.company_id), text: nom(x.company_id), href: `/${locale}/compagnies/${x.company_id}/`, internal: true }, ...amounts(ex)]] : [];
    });
  const columns = [{ label: one ? s.year : s.company }, ...SPLIT_CODES.map((k) => ({ label: `${s.cols[k]} (${d.unitMDT})`, numeric: true }))];

  return (
    <div data-testid="view-resultats">
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <Select id="an-split-company" label={s.company} value={cid} onChange={(e) => setCid(Number(e.target.value))}>
          <option value={0}>{s.all}</option>
          {listed.map((x) => <option key={x.company_id} value={x.company_id}>{nom(x.company_id)}</option>)}
        </Select>
        <p className="pb-2 text-xs text-ink-2">{s.unit}</p>
      </div>
      {rows.length ? (
        <DataTable columns={columns} rows={rows} exportLabel={d.exportLabel}
          caption={one ? t(s.captionCompany, { nom: nom(one.company_id) }) : t(s.caption, { annee: year })}
          filename={one ? `resultats-vie-non-vie-${companies.get(one.company_id)!.cle.toLowerCase()}` : `resultats-vie-non-vie-${year}`} />
      ) : <p className="text-sm text-ink-2" data-testid="split-empty">{s.empty}</p>}
      <p className="mt-4 max-w-3xl text-sm text-ink" data-testid="split-note">{s.note}</p>
      <p className="mt-2 max-w-3xl text-xs text-ink-2">{s.noteMissing}</p>
    </div>
  );
}
