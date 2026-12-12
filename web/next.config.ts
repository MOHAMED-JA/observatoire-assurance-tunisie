import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

// Export statique : le site est reconstruit après chaque collecte (équivalent ISR, sans serveur).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Version écrite par scripts/write-version.mjs (prebuild) ; absente en développement.
function version(): { id: string; builtAt: string } {
  try { return JSON.parse(readFileSync(join(process.cwd(), "public", "version.json"), "utf8")); }
  catch { return { id: "dev", builtAt: "" }; }
}
const v = version();

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BUILD_ID: v.id, NEXT_PUBLIC_BUILT_AT: v.builtAt },
};

export default config;
