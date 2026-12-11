import { parquetWriteBuffer } from "hyparquet-writer";

type Cell = string | number | boolean | null | undefined;

/** Fichier Parquet (Apache Parquet) d'un résultat tabulaire : colonnes numériques en DOUBLE, le reste en texte UTF-8. */
export function toParquet(cols: string[], rows: Cell[][]): ArrayBuffer {
  const columnData = cols.map((name, i) => {
    const values = rows.map((r) => (r[i] === undefined ? null : r[i]));
    const numeric = values.every((v) => v === null || typeof v === "number");
    return numeric
      ? { name, data: values as (number | null)[], type: "DOUBLE" as const }
      : { name, data: values.map((v) => (v === null ? null : String(v))), type: "STRING" as const };
  });
  return parquetWriteBuffer({ columnData });
}
