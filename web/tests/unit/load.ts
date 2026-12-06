// Lit les vrais JSON exportés par le collecteur (aucune donnée inventée).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = process.env.OAT_DATA_DIR ?? join(__dirname, "..", "..", "..", "data", "public");
export function load<T>(name: string): T {
  return JSON.parse(readFileSync(join(DIR, name), "utf-8")) as T;
}
