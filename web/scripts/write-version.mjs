// Écrit public/version.json avant la construction : identifiant unique de cette version du site et date de
// construction. Le site publié le relit régulièrement et propose « Mettre à jour » quand il a changé (plus besoin
// de Ctrl+F5). next.config.ts lit ce même fichier pour graver l'identifiant dans le code de la page.
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let sha = process.env.GITHUB_SHA ?? "";
if (!sha) { try { sha = execSync("git rev-parse HEAD", { cwd: root }).toString().trim(); } catch { sha = "local"; } }
const builtAt = new Date().toISOString();
const id = `${sha.slice(0, 12)}-${Date.parse(builtAt).toString(36)}`;
writeFileSync(join(root, "public", "version.json"), `${JSON.stringify({ id, builtAt })}\n`);
console.log(`version.json : ${id}`);
