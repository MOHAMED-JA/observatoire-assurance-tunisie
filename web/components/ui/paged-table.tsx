"use client";

import { useState, type ReactNode } from "react";
import type { SiteLocale } from "@/lib/format";
import { Pager } from "./pager";
import { Table, TBody, TD, TH, THead, TR } from "./table";

/** Tableau de référence long, montré par pages. Toutes les lignes restent dans le HTML, les autres sont masquées. */
export function PagedTable({ locale, id, head, rows, per = 10 }: {
  locale: SiteLocale; id: string; head: string[]; rows: { key: string; cells: ReactNode[] }[]; per?: number;
}) {
  const [page, setPage] = useState(0);
  return (
    <div id={id} className="scroll-mt-40" data-testid={id}>
      <Table>
        <THead><TR>{head.map((h) => <TH key={h} scope="col">{h}</TH>)}</TR></THead>
        <TBody>
          {rows.map((r, i) => (
            <TR key={r.key} hidden={Math.floor(i / per) !== page}>
              {r.cells.map((c, j) => <TD key={j} className={j === 0 ? "font-medium" : "tabular"}>{c}</TD>)}
            </TR>
          ))}
        </TBody>
      </Table>
      <Pager locale={locale} page={page} pages={Math.ceil(rows.length / per)} onPage={setPage} anchor={id} />
    </div>
  );
}
