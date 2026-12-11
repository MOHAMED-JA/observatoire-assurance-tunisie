"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { fmtDate, type Locale } from "@/lib/format";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const STEP = 50;

interface ProofDoc { url: string; sha256: string | null; archive: string | null; archive_le: string | null; statut: string }
interface Proofs { documents: ProofDoc[]; resume: Record<string, number> }

/** Liste des documents sources et de leur capture Wayback (chargée à la demande : plusieurs centaines d'entrées). */
export function ProofList({ locale }: { locale: Locale }) {
  const t = getPlusDict(locale).proofs;
  const [data, setData] = useState<Proofs | null>(null);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(STEP);
  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/donnees/preuves.json`).then((r) => r.json()).then((j: Proofs) => { if (alive) setData(j); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const docs = useMemo(() => {
    const all = data?.documents ?? [];
    const w = q.trim().toLowerCase();
    // archivés d'abord, puis dans l'ordre de priorité du collecteur
    const ok = (d: ProofDoc) => (d.archive ? 0 : 1);
    return (w ? all.filter((d) => d.url.toLowerCase().includes(w)) : all).map((d, i) => ({ d, i }))
      .sort((a, b) => ok(a.d) - ok(b.d) || a.i - b.i).map((x) => x.d);
  }, [data, q]);
  if (!data) return <p className="text-sm text-ink-2">{t.loading}</p>;
  const r = data.resume;
  const n = data.documents.length;
  return (
    <div>
      <p className="mb-3 text-sm" data-testid="proofs-summary">
        {fill(t.summary, { a: (r.archive ?? 0) + (r.existant ?? 0), n, w: r.en_attente ?? 0, e: r.echec ?? 0 })}
      </p>
      <label className="mb-3 block max-w-md text-sm">
        <span className="text-ink-2">{t.search}</span>
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} dir="ltr"
          className="mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3" data-testid="proofs-search" />
      </label>
      <Table data-testid="proofs-table">
        <caption className="sr-only">{t.docsTitle}</caption>
        <THead><TR><TH scope="col">{t.doc}</TH><TH scope="col">{t.hash}</TH><TH scope="col">{t.archive}</TH></TR></THead>
        <TBody>
          {docs.slice(0, limit).map((d) => (
            <TR key={d.url}>
              <TD className="max-w-[28rem] break-all text-xs" dir="ltr">
                <a href={d.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">{d.url}</a>
              </TD>
              <TD className="font-mono text-[11px] text-ink-2 break-all" dir="ltr">{d.sha256 ?? "—"}</TD>
              <TD className="text-xs">
                {d.archive ? (
                  <a href={d.archive} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                    {fill(t.open, { d: fmtDate(d.archive_le, locale) ?? d.archive_le ?? "" })}<ExternalLink size={12} aria-hidden />
                  </a>
                ) : <span className="text-ink-2">{t.st[d.statut] ?? d.statut}</span>}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      <div className="mt-3 flex items-center gap-3 text-sm text-ink-2">
        <span>{fill(t.shown, { k: Math.min(limit, docs.length), n: docs.length })}</span>
        {limit < docs.length && (
          <button type="button" onClick={() => setLimit((l) => l + STEP)}
            className="h-9 rounded-xl border border-line px-3 hover:border-accent cursor-pointer">{t.more}</button>
        )}
      </div>
    </div>
  );
}
