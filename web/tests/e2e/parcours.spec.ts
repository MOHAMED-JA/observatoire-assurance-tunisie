import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { load } from "./data";

type Rates = Record<string, { derniere: { valeur: string } | null }>;
type Companies = { id: number; nom: string; cle: string; type: string | null; cotee: boolean | null }[];
type News = { titre: string; source_id: string; company_id: number | null }[];
type Activity = { societes: Record<string, { indicateurs: Record<string, [string, string, number, number | null][]> }> };

const rates = load<Rates>("rates.json");
const companies = load<Companies>("companies.json");
const activity = load<Activity>("activity.json");
const news = load<News>("news.json");
const star = companies.find((c) => c.cle === "STAR")!;
const nf = (v: number, digits: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

async function axe(page: Page) {
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
}

test("accueil en français : indicateurs clés sourcés et fraîcheur", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  const td = Number(rates.TAUX_DIRECTEUR!.derniere!.valeur);
  const tile = page.getByTestId("kpi-taux-directeur");
  await expect(tile).toContainText(nf(td, 2));
  await expect(tile.getByRole("link", { name: /BCT/ })).toHaveAttribute("href", /bct\.gov\.tn/);
  await expect(page.getByTestId("freshness")).toContainText("BVMT");
  await expect(page.locator("svg").first()).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("bascule en arabe : sens de lecture de droite à gauche", async ({ page }) => {
  await page.goto("/fr/marche/");
  await page.getByTestId("lang-switch").click();
  await expect(page).toHaveURL(/\/ar\/marche\/$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("سوق التأمين");
  await axe(page);
});

test("marché : changement d'indicateur et d'année", async ({ page }) => {
  await page.goto("/fr/marche/");
  await page.getByRole("radio", { name: "Indemnisations réglées" }).click();
  await expect(page.getByRole("heading", { name: /Indemnisations réglées — Vie et non-vie/ })).toBeVisible();
  await page.getByRole("combobox", { name: "Année", exact: true }).first().selectOption("2023");
  await expect(page.getByRole("heading", { name: /Par branche — 2023/ })).toBeVisible();
  await expect(page.getByTestId("hhi")).toContainText("entreprises");
  await axe(page);
});

test("fiche société : valeurs CMF traçables jusqu'au PDF", async ({ page }) => {
  await page.goto(`/fr/compagnies/${star.id}/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(star.nom);
  const pt = activity.societes[String(star.id)]!.indicateurs["primes_emises.total"]!.find(([p]) => p === "2026-T3-cumul")!;
  const row = page.getByRole("row", { name: new RegExp(`Cumul T3 2026 Total ${nf(Number(pt[1]) / 1000, 3).replace(/\s/g, "\\s")}`) });
  await expect(row).toBeVisible();
  await expect(row.getByRole("link")).toHaveAttribute("href", /cmf\.tn\/.*\.pdf$/);
  await page.getByTestId("indicator-select").selectOption("sinistres_regles");
  await expect(page.getByRole("heading", { name: /Sinistres réglés — par trimestre/ })).toBeVisible();
  const reports = news.filter((n) => n.company_id === star.id && n.source_id === "cmf_rapports");
  await expect(page.getByTestId("company-reports").getByRole("listitem")).toHaveCount(reports.length);
  await expect(page.getByTestId("listed-source")).toContainText("CMF");
  await axe(page);
});

test("société sans indicateurs trimestriels : message explicite", async ({ page }) => {
  const ids = new Set(Object.keys(activity.societes).map(Number));
  const other = companies.find((c) => !ids.has(c.id))!;
  await page.goto(`/fr/compagnies/${other.id}/`);
  await expect(page.getByTestId("no-quarterly")).toBeVisible();
});

test("comparateur : de 2 à 5 sociétés", async ({ page }) => {
  await page.goto("/fr/comparateur/");
  const checked = page.getByRole("checkbox", { checked: true });
  await expect(checked).toHaveCount(3);
  await expect(page.locator("svg").first()).toBeVisible();
  // descendre à 1 : message
  await checked.first().uncheck();
  await checked.first().uncheck();
  await expect(page.getByTestId("compare-min")).toBeVisible();
  // monter à 5 : les autres cases sont désactivées
  const unchecked = page.getByRole("checkbox", { checked: false });
  for (let i = 0; i < 4; i++) await unchecked.first().check();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(5);
  await expect(page.getByRole("checkbox", { checked: false }).first()).toBeDisabled();
  await page.getByRole("radio", { name: "Exercice" }).click();
  await expect(page.getByRole("heading", { name: /Exercice/ })).toBeVisible();
});

test("export CSV et XLSX d'un tableau", async ({ page }) => {
  await page.goto("/fr/compagnies/");
  const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-csv").first().click()]);
  expect(csv.suggestedFilename()).toBe("compagnies.csv");
  const text = await (await csv.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf-8"));
  expect(text.startsWith("﻿Société;")).toBe(true);
  expect(text).toContain(star.nom);
  const [xlsx] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-xlsx").first().click()]);
  expect(xlsx.suggestedFilename()).toBe("compagnies.xlsx");
});

test("bourse : « non disponible » plutôt que des chiffres non vérifiés", async ({ page }) => {
  await page.goto("/fr/bourse/");
  await expect(page.getByTestId("stock-na")).toContainText("non disponibles");
  const listed = companies.filter((c) => c.cotee);
  await expect(page.getByTestId("stock-listed").getByRole("listitem")).toHaveCount(listed.length);
  await expect(page.getByTestId("stock-listed")).toContainText(star.nom);
  await axe(page);
});

test("toutes les pages répondent sans erreur, dans les deux langues", async ({ page }) => {
  const errors = collectErrors(page);
  const paths = ["", "marche/", "compagnies/", "comparateur/", "bourse/", "taux/", "veille/", "methodologie/", "sources/", "mentions-legales/"];
  for (const lang of ["fr", "ar"]) {
    for (const p of paths) {
      const res = await page.goto(`/${lang}/${p}`);
      expect(res?.status(), `/${lang}/${p}`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test("taux, veille, sources, méthodologie et mentions légales accessibles", async ({ page }) => {
  for (const p of ["taux/", "veille/", "sources/", "methodologie/", "mentions-legales/", "compagnies/"]) {
    await page.goto(`/fr/${p}`);
    await axe(page);
  }
  await page.goto("/fr/mentions-legales/");
  await expect(page.getByText(/2004-63/).first()).toBeVisible();
  await expect(page.getByText(/GitHub Pages/)).toBeVisible();
});

test("thème sombre mémorisé", async ({ page }) => {
  await page.goto("/fr/");
  await page.getByRole("button", { name: "Changer de thème" }).click();
  const theme = await page.locator("html").getAttribute("data-theme");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
  await axe(page);
});

test("veille : rapports CGA, FTUSA et CMF filtrables par source", async ({ page }) => {
  await page.goto("/fr/veille/");
  const count = page.getByTestId("news-count");
  await expect(page.getByTestId("news-list").getByRole("listitem")).toHaveCount(news.length);
  const cga = news.filter((n) => n.source_id === "cga_rapports").length;
  expect(cga).toBeGreaterThan(0);
  await page.getByRole("radio", { name: /CGA/ }).click();
  await expect(page.getByTestId("news-list").getByRole("listitem")).toHaveCount(cga);
  await expect(count).toContainText(String(cga));
  await axe(page);
});
