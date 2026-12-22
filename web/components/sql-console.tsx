"use client";

import { useRef, useState } from "react";
import { Check, Database, Download, MessageSquareText, Play } from "lucide-react";
import { toCsv } from "./data-table";
import { colon, type Locale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getLot2Dict } from "@/lib/i18n-lot2";
import type { LongData } from "@/lib/long-data";
import { coverageOf, NL_NOTE, questionToSql, type NlContext, type NlResult } from "@/lib/nl-sql";
import type { Rate } from "@/lib/types";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const SHOW = 200;

export const SQL_EXAMPLES: Record<string, string> = {
  top: `SELECT e.nom AS societe, v.valeur AS primes_mdt
FROM valeurs v JOIN entites e ON e.id = v.entite
WHERE v.mesure = 'ftusa.primes' AND v.entite <> 'secteur'
  AND v.annee = (SELECT max(annee) FROM valeurs WHERE mesure = 'ftusa.primes')
ORDER BY v.valeur DESC
LIMIT 10;`,
  roe: `SELECT annee, round(avg(valeur), 1) AS roe_moyen_pct, count(*) AS societes
FROM valeurs
WHERE mesure = 'ratio.roe' AND entite LIKE 'c%'
GROUP BY annee
ORDER BY annee;`,
  auto: `SELECT a.annee, round(100 * a.valeur / t.valeur, 1) AS part_auto_pct
FROM valeurs a JOIN valeurs t ON t.annee = a.annee AND t.entite = a.entite
WHERE a.mesure = 'branche.auto' AND t.mesure = 'branche.total_directes' AND a.entite = 'secteur'
ORDER BY a.annee;`,
  rates: `SELECT code, max(date) AS derniere_date, arg_max(valeur, date) AS derniere_valeur
FROM taux
GROUP BY code
ORDER BY code;`,
};

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

type Duck = { db: import("@duckdb/duckdb-wasm").AsyncDuckDB; conn: import("@duckdb/duckdb-wasm").AsyncDuckDBConnection };

/** Console SQL : DuckDB-WASM servi par le site (public/duckdb/), tables construites depuis les fichiers ouverts. */
export function SqlConsole({ locale }: { locale: Locale }) {
  const t = getLot2Dict(locale).sql;
  const duck = useRef<Duck | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready">("idle");
  const [tables, setTables] = useState<{ name: string; cols: string[]; n: number }[]>([]);
  const [sql, setSql] = useState(SQL_EXAMPLES.top!);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ cols: string[]; rows: unknown[][] } | null>(null);
  const nlCtx = useRef<NlContext | null>(null);
  const [question, setQuestion] = useState("");
  const [nl, setNl] = useState<NlResult | null>(null);

  const start = async () => {
    setState("loading");
    setError(null);
    try {
      const duckdb = await import("@duckdb/duckdb-wasm");
      const origin = window.location.origin;
      const worker = new Worker(`${origin}${BASE}/duckdb/duckdb-browser-eh.worker.js`);
      const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
      await db.instantiate(`${origin}${BASE}/duckdb/duckdb-eh.wasm`);
      const conn = await db.connect();
      const [vals, rates, kb] = await Promise.all([
        fetch(`${BASE}/donnees/valeurs.json`).then((r) => r.json() as Promise<LongData>),
        fetch(`${BASE}/donnees/rates.json`).then((r) => r.json() as Promise<Record<string, Rate>>),
        // noms et surnoms des sociétés (ceux de l'assistant) pour lire les questions ; facultatif
        fetch(`${BASE}/donnees/assistant.json`).then((r) => r.json() as Promise<{ companies: NlContext["companies"] }>).catch(() => ({ companies: [] })),
      ]);
      nlCtx.current = {
        mesures: vals.mesures,
        coverage: coverageOf(vals.lignes as [string, string, number, number | null][]),
        companies: kb.companies ?? [],
        rates: Object.values(rates).map((r) => ({ code: r.code, fr: r.libelle_fr, unite: r.unite })),
      };
      const csv = (head: string[], rows: unknown[][]) => [head.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
      await db.registerFileText("valeurs.csv", csv(["mesure", "entite", "annee", "valeur"], vals.lignes));
      await db.registerFileText("mesures.csv", csv(["code", "famille", "libelle_fr", "libelle_ar", "unite", "source", "calcule"],
        vals.mesures.map((m) => [m.code, m.famille, m.fr, m.ar, m.unite, m.source, m.calcule ? 1 : 0])));
      await db.registerFileText("entites.csv", csv(["id", "nom", "company_id"], vals.entites.map((e) => [e.id, e.nom, e.company_id])));
      await db.registerFileText("taux.csv", csv(["code", "libelle_fr", "unite", "date", "valeur", "source_id"],
        Object.values(rates).flatMap((r) => (r.serie ?? []).map((p) => [r.code, r.libelle_fr, r.unite, p.date, p.valeur, p.source_id]))));
      await conn.query(`
        CREATE TABLE valeurs AS SELECT * FROM read_csv('valeurs.csv', header=true, columns={'mesure':'VARCHAR','entite':'VARCHAR','annee':'INTEGER','valeur':'DOUBLE'});
        CREATE TABLE mesures AS SELECT * FROM read_csv('mesures.csv', header=true, columns={'code':'VARCHAR','famille':'VARCHAR','libelle_fr':'VARCHAR','libelle_ar':'VARCHAR','unite':'VARCHAR','source':'VARCHAR','calcule':'BOOLEAN'});
        CREATE TABLE entites AS SELECT * FROM read_csv('entites.csv', header=true, columns={'id':'VARCHAR','nom':'VARCHAR','company_id':'INTEGER'});
        CREATE TABLE taux AS SELECT * FROM read_csv('taux.csv', header=true, columns={'code':'VARCHAR','libelle_fr':'VARCHAR','unite':'VARCHAR','date':'DATE','valeur':'DOUBLE','source_id':'VARCHAR'});
      `);
      const info: { name: string; cols: string[]; n: number }[] = [];
      for (const name of ["valeurs", "mesures", "entites", "taux"]) {
        const cols = (await conn.query(`SELECT column_name FROM information_schema.columns WHERE table_name = '${name}' ORDER BY ordinal_position`)).toArray().map((r) => String(r.column_name));
        const n = Number((await conn.query(`SELECT count(*) AS n FROM ${name}`)).toArray()[0]!.n);
        info.push({ name, cols, n });
      }
      duck.current = { db, conn };
      setTables(info);
      setState("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setState("idle");
    }
  };

  const run = async (query: string = sql) => {
    if (!duck.current) return;
    setBusy(true);
    setError(null);
    try {
      const res = await duck.current.conn.query(query);
      const cols = res.schema.fields.map((f) => f.name);
      // DATE et TIMESTAMP arrivent d'Arrow en millisecondes depuis 1970 : affichés en AAAA-MM-JJ (heure si non nulle)
      const kinds = res.schema.fields.map((f) => { const k = String(f.type); return k.startsWith("Date") ? "date" : k.startsWith("Timestamp") ? "ts" : ""; });
      const rows = res.toArray().map((r) => cols.map((c, i) => {
        const v = r[c];
        if (v == null) return v;
        if (kinds[i] || v instanceof Date) return isoDate(v instanceof Date ? v.getTime() : Number(v), kinds[i] === "ts");
        return typeof v === "bigint" ? Number(v) : v;
      }));
      setResult({ cols, rows });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const ask = (text: string = question) => {
    if (!nlCtx.current) return;
    const res = questionToSql(text, nlCtx.current, locale);
    setNl(res);
    if (res.ok) { setSql(res.sql); void run(res.sql); }
  };

  const exportParquet = async () => {
    if (!result) return;
    try {
      const { toParquet } = await import("@/lib/parquet-export");
      download("resultat.parquet", new Blob([toParquet(result.cols, result.rows as (string | number | boolean | null)[][])], { type: "application/vnd.apache.parquet" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (state !== "ready") {
    return (
      <div>
        <button type="button" onClick={start} disabled={state === "loading"} data-testid="sql-start"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink disabled:opacity-60 cursor-pointer">
          <Database size={16} aria-hidden />{state === "loading" ? t.starting : t.start}
        </button>
        {error && <p className="mt-3 text-sm text-[var(--critical)]" role="alert">{t.error}{colon(locale)} {error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2" data-testid="sql-ready">{fill(t.ready, { t: tables.map((x) => x.name).join(", ") })}</p>
      <details className="rounded-xl border border-line bg-surface p-3 text-sm">
        <summary className="cursor-pointer font-medium">{t.schema}</summary>
        <ul className="mt-2 space-y-1 font-mono text-xs" dir="ltr">
          {tables.map((x) => <li key={x.name}><b>{x.name}</b> ({x.n}){colon(locale)} {x.cols.join(", ")}</li>)}
        </ul>
      </details>
      <form className="rounded-xl border border-line p-3" data-testid="nl-form"
        onSubmit={(e) => { e.preventDefault(); ask(); }}>
        <label htmlFor="nl-q" className="flex items-center gap-2 text-sm font-medium">
          <MessageSquareText size={16} aria-hidden />{t.nlTitle}
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input id="nl-q" type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t.nlPlaceholder}
            aria-label={t.nlLabel} data-testid="nl-input" dir="auto"
            className="h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3 sm:flex-1 text-sm outline-none placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          <button type="submit" disabled={busy || !question.trim()} data-testid="nl-go"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink disabled:opacity-60 cursor-pointer">
            <Play size={14} aria-hidden />{t.nlGo}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-2">{t.nlTry}{colon(locale)}</span>
          {t.nlSamples.map((s) => (
            <button key={s} type="button" onClick={() => { setQuestion(s); ask(s); }} data-testid="nl-sample"
              className="rounded-full border border-line px-3 py-1 hover:border-accent cursor-pointer" dir="auto">{s}</button>
          ))}
        </div>
        {nl && (
          <p role="status" aria-live="polite" data-testid={nl.ok ? "nl-explain" : "nl-fail"}
            className={cn("mt-3 text-sm", nl.ok ? "text-ink" : "text-[var(--critical)]")}>
            {nl.ok && <b>{t.nlUnderstood}{colon(locale)}{" "}</b>}{nl.explain}
          </p>
        )}
        <p className="mt-2 text-xs text-ink-2">{NL_NOTE[locale]}</p>
      </form>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-2">{t.examples}{colon(locale)}</span>
        {Object.keys(SQL_EXAMPLES).map((k) => (
          <button key={k} type="button" aria-pressed={sql === SQL_EXAMPLES[k]} data-testid={`sql-example-${k}`}
            onClick={() => { setSql(SQL_EXAMPLES[k]!); void run(SQL_EXAMPLES[k]!); }}
            className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors cursor-pointer",
              sql === SQL_EXAMPLES[k] ? "border-accent bg-accent text-accent-ink" : "border-line hover:border-accent")}>
            {sql === SQL_EXAMPLES[k] && <Check size={12} aria-hidden />}{t.ex[k as keyof typeof t.ex]}
          </button>
        ))}
      </div>
      <textarea value={sql} onChange={(e) => setSql(e.target.value)} rows={8} spellCheck={false} dir="ltr" aria-label="SQL" data-testid="sql-input"
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") void run(); }}
        className="w-full rounded-xl border border-line bg-surface p-3 font-mono text-xs" />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void run()} disabled={busy} data-testid="sql-run"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink disabled:opacity-60 cursor-pointer">
          <Play size={14} aria-hidden />{busy ? t.running : t.run}
        </button>
        {result && (
          <>
            <button type="button" onClick={() => download("resultat.csv", new Blob([toCsv(result.cols.map((c) => ({ label: c })), result.rows.map((r) => r.map((v) => ({ text: v === null ? "" : String(v), raw: v as string | number | null }))))], { type: "text/csv;charset=utf-8" }))}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer">
              <Download size={14} aria-hidden />{t.csv}
            </button>
            <button type="button" onClick={exportParquet} data-testid="sql-parquet"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer">
              <Download size={14} aria-hidden />{t.parquet}
            </button>
          </>
        )}
      </div>
      {error && <p className="text-sm text-[var(--critical)]" role="alert" data-testid="sql-error">{t.error}{colon(locale)} {error}</p>}
      {result && (
        <div>
          <p className="mb-2 text-xs text-ink-2" data-testid="sql-count">
            {result.rows.length > SHOW ? fill(t.truncated, { n: SHOW, t: result.rows.length }) : fill(t.rows, { n: result.rows.length })}
          </p>
          <div className="max-h-[480px] overflow-auto rounded-xl border border-line">
            <table className="tbl w-full text-sm" data-testid="sql-result">
              <thead><tr>{result.cols.map((c) => <th key={c} scope="col" className="px-3 py-2 text-start" dir="ltr">{c}</th>)}</tr></thead>
              <tbody>
                {result.rows.slice(0, SHOW).map((r, i) => (
                  <tr key={i}>{r.map((v, j) => <td key={j} className="px-3 py-1.5 tabular" dir="auto">{v === null || v === undefined ? "" : String(v)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/** Date ISO lisible : « 2026-12-09 », ou « 2026-12-09 14:30 » pour un horodatage qui n'est pas à minuit (UTC). */
export function isoDate(ms: number, withTime = false): string {
  if (!Number.isFinite(ms)) return String(ms);
  const iso = new Date(ms).toISOString();
  const time = iso.slice(11, 16);
  return withTime && time !== "00:00" ? `${iso.slice(0, 10)} ${time}` : iso.slice(0, 10);
}
