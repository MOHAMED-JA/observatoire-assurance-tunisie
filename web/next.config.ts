import type { NextConfig } from "next";

// Export statique : le site est reconstruit après chaque collecte (équivalent ISR, sans serveur).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default config;
