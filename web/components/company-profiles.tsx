"use client";

import { useMemo } from "react";
import { DataTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { fmtNumber, type SiteLocale, colon } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { RULES, companyProfiles, groupedYears, profileSummary, type CompanyProfile } from "@/lib/profiles";
import type { SectorBranches } from "@/lib/types";
import { intIn, oneOf, useUrlState } from "@/lib/url-state";

/** Profils des compagnies selon le poids de leurs branches (règles publiées), pour un exercice au choix. */
export function CompanyProfiles({ locale, data, names }: { locale: SiteLocale; data: SectorBranches; names: Record<number, string> }) {
  const d = getDict(locale);
  const p = getPlusDict(locale).profiles;
  const yearsList = data.annees.map((y) => y.annee);
  const [annee, setAnnee] = useUrlState("profil-annee", yearsList.at(-1) ?? 0, intIn(yearsList));
  const [vue, setVue] = useUrlState("profil-vue", "societe", oneOf(["societe", "groupe"] as const));
  const grouped = useMemo(() => groupedYears(data.annees), [data.annees]);
  const years = vue === "groupe" ? grouped.years : data.annees;
  const list = useMemo(() => companyProfiles(years, annee), [years, annee]);
  const groupsShown = vue === "groupe" ? list.filter((c) => grouped.members[c.cle]).map((c) => c.libelle) : [];
  const summary = profileSummary(list);
  const year = data.annees.find((y) => y.annee === annee);
  if (!year) return null;
  const n = (v: number | null) => (v === null ? "—" : fmtNumber(v, locale, 1) ?? d.na);
  const nom = (c: CompanyProfile) => (vue === "groupe" && grouped.members[c.cle] ? c.libelle : null)
    ?? (c.company_id !== null ? names[c.company_id] : null) ?? c.libelle;
  const other = (c: CompanyProfile) => {
    const known = [c.shares.auto, c.shares.sante, c.shares.vie].reduce<number>((a, x) => a + (x ?? 0), 0);
    return Math.max(0, 100 - known);
  };
  return (
    <section aria-labelledby="profiles-title" className="space-y-4" data-testid="company-profiles">
      <div>
        <h2 id="profiles-title" className="font-display text-2xl font-semibold tracking-tight">{p.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">{p.intro}</p>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <Select id="profile-year" label={p.year} value={annee} onChange={(e) => setAnnee(Number(e.target.value))}>
          {[...yearsList].reverse().map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <Segmented label={p.view} value={vue} onChange={setVue}
          options={[{ value: "societe", label: p.bySociety }, { value: "groupe", label: p.byGroup }]} />
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="profiles-summary">
        {summary.map((s) => (
          <li key={s.profile} className="rounded-xl border border-line bg-surface p-4 shadow-xs">
            <p className="font-medium">{p.names[s.profile]}</p>
            <p className="mt-1 text-sm text-ink-2 tabular">{fill(p.summary, { n: s.n, w: n(s.weight) })}</p>
          </li>
        ))}
      </ul>
      <Card>
        <CardHeader><div><CardTitle>{fill(p.tableTitle, { y: annee })}</CardTitle><CardDescription>{getPlusDict(locale).branches.title}</CardDescription></div></CardHeader>
        <div data-testid="profiles-table">
          <DataTable caption={fill(p.tableTitle, { y: annee })} exportLabel={d.exportLabel} filename={`profils-${vue === "groupe" ? "groupes-" : ""}${annee}`}
            columns={[{ label: p.company }, { label: p.profile }, { label: p.auto, numeric: true }, { label: p.sante, numeric: true },
              { label: p.vie, numeric: true }, { label: p.other, numeric: true }]}
            rows={list.map((c) => [
              c.company_id !== null ? { raw: nom(c), text: nom(c), href: `/${locale}/compagnies/${c.company_id}/`, internal: true } : { raw: nom(c), text: nom(c) },
              { raw: p.names[c.profile], text: c.before ? `${p.names[c.profile]} (${fill(p.changed, { y: c.before.annee, p: p.names[c.before.profile] })})` : p.names[c.profile] },
              { raw: c.shares.auto, text: n(c.shares.auto) }, { raw: c.shares.sante, text: n(c.shares.sante) },
              { raw: c.shares.vie, text: n(c.shares.vie) }, { raw: other(c), text: n(other(c)) },
            ])} />
        </div>
        <p className="mt-3 max-w-3xl text-sm text-ink-2" data-testid="profiles-vie-note">{p.vieNote}</p>
        {groupsShown.length > 0 && (
          <p className="mt-2 max-w-3xl text-sm text-ink-2" data-testid="profiles-group-note">{fill(p.groupNote, { g: groupsShown.join(locale === "ar" ? "، " : ", ") })}</p>
        )}
        <details className="mt-3 text-sm" open>
          <summary className="cursor-pointer font-medium text-accent">{p.method}</summary>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-ink-2" data-testid="profiles-rules">
            {RULES.map((r) => <li key={r.profile}><span className="font-medium text-ink">{p.names[r.profile]}</span>{colon(locale)} {p.rules[r.profile]}</li>)}
          </ol>
        </details>
        <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(year.url, year.page)} page={year.page} calculated />
      </Card>
    </section>
  );
}

/** Une phrase pour la fiche d'une société : son profil au dernier exercice où elle figure. */
export function OwnProfile({ locale, data, cle }: { locale: SiteLocale; data: SectorBranches; cle: string }) {
  const p = getPlusDict(locale).profiles;
  for (const y of [...data.annees].reverse()) {
    const c = companyProfiles(data.annees, y.annee).find((x) => x.cle === cle);
    if (c) return (
      <p className="text-sm" data-testid="own-profile">
        <span className="font-medium">{fill(p.own, { y: y.annee, p: p.names[c.profile] })}</span>{" "}
        <span className="text-ink-2">{fill(p.ownRule, { r: p.rules[c.profile] })}</span>
      </p>
    );
  }
  return null;
}
