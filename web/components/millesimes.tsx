"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { fmtDate, fmtPeriod, numberFormat, type Locale } from "@/lib/format";
import { getMillesimesDict } from "@/lib/i18n-millesimes";
import { corrections, dateParDefaut, enMDT, lignes, societes, type Millesimes, type Version } from "@/lib/millesimes";
import { useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";
import { measureLabel } from "@/lib/data-labels";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
const isDate = (raw: string) => (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : undefined);

function DocLink({ m, v, locale }: { m: Millesimes; v: Version | null; locale: Locale }) {
  const t = getMillesimesDict(locale);
  if (!v || v[2] === null) return <span className="text-ink-2">—</span>;
  const url = m.documents[v[2]]!;
  const nom = decodeURIComponent(url.split("/").pop() ?? url);
  return (
    <a href={v[3] ? `${url}#page=${v[3]}` : url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline" data-testid="ml-doc">
      <span dir="ltr" className="max-w-56 truncate">{nom}</span>{v[3] ? <span className="whitespace-nowrap">({fill(t.page, { p: v[3] })})</span> : null}<ExternalLink size={12} aria-hidden />
    </a>
  );
}

export function MillesimesExplorer({ locale, noms }: { locale: Locale; noms: Record<number, string> }) {
  const t = getMillesimesDict(locale);
  const [m, setM] = useState<Millesimes | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/donnees/millesimes.json`).then((r) => r.json()).then((j: Millesimes) => { if (alive) setM(j); }).catch(() => { if (alive) setErr(true); });
    return () => { alive = false; };
  }, []);
  const [code, setCode] = useUrlState("i", "primes_emises.total", (r) => r);
  const [societe, setSociete] = useUrlState<number>("s", 5, (r) => (Number.isInteger(Number(r)) ? Number(r) : undefined));
  const [date, setDate] = useUrlState<string>("d", "", isDate);
  const nf = (v: number) => numberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  const ind = m?.indicateurs.find((i) => i.code === code) ?? m?.indicateurs[0];
  const ids = useMemo(() => (m && ind ? societes(m, ind.code) : []), [m, ind]);
  const sid = ids.includes(societe) ? societe : ids[0];
  const d = date || (m ? dateParDefaut(m) : null) || "";
  const rows = useMemo(() => (m && ind && sid !== undefined && d ? lignes(m, ind.code, sid, d) : []), [m, ind, sid, d]);
  const recentes = useMemo(() => (m ? corrections(m).slice(0, 15) : []), [m]);
  const [tout, setTout] = useState(false);

  if (err) return <p className="text-sm text-ink-2">{t.erreur}</p>;
  if (!m || !ind) return <p className="text-sm text-ink-2">{t.chargement}</p>;
  const nom = (id: number) => noms[id] ?? `#${id}`;
  const lib = (c: string) => { const i = m.indicateurs.find((x) => x.code === c); return i ? measureLabel(i, locale) : c; };
  const unite = (c: string) => m.indicateurs.find((x) => x.code === c)?.unite ?? "";
  const val = (v: Version | null, c: string) => (v ? nf(enMDT(v[1], unite(c))) : null);
  // une petite correction peut disparaître à deux décimales : on ajoute des décimales jusqu'à la voir (6 au plus = 1 dinar)
  const paire = (a: Version, b: Version, c: string) => {
    const x = enMDT(a[1], unite(c)), y = enMDT(b[1], unite(c));
    for (let dg = 2; ; dg++) {
      const f = numberFormat(locale, { minimumFractionDigits: dg, maximumFractionDigits: dg }).format;
      if (f(x) !== f(y) || dg >= 6) return [f(x), f(y)];
    }
  };
  const visibles = tout ? rows : rows.slice(0, 12);

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-2" data-testid="ml-resume">
        {fill(t.resume, { r: m.nb_revisions, s: Object.keys(m.series).length, a: fmtDate(m.depuis, locale) ?? "—", b: fmtDate(m.jusqu_a, locale) ?? "—" })}
      </p>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
            {t.date}
            <input type="date" value={d} min={m.depuis ?? undefined} max={m.jusqu_a ?? undefined} onChange={(e) => e.target.value && setDate(e.target.value)}
              data-testid="ml-date" className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink shadow-xs hover:border-accent focus-visible:border-accent" />
          </label>
          <Select id="ml-societe" label={t.societe} value={String(sid ?? "")} onChange={(e) => setSociete(Number(e.target.value))} data-testid="ml-societe">
            {ids.map((id) => <option key={id} value={id}>{nom(id)}</option>)}
          </Select>
          <Select id="ml-indicateur" label={t.indicateur} value={ind.code} onChange={(e) => setCode(e.target.value)} data-testid="ml-indicateur">
            {m.indicateurs.map((i) => <option key={i.code} value={i.code}>{measureLabel(i, locale)}</option>)}
          </Select>
        </div>
        <p className="mt-3 text-xs text-ink-2">{t.enMDT}</p>
        {rows.length === 0 ? <p className="mt-4 text-sm text-ink-2">{t.aucune}</p> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm" data-testid="ml-table">
              <thead>
                <tr className="border-b border-line text-start text-xs text-ink-2">
                  <th scope="col" className="py-2 pe-3 text-start font-medium">{t.periode}</th>
                  <th scope="col" className="py-2 pe-3 text-end font-medium">{fill(t.aDate, { d: fmtDate(d, locale) ?? d })}</th>
                  <th scope="col" className="py-2 pe-3 text-end font-medium">{t.aujourdhui}</th>
                  <th scope="col" className="py-2 pe-3 text-end font-medium">{t.ecart}</th>
                  <th scope="col" className="py-2 text-start font-medium">{t.document}</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((r) => {
                  const corr = r.corrigee ? r.versions.find((v) => v[0] > d) : undefined;
                  const ecart = r.aDate ? enMDT(r.actuelle[1], unite(ind.code)) - enMDT(r.aDate[1], unite(ind.code)) : null;
                  return (
                    <tr key={r.periode} className={cn("border-b border-line/60 align-top", r.corrigee && "bg-accent-soft/50")} data-testid="ml-row" data-periode={r.periode} data-corrigee={r.corrigee}>
                      <th scope="row" className="py-2 pe-3 text-start font-medium">{fmtPeriod(r.periode, locale)}</th>
                      <td className="py-2 pe-3 text-end tabular-nums">{val(r.aDate, ind.code) ?? <span className="text-ink-2">{t.pasEncore}</span>}</td>
                      <td className="py-2 pe-3 text-end tabular-nums">
                        {val(r.actuelle, ind.code)}
                        {corr ? <span className="block text-xs text-ink-2">{fill(t.corrigee, { d: fmtDate(corr[0], locale) ?? corr[0] })}</span> : null}
                      </td>
                      <td className="py-2 pe-3 text-end tabular-nums">{ecart && Math.abs(ecart) >= 0.005 ? `${ecart > 0 ? "+" : ""}${nf(ecart)}` : "—"}</td>
                      <td className="py-2 text-xs">
                        <DocLink m={m} v={r.aDate} locale={locale} />
                        {r.versions.length > 1 ? (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-ink-2">{fill(t.versions, { n: r.versions.length })}</summary>
                            <ol className="mt-1 space-y-1">
                              {r.versions.map((v) => (
                                <li key={v[0] + v[1]} className="flex flex-wrap gap-x-2">
                                  <span>{fmtDate(v[0], locale)}</span><span className="tabular-nums">{val(v, ind.code)}</span><DocLink m={m} v={v} locale={locale} />
                                </li>
                              ))}
                            </ol>
                          </details>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length > visibles.length ? (
              <button type="button" onClick={() => setTout(true)} data-testid="ml-tout"
                className="mt-3 rounded-xl border border-line px-3 py-2 text-sm text-accent hover:border-accent">{fill(t.toutVoir, { n: rows.length })}</button>
            ) : null}
          </div>
        )}
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t.dernieres}</CardTitle>
            <CardDescription>{t.dernieresIntro}</CardDescription>
          </div>
        </CardHeader>
        <ul className="divide-y divide-line/60 text-sm" data-testid="ml-corrections">
          {recentes.map((c) => (
            <li key={`${c.code}|${c.companyId}|${c.periode}|${c.apres[0]}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
              <span className="font-medium">{nom(c.companyId)}</span>
              <span className="text-ink-2">{lib(c.code)} · {fmtPeriod(c.periode, locale)}</span>
              <span className="tabular-nums" dir="ltr">{(() => { const [avant, apres] = paire(c.avant, c.apres, c.code); return fill(t.avantApres, { avant: avant!, apres: apres! }); })()}</span>
              <span className="text-ink-2">{fill(t.le, { d: fmtDate(c.apres[0], locale) ?? c.apres[0] })}</span>
              <DocLink m={m} v={c.apres} locale={locale} />
            </li>
          ))}
        </ul>
      </Card>
      <details className="text-sm text-ink-2">
        <summary className="cursor-pointer font-medium text-ink">{t.methode}</summary>
        <p className="mt-2 max-w-3xl">{fill(t.methodeTexte, { f: "millesimes.json" })}</p>
      </details>
    </div>
  );
}
