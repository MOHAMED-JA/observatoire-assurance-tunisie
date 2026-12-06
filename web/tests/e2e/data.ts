// Valeurs attendues lues dans les vrais JSON exportés : les tests suivent les données du jour.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = process.env.OAT_DATA_DIR ?? join(__dirname, "..", "..", "..", "data", "public");
export const load = <T>(name: string): T => JSON.parse(readFileSync(join(DIR, name), "utf-8")) as T;
