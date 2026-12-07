import { defineConfig, devices } from "@playwright/test";

// Les tests portent sur le site construit (`npm run build`), servi tel qu'il sera hébergé.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  // Animations coupées : axe mesure les contrastes sur l'état final, pas pendant un fondu.
  use: { baseURL: "http://localhost:4321", trace: "off", contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: "node scripts/serve.mjs out 4321", url: "http://localhost:4321/fr/", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
