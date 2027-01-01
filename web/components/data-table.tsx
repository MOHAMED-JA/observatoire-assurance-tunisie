"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "./ui/button";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";
import { cn } from "@/lib/utils";

import { toCsv, type Cell, type Column } from "@/lib/csv";

export { toCsv, type Cell, type Column };

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function DataTable({ columns, rows, filename, caption, exportLabel, maxHeight, totalLast, shown }: {
  columns: Column[]; rows: Cell[][]; filename: string; caption: string; exportLabel: string; maxHeight?: number;
  /** la dernière ligne est un total : mise en relief */
  totalLast?: boolean;
  /** nombre de lignes affichées ; l'export garde tout */
  shown?: number;
}) {
  const csv = () => download(new Blob([toCsv(columns, rows)], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
  const xlsx = async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const data = [
      columns.map((c) => ({ value: c.label, fontWeight: "bold" as const })),
      ...rows.map((r) => r.map((c) => ({ value: c.raw ?? null }))),
    ];
    await writeXlsxFile(data as never).toFile(`${filename}.xlsx`);
  };
  return (
    <div>
      <div className="mb-2 flex items-center justify-end gap-2 no-print">
        <span className="text-xs text-ink-2">{exportLabel}</span>
        <Button variant="outline" size="sm" onClick={csv} data-testid="export-csv"><Download size={14} aria-hidden />CSV</Button>
        <Button variant="outline" size="sm" onClick={xlsx} data-testid="export-xlsx"><Download size={14} aria-hidden />XLSX</Button>
      </div>
      <div className={cn(maxHeight && "overflow-y-auto")} style={maxHeight ? { maxHeight } : undefined}>
        <Table>
          <caption className="sr-only">{caption}</caption>
          <THead>
            <TR>{columns.map((c) => <TH key={c.label} scope="col" className={cn(c.numeric && "text-end")}>{c.label}</TH>)}</TR>
          </THead>
          <TBody>
            {(shown ? rows.slice(0, shown) : rows).map((r, i) => (
              <TR key={i} data-total={totalLast && i === rows.length - 1 ? "" : undefined}>
                {r.map((c, j) => (
                  <TD key={j} className={cn(columns[j]?.numeric && "text-end tabular whitespace-nowrap")}>
                    {c.href && c.internal ? <Link href={c.href} className="font-medium text-accent hover:underline">{c.text}</Link> : c.href ? <a href={c.href} className="text-accent underline-offset-2 hover:underline" rel="noopener" target="_blank">{c.text}</a> : c.onClick ? <button type="button" onClick={c.onClick} title={c.hint} className="cursor-pointer rounded-md py-1 underline decoration-accent decoration-dotted decoration-2 underline-offset-4 hover:text-accent">{c.text}<span className="sr-only"> ({c.hint})</span></button> : c.text}
                  </TD>
                ))}
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </div>
  );
}

/** Tableau repliable placé sous un graphique (vue alternative accessible). */
export function ChartTable(props: Parameters<typeof DataTable>[0] & { summary: string }) {
  const { summary, ...rest } = props;
  return (
    <details className="mt-3 group">
      <summary className="cursor-pointer text-sm text-accent select-none">{summary}</summary>
      <div className="mt-2"><DataTable {...rest} /></div>
    </details>
  );
}
