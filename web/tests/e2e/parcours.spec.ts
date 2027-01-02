import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { delayRows, PROVISIONS } from "../../lib/code-provisions";
import { NAV, NAV_ABOUT, NAV_TOOLS, PATHS, SPACES } from "../../lib/nav";
import { load } from "./data";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import type { PressItem } from "../../lib/press";

type Rates = Record<string, { derniere: { valeur: string } | null }>;
type Companies = { id: number; nom: string; cle: string; type: string | null; cotee: boolean | null;
  site_web?: string | null; logo?: string | null }[];
type News = { titre: string; source_id: string; company_id: number | null }[];
type Activity = { societes: Record<string, { indicateurs: Record<string, [string, string, number, number | null][]> }> };

// GoatCounter n'est jamais appelé pendant les tests (aucune visite comptée) : script et compteur simulés.
const test = base.extend<{ visits: string | null }>({
  visits: ["1 234", { option: true }],  // DEMO-TEST
  page: async ({ page, visits }, use) => {
    await page.route("https://gc.zgo.at/**", (r) => r.fulfill({ contentType: "text/javascript",
      body: "window.goatcounter={count:function(o){(window.__gc=window.__gc||[]).push(o.path)}}" }));
    await page.route("https://*.goatcounter.com/**", (r) => visits === null
      ? r.fulfill({ status: 503, body: "" })
      : r.fulfill({ contentType: "application/json", body: JSON.stringify({ count: visits }) }));
    await use(page);
  },
});

const rates = load<Rates>("rates.json");
const companies = load<Companies>("companies.json");
const activity = load<Activity>("activity.json");
const news = load<News>("news.json");
type Analyse = { societes: { company_id: number; exercices: { annee: number; url_document: string; ratios: Record<string, string | null>;
    postes: Record<string, { valeur: string; page: number | null } | undefined> }[] }[];
  bourse: { isin: string | null }[] };
const analyse = load<Analyse>("analyse.json");
type PubDoc = { company_id: number | null; annee: number | null; trimestre?: number; nature?: string; statut: string; url: string;
  periode?: string; chiffres: Record<string, string | undefined> };
const publications = load<{ etats_financiers: PubDoc[]; indicateurs_trimestriels: PubDoc[] }>("publications.json");
type AgentsData = { annee: number | null; total?: number; page?: number; url_document?: string;
  gouvernorats?: { code: string; nom_fr: string; total: number }[];
  societes?: { nom_publie: string; company_id: number | null; total: number; valeurs: Record<string, number> }[];
  exercices?: { annee: number; total: number; page: number; url_document: string }[] };
const agents = load<AgentsData>("agents.json");
type RegData = { documents: { slug: string; type: string; code: string | null; titres: { fr?: string; ar?: string };
  versions: Record<string, { fichier: string | null; nb_articles: number; url: string }> }[]; codes_manquants: { fr: string }[] };
const reg = load<RegData>("reglementation.json");
type Market = {
  concentration: { annees: { annee: number; parts: { company_id: number; part_pct: string | null }[] }[] };
  secteur?: { branches?: import("../../lib/types").SectorBranches; parts: { societes: { company_id: number | null }[] }[] };
};
const market = load<Market>("market.json");
const star = companies.find((c) => c.cle === "STAR")!;
const newsYear = (titre: string) => Math.max(0, ...[...titre.matchAll(/\b(19|20)\d{2}\b/g)].map((m) => Number(m[0])));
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

/** Ouvre l'onglet de la page qui contient l'élément : une seule partie d'une page longue est affichée à la fois. */
async function show(target: Locator) {
  const id = await target.first().evaluate((e) => (e.closest("[data-page-tab]") as HTMLElement | null)?.dataset.pageTab);
  if (id) await target.page().locator(`#partie-tab-${id}`).click();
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
  await expect(page.getByTestId("freshness")).toHaveCount(0);
  await expect(page.getByTestId("market-map").getByRole("link", { name: new RegExp(`^${star.nom} :`) }).first()).toBeVisible();
  await expect(page.getByTestId("author-credit")).toHaveAttribute("href", /linkedin\.com\/in\/mohamed-aziz-jaouadi/);
  // dernières publications : le rapport le plus récent de la CGA et de la FTUSA (par exercice)
  const lastOf = (src: string) => news.filter((n) => n.source_id === src)
    .sort((a, b) => newsYear(b.titre) - newsYear(a.titre))[0]!.titre;
  const sector = page.getByTestId("home-news-sector");
  await expect(sector).toContainText(lastOf("cga_rapports"));
  await expect(sector).toContainText(lastOf("ftusa_rapport"));
  await expect(page.getByTestId("home-news-companies").locator("li")).toHaveCount(4);
  await expect(page.locator("svg").first()).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("carte du marché : les petites parts sont regroupées dans « Autres » et nommées sous la carte", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "pavage réservé aux écrans larges");
  const conc = market.concentration.annees.at(-1)!;
  let small = conc.parts.filter((p) => Number(p.part_pct) < 2);
  if (small.length === 1) small = [];
  await page.goto("/fr/");
  const others = page.getByTestId("market-others");
  if (!small.length) { await expect(others).toHaveCount(0); return; }
  await expect(page.getByTestId("market-map").getByRole("link", { name: new RegExp(`Autres \\(${small.length}\\)`) })).toBeVisible();
  await expect(others).toBeVisible();
  for (const p of small) {
    const c = companies.find((x) => x.id === p.company_id)!;
    await expect(others.locator(`a[href$="/compagnies/${c.id}/"]`)).toContainText(nf(Number(p.part_pct), 1));
  }
});

test("bandeau des logos : toutes les compagnies, liens vers les sites officiels, pause et flèches", async ({ page }) => {
  await page.goto("/fr/");
  const rail = page.getByTestId("logo-rail");
  // une seule copie accessible (la seconde, qui assure la boucle, est masquée)
  const links = rail.locator("a:not([aria-hidden])");
  await expect(links).toHaveCount(companies.length);
  const withSite = companies.find((c) => c.site_web && c.logo)!;
  const link = rail.locator(`a:not([aria-hidden])[href="${withSite.site_web}"]`);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link.locator("img")).toHaveAttribute("src", new RegExp(`${withSite.logo!.replace(".", "\\.")}$`));
  // chaque société dotée d'un site officiel renvoie vers ce site, jamais vers sa fiche (régression du 07/12/2026 :
  // Maghrebia Vie, Lloyd Vie et UIB Assurances ouvraient le détail des primes)
  const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  for (const c of companies.filter((x) => x.site_web)) expect(hrefs).toContain(c.site_web);
  expect(companies.every((c) => c.site_web)).toBe(true);
  for (const h of hrefs) expect(h).toMatch(/^https:\/\//);
  // même taille pour toutes les tuiles
  const widths = await links.evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().width)))]);
  expect(widths).toHaveLength(1);
  // mouvement réduit (réglage des tests) : le bandeau démarre en pause, les flèches restent utilisables
  const pause = page.getByTestId("rail-pause");
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(rail).toContainText(`01 / ${companies.length}`);
  await page.getByTestId("rail-next").click();
  await expect(rail).toContainText(`02 / ${companies.length}`);
  await page.getByTestId("rail-prev").click();
  await expect(rail).toContainText(`01 / ${companies.length}`);
  // passage de la première à la dernière tuile et retour : le bandeau s'arrête sur la tuile visée
  // (régression du 07/12/2026 : il balayait toute la liste sans fin)
  const n = String(companies.length).padStart(2, "0");
  await page.getByTestId("rail-prev").click();
  await expect(rail).toContainText(`${n} / ${n}`);
  await page.waitForTimeout(1200);
  await expect(rail).toContainText(`${n} / ${n}`);
  await page.getByTestId("rail-next").click();
  await page.getByTestId("rail-next").click();
  await expect(rail).toContainText(`02 / ${n}`);
  await page.waitForTimeout(1200);
  await expect(rail).toContainText(`02 / ${n}`);
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "false");
});

test("bascule en arabe : sens de lecture de droite à gauche", async ({ page }) => {
  await page.goto("/fr/marche/");
  await page.getByTestId("lang-switch").click();
  await page.getByTestId("lang-ar").click();
  await expect(page).toHaveURL(/\/ar\/marche\/$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("سوق التأمين");
  await axe(page);
});

// toutes les rubriques, plus une page de chaque sorte de sous-page
const EN_PAGES = [...NAV, ...NAV_ABOUT].map((k) => PATHS[k]).concat(["compagnies/1/", "compagnies/1/fiche/", "duel/fiche/",
  "reglementation/code-assurances/", "reglementation/code-essentiel/", "reglementation/comparer/", "reglementation/lois-de-finances/"]);
for (const u of EN_PAGES) {
  test(`version anglaise /en/${u} : aucun texte resté en français`, async ({ page }) => {
    await page.goto(`/en/${u}`);
    // les titres officiels, dans leur langue, portent leur attribut lang
    const left = await page.evaluate(() => {
      const out: string[] = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const e = w.currentNode.parentElement!;
        const s = w.currentNode.textContent ?? "";
        // le texte à partager cite les titres des éditeurs dans leur langue
        if (e.closest("script,style,svg,[data-testid=week-text]") || e.closest("[lang]")?.getAttribute("lang") !== "en") continue;
        if (/\b(le|les|des|une|avec|société|année|exercice|compagnie|voir|MDT)\b| :|\d,\d(?!\d)/i.test(s)) out.push(s);
      }
      return out;
    });
    // nom propre d'une société algérienne ; nom du site dans la citation et les fichiers
    expect(left.filter((x) => x !== "Le Mutualiste")).toEqual([]);
    await axe(page);
  });
}

test("version anglaise : même page dans les trois langues, sans retour au français", async ({ page }) => {
  await page.goto("/fr/marche/");
  await page.getByTestId("lang-switch").click();
  await page.getByTestId("lang-en").click();
  await expect(page).toHaveURL(/\/en\/marche\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Insurance market");
  await axe(page);
  // une rubrique ajoutée en anglais s'ouvre depuis la même rubrique en français
  await page.goto("/fr/reglementation/");
  await page.getByTestId("lang-switch").click();
  await page.getByTestId("lang-en").click();
  await expect(page).toHaveURL(/\/en\/reglementation\/$/);
  // seules les mentions légales renvoient au texte français d'origine
  await expect(page.locator('a[href*="/fr/"]')).toHaveCount(0);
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
  await page.locator("#partie-tab-activite").click();
  const row = page.getByRole("row", { name: new RegExp(`Cumul T3 2026 Total ${nf(Number(pt[1]) / 1000, 3).replace(/\s/g, "\\s")}`) });
  await expect(row).toBeVisible();
  await expect(row.getByRole("link")).toHaveAttribute("href", /cmf\.tn\/.*\.pdf$/);
  await page.getByTestId("indicator-select").selectOption("sinistres_regles");
  await expect(page.getByRole("heading", { name: /Sinistres réglés — par trimestre/ })).toBeVisible();
  const reports = news.filter((n) => n.company_id === star.id && n.source_id === "cmf_rapports");
  await show(page.getByTestId("company-reports"));
  await expect(page.getByTestId("company-reports").getByRole("listitem")).toHaveCount(reports.length);
  await expect(page.getByTestId("listed-source")).toContainText("CMF");
  await axe(page);
});

test("société sans indicateurs trimestriels : message explicite", async ({ page }) => {
  const ids = new Set(Object.keys(activity.societes).map(Number));
  const other = companies.find((c) => !ids.has(c.id))!;
  await page.goto(`/fr/compagnies/${other.id}/`);
  await show(page.getByTestId("no-quarterly"));
  await expect(page.getByTestId("no-quarterly")).toBeVisible();
});

test("comparateur : toutes les sociétés, jusqu'à 8", async ({ page }) => {
  await page.goto("/fr/duel/?onglet=evolution");
  const all = page.getByRole("checkbox");
  await expect(all).toHaveCount(companies.length);
  const checked = page.getByRole("checkbox", { checked: true });
  await expect(checked).toHaveCount(3);
  await expect(page.locator("svg").first()).toBeVisible();
  await expect(page.getByTestId("compare-ranking").getByRole("listitem")).not.toHaveCount(0);
  // descendre à 1 : message
  await checked.first().uncheck({ force: true });
  await checked.first().uncheck({ force: true });
  await expect(page.getByTestId("compare-min")).toBeVisible();
  // monter à 8 : les autres cases sont désactivées
  const unchecked = page.getByRole("checkbox", { checked: false });
  for (let i = 0; i < 7; i++) await unchecked.first().check({ force: true });
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(8);
  await expect(page.getByRole("checkbox", { checked: false }).first()).toBeDisabled();
  // indicateur CMF : les sociétés qui ne le publient pas sont signalées
  await page.getByRole("combobox", { name: "Indicateur" }).selectOption("primes_emises");
  await page.getByRole("radio", { name: "Exercice" }).click();
  await expect(page.getByRole("heading", { name: /Exercice/ })).toBeVisible();
  // classement : noms complets, jamais coupés par des points de suspension
  const clipped = await page.getByTestId("compare-ranking").locator("li button > span:nth-child(3)").evaluateAll((els) =>
    els.filter((e) => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === "ellipsis").length);
  expect(clipped).toBe(0);
  await axe(page);
});

test("export CSV et XLSX d'un tableau", async ({ page }) => {
  await page.goto("/fr/compagnies/?onglet=tableau");
  const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-csv").first().click()]);
  expect(csv.suggestedFilename()).toBe("compagnies.csv");
  const text = await (await csv.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf-8"));
  expect(text.startsWith("﻿Société;")).toBe(true);
  expect(text).toContain(star.nom);
  const [xlsx] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-xlsx").first().click()]);
  expect(xlsx.suggestedFilename()).toBe("compagnies.xlsx");
});

test("bourse : fiches lues sur le site de la Bourse, pas de cours non vérifiés", async ({ page }) => {
  await page.goto("/fr/bourse/");
  await expect(page.getByTestId("stock-quotes")).toContainText("ne sont pas repris");
  await expect(page.getByTestId("stock-sheet")).toHaveCount(analyse.bourse.length);
  const first = analyse.bourse.find((b) => b.isin);
  if (first) await show(page.getByText(first.isin!));
  if (first) await expect(page.getByText(first.isin!)).toBeVisible();
  const listed = companies.filter((c) => c.cotee);
  await show(page.getByTestId("stock-listed"));
  await expect(page.getByTestId("stock-listed").getByRole("listitem")).toHaveCount(listed.length);
  // chiffres clés et ratios : les colonnes des années tombent au même endroit
  await show(page.getByTestId("stock-sheet"));
  const edges = await page.getByTestId("stock-sheet").first().locator("table").evaluateAll((ts) =>
    ts.slice(0, 2).map((t) => [...t.querySelectorAll("thead th")].map((th) => Math.round(th.getBoundingClientRect().right))));
  expect(edges[1]).toEqual(edges[0]);
  await axe(page);
});

test("analyse financière : ratios d'une société, document source et agrégats", async ({ page }) => {
  await page.goto("/fr/analyse/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("analyse financière");
  if (!analyse.societes.some((s) => s.exercices.length)) return;
  const selected = Number(await page.locator("#an-company").inputValue());
  const soc = analyse.societes.find((s) => s.company_id === selected)!;
  const ex = [...soc.exercices].sort((a, b) => b.annee - a.annee)[0]!;
  await expect(page.getByTestId("analysis-pdf")).toHaveAttribute("href", ex.url_document);
  const roe = ex.ratios["roe"];
  const card = page.getByTestId("ratio-roe");
  await expect(card.getByTestId("ratio-value")).toHaveText(roe ? `${nf(Number(roe) * 100, 1)} %` : "non disponible");
  // explication en langage courant et formule visuelle
  await expect(card).toContainText("Combien gagnent les actionnaires");
  await expect(card.getByRole("math")).toContainText("Bénéfice (ou perte) de l'année");
  // familles de ratios en onglets
  await page.getByRole("tab", { name: "Exploitation technique" }).click();
  await expect(page.getByTestId("ratio-sp")).toContainText("Sur 100 dinars de primes");
  await expect(page.getByTestId("ratio-roe")).toHaveCount(0);
  // liquidité : disponibilités (AC71) face aux autres dettes (PA6), valeur publiée ou « non disponible »
  await page.getByRole("tab", { name: "Liquidité", exact: true }).click();
  const liq = ex.ratios["liquidite"];
  await expect(page.getByTestId("ratio-liquidite").getByTestId("ratio-value"))
    .toHaveText(liq ? `${nf(Number(liq) * 100, 1)} %` : "non disponible");
  await expect(page.getByTestId("ratio-part_disp")).toContainText("Quelle part du bilan est en banque et en caisse");
  // aperçu des liens partagés (LinkedIn) : image et adresse absolues
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/.+\/og\/analysis-fr\.jpg$/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /\/fr\/analyse\/$/);
  await axe(page);
  await show(page.getByTestId("analysis-market"));
  await expect(page.getByTestId("analysis-market")).toBeVisible();
  await expect(page.getByTestId("analysis-history-title")).toContainText("Rentabilité des capitaux propres");
  await axe(page);
});

test("analyse : tableau de pilotage, arbre DuPont, face au secteur et écarts d'une société", async ({ page }) => {
  await page.goto("/fr/analyse/");
  const selected = Number(await page.locator("#an-company").inputValue());
  const soc = analyse.societes.find((s) => s.company_id === selected);
  if (!soc?.exercices.length) return;
  const ex = [...soc.exercices].sort((a, b) => b.annee - a.annee)[0]!;
  const prev = soc.exercices.find((e) => e.annee === ex.annee - 1);
  const pct = (v: string | null | undefined) => (v ? `${nf(Number(v) * 100, 1)} %` : "non disponible");
  const tabs = page.getByRole("tablist", { name: "Vues de la société" });
  // nouvelle famille « Activité et structure » dans les ratios détaillés
  await page.getByRole("tab", { name: "Activité et structure" }).click();
  await expect(page.getByTestId("ratio-pt_cp")).toContainText("Combien de dinars dus aux assurés");

  await tabs.getByRole("tab", { name: "Tableau de pilotage" }).click();
  const pilot = page.getByTestId("view-pilotage");
  await expect(pilot.getByTestId("pilot-roe")).toContainText(pct(ex.ratios["roe"]));
  await expect(pilot).toContainText("Clients");
  await expect(pilot).toContainText("Non disponible");
  // flèches gauche / droite entre les onglets
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Arbre DuPont" })).toHaveAttribute("aria-selected", "true");
  const dp = page.getByTestId("view-dupont");
  await expect(dp.getByTestId("dupont-roe")).toContainText(pct(ex.ratios["roe"]));
  await expect(dp.getByTestId("dupont-sp")).toContainText(pct(ex.ratios["sp"]));
  if (prev?.ratios["taux_profit"] && ex.ratios["taux_profit"] && prev.ratios["rotation_cp"] && ex.ratios["rotation_cp"]) {
    await expect(dp.getByTestId("dupont-attribution")).toContainText(`passe de ${pct(prev.ratios["roe"])}`);
  }

  await tabs.getByRole("tab", { name: "Face au secteur" }).click();
  await expect(page.getByTestId("compare-amounts")).toContainText("Primes émises et acceptées");
  await expect(page.getByTestId("cmp-sp")).toContainText(pct(ex.ratios["sp"]));

  await tabs.getByRole("tab", { name: "Écarts avec l'année précédente" }).click();
  const gap = page.getByTestId("view-ecarts");
  if (prev) {
    await expect(gap.getByTestId("gap-CS")).toContainText(/favorable|défavorable|—/);
    await expect(gap.getByTestId("gap-ratios")).toBeVisible();
  } else {
    await expect(gap).toContainText("n'ont pas pu être lus");
  }

  await tabs.getByRole("tab", { name: "Contrôles de cohérence" }).click();
  const ctrl = page.getByTestId("view-controles");
  await expect(ctrl).toContainText("total de l'actif égal au total du passif");
  const res = (ex as { controles?: Record<string, { statut: string }> }).controles ?? {};
  const codes = Object.keys(res);
  if (codes.length) {
    for (const code of codes) await expect(ctrl.getByTestId(`ctrl-${code}`)).toHaveAttribute("data-statut", res[code]!.statut);
    if (res["bilan"]?.statut === "ok") await expect(ctrl.getByTestId("ctrl-detail-bilan")).toContainText("poste(s) contrôlé(s)");
  } else {
    await expect(ctrl.getByTestId("ctrl-none")).toBeVisible();
  }
  await axe(page);
});

test("analyse : tableau de bord sectoriel (tri, ouverture d'une société) et nuages de points", async ({ page }) => {
  await page.goto("/fr/analyse/?onglet=marche");
  if (!analyse.societes.some((s) => s.exercices.length)) return;
  const year = Number(await page.locator("#an-rank-year").inputValue());
  const mtabs = page.getByRole("tablist", { name: "Vues du marché" });
  await mtabs.getByRole("tab", { name: "Tableau de bord sectoriel" }).click();
  const rows = page.getByTestId("dashboard-row");
  const known = new Set(companies.map((c) => c.id));
  const n = analyse.societes.filter((s) => known.has(s.company_id) && s.exercices.some((e) => e.annee === year)).length;
  await expect(rows).toHaveCount(n);
  const table = page.getByTestId("dashboard-table");
  for (const label of ["Secteur (pondéré)", "Moyenne", "Médiane", "Minimum", "Maximum", "Objectif"]) await expect(table).toContainText(label);
  // tri décroissant sur le ROE : la première ligne a le ROE le plus élevé de l'exercice
  await table.getByRole("button", { name: "Trier par Rentabilité des capitaux propres (ROE)" }).click();
  const best = analyse.societes.map((s) => ({ id: s.company_id, v: s.exercices.find((e) => e.annee === year)?.ratios["roe"] }))
    .filter((x) => x.v && known.has(x.id)).sort((a, b) => Number(b.v) - Number(a.v))[0]!;
  const bestName = companies.find((c) => c.id === best.id)!.nom;
  await expect(rows.first()).toContainText(bestName);
  await expect(table.getByRole("columnheader", { name: /ROE/ })).toHaveAttribute("aria-sort", "descending");
  // un nom ouvre la fiche de la société
  await rows.first().getByRole("button", { name: bestName }).click();
  await expect(page.locator("#an-company")).toHaveValue(String(best.id));
  await expect(page.locator("#an-year")).toHaveValue(String(year));
  await expect(page.getByTestId("analysis-company")).toBeInViewport();
  // la page défile en douceur jusqu'à la fiche : attendre la fin du défilement
  await page.waitForFunction(() => new Promise((ok) => {
    const y = window.scrollY;
    setTimeout(() => ok(window.scrollY === y), 400);
  }));

  await show(page.getByTestId("analysis-market"));
  await mtabs.scrollIntoViewIfNeeded();
  await mtabs.getByRole("tab", { name: "Solvabilité et couverture" }).click();
  const pts = analyse.societes.filter((s) => known.has(s.company_id)).filter((s) => {
    const e = s.exercices.find((x) => x.annee === year);
    return e?.ratios["tms"] && e.ratios["couverture"];
  }).length;
  await expect(page.getByTestId("view-solvabilite").getByTestId("scatter-point")).toHaveCount(pts);
  if (pts >= 3) await expect(page.getByTestId("scatter-equation")).toContainText("R² =");
  await mtabs.getByRole("tab", { name: "Croissance et rentabilité" }).click();
  await expect(page.getByTestId("view-croissance")).toContainText("Croissance des primes émises");
  await mtabs.getByRole("tab", { name: "Technique ou financier" }).click();
  await expect(page.getByTestId("techfin-table")).toContainText("Secteur (pondéré)");
  await axe(page);
});

test("analyse : résultats vie et non vie publiés, avec la page du PDF (FR et AR)", async ({ page }) => {
  const known = new Set(companies.map((c) => c.id));
  const hit = analyse.societes.flatMap((s) => s.exercices.map((e) => ({ s, e })))
    .find(({ s, e }) => known.has(s.company_id) && e.postes["RTNV"] && e.postes["RTV"]);
  if (!hit) return;
  const nom = companies.find((c) => c.id === hit.s.company_id)!.nom;
  await page.goto(`/fr/analyse/?marche=resultats&classement-annee=${hit.e.annee}`);
  const view = page.getByTestId("view-resultats");
  const row = view.getByRole("row").filter({ hasText: nom });
  await expect(row).toHaveCount(1);
  const nv = (Number(hit.e.postes["RTNV"]!.valeur) / 1e6).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  await expect(row.getByRole("link", { name: new RegExp(nv.replace(/\s/g, "\\s")) })).toHaveAttribute("href", `${hit.e.url_document}#page=${hit.e.postes["RTNV"]!.page}`);
  await expect(view.getByTestId("split-note")).toContainText("il n'existe pas de résultat net après impôt par catégorie");
  await expect(view.getByTestId("export-csv")).toBeVisible();
  // une société : une ligne par exercice
  await page.locator("#an-split-company").selectOption(String(hit.s.company_id));
  await expect(view.getByRole("row").filter({ hasText: String(hit.e.annee) }).first()).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`resultats-societe=${hit.s.company_id}`));
  await axe(page);
  await page.goto(`/ar/analyse/?marche=resultats&classement-annee=${hit.e.annee}`);
  await expect(page.getByTestId("split-note")).toContainText("لا توجد نتيجة صافية بعد الأداء لكل صنف");
  await axe(page);
});

test("téléphone : aucune page ne déborde en largeur, même avec un texte agrandi", async ({ page }) => {
  // régression du 07/12/2026 : liste « Ratio » plus large que l'écran, en-tête trop large avec un texte agrandi
  await page.setViewportSize({ width: 412, height: 915 });
  const paths = ["", "marche/", "compagnies/", "duel/", "analyse/", "agents/", "reglementation/", "bourse/", "taux/", "veille/"];
  for (const lang of ["fr", "ar"]) {
    for (const p of paths) {
      await page.goto(`/${lang}/${p}`);
      await page.addStyleTag({ content: "html{font-size:130%}" });
      const offenders = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const scrolls = (el: Element | null): boolean => {
          for (let a = el?.parentElement; a && a !== document.body; a = a.parentElement) {
            if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return true;
          }
          return false;
        };
        return [...document.querySelectorAll("main *, header *")]
          .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !scrolls(el); })
          .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}`);
      });
      expect(offenders, `/${lang}/${p}`).toEqual([]);
    }
  }
});

test("compagnies : le réassureur est expliqué au lieu d'un tiret", async ({ page }) => {
  await page.goto("/fr/compagnies/?onglet=tableau");
  const re = companies.find((c) => c.type === "reassurance");
  if (!re) return;
  await expect(page.getByTestId("reinsurance-note").first()).toContainText("réassureur");
  await expect(page.getByRole("row", { name: new RegExp(re.nom) })).toContainText("hors marché direct");
});

test("toutes les pages répondent sans erreur, dans les deux langues", async ({ page }) => {
  const errors = collectErrors(page);
  const paths = ["", "marche/", "compagnies/", "duel/", "analyse/", "agents/", "reglementation/", "bourse/", "taux/", "veille/", "methodologie/", "sources/", "mentions-legales/"];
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

for (const scheme of ["dark", "light"] as const) {
  test(`apparence : système ${scheme === "dark" ? "sombre" : "clair"} par défaut, choix contraire mémorisé (rechargement, langue)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/fr/");
    // le thème clair s'écrit « light only » (voir globals.css)
    const cs = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme.replace(" only", ""));
    expect(await cs()).toBe(scheme);
    await expect(page.getByTestId("theme-menu")).toHaveAccessibleName(/Apparence : Automatique/);
    const choix = scheme === "dark" ? "light" : "dark";
    await page.getByTestId("theme-menu").click();
    await axe(page);
    await page.getByTestId(`theme-${choix}`).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", choix);
    expect(await cs()).toBe(choix);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", choix);
    await page.getByTestId("lang-switch").click();
    await page.getByTestId("lang-ar").click();
    await expect(page).toHaveURL(/\/ar\//);
    await expect(page.locator("html")).toHaveAttribute("data-theme", choix);
    await page.getByTestId("lang-switch").click();
    await page.getByTestId("lang-fr").click();
    await expect(page).toHaveURL(/\/fr\//);
    await expect(page.locator("html")).toHaveAttribute("data-theme", choix);
    // retour à « Automatique » : le système reprend la main
    await page.getByTestId("theme-menu").click();
    await page.getByTestId("theme-auto").click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
    expect(await cs()).toBe(scheme);
  });
}

test("thème Cosmos : sombre étoilé, mémorisé, accessible, ciel retiré en contraste élevé", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  await page.getByTestId("theme-menu").click();
  await page.getByTestId("theme-cosmos").click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(html).toHaveAttribute("data-cosmos", "1");
  await expect(page.getByTestId("theme-menu")).toHaveAccessibleName(/Apparence : Cosmos/);
  const sky = () => page.evaluate(() => getComputedStyle(document.body, "::after").display);
  expect(await sky()).not.toBe("none");
  await axe(page);
  await page.reload();
  await expect(html).toHaveAttribute("data-cosmos", "1");
  await page.goto("/ar/");
  await expect(html).toHaveAttribute("data-cosmos", "1");
  await page.getByTestId("theme-menu").click();
  // contraste élevé non demandé : Cosmos garde son ciel ; demandé, le ciel est retiré
  await expect(page.getByTestId("a11y-contrast")).toHaveAttribute("aria-checked", "false");
  await page.getByTestId("a11y-contrast").click();
  expect(await sky()).toBe("none");
  await page.getByTestId("a11y-contrast").click();
  await page.getByTestId("theme-light").click();
  await expect(html).not.toHaveAttribute("data-cosmos", /.+/);
  await expect(html).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});

test("grand menu « Rubriques » (grand écran) : toutes les rubriques par thème, accessibilité, Échap, arabe", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1280, "grand menu réservé au grand écran");
  await page.goto("/fr/");
  await page.getByTestId("nav-more").click();
  const menu = page.getByTestId("mega-menu");
  await expect(menu).toBeVisible();
  // douze espaces (l'accueil est dans la barre), avec leurs pages, puis les outils avancés
  const spaces = SPACES.filter((x) => x.id !== "home");
  await expect(menu.getByRole("tab")).toHaveCount(spaces.length);
  for (const x of spaces) {
    await menu.locator(`#espace-${x.id}`).click();
    for (const k of x.keys) await expect(menu.locator(`a[href="/fr/${PATHS[k]}"]`)).toBeVisible();
  }
  for (const k of NAV_TOOLS) await expect(menu.locator(`a[href="/fr/${PATHS[k]}"]`)).toBeVisible();
  await axe(page);
  // flèches du clavier et survol
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("tab", { name: "Marché" })).toBeFocused();
  await expect(menu.getByRole("heading", { name: "Marché", exact: true })).toBeVisible();
  await menu.getByRole("tab", { name: "Réglementation" }).hover();
  await expect(menu.getByRole("link", { name: /Lois de finances/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(page.getByTestId("nav-more")).toBeFocused();
  await page.getByTestId("nav-more").click();
  await menu.getByRole("tab", { name: "Marché" }).click();
  await menu.getByRole("link", { name: /^Tunisie, Maroc, Algérie/ }).click();
  await expect(page).toHaveURL(/\/fr\/maroc\/$/);
  await expect(page.getByTestId("mega-menu")).toHaveCount(0);
  await expect(page.locator("header").getByRole("link", { name: "Marché" })).toHaveClass(/text-accent/);
  await page.goto("/ar/");
  await page.getByTestId("nav-more").click();
  await expect(page.getByTestId("mega-menu").getByRole("heading", { name: "السوق", exact: true })).toBeVisible();
  await axe(page);
});

test("pied de page : rubriques regroupées par thème et pages sur les données", async ({ page }) => {
  await page.goto("/fr/");
  const footer = page.locator("footer");
  await expect(footer.getByRole("navigation")).toHaveCount(3);   // espaces, outils avancés, à propos des données
  for (const k of [...SPACES.filter((x) => x.id !== "home").map((x) => x.keys[0]), ...NAV_TOOLS, ...NAV_ABOUT]) await expect(footer.locator(`a[href="/fr/${PATHS[k]}"]`)).toHaveCount(1);
  await expect(footer.getByRole("link", { name: "Mentions légales" })).toHaveAttribute("href", "/fr/mentions-legales/");
});

test("barre d'onglets du bas (téléphone) : rubriques, feuille « Plus », Échap", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1280, "barre d'onglets réservée aux écrans étroits");
  await page.goto("/fr/");
  const bar = page.getByTestId("tab-bar");
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Accueil" })).toHaveAttribute("aria-current", "page");
  // cibles tactiles d'au moins 44 × 44 px
  for (const box of await bar.locator("a, button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect())))
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await bar.getByRole("link", { name: "Marché" }).click();
  await expect(page).toHaveURL(/\/fr\/marche\/$/);
  await page.getByTestId("tab-more").click();
  const sheet = page.getByTestId("more-sheet");
  await expect(sheet).toBeVisible();
  await axe(page);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.getByTestId("tab-more")).toBeFocused();
  await page.getByTestId("tab-more").click();
  await sheet.getByRole("link", { name: "Assistant" }).click();
  await expect(page).toHaveURL(/\/fr\/assistant\/$/);
  await expect(page.getByTestId("tab-more")).toHaveClass(/text-accent/);
});

test("veille : onglets états financiers et indicateurs trimestriels du CMF (filtres, documents non lus, lien direct)", async ({ page }) => {
  const ef = publications.etats_financiers;
  const tr = publications.indicateurs_trimestriels;
  expect(ef.length).toBeGreaterThan(0);
  expect(tr.length).toBeGreaterThan(0);
  await page.goto("/fr/veille/");
  await page.getByRole("tab", { name: "États financiers" }).click();
  await expect(page).toHaveURL(/#etats-financiers$/);
  await expect(page.getByTestId("veille-ef-count")).toContainText(String(ef.length));
  // un document non lu reste listé, avec son lien vers le CMF
  const unread = ef.filter((x) => x.statut !== "lu" && x.statut !== "partiel");   // non lus + intermédiaires
  await page.getByRole("radio", { name: /Non lus/ }).click();
  await expect(page.getByTestId("veille-ef-count")).toContainText(String(unread.length));
  if (unread.length) {
    await expect(page.getByTestId("veille-ef-item").first().getByText(/Chiffres non (lus|repris)/)).toBeVisible();
    await expect(page.getByTestId("veille-ef-item").first().getByRole("link")).toHaveAttribute("href", /^https:\/\/www\.cmf\.tn\//);
  }
  await page.getByTestId("veille-ef-reset").click();
  // états intermédiaires (semestriels) : filtre propre ; un semestre lu est présenté comme tel, comparé au
  // même semestre de l'année précédente quand il est lu lui aussi
  const interim = ef.filter((x) => x.nature === "intermediaire");
  await page.getByRole("radio", { name: /Intermédiaires/ }).click();
  await expect(page.getByTestId("veille-ef-count")).toContainText(String(interim.length));
  if (interim.length) await expect(page.getByTestId("veille-ef-item").first()).toContainText("États financiers intermédiaires au");
  const lus = (y: number | null, cid: number | null) => interim.find((x) => x.annee === y && x.company_id === cid
    && x.periode === "30/06" && (x.statut === "lu" || x.statut === "partiel"));
  const s1 = interim.find((x) => x.periode === "30/06" && x.chiffres.primes_emises && lus((x.annee ?? 0) - 1, x.company_id)?.chiffres.primes_emises);
  if (s1) {
    await page.getByRole("combobox", { name: "Société" }).selectOption(String(s1.company_id));
    await page.getByRole("combobox", { name: "Exercice" }).selectOption(String(s1.annee));
    const item = page.getByTestId("veille-ef-item").filter({ hasText: "intermédiaires au 30/06" }).first();
    await expect(item.getByTestId("veille-ef-semestre")).toContainText(`1er semestre : du 1er janvier au 30 juin ${s1.annee}`);
    await expect(item).toContainText(`par rapport au 1er semestre ${(s1.annee ?? 0) - 1}`);
  }
  await page.getByTestId("veille-ef-reset").click();
  const starEf = ef.filter((x) => x.company_id === star.id);
  await page.getByRole("combobox", { name: "Société" }).selectOption(String(star.id));
  await expect(page.getByTestId("veille-ef-count")).toContainText(String(starEf.length));
  await axe(page);

  // lien direct vers les indicateurs trimestriels ; filtre exercice + trimestre
  await page.goto("/fr/veille/#indicateurs-trimestriels");
  await expect(page.getByRole("tab", { name: "Indicateurs trimestriels" })).toHaveAttribute("aria-selected", "true");
  const last = tr[0]!;
  const n = tr.filter((x) => x.annee === last.annee && x.trimestre === last.trimestre).length;
  await page.getByRole("combobox", { name: "Exercice" }).selectOption(String(last.annee));
  await page.getByRole("combobox", { name: "Trimestre" }).selectOption(String(last.trimestre));
  await expect(page.getByTestId("veille-trim-item")).toHaveCount(n);
  await expect(page.getByTestId("veille-trim-item").first()).toContainText(`T${last.trimestre} ${last.annee}`);
  await axe(page);
});

test("veille : rapports annuels du secteur (CGA, FTUSA) ; documents des sociétés sous « États financiers »", async ({ page }) => {
  const sector = news.filter((n) => n.source_id === "cga_rapports" || n.source_id === "ftusa_rapport");
  const ofCompanies = news.filter((n) => !sector.includes(n));
  expect(sector.length).toBeGreaterThan(0);
  expect(ofCompanies.length).toBeGreaterThan(0);
  await page.goto("/fr/veille/");
  const count = page.getByTestId("news-count");
  const list = page.getByTestId("news-list").getByRole("listitem");
  // dix par page
  await expect(list).toHaveCount(Math.min(10, sector.length));
  await expect(count).toContainText(String(sector.length));
  // seulement la CGA et la FTUSA comme sources
  await expect(page.getByRole("radio", { name: /CMF|Site de la société/ })).toHaveCount(0);
  const cga = news.filter((n) => n.source_id === "cga_rapports").length;
  await page.getByRole("radio", { name: /CGA/ }).click();
  await expect(list).toHaveCount(Math.min(10, cga));
  await expect(count).toContainText(String(cga));
  await expect(page).toHaveURL(/source=CGA/);
  await page.getByTestId("news-search").fill("zzzz introuvable");
  await expect(page.getByTestId("news-empty")).toBeVisible();
  await page.getByTestId("news-reset").click();
  await expect(list).toHaveCount(Math.min(10, sector.length));
  await axe(page);

  // onglet « États financiers » > « Rapports annuels des sociétés » : CMF et sites des sociétés, filtrables
  await page.getByRole("tab", { name: "États financiers" }).click();
  await expect(page).toHaveURL(/\/veille\/#etats-financiers$/); // les filtres du premier onglet ne suivent pas
  await page.getByRole("tab", { name: "Rapports annuels des sociétés" }).click();
  await expect(list).toHaveCount(Math.min(10, ofCompanies.length));
  await expect(page.getByRole("radio", { name: /CGA|FTUSA/ })).toHaveCount(0);
  const starReports = ofCompanies.filter((n) => n.company_id === star.id && /\b2024\b/.test(n.titre));
  await page.getByRole("combobox", { name: "Exercice" }).selectOption("2024");
  await page.getByRole("combobox", { name: "Société" }).selectOption(String(star.id));
  await expect(list).toHaveCount(starReports.length);
  await expect(page).toHaveURL(new RegExp(`annee=2024.*societe=${star.id}`));
  await axe(page);
});

test("recherche rapide (Ctrl + K) vers la fiche d'une société", async ({ page }) => {
  await page.goto("/fr/");
  await page.keyboard.press("Control+k");
  const palette = page.getByTestId("palette");
  await expect(palette).toBeVisible();
  await palette.getByRole("combobox").fill(star.nom);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/fr/compagnies/${star.id}/$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(star.nom);
});

test("intermédiaires : agents, courtiers, producteurs vie et experts du rapport CGA, sourcés, FR et AR", async ({ page }) => {
  const errors = collectErrors(page);
  type Y = { annee: number; url: string; total: number | null; courtiers: number | null; pages: Record<string, number> };
  const inter = load<{ intermediaires: { annees: Y[] } }>("agents.json").intermediaires.annees;
  const last = inter.at(-1)!;
  await page.goto("/fr/agents/");
  await show(page.getByTestId("intermediaries"));
  const sec = page.getByTestId("intermediaries");
  await expect(sec).toContainText("ne publie pas de liste nominative des courtiers");
  const t = String(last.total);
  await expect(page.getByTestId("inter-kpi-total")).toContainText(new RegExp(`${t.slice(0, -3)}\\s?${t.slice(-3)}`));
  await expect(page.getByTestId("inter-kpi-courtiers")).toContainText(String(last.courtiers));
  await expect(page.getByTestId("inter-share")).toContainText(`en ${last.annee}`);
  await expect(page.getByTestId("inter-reports").getByRole("link")).toHaveCount(inter.length);
  await expect(page.getByTestId("inter-reports").getByRole("link").last()).toHaveAttribute("href", new RegExp(last.url.replace(/[.?*+^$()[\]{}|\\]/g, "\\$&")));
  await expect(page.getByTestId("inter-missing")).toBeVisible();
  await axe(page);
  await page.goto("/ar/agents/");
  await expect(page.getByTestId("intermediaries")).toContainText("السماسرة");
  expect(errors).toEqual([]);
});

test("agents : carte des gouvernorats, filtre par compagnie et détail d'un gouvernorat", async ({ page }) => {
  test.skip(agents.annee === null, "aucun rapport du CGA lu");
  const errors = collectErrors(page);
  await page.goto("/fr/agents/");
  await expect(page.getByText(`Rapport annuel ${agents.annee} du CGA`, { exact: true })).toBeVisible();
  await expect(page.getByTestId("agents-kpi-total")).toContainText(nf(agents.total!, 0));
  const map = page.getByTestId("agents-map");
  // 24 gouvernorats sur la carte, plus les 4 du Grand Tunis dans l'encart
  await expect(map.locator("path[data-code][role=button]")).toHaveCount(28);
  const sfax = agents.gouvernorats!.find((g) => g.code === "TN-61")!;
  await expect(map.locator('path[data-code="TN-61"]')).toHaveAttribute("data-value", String(sfax.total));
  await map.locator('path[data-code="TN-61"]').hover();
  await expect(page.getByTestId("agents-tip")).toContainText("Sfax");
  // Clavier : Entrée ouvre le détail du gouvernorat
  await map.locator('path[data-code="TN-61"]').focus();
  await page.keyboard.press("Enter");
  const detail = page.getByTestId("agents-gov");
  await expect(detail.getByRole("heading", { level: 2 })).toHaveText("Sfax");
  await expect(detail.locator("li")).toHaveCount(agents.societes!.filter((s) => (s.valeurs["TN-61"] ?? 0) > 0).length);
  await detail.getByRole("button", { name: "Tous les gouvernorats" }).click();
  await expect(page.getByTestId("agents-ranking").locator("li")).toHaveCount(24);
  // Filtre par compagnie : les valeurs de la carte suivent la ligne de la compagnie dans le rapport
  const first = agents.societes![0]!;
  await page.getByTestId("agents-company").selectOption(first.nom_publie);
  await expect(page.getByTestId("agents-kpi-total")).toContainText(nf(first.total, 0));
  await expect(map.locator('path[data-code="TN-11"]').first()).toHaveAttribute("data-value", String(first.valeurs["TN-11"] ?? 0));
  // Source : le rapport du CGA, avec sa page
  await expect(page.getByRole("link", { name: new RegExp(`page ${agents.page}`) })).toHaveAttribute("href", agents.url_document!);
  await page.getByText("Tableau complet").click();
  await expect(page.getByTestId("agents-table").locator("tbody tr")).toHaveCount(agents.societes!.length + 1);
  await axe(page);
  // chaque rapport lu reste consultable : choix de l'exercice (carte, chiffres et source de cet exercice)
  const older = (agents.exercices ?? []).slice(1);
  if (older.length) {
    const ex = older[0]!;
    // le filtre par compagnie est conservé d'un exercice à l'autre (suivi d'une compagnie) : on revient à « toutes »
    await page.getByTestId("agents-company").selectOption("");
    await page.getByTestId("agents-year").selectOption(String(ex.annee));
    await expect(page.getByText(`Rapport annuel ${ex.annee} du CGA`, { exact: true })).toBeVisible();
    await expect(page.getByTestId("agents-kpi-total")).toContainText(nf(ex.total, 0));
    await expect(page.getByRole("link", { name: new RegExp(`page ${ex.page}`) })).toHaveAttribute("href", ex.url_document);
  }
  await page.goto("/ar/agents/");
  await expect(page.getByTestId("agents-map")).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("réglementation : liste filtrable, codes et codes manquants", async ({ page }) => {
  test.skip(!reg.documents.length, "aucun texte collecté");
  const errors = collectErrors(page);
  await page.goto("/fr/reglementation/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cadre législatif et réglementaire");
  // les codes sont présentés à part, en tête de page
  const codes = reg.documents.filter((d) => d.type === "code");
  await expect(page.getByTestId("reg-list").locator("li")).toHaveCount(reg.documents.length - codes.length);
  await expect(page.getByTestId("reg-list").locator("li:visible")).toHaveCount(10); // le reste sur les pages suivantes
  await page.getByRole("tab", { name: /^Codes/ }).click();
  if (reg.codes_manquants.length) await expect(page.getByTestId("reg-missing")).toContainText(reg.codes_manquants[0]!.fr);
  if (codes.length) await expect(page.getByTestId("reg-codes").getByRole("link")).toHaveCount(codes.length);
  // filtre par type : seules les circulaires restent, et l'adresse garde le filtre
  await axe(page);
  await page.getByRole("tab", { name: /^Textes/ }).click();
  const circ = reg.documents.filter((d) => d.type === "circulaire").length;
  if (circ) {
    // le filtre n'agit qu'une fois la page interactive : on réessaie jusque-là
    await expect(async () => {
      await page.getByTestId("reg-type").selectOption("circulaire");
      await expect(page.getByTestId("reg-list").locator("li")).toHaveCount(circ, { timeout: 1000 });
    }).toPass();
    await expect(page).toHaveURL(/type=circulaire/);
  }
  await axe(page);
  await page.goto("/ar/reglementation/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(errors).toEqual([]);
});

type LfData = { lois: { annee: number; slug: string | null; nb_articles: number; nb_assurance: number;
  articles: { n: number; assurance: string[] }[] }[];
  comparaison: { recente: number; precedente: number; sans_suite: number[];
    lignes: { n: number; statut: string; avec: number | null; chiffres_differents: boolean | null }[] } | null };
const lfData = load<LfData>("lois_finances.json");

test("lois de finances : articles qui touchent l'assurance et comparaison article par article", async ({ page }) => {
  test.skip(!lfData.lois.length, "aucune loi de finances découpée");
  const errors = collectErrors(page);
  const [recente] = lfData.lois;
  await page.goto("/fr/reglementation/");
  await page.getByTestId("lf-link").click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/lois-de-finances\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lois de finances et assurance");
  await expect(page.getByTestId("lf-kpi-articles").locator("[data-value]")).toHaveAttribute("data-value", String(recente!.nb_articles));
  await expect(page.getByTestId("lf-kpi-assurance").locator("[data-value]")).toHaveAttribute("data-value", String(recente!.nb_assurance));
  const insured = recente!.articles.filter((a) => a.assurance.length);
  if (insured.length) {
    await expect(page.getByTestId("lf-assurance-list").locator(":scope > li")).toHaveCount(insured.length);
    await expect(page.getByTestId(`lf-art-${recente!.annee}-${insured[0]!.n}`).locator("p[lang=ar]").first()).toHaveAttribute("dir", "rtl");
  }
  if (recente!.slug) await expect(page.getByTestId("lf-reader-link")).toHaveAttribute("href", `/fr/reglementation/${recente!.slug}/`);
  // une copie de presse n'est jamais présentée comme le texte du ministère (seul le JORT fait foi)
  if ((recente as { source_id?: string }).source_id === "jort_lapresse")
    await expect(page.getByTestId("lf-source-note")).toContainText("seul le JORT fait foi");
  else await expect(page.getByTestId("lf-source-note")).toContainText("ministère des Finances");
  const c = lfData.comparaison;
  if (c) {
    await expect(page.getByTestId("lf-compare-list").locator(":scope > li")).toHaveCount(c.lignes.length);
    // filtre : seulement les articles qui touchent l'assurance (dans l'une ou l'autre loi)
    const old = lfData.lois.find((l) => l.annee === c.precedente)!;
    const oldIns = new Set(old.articles.filter((a) => a.assurance.length).map((a) => a.n));
    const recIns = new Set(recente!.articles.filter((a) => a.assurance.length).map((a) => a.n));
    const expected = c.lignes.filter((l) => recIns.has(l.n) || (l.avec !== null && oldIns.has(l.avec))).length;
    await expect(async () => {
      await page.getByTestId("lf-only-insurance").check();
      await expect(page.getByTestId("lf-compare-list").locator(":scope > li")).toHaveCount(expected, { timeout: 1000 });
    }).toPass();
    await page.getByTestId("lf-only-insurance").uncheck();
    const proches = c.lignes.filter((l) => l.statut === "proche").length;
    await page.getByTestId("lf-statut").selectOption("proche");
    await expect(page.getByTestId("lf-compare-list").locator(":scope > li")).toHaveCount(proches);
    if (proches) {
      const row = page.getByTestId("lf-compare-list").locator(":scope > li").first();
      await row.locator("summary").click();
      await expect(row.locator("p[lang=ar]")).toHaveCount(2);
    }
    const numbersFlagged = c.lignes.filter((l) => l.statut === "proche" && l.chiffres_differents).length;
    await expect(page.getByTestId("lf-compare-list").getByTestId("lf-numbers")).toHaveCount(numbersFlagged);
    if (c.sans_suite.length) await expect(page.getByTestId("lf-dropped")).toContainText(String(c.sans_suite.length));
  }
  // ce que chaque loi change dans le code des assurances (2020 à 2027)
  await expect(page.getByTestId("lf-code-2020")).toContainText("Code modifié : art. 176");
  await expect(page.getByTestId("lf-code-2022")).toContainText("Code inchangé");
  await expect(page.getByTestId("lf-code-2025")).toContainText("art. 172, 174, 175, 176");
  // une loi lue dans l'édition française s'affiche de gauche à droite
  await page.getByTestId("lf-year").selectOption("2020");
  await expect(page.getByTestId("lf-art-2020-21").locator("p[lang=fr]").first()).toHaveAttribute("dir", "ltr");
  await expect(page.getByTestId("lf-source-note")).toContainText("Édition française");
  await axe(page);
  await page.getByTestId("lf-code-2020").getByRole("link").first().click();
  await expect(page).toHaveURL(/langue=fr#/);
  await expect(page.locator(new URL(page.url()).hash)).toContainText("article 176 du code des assurances");
  await expect(page.locator(new URL(page.url()).hash)).toBeInViewport();
  await page.goto("/ar/reglementation/lois-de-finances/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("قوانين المالية والتأمين");
  await axe(page);
  expect(errors).toEqual([]);
});

test("réglementation : textes relus sur l'image du PDF (tarif auto, bonus-malus), ancienne adresse gardée", async ({ page }) => {
  await page.goto("/fr/reglementation/circulaire-2017-1/?langue=fr");
  await expect(page.getByTestId("reg-relu").first()).toContainText("Passages relus sur l'image du PDF officiel");
  await expect(page.getByText("5 à 6 chevaux : 140").first()).toBeVisible();
  // l'adresse publiée avant que la référence du texte soit bien lue mène au même texte, avec les choix du lien
  await page.goto("/ar/reglementation/loi-1992-24-art1-texte2/?langue=ar");
  await expect(page).toHaveURL(/\/ar\/reglementation\/decision-2019-05-08\/\?langue=ar$/);
  await expect(page.getByTestId("reg-relu")).toBeVisible();
  await expect(page.getByText("القسم 8: 200 %").first()).toBeVisible();
});

test("réglementation : un texte modifié ou abrogé depuis l'annonce et mène à la version à jour", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/reglementation/arrete-2001-02-27-art1/");
  const note = page.getByTestId("reg-outdated");
  await expect(note).toContainText("Ce texte a changé depuis");
  await expect(note.getByTestId("reg-changes").locator("li")).toHaveCount(8);
  await expect(note).toContainText("Article 8 bis : ajouté par l'arrêté du 5 janvier 2009");
  await axe(page);
  await note.getByRole("link", { name: "Lire la version à jour : Article 31", exact: true }).click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/code-assurances\/\?langue=fr#/);
  await expect(page.locator(`[id="${decodeURIComponent(new URL(page.url()).hash.slice(1))}"]`)).toContainText("Point 5 modifié par art 1er de l’arrêté du 1er mars 2016");
  // texte abrogé, en arabe : la page le dit et mène au texte qui l'a remplacé
  await page.goto("/ar/reglementation/circulaire-2007-2/");
  await expect(note).toHaveAttribute("data-statut", "abroge");
  await axe(page);
  await note.getByRole("link").click();
  await expect(page).toHaveURL(/\/ar\/reglementation\/decision-2019-05-08\/\?langue=ar#art-15$/);
  await expect(page.locator("#art-15")).toBeInViewport();
  // la liste le signale aussi
  await page.goto("/fr/reglementation/?q=2007&type=circulaire");
  await expect(page.getByTestId("reg-changed").first()).toHaveText("Abrogé");
  expect(errors).toEqual([]);
});

test("réglementation : l'essentiel du code des assurances", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/reglementation/");
  await page.getByTestId("code-link").click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/code-essentiel\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Code des assurances : l'essentiel");
  await expect(page.getByTestId("code-notice")).toContainText("ne sont pas un avis juridique");
  await expect(page.getByTestId("code-delays").locator("tbody tr")).toHaveCount(delayRows().length);
  await expect(page.getByTestId("code-read")).toHaveCount(PROVISIONS.length);
  await expect(page.getByTestId("code-lf2025")).toContainText("1er janvier 2025");
  await expect(page.getByTestId("code-laws")).toHaveAttribute("href", /lois-de-finances\/#code$/);
  await axe(page);
  // le lien ouvre bien l'article dans le lecteur
  await page.getByTestId("code-art-14").getByTestId("code-read").click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/code-assurances\/\?langue=fr#art-14$/);
  await expect(page.locator("#art-14")).toContainText("prescrites dans un délai de deux ans");
  await expect(page.locator("#art-14")).toBeInViewport();
  await page.goto("/ar/reglementation/code-essentiel/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await axe(page);
  // en arabe, la loi de promulgation a aussi un article 5 : le lien doit viser celui du code
  await page.getByTestId("code-art-5").getByTestId("code-read").click();
  await expect(page).toHaveURL(/langue=ar#art-5-\d+$/);
  await expect(page.locator(new URL(page.url()).hash)).toContainText("تحدد مدة التأمين في العقد");
  expect(errors).toEqual([]);
});

test("calcul : délais du code, du sinistre à l'agenda", async ({ page }) => {
  const errors = collectErrors(page);
  await page.clock.setFixedTime(new Date("2027-01-04T10:00:00Z"));
  await page.goto("/fr/apprendre/?onglet=cours");
  await page.getByTestId("cours-calculs").getByRole("link", { name: "Calculez votre délai" }).click();
  await expect(page).toHaveURL(/code-essentiel\/#calcul$/);
  const outil = page.getByTestId("calcul-delais");
  await expect(outil).toBeInViewport();
  await outil.locator("input[type=date]").fill("2026-12-31");
  await expect(outil.getByTestId("delai-declarer")).toContainText("jeudi 7 janvier 2027");
  await expect(outil.getByTestId("delai-declarer")).toContainText("Il reste 3 jours");
  await expect(outil.getByTestId("delai-agir")).toContainText("dimanche 31 décembre 2028");
  await outil.getByLabel("Votre situation").selectOption("vol");
  await expect(outil.getByTestId("delai-declarerVol")).toContainText("C'est aujourd'hui");
  const [d] = await Promise.all([page.waitForEvent("download"), outil.getByRole("button", { name: "Ajouter à mon agenda" }).click()]);
  expect(readFileSync(await d.path(), "utf-8")).toContain("DTSTART;VALUE=DATE:20270104");
  await outil.getByLabel("Votre situation").selectOption("impaye");
  await outil.locator("input[type=date]").fill("2026-12-01");
  await expect(outil.getByTestId("delai-suspension")).toContainText("Passé depuis 14 jours");
  await expect(outil.getByRole("button")).toHaveCount(0);
  await axe(page);
  await outil.getByTestId("delai-suspension").getByRole("link", { name: "Article 11" }).click();
  await expect(page.locator("#art-11")).toContainText("vingt jours après l'envoi");
  await page.goto("/ar/reglementation/code-essentiel/#calcul");
  await expect(page.getByTestId("delai-declarer")).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("calcul : prime RC automobile, tous les usages de la circulaire", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/apprendre/?onglet=cours");
  await page.getByTestId("cours-calculs").getByRole("link", { name: /Calculez la prime/ }).click();
  const outil = page.getByTestId("prime-rc"), total = page.getByTestId("prime-rc-total");
  await expect(outil).toBeInViewport();
  await expect(total).toHaveText("323,000 DT"); // 140 × 200 % × 1,14 + 3,800
  await outil.getByLabel("Usage du véhicule").selectOption("propre");
  await expect(outil.getByLabel("Classe de bonus-malus")).toHaveValue("5");
  await outil.getByLabel("Puissance fiscale").selectOption("3");
  await expect(total).toHaveText("451,820 DT");
  await outil.getByLabel("Usage du véhicule").selectOption("tiers");
  await outil.getByLabel("Poids total, en tonnes").fill("19");
  await outil.getByLabel("Charge utile, en tonnes").fill("10");
  await outil.getByLabel("Classe de bonus-malus").selectOption("3");
  await expect(total).toHaveText("585,200 DT");
  await expect(outil.getByLabel("Puissance fiscale")).toHaveCount(0);
  await expect(outil.getByTestId("prime-rc-ecart")).toContainText("276,000 DT");
  await axe(page);
  await outil.getByLabel("Charge utile, en tonnes").fill("25");
  await expect(outil).toContainText("plus petite que le poids total");
  await expect(total).toHaveCount(0);
  await outil.getByLabel("Usage du véhicule").selectOption("deuxroues");
  await expect(outil.getByLabel("Classe de bonus-malus")).toHaveCount(0);
  await expect(total).toHaveText("74,480 DT");
  await page.goto("/ar/auto/#prime-rc");
  await expect(total).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("calcul : indemnité étape par étape, chiffres écrits au clavier", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/apprendre/?onglet=cours");
  await page.getByTestId("cours-calculs").getByRole("link", { name: /Calculez une indemnité/ }).click();
  const outil = page.getByTestId("atelier-indemnite"), res = outil.locator(".c-res");
  await expect(outil).toBeInViewport();
  await expect(res).toContainText(/4\s860\s*DT/);
  await outil.getByRole("textbox", { name: "Capital assuré" }).fill("60000");
  await expect(res).toContainText(/6\s480\s*DT/);
  await outil.getByRole("slider", { name: "Âge du bien" }).fill("0");
  await expect(res).toContainText(/10\s800\s*DT/);
  await outil.getByRole("textbox", { name: "Prix du même bien, neuf" }).fill("250000");
  await expect(res).toContainText(/20\s000\s*DT/);
  await expect(outil).toContainText("Le contrat s’arrête à ce montant");
  await axe(page);
  expect(errors).toEqual([]);
});

test("réglementation : comparer deux versions d'un texte", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/reglementation/");
  await page.getByTestId("versions-link").click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/comparer\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Comparer deux versions d'un texte");
  const articles = page.getByTestId("version-article");
  await expect(articles).toHaveCount(20);
  await expect(articles.first()).toHaveAttribute("data-statut", "modifie");
  await expect(articles.first().locator("ins, del").first()).toBeVisible();
  await page.getByTestId("version-more").click();
  await expect(articles).toHaveCount(40);
  await axe(page);
  await page.getByTestId("version-statuts").locator("[data-statut=tous]").click();
  await page.getByTestId("version-search").fill("14");
  await expect(articles).toHaveCount(1);
  await expect(articles.first()).toHaveAttribute("data-num", "14");
  await articles.first().getByTestId("version-read").click();
  await expect(page).toHaveURL(/\/fr\/reglementation\/code-assurances\/\?langue=fr#art-14$/);
  await expect(page.locator("#art-14")).toBeInViewport();
  // la fiche du texte mène à sa comparaison, le lien garde le texte et le statut choisis
  await page.goto("/ar/reglementation/code-assurances/");
  await page.getByTestId("versions-link").first().click();
  await expect(page).toHaveURL(/\/ar\/reglementation\/comparer\//);
  await expect(articles.first()).toBeVisible();
  await axe(page);
  await page.goto("/ar/reglementation/comparer/?statut=abroge");
  await expect(articles.first()).toHaveAttribute("data-statut", "abroge");
  expect(errors).toEqual([]);
});

test("marché : frise des textes réglementaires sur les graphiques", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  await expect(page.getByTestId("frise-list")).toHaveCount(0);
  await page.getByTestId("frise-on").check();
  await expect(page).toHaveURL(/[?&]textes=1/);
  const list = page.getByTestId("frise-list");
  await expect(list).toBeVisible();
  const years = list.locator("[data-testid^=frise-year-]");
  const before = await years.count();
  expect(before).toBeGreaterThan(0);
  // repères sur au moins un graphique dont l'axe est en années
  await expect(page.locator("svg text").filter({ hasText: /^§\d+$/ }).first()).toBeAttached();
  // sans les lois de finances ni les lois, il reste moins (ou autant) de textes ; l'adresse garde le choix
  await page.getByTestId("frise-group-lf").uncheck();
  await expect(page).toHaveURL(/frise=lois%2Ccga|frise=lois,cga/);
  await page.getByTestId("frise-group-lois").uncheck();
  await page.getByTestId("frise-group-cga").uncheck();
  await expect(page.getByTestId("frise-list")).toContainText("Aucun texte");
  await expect(page.locator("svg text").filter({ hasText: /^§\d+$/ })).toHaveCount(0);
  await page.getByTestId("frise-group-lf").check();
  await expect(years.first()).toBeVisible();
  await axe(page);
  // l'adresse partagée rouvre la frise telle quelle, en arabe aussi
  await page.goto("/ar/marche/?textes=1&frise=lf,lois,cga");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("frise-list").locator("[data-testid^=frise-year-]")).toHaveCount(before);
  await expect(page.getByTestId("frise-list").locator("a").first()).toHaveAttribute("href", /^\/ar\/reglementation\/.+\/$/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("réglementation : disposition à retenir (LF 2016 art. 56, JORT du 08/01/2016 art. 4 bis)", async ({ page }) => {
  const docs = reg.documents.filter((d) => (d as { dispositions?: unknown[] }).dispositions?.length);
  test.skip(!docs.length, "aucune disposition signalée");
  const errors = collectErrors(page);
  for (const [locale, doc] of [["fr", docs[0]!], ["ar", docs[docs.length - 1]!]] as const) {
    const k = (doc as unknown as { dispositions: { langue: string; num: string; bloc: number | null }[] }).dispositions[0]!;
    await page.goto(`/${locale}/reglementation/${doc.slug}/`);
    await expect(page.getByTestId("reg-key")).toBeVisible();
    await expect(page.getByTestId("reg-key-item").first()).toHaveAttribute("data-num", k.num);
    if (k.bloc !== null) {
      await page.getByTestId("reg-key-link").first().click();
      await expect(page).toHaveURL(new RegExp(`langue=${k.langue}#art-${k.num}`));
      await expect(page.locator(`[id^="art-${k.num}"]`).first()).toBeVisible();
    }
    await axe(page);
  }
  expect(errors).toEqual([]);
});

test("réglementation : lecture d'un code et recherche par mots clés", async ({ page }) => {
  const doc = reg.documents.find((d) => d.type === "code" && d.versions.fr?.fichier && d.versions.fr.nb_articles > 50)
    ?? reg.documents.find((d) => d.versions.fr?.fichier);
  test.skip(!doc, "aucun texte intégral");
  const errors = collectErrors(page);
  await page.goto(`/fr/reglementation/${doc!.slug}/`);
  await expect(page.getByTestId("reader-text")).toBeVisible();
  const nArt = doc!.versions.fr!.nb_articles;
  await expect(page.getByTestId("reader-article")).toHaveCount(nArt);
  const first = await page.getByTestId("reader-article").first().locator("p").innerText();
  const word = (first.match(/[A-Za-zÀ-ÿ]{7,}/) ?? ["assurance"])[0];
  await page.getByTestId("reader-search").fill(word);
  await expect(page.getByTestId("reader-count")).toContainText(/1 sur \d+/);
  await expect(page.locator("mark").first()).toBeVisible();
  await page.getByTestId("reader-search").press("Enter");
  await expect(page.getByTestId("reader-count")).toContainText(/2 sur \d+|1 sur 1/);
  await page.getByTestId("reader-only").check();
  const shown = await page.getByTestId("reader-article").count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThanOrEqual(nArt);
  // aller à un article
  await page.getByTestId("reader-only").uncheck();
  if (nArt >= 2) {
    await page.getByTestId("reader-goto").fill("2");
    await page.getByTestId("reader-goto").press("Enter");
    await expect(page.locator("#art-2")).toBeInViewport();
  }
  await axe(page);
  if (doc!.versions.ar?.fichier) {
    await page.getByTestId("reader-lang-ar").click();
    await expect(page.getByTestId("reader-text")).toHaveAttribute("dir", "rtl");
  }
  expect(errors).toEqual([]);
});

test("accueil : nombre de visiteurs publié par GoatCounter, page vue comptée", async ({ page }) => {
  await page.goto("/fr/");
  await expect(page.getByTestId("visit-counter")).toContainText(nf(1234, 0));
  await expect(page.getByTestId("visit-counter")).toContainText("08/12/2026");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __gc?: string[] }).__gc ?? [])).toContain("/fr/");
  await page.goto("/ar/");
  await expect(page.getByTestId("visit-counter")).toContainText("زوار الموقع");
});

test.describe("compteur indisponible", () => {
  test.use({ visits: null });
  test("accueil : « non disponible » quand GoatCounter ne répond pas", async ({ page }) => {
    await page.goto("/fr/");
    await expect(page.getByTestId("visit-counter")).toContainText("non disponible");
  });
});

test("icône d'onglet et raccourci d'écran d'accueil servis", async ({ page, request }) => {
  await page.goto("/fr/");
  const hrefs = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"], link[rel="shortcut icon"]')
    .evaluateAll((ls) => ls.map((l) => l.getAttribute("href")!));
  expect(hrefs).toEqual(expect.arrayContaining(["/favicon.svg", "/favicon-32.png", "/apple-touch-icon.png", "/manifest.webmanifest"]));
  for (const h of hrefs) expect((await request.get(h)).status(), h).toBe(200);
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  for (const i of manifest.icons) expect((await request.get(`/${i.src}`)).status(), i.src).toBe(200);
});

test("en-tête : nom complet du site visible à toutes les largeurs, sans débordement", async ({ page }) => {
  for (const [width, loc, name] of [[360, "fr", "Observatoire Assurance"], [1280, "fr", "Observatoire Assurance"], [1920, "fr", "Observatoire Assurance"], [412, "ar", "مرصد التأمين"]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/${loc}/`);
    const n = page.getByTestId("site-name");
    await expect(n).toBeVisible();
    await expect(n).toContainText(name);
    await expect(n).toContainText(loc === "fr" ? "Tunisie" : "تونس");
    expect(await page.evaluate(() => { const h = document.querySelector("header > div")!; return h.scrollWidth - h.clientWidth; }), `${width}px`).toBeLessThanOrEqual(0);
  }
});

test("en-tête : rubrique Accueil dans le menu du grand écran, active sur l'accueil", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "menu complet réservé aux écrans larges");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/fr/marche/");
  const home = page.locator("header nav").getByRole("link", { name: "Accueil" });
  await expect(home).toBeVisible();
  await home.click();
  await expect(page).toHaveURL(/\/fr\/$/);
  await expect(page.locator("header nav").getByRole("link", { name: "Accueil" })).toHaveAttribute("aria-current", "page");
  await page.goto("/ar/");
  await expect(page.locator("header nav").getByRole("link", { name: "الرئيسية" })).toBeVisible();
  // la vidéo du mois vient juste après l'accueil, dans les trois langues
  for (const l of ["fr", "ar", "en"]) {
    await page.goto(`/${l}/`);
    await expect(page.locator("header nav").getByRole("link").nth(1)).toHaveAttribute("href", /\/video-du-mois\/$/);
  }
});

test("en-tête : le logo ne touche pas le menu, quelle que soit la largeur de l'écran", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "menu complet réservé aux écrans larges");
  for (const width of [1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/fr/");
    const gap = await page.evaluate(() => {
      const logo = document.querySelector('header a[href$="/fr/"]')!;
      const edge = Math.max(...[...logo.querySelectorAll("*")].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1)
        .map((r) => r.right));
      return document.querySelector("header nav")!.getBoundingClientRect().left - edge;
    });
    expect(gap, `${width}px`).toBeGreaterThanOrEqual(24);
  }
});

type ChangesData = { evenements: { type: string; url: string; company_id: number | null }[]; revisions: { document: string | null }[] };
const changes = load<ChangesData>("changes.json");

test("nouveautés : journal sourcé, chiffres corrigés, suivi d'une société et flux Atom", async ({ page, request }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/nouveautes/");
  await expect(page.getByTestId("updates-banner")).toContainText("Première visite");
  const first = changes.evenements[0]!;
  await expect(page.getByTestId("maj-item").first().getByRole("link")).toHaveAttribute("href", first.url);
  await page.getByRole("tab", { name: "Chiffres corrigés" }).click();
  await expect(page).toHaveURL(/vue=revisions/);
  if (changes.revisions.length) await expect(page.getByRole("link", { name: "nouveau", exact: true }).first()).toHaveAttribute("href", changes.revisions[0]!.document!);
  // guide des alertes : un bouton mène aux 3 étapes, l'abonnement Feedly est prérempli
  await page.getByTestId("alerts-cta").click();
  await expect(page.getByTestId("alerts-guide")).toBeVisible();
  await expect(page.getByTestId("alert-feedly")).toHaveAttribute("href", /feedly\.com\/i\/subscription\/feed%2F.*flux%2Ffr\.xml$/);
  await page.locator("#alert-company").selectOption({ index: 1 });
  await expect(page.getByTestId("alert-inoreader")).toHaveAttribute("href", /add_feed=.*flux%2Ffr-\d+\.xml$/);
  await expect(page.getByRole("tab", { name: "Mes sociétés" })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("follow-toggle").first().click();
  await expect(page.getByTestId("follow-toggle").first()).toHaveAttribute("aria-pressed", "true");
  await axe(page);
  // le suivi et la date de visite restent dans le navigateur : une page ouverte plus de 30 minutes après est une nouvelle visite
  await page.evaluate(() => localStorage.setItem("oat.visite", JSON.stringify({ cur: { at: new Date(Date.now() - 3 * 3_600_000).toISOString(), taux: {} }, prev: null })));
  await page.goto("/fr/nouveautes/");
  await expect(page.getByTestId("updates-banner")).toContainText("dernière visite");
  await page.getByTestId("maj-mine").check();
  await expect(page.getByTestId("maj-count")).not.toContainText(`${changes.evenements.length} éléments`);
  const feed = await request.get("/flux/fr.xml");
  expect(feed.status()).toBe(200);
  const xml = await feed.text();
  expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom"');
  expect(xml).toContain(first.url.replace(/&/g, "&amp;"));
  expect(errors).toEqual([]);
});

test("alertes par société : fiche → alerte présélectionnée, abonnements groupés des sociétés suivies (OPML)", async ({ page }) => {
  const errors = collectErrors(page);
  const ids = [...new Set(changes.evenements.map((e) => e.company_id).filter((x): x is number => x != null))];
  expect(ids.length).toBeGreaterThan(1);
  // la fiche d'une société qui a un flux propose l'alerte, qui s'ouvre présélectionnée
  await page.goto(`/fr/compagnies/${ids[0]}/`);
  await page.getByTestId("company-alert-link").click();
  await expect(page).toHaveURL(new RegExp(`alerte=${ids[0]}`));
  await expect(page.getByTestId("alerts-guide")).toBeVisible();
  await expect(page.locator("#alert-company")).toHaveValue(String(ids[0]));
  await expect(page.getByTestId("alert-feedly")).toHaveAttribute("href", new RegExp(`flux%2Ffr-${ids[0]}\\.xml$`));
  await expect(page.getByTestId("alert-mine-none")).toBeVisible();
  // deux sociétés suivies : un seul fichier d'abonnements contient leurs deux flux
  await page.evaluate((v) => localStorage.setItem("oat.suivi", JSON.stringify(v)), ids.slice(0, 2));
  await page.goto("/fr/nouveautes/?vue=suivi&alerte=mine#alertes");
  await expect(page.locator("#alert-company")).toHaveValue("mine");
  await expect(page.getByTestId("alert-mine-list").locator("li")).toHaveCount(2);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("alert-opml").click()]);
  expect(dl.suggestedFilename()).toBe("alertes-assurance-fr.opml");
  const body = await (await import("node:fs/promises")).readFile((await dl.path())!, "utf-8");
  expect(body).toContain('<opml version="2.0">');
  for (const id of ids.slice(0, 2)) expect(body).toContain(`/flux/fr-${id}.xml"`);
  expect(body.match(/<outline type="rss"/g)).toHaveLength(2);
  await axe(page);
  // en arabe : même parcours, libellés traduits
  await page.goto("/ar/nouveautes/?vue=suivi&alerte=mine#alertes");
  await expect(page.getByTestId("alert-opml")).toBeVisible();
  // une société sans flux ne propose pas d'alerte
  const none = companies.find((c) => !ids.includes(c.id));
  if (none) { await page.goto(`/fr/compagnies/${none.id}/`); await expect(page.getByTestId("company-alert-link")).toHaveCount(0); }
  expect(errors).toEqual([]);
});

test("citer l'observatoire : licence CC BY 4.0, citations, chiffre sourcé et kit presse, FR et AR", async ({ page }) => {
  const errors = collectErrors(page);
  const market = load<{ secteur: { primes_totales_md: { annee: number; url: string; page: number }[] } }>("market.json");
  const primes = market.secteur.primes_totales_md.at(-1)!;
  await page.goto("/fr/citer/");
  await expect(page.getByTestId("licence-link")).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
  await expect(page.getByTestId("cite-text")).toContainText("Jaouadi, Mohamed Aziz");
  await expect(page.getByTestId("cite-text")).toContainText("DOI 10.5281/zenodo.25507194");
  await expect(page.getByTestId("cite-doi").getByRole("link")).toHaveAttribute("href", "https://doi.org/10.5281/zenodo.25507194");
  await expect(page.getByTestId("cite-bibtex")).toContainText("@misc{observatoire_assurance_tunisie_");
  await expect(page.getByTestId("cite-ris")).toContainText("TY  - DATA");
  await expect(page.getByTestId("cite-sentence")).toContainText(`en ${primes.annee}`);
  await expect(page.getByTestId("cite-sentence")).toContainText(`p. ${primes.page}`);
  await expect(page.getByTestId("press-premiums").getByRole("link")).toHaveAttribute("href", primes.url);
  await expect(page.getByTestId("press-companies")).toContainText(String(companies.length));
  await expect(page.getByTestId("press-visuals").getByRole("link")).toHaveCount(3);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.getByTestId("cite-bibtex").getByRole("button").click();
  await expect(page.getByTestId("cite-bibtex").getByRole("button")).toContainText("Copié");
  await axe(page);
  // la licence figure dans les données structurées et la page est reliée depuis les données ouvertes
  await page.goto("/fr/donnees-ouvertes/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(ld.license).toBe("https://creativecommons.org/licenses/by/4.0/");
  await page.getByTestId("cite-page-link").click();
  await expect(page).toHaveURL(/\/fr\/citer\/$/);
  await page.goto("/ar/citer/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("cite-text-ar")).toContainText("الجوادي");
  await axe(page);
  expect(errors).toEqual([]);
});

test("tableaux de bord : semestre, trimestres seuls et 12 mois, signaux, notation pondérée", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/tableaux-de-bord/");
  await expect(page.getByRole("heading", { name: /Classement au 1er semestre/ })).toBeVisible();
  await expect(page.getByTestId("s1-scope")).toContainText("Seules les sociétés cotées");
  // états du 30/06 publiés mais non lus de la dernière année : listés sous le classement, avec leur PDF
  const s1Docs = publications.etats_financiers.filter((x) => x.nature === "intermediaire" && x.periode === "30/06");
  const lastS1 = Math.max(...s1Docs.map((x) => x.annee ?? 0));
  const shownS1 = new Set(s1Docs.filter((x) => x.annee === lastS1 && Object.keys(x.chiffres).length).map((x) => x.company_id));
  const unreadS1 = s1Docs.filter((x) => x.annee === lastS1 && !Object.keys(x.chiffres).length && x.statut !== "non_repris"
    && x.company_id != null && !shownS1.has(x.company_id));
  if (unreadS1.length) {
    await expect(page.getByTestId("s1-unread").locator("li")).toHaveCount(unreadS1.length);
    await expect(page.getByTestId("s1-unread").locator(`a[href="${unreadS1[0]!.url}"]`)).toBeVisible();
  } else {
    await expect(page.getByTestId("s1-unread")).toHaveCount(0);
  }
  await page.getByRole("tab", { name: "Trimestres et 12 mois" }).click();
  await expect(page.getByRole("heading", { name: "12 mois glissants" })).toBeVisible();
  await page.getByRole("tab", { name: "Signaux" }).click();
  await expect(page.getByTestId("signals-count")).toBeVisible();
  await page.getByRole("tab", { name: "Notation" }).click();
  await expect(page).toHaveURL(/vue=notation/);
  const top = await page.getByTestId("score-list").locator("li").first().textContent();
  // ROE seul : le premier change ou reste celui qui a le meilleur ROE
  for (const c of ["combine", "tms", "couverture", "marge", "croissance"]) await page.getByTestId(`weight-${c}`).fill("0");
  await expect(page.getByTestId("score-list").locator("li").first()).not.toHaveText("");
  expect(top).toBeTruthy();
  await expect(page.getByText("Note non officielle")).toBeVisible();
  await axe(page);
  // le lien partagé rouvre l'onglet choisi
  await page.goto("/fr/tableaux-de-bord/?vue=signaux");
  await expect(page.getByRole("tab", { name: "Signaux" })).toHaveAttribute("aria-selected", "true");
  expect(errors).toEqual([]);
});

test("tableaux de bord : indice de santé du secteur, formule publiée, mention non officielle", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/tableaux-de-bord/?vue=sante");
  await expect(page.getByRole("tab", { name: "Santé du secteur" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("health-warning")).toContainText("non officiel");
  await expect(page.getByTestId("health-last")).toContainText(/Indice de santé \d{4}/);
  await expect(page.getByTestId("health-formula").locator("li")).toHaveCount(4);
  await expect(page.getByTestId("health-formula")).toContainText("min(1");
  await axe(page);
  await page.goto("/ar/tableaux-de-bord/?vue=sante");
  await expect(page.getByTestId("health-warning")).toContainText("غير رسمي");
  expect(errors).toEqual([]);
});

test("preuves : empreintes SHA-256 identiques aux fichiers servis, liste des documents sources", async ({ page, request }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/preuves/");
  const m = await (await request.get("/donnees/manifest.json")).json();
  const f = m.fichiers.find((x: { nom: string }) => x.nom === "market.json");
  const body = await (await request.get("/donnees/market.json")).body();
  const { createHash } = await import("node:crypto");
  expect(createHash("sha256").update(body).digest("hex")).toBe(f.sha256);
  await expect(page.getByTestId("manifest-table")).toContainText(f.sha256);
  await expect(page.getByTestId("proofs-summary")).toContainText(/sur \d+/);
  await show(page.getByTestId("proofs-search"));
  await page.getByTestId("proofs-search").fill("ftusanet");
  await expect(page.getByTestId("proofs-table").locator("tbody tr").first()).toContainText("ftusanet");
  await axe(page);
  expect(errors).toEqual([]);
});

test("liens de partage : société, exercice et branche gardés dans l'adresse et rouverts", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  const scope = page.getByTestId("branches-scope");
  await show(scope);
  await scope.scrollIntoViewIfNeeded();
  const cle = await scope.locator("option").nth(1).getAttribute("value");
  await scope.selectOption(cle!);
  await page.getByTestId("branches").getByRole("radio", { name: /%|Parts/ }).first().click().catch(() => {});
  await expect(page).toHaveURL(/branches-societe=/);
  const url = page.url();
  await page.goto(url);
  await expect(page.getByTestId("branches-scope")).toHaveValue(cle!);
  // agents : exercice et société
  await page.goto("/fr/agents/");
  const company = page.getByTestId("agents-company");
  const nom = await company.locator("option").nth(1).getAttribute("value");
  await company.selectOption(nom!);
  await expect(page).toHaveURL(/agents-societe=/);
  await page.reload();
  await expect(page.getByTestId("agents-company")).toHaveValue(nom!);
  expect(errors).toEqual([]);
});

test("réglementation : traduction automatique étiquetée pour un texte publié dans une seule langue", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/reglementation/reglement-2018-4/");
  await expect(page.getByTestId("reader-text")).toHaveAttribute("lang", "fr");
  await expect(page.getByTestId("reader-machine")).toHaveCount(0);
  await page.getByTestId("reader-lang-ar").click();
  await expect(page.getByTestId("reader-machine")).toContainText("Traduction automatique");
  await expect(page.getByTestId("reader-machine")).toContainText("Helsinki-NLP/opus-mt-fr-ar");
  await expect(page.getByTestId("reader-text")).toHaveAttribute("lang", "ar");
  await expect(page.getByTestId("reader-text")).not.toBeEmpty();
  await axe(page);
  await page.getByRole("button", { name: "Lire le texte officiel" }).click();
  await expect(page.getByTestId("reader-text")).toHaveAttribute("lang", "fr");
  expect(errors).toEqual([]);
});

// API vocales du navigateur simulées : pas de micro ni de voix dans le navigateur des tests.
const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  w.__spoken = [];
  class FakeRecognition {
    lang = ""; interimResults = false; continuous = false; maxAlternatives = 1;
    onresult: ((e: unknown) => void) | null = null; onerror: ((e: unknown) => void) | null = null; onend: (() => void) | null = null;
    start() {
      (w as Record<string, unknown>).__recLang = this.lang;
      setTimeout(() => {
        this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: "résultat de star" }], { isFinal: true })] });
        this.onend?.();
      }, 50);
    }
    stop() { this.onend?.(); }
    abort() {}
  }
  w.SpeechRecognition = FakeRecognition;
  class FakeUtterance { text: string; lang = ""; voice = null; onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror = null; constructor(t: string) { this.text = t; } }
  w.SpeechSynthesisUtterance = FakeUtterance;
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speak(u: FakeUtterance) { (w.__spoken as string[]).push(`${u.lang}|${u.text}`); setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 30); }, 10); },
    cancel() {}, pause() {}, resume() {}, getVoices() { return []; },
  } });
};

test("voix : dictée d'une question à l'assistant et lecture à voix haute (API du navigateur)", async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(fakeSpeech);
  await page.goto("/fr/assistant/");
  await page.getByTestId("voice-input").click();
  await expect(page.getByTestId("as-answer").first()).toContainText(/STAR/i);
  expect(await page.evaluate(() => (window as unknown as { __recLang: string }).__recLang)).toBe("fr-FR");
  await page.getByTestId("read-aloud-play").first().click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken[0])).toMatch(/^fr-FR\|/);

  await page.goto("/ar/reglementation/reglement-2018-4/?langue=ar");
  await expect(page.getByTestId("reader-text")).toHaveAttribute("lang", "ar");
  await page.getByTestId("read-aloud-play").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken[0])).toMatch(/^ar-TN\|/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("voix : boutons absents si le navigateur ne propose pas ces API", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition; delete w.webkitSpeechRecognition;
  });
  await page.goto("/fr/assistant/");
  await expect(page.getByTestId("as-input")).toBeVisible();
  await expect(page.getByTestId("voice-input")).toHaveCount(0);
});

test("constructeur de graphiques : mesure, sociétés, classement, lien partageable", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/graphiques/");
  await expect(page.getByTestId("cb-title")).toContainText("Primes émises (FTUSA)");
  await expect(page.getByTestId("cb-chosen").locator("li")).toHaveCount(5);
  // axe continu : un exercice sans valeur contrôlée garde sa place et il est nommé sous le graphique
  await expect(page.getByTestId("cb-gaps")).toContainText("2012");
  // AMINA (ancien nom de GAT VIE, rapport CGA 2014) n'apparaît pas comme une société distincte
  await expect(page.getByTestId("cb-entities")).not.toContainText("AMINA");
  await expect(page.getByTestId("cb-entities")).toContainText("GAT Vie");
  await page.getByTestId("cb-measure").selectOption("ratio.roe");
  await expect(page.getByTestId("cb-calculated")).toBeVisible();
  await page.getByTestId("cb-entities").locator("input[type=checkbox]:not(:checked)").first().check();
  await expect(page).toHaveURL(/mesure=ratio\.roe/);
  await expect(page).toHaveURL(/entites=/);
  const url = page.url();
  await page.goto(url);
  await expect(page.getByTestId("cb-title")).toContainText("ROE");
  await page.getByRole("radio", { name: "Classement" }).click();
  await expect(page).toHaveURL(/type=rank/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("graphique intégrable : page nue pour iframe, code à copier", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/graphiques/");
  await page.getByTestId("cb-embed").locator("summary").click();
  await expect(page.getByTestId("cb-embed-code")).toHaveValue(/<iframe src="[^"]+\/fr\/integrer\/\?mesure=ftusa\.primes/);
  await page.goto("/fr/integrer/?mesure=ftusa.primes&type=bar");
  await expect(page.getByTestId("embed")).toBeVisible();
  await expect(page.getByTestId("cb-title")).toContainText("Primes émises (FTUSA)");
  await expect(page.locator("body > header")).toBeHidden();
  await expect(page.getByTestId("embed-link")).toHaveAttribute("href", /\/fr\/graphiques\/\?mesure=ftusa\.primes&type=bar/);
  expect(errors).toEqual([]);
});

test("questions en langage courant traduites en SQL et exécutées (FR et AR)", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = collectErrors(page);
  const check = async (question: string, code: RegExp) => {
    await page.getByTestId("nl-input").fill(question);
    await page.getByTestId("nl-go").click();
    await expect(page.getByTestId("nl-explain")).toBeVisible();
    await expect(page.getByTestId("sql-input")).toHaveValue(code);
    await expect(page.getByTestId("sql-run")).toBeEnabled();
    await expect(page.getByTestId("sql-error")).toHaveCount(0);
    await expect(page.getByTestId("sql-count")).toHaveText(/^[1-9]\d* ligne|^[1-9]\d* سطر|lignes affichées|سطر معروض/);
  };
  await page.goto("/fr/sql/");
  await page.getByTestId("sql-start").click();
  await expect(page.getByTestId("sql-ready")).toContainText("valeurs", { timeout: 90_000 });
  await check("primes de STAR depuis 2018", /'ftusa\.primes' AND v\.entite IN \('c5'\)/);
  await expect(page.getByTestId("nl-explain")).toContainText("STAR");
  await expect(page.getByTestId("sql-result").locator("tbody tr").first()).toContainText("STAR");
  await check("les 5 sociétés avec le ROE le plus élevé", /LIMIT 5;/);
  await expect(page.getByTestId("sql-count")).toContainText("5 ligne");
  await check("ratio combiné le plus faible en 2023", /ORDER BY v\.valeur ASC/);
  await check("sinistralité du secteur entre 2015 et 2024", /entite = 'secteur'/);
  await check("ROE moyen par année", /avg\(v\.valeur\)/);
  await check("comparer COMAR et MAE résultat net 2023", /'poste\.RN'/);
  // la MAE ne publie pas d'états financiers au CMF : l'explication le dit
  await expect(page.getByTestId("nl-explain")).toContainText("aucune valeur publiée pour MAE");
  await check("indemnisations auto du marché", /entite = 'marche'/);
  await check("primes cédées de la STAR", /activite\.primes_cedees\.total/);
  await check("taux directeur depuis 2020", /FROM taux/);
  await expect(page.getByTestId("sql-result").locator("tbody tr").first()).toContainText(/20\d\d-\d\d-\d\d/);
  // chaque question proposée fonctionne
  for (const b of await page.getByTestId("nl-sample").all()) {
    await b.click();
    await expect(page.getByTestId("nl-explain")).toBeVisible();
    await expect(page.getByTestId("sql-run")).toBeEnabled();
    await expect(page.getByTestId("sql-error")).toHaveCount(0);
  }
  // une question sans indicateur : réponse franche, la requête en cours n'est pas remplacée
  const before = await page.getByTestId("sql-input").inputValue();
  await page.getByTestId("nl-input").fill("bonjour");
  await page.getByTestId("nl-go").click();
  await expect(page.getByTestId("nl-fail")).toContainText("pas reconnu d'indicateur");
  await expect(page.getByTestId("sql-input")).toHaveValue(before);

  await page.goto("/ar/sql/");
  await page.getByTestId("sql-start").click();
  await expect(page.getByTestId("sql-ready")).toBeVisible({ timeout: 90_000 });
  await check("أقساط ستار منذ 2018", /'ftusa\.primes' AND v\.entite IN \('c5'\)/);
  await expect(page.getByTestId("nl-explain")).toContainText("السنوات المالية منذ");
  for (const b of await page.getByTestId("nl-sample").all()) {
    await b.click();
    await expect(page.getByTestId("nl-explain")).toBeVisible();
    await expect(page.getByTestId("sql-run")).toBeEnabled();
    await expect(page.getByTestId("sql-error")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("SQL dans le navigateur : moteur DuckDB servi par le site, requête et export", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  await page.goto("/fr/sql/");
  await page.getByTestId("sql-start").click();
  await expect(page.getByTestId("sql-ready")).toContainText("valeurs", { timeout: 90_000 });
  await expect(page.getByTestId("sql-example-top")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("sql-example-roe").click();
  await expect(page.getByTestId("sql-example-roe")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("sql-example-top")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("sql-input")).toHaveValue(/ratio\.roe/);
  await expect(page.getByTestId("sql-result")).toContainText("roe_moyen_pct");
  // dates lisibles (AAAA-MM-JJ), jamais des millisecondes
  await page.getByTestId("sql-example-rates").click();
  await expect(page.getByTestId("sql-result").locator("tbody tr").first()).toContainText(/20\d\d-\d\d-\d\d/);
  await expect(page.getByTestId("sql-result")).not.toContainText(/1[67]\d{11}/);
  await page.getByTestId("sql-example-top").click();
  await expect(page.getByTestId("sql-count")).toContainText("10 ligne");
  await expect(page.getByTestId("sql-result").locator("tbody tr").first()).not.toBeEmpty();
  await page.getByTestId("sql-input").fill("SELECT count(*) AS n FROM valeurs WHERE mesure = 'ratio.roe'");
  await page.getByTestId("sql-run").click();
  await expect(page.getByTestId("sql-count")).toContainText("1 ligne");
  const dl = page.waitForEvent("download");
  await page.getByTestId("sql-parquet").click();
  expect((await dl).suggestedFilename()).toBe("resultat.parquet");
  await page.getByTestId("sql-input").fill("SELECT * FROM table_inexistante");
  await page.getByTestId("sql-run").click();
  await expect(page.getByTestId("sql-error")).toBeVisible();
  expect(errors).toEqual([]);
});

test("simulateur : hypothèses réglables, formules publiées, mention non officielle, lien partageable", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/projections/?onglet=hypotheses");
  await expect(page.getByTestId("sim-warning")).toContainText("non officielle");
  await expect(page.getByTestId("sim-formulas").locator("li")).toHaveCount(5);
  const before = await page.getByTestId("sim-kpis").textContent();
  await page.getByTestId("sim-choc").fill("20");
  await expect(page.getByTestId("sim-kpis")).not.toHaveText(before!);
  await expect(page).toHaveURL(/choc=20/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("rapport mensuel : page imprimable et liste des PDF archivés", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/rapport-mensuel/");
  await expect(page.getByTestId("report")).toContainText("Marché");
  await expect(page.getByTestId("print")).toBeVisible();
  await expect(page.getByTestId("report-archive").or(page.getByTestId("report-none"))).toBeVisible();
  await page.goto("/ar/rapport-mensuel/");
  await expect(page.getByTestId("report")).toContainText("السوق");
  expect(errors).toEqual([]);
});

test("assistant : phrases libres, tableau de comparaison, suite de conversation, aucune invention", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/assistant/");
  await expect(page.getByTestId("as-loading")).toBeHidden({ timeout: 20_000 });
  await page.getByTestId("as-input").fill("Résultat comar");
  await page.getByTestId("as-submit").click();
  await expect(page.getByTestId("as-answer").first()).toContainText(/Résultat net.*COMAR en \d{4}/);
  await expect(page.getByTestId("as-source").first()).toHaveAttribute("href", /cmf\.tn/);
  await page.getByTestId("as-input").fill("et en 2023 ?");
  await page.getByTestId("as-submit").click();
  await expect(page.getByTestId("as-answer").first()).toContainText("COMAR en 2023");
  await page.getByTestId("as-input").fill("comparer star et astree");
  await page.getByTestId("as-submit").click();
  await expect(page.getByTestId("as-table").first()).toContainText("ASTREE");
  await page.getByTestId("as-input").fill("Quelle est la capitale du Japon ?");
  await page.getByTestId("as-submit").click();
  await expect(page.getByTestId("as-answer").first()).toContainText("Je n'ai pas trouvé", { timeout: 20_000 });
  await axe(page);
  await page.goto("/ar/assistant/");
  await expect(page.getByTestId("as-loading")).toBeHidden({ timeout: 20_000 });
  await page.getByRole("button", { name: "نسبة الفائدة المديرية للبنك المركزي" }).click();
  await expect(page.getByTestId("as-source").first()).toHaveAttribute("href", /bct\.gov\.tn/);
  expect(errors).toEqual([]);
});

test("résumés par le sens et tonalité des rapports, résumé automatique des textes réglementaires", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/veille/#recherche-rapports");
  await expect(page.getByTestId("rs-tone")).toContainText("Tonalité des rapports annuels");
  await expect(page.getByTestId("rs-tone")).toContainText("distilbert-base-multilingual-cased-sentiments-student");
  const first = page.getByTestId("rs-summary-list").locator("details").first();
  await first.locator("summary").first().click();
  await expect(first.getByTestId("rs-semantic-summary").locator("li").first()).toBeVisible();
  await expect(first.getByTestId("rs-tone-item")).toContainText("Tonalité");
  await axe(page);
  await page.goto("/fr/reglementation/code-assurances/");
  await expect(page.getByTestId("reg-summary").locator("li")).toHaveCount(4);
  await expect(page.getByTestId("reg-summary")).toContainText("multilingual-e5-small");
  expect(errors).toEqual([]);
});

test("veille : recherche plein texte dans les rapports et synthèses", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/veille/#recherche-rapports");
  await expect(page.getByTestId("rs-summary-list").locator("li").first()).toBeVisible();
  await page.getByTestId("rs-input").fill("réassurance");
  await page.getByTestId("rs-submit").click();
  await expect(page.getByTestId("rs-count")).toContainText(/passages dans \d+ rapports/, { timeout: 20_000 });
  await expect(page.getByTestId("rs-results").locator("mark").first()).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("partage et export d'image : le lien garde la vue, le graphique se télécharge en PNG", async ({ page, context }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "presse-papiers testé sur grand écran");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/fr/tableaux-de-bord/?vue=trimestres");
  await page.getByTestId("share").click();
  await expect(page.getByTestId("share")).toContainText("Lien copié");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("vue=trimestres");
  const dl = page.waitForEvent("download");
  await page.getByTestId("export-png").first().click();
  expect((await dl).suggestedFilename()).toMatch(/\.png$/);
});

test("application installable : manifeste autonome et service worker actif", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect((await request.get("/sw.js")).status()).toBe(200);
  await page.goto("/fr/");
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? null), { timeout: 15_000 })
    .toBe("activated");
});

test("données ouvertes : catalogue des fichiers et description OpenAPI servie", async ({ page, request }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/donnees-ouvertes/");
  await expect(page.getByTestId("open-data-table").locator("tbody tr")).toHaveCount(20);
  await expect(page.getByTestId("openapi-link")).toHaveAttribute("href", /openapi\.json$/);
  const api = await (await request.get("/donnees/openapi.json")).json();
  expect(api.openapi).toBe("3.1.0");
  expect(Object.keys(api.paths).length).toBeGreaterThanOrEqual(13);
  expect((await request.get("/donnees/market.json")).status()).toBe(200);
  expect((await request.get("/donnees/maroc.json")).status()).toBe(200);
  expect((await request.get("/donnees/millesimes.json")).status()).toBe(200);
  await axe(page);
  expect(errors).toEqual([]);
});

test("sources : historique des collectes affiché par collecteur", async ({ page }) => {
  await page.goto("/fr/sources/");
  await expect(page.getByTestId("run-strip").first()).toContainText(/réussies sur \d+/);
});

test("marché : séries longues et course des parts de marché", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  const race = page.getByTestId("race");
  await show(race);
  await race.scrollIntoViewIfNeeded();
  await expect(race).toBeVisible();
  const year = page.getByTestId("race-year");
  const last = await year.inputValue();
  await page.getByTestId("race-play").click();
  await expect(year).not.toHaveValue(last, { timeout: 5_000 });
  await page.getByTestId("race-play").click();
  expect(Number(last)).toBeGreaterThan(5);
  await axe(page);
  expect(errors).toEqual([]);
});

test("marché : chiffre d'affaires par branche, secteur puis société, avec parts", async ({ page }) => {
  const errors = collectErrors(page);
  const br = load<Market>("market.json").secteur!.branches!;
  const last = br.annees.at(-1)!;
  await page.goto("/fr/marche/");
  const section = page.getByTestId("branches");
  await show(section);
  await section.scrollIntoViewIfNeeded();
  const table = section.getByTestId("branches-table");
  const auto = Number(last.total.auto);
  await expect(table.getByRole("row", { name: /^Automobile/ })).toContainText(nf(auto, 0));
  await expect(table.getByRole("row", { name: /^Automobile/ }))
    .toContainText(nf((auto / Number(last.total.total_directes)) * 100, 1));
  // une société : sa part de marché dans la branche apparaît
  const top = last.societes[0]!;
  await section.getByTestId("branches-scope").selectOption(top.cle);
  await expect(table.getByRole("columnheader", { name: /Part de marché dans la branche/ })).toBeVisible();
  await expect(table.getByRole("row", { name: /^Automobile/ }))
    .toContainText(nf((Number(top.valeurs.auto) / auto) * 100, 1));
  // un exercice plus ancien
  await section.getByTestId("branches-year").selectOption(String(br.annees[0]!.annee));
  await expect(section.getByRole("heading", { name: new RegExp(`exercice ${br.annees[0]!.annee}`) })).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("marché : profils des compagnies, règles publiées, lien partageable de l'exercice", async ({ page }) => {
  const errors = collectErrors(page);
  const br = load<Market>("market.json").secteur!.branches!;
  const last = br.annees.at(-1)!;
  // une société dont la vie fait tout le chiffre d'affaires est « Spécialiste vie »
  const vieOnly = last.societes.find((s) => Number(s.valeurs.total_directes) > 0 && s.valeurs.vie === s.valeurs.total_directes);
  await page.goto("/fr/marche/");
  const section = page.getByTestId("company-profiles");
  await show(section);
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByTestId("profiles-rules").locator("li")).toHaveCount(6);
  if (vieOnly) await expect(section.getByTestId("profiles-table")).toContainText("Spécialiste vie");
  const first = br.annees[0]!.annee;
  await section.getByLabel("Exercice").selectOption(String(first));
  await expect(section.getByRole("heading", { name: new RegExp(`exercice ${first}`) })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`profil-annee=${first}`));
  await page.reload();
  await expect(page.getByTestId("company-profiles").getByRole("heading", { name: new RegExp(`exercice ${first}`) })).toBeVisible();
  // la colonne « Vie » reprend celle de la FTUSA : note sur les sociétés multi-branches (CGA)
  await expect(page.getByTestId("profiles-vie-note")).toContainText("multi-branches");
  // vue par groupe : GAT et GAT VIE sur une seule ligne, au dernier exercice
  await page.getByTestId("company-profiles").getByLabel("Exercice").selectOption(String(last.annee));
  const sec = page.getByTestId("company-profiles");
  const rows = sec.getByTestId("profiles-table").locator("tbody tr");
  const before = await rows.count();
  await sec.getByRole("radio", { name: /Par groupe/ }).click();
  await expect(page).toHaveURL(/profil-vue=groupe/);
  const pairs = [[10, 19], [11, 17], [2, 7], [12, 20], [15, 18]].filter(([a, b]) =>
    last.societes.some((s) => s.company_id === a) && last.societes.some((s) => s.company_id === b)).length;
  await expect(rows).toHaveCount(before - pairs);
  await expect(sec.getByTestId("profiles-table")).toContainText("GAT + GAT VIE");
  await expect(page.getByTestId("profiles-group-note")).toContainText("98,7 %");
  await axe(page);
  await page.goto(`/ar/marche/?profil-vue=groupe&profil-annee=${last.annee}`);
  await expect(page.getByTestId("profiles-group-note")).toBeVisible();
  await expect(page.getByTestId("profiles-vie-note")).toContainText("متعددة الفروع");
  await axe(page);
  expect(errors).toEqual([]);
});

test("fiche société : chiffre d'affaires par branche (FTUSA)", async ({ page }) => {
  const br = load<Market>("market.json").secteur!.branches!;
  const last = br.annees.at(-1)!;
  const soc = last.societes.find((s) => s.company_id !== null)!;
  await page.goto(`/fr/compagnies/${soc.company_id}/`);
  const section = page.getByTestId("branches");
  await show(section);
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByTestId("branches-scope")).toHaveCount(0);
  await expect(section.getByTestId("branches-table")).toContainText(nf(Number(soc.valeurs.total_directes), 0));
  await expect(page.getByTestId("own-profile")).toContainText(`Profil ${last.annee}`);
  await axe(page);
});

test("mode présentation : diapositives au clavier, compteur, lien partageable", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/presentation/");
  const deck = page.getByTestId("deck");
  await expect(deck).toBeVisible();
  await expect(page.getByTestId("deck-counter")).toHaveText(/^1 \/ \d+$/);
  await expect(page.getByTestId("deck-prev")).toBeDisabled();
  await expect(page.getByTestId("deck-full")).toBeVisible();
  await page.getByTestId("deck-next").click();
  await expect(page.getByTestId("deck-counter")).toHaveText(/^2 \//);
  await expect(page.getByTestId("slide-primes")).toBeVisible();
  await expect(page.getByTestId("slide-big")).toContainText("MDT");
  await expect(page).toHaveURL(/diapo=2/);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("deck-counter")).toHaveText(/^3 \//);
  await page.keyboard.press("End");
  await expect(page.getByTestId("slide-sources")).toBeVisible();
  await expect(page.getByTestId("deck-next")).toBeDisabled();
  await page.keyboard.press("Home");
  await expect(page.getByTestId("deck-counter")).toHaveText(/^1 \//);
  await page.goto("/fr/presentation/?diapo=2");
  await expect(page.getByTestId("slide-primes")).toBeVisible();
  await axe(page);
  // en arabe, la flèche gauche avance
  await page.goto("/ar/presentation/");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("deck-counter")).toHaveText(/^2 \//);
  expect(errors).toEqual([]);
});

test("récit : étapes défilantes, graphique fixe sur grand écran", async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/fr/recit/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Le secteur en 20\d\d/);
  await expect(page.getByTestId("story-step-primes")).toBeVisible();
  await expect(page.getByTestId("story-sticky")).toBeVisible();
  await page.getByTestId("story-step-concentration").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("story-sticky-title")).toHaveText("Concentration du marché");
  await expect(page.getByTestId("story-deck")).toHaveAttribute("href", /\/fr\/presentation\//);
  await axe(page);
  expect(errors).toEqual([]);
});

test("machine à remonter le temps : un curseur pour toutes les courbes, textes de l'année, arabe", async ({ page }) => {
  const errors = collectErrors(page);
  const market = load<{ secteur: { primes_totales_md: { annee: number; valeur: string }[] } }>("market.json");
  const pts = market.secteur.primes_totales_md.filter((p) => p.valeur !== "").sort((a, b) => a.annee - b.annee);
  const last = pts[pts.length - 1]!;
  await page.goto("/fr/temps/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La machine à remonter le temps");
  await expect(page.getByTestId("tm-year")).toHaveText(String(last.annee));
  await expect(page.getByTestId("tm-primes-value")).toHaveText(/^[\d\s\u202f]+ MDT$/);
  await page.getByTestId("tm-prev").click();
  await expect(page.getByTestId("tm-year")).toHaveText(String(last.annee - 1));
  await expect(page).toHaveURL(new RegExp(`annee=${last.annee - 1}`));
  await page.getByTestId("tm-slider").fill(String(pts[0]!.annee));
  await expect(page.getByTestId("tm-year")).toHaveText(String(pts[0]!.annee));
  await expect(page.getByTestId("tm-texts").getByRole("heading")).toHaveText(`Textes de ${pts[0]!.annee}`);
  await page.getByTestId("tm-play").click();
  await expect(page.getByTestId("tm-year")).toHaveText(String(pts[0]!.annee + 1), { timeout: 4000 });
  await page.getByTestId("tm-play").click();
  await page.getByText("Voir le tableau de l'année").click();
  await expect(page.getByTestId("time-machine").locator("tbody tr")).toHaveCount(6);
  await axe(page);
  await page.goto("/ar/temps/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("آلة السفر عبر الزمن");
  await axe(page);
  expect(errors).toEqual([]);
});

test("salle de contrôle : indicateurs qui défilent, alertes, bandeau, plein écran, arabe", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/salle-de-controle/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Salle de contrôle");
  const room = page.getByTestId("control-room");
  await expect(room.getByTestId("cr-kpi-primes_nettes_marche")).toBeVisible();
  await expect(page.getByTestId("cr-clock")).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
  await expect(page.getByTestId("cr-page")).toHaveText(/^Écran 1 sur \d+$/);
  await room.getByRole("button", { name: /^Écran 2 sur/ }).click();
  await expect(page.getByTestId("cr-page")).toHaveText(/^Écran 2 sur/);
  await page.getByTestId("cr-pause").click();
  await expect(page.getByTestId("cr-pause")).toHaveAccessibleName("Reprendre le défilement");
  await expect(page.getByTestId("cr-fresh")).toContainText(/Collecte (à jour|en retard)/);
  await expect(page.getByTestId("cr-ticker").locator("ul").first().getByRole("link")).not.toHaveCount(0);
  await page.getByTestId("cr-full").click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.getAttribute("data-testid") ?? null)).toBe("control-room");
  await page.getByTestId("cr-full").click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
  await axe(page);
  await page.goto("/ar/salle-de-controle/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("غرفة المراقبة");
  await axe(page);
  expect(errors).toEqual([]);
});

test("projections en éventail : séries, horizon, scénarios estimés, vérification sur le passé, arabe", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/projections/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projections et scénarios");
  const fan = page.getByTestId("fan-explorer");
  for (const b of ["fan-band-95", "fan-band-80", "fan-band-50", "fan-median"]) await expect(page.getByTestId(b)).toBeAttached();
  // toujours étiqueté « estimation », jamais présenté comme publié
  await expect(fan.getByText("Estimation", { exact: true }).first()).toBeVisible();
  await expect(page.getByTestId("fan-svg")).toContainText("ESTIMATION");
  const low = Number((await page.getByTestId("fan-scen-low").locator("p").nth(1).innerText()).replace(/[^\d,]/g, "").replace(",", "."));
  const mid = Number((await page.getByTestId("fan-scen-central").locator("p").nth(1).innerText()).replace(/[^\d,]/g, "").replace(",", "."));
  const high = Number((await page.getByTestId("fan-scen-high").locator("p").nth(1).innerText()).replace(/[^\d,]/g, "").replace(",", "."));
  expect(low).toBeLessThan(mid); expect(mid).toBeLessThan(high);
  await expect(page.getByTestId("fan-check")).toContainText(/a contenu \d+ valeurs réelles sur \d+/);
  // horizon plus court : le titre des scénarios change d'année, l'adresse garde le choix
  const h = page.getByTestId("fan-h");
  await h.focus(); await page.keyboard.press("Home");
  await expect(page.getByTestId("fan-h-label")).toHaveText(/^1 an\(s\), jusqu'en \d{4}$/);
  await expect(page).toHaveURL(/[?&]h=1/);
  // autre série
  await page.getByTestId("fan-s-vie").click();
  await expect(page.getByTestId("fan-s-vie")).toHaveAttribute("aria-pressed", "true");
  await expect(fan.getByRole("heading", { level: 2 }).first()).toContainText("Branche vie");
  await expect(page).toHaveURL(/[?&]s=vie/);
  // lecture au clavier d'une année estimée
  await page.getByTestId("fan-svg").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("fan-readout")).toContainText("Central");
  await page.getByText("Voir le tableau").click();
  await expect(fan.getByRole("columnheader", { name: "Estimation Médiane" })).toBeVisible();
  await axe(page);
  await page.goto("/ar/projections/?s=auto&h=3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("إسقاطات وسيناريوهات");
  await expect(page.getByTestId("fan-s-auto")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("fan-h-label")).toContainText("3 سنة");
  await axe(page);
  expect(errors).toEqual([]);
});

test("vidéo du mois : scénario calculé, lecteur, sous-titres, texte et sources, arabe", async ({ page, request }) => {
  const errors = collectErrors(page);
  // scénario lu par le script de rendu : chiffres publiés, scènes dans l'ordre, voix off en français
  const sc = await (await request.get("/video/scenario.json")).json();
  expect(sc.scenes[0].id).toBe("intro");
  expect(sc.scenes.at(-1).id).toBe("outro");
  expect(sc.scenes.find((s: { id: string }) => s.id === "nouveautes").voix).toMatch(/publi/);
  for (const s of sc.scenes) {
    expect(s.voix.length).toBeGreaterThan(10);
    expect(s.texte).not.toContain("pour cent");
  }
  // vidéo détaillée : branches, comptes, trimestre, agents et comparaison sont présents avec les données du jour
  const ids = sc.scenes.map((s: { id: string }) => s.id);
  for (const id of ["primes", "top", "branches", "auto", "vie", "sante", "resultats", "trimestre", "agents", "maghreb", "indicateurs"]) expect(ids).toContain(id);
  await page.goto("/fr/video-du-mois/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vidéo du mois");
  if (await page.getByTestId("video-none").count()) {
    await expect(page.getByTestId("video-none")).toContainText("1er du mois");
  } else {
    const v = page.getByTestId("video-player");
    await expect(v).toHaveAttribute("preload", "none");
    await expect(v).toHaveAttribute("poster", /\/videos\/video-\d{4}-\d{2}\.jpg$/);
    await expect(v.locator("source")).toHaveAttribute("src", /\/videos\/video-\d{4}-\d{2}\.mp4$/);
    const vtt = await request.get((await v.locator("track").getAttribute("src"))!);
    expect((await vtt.text()).startsWith("WEBVTT")).toBe(true);
    await expect(page.getByTestId("video-script").locator("p").first()).toContainText("L'assurance en Tunisie");
    await expect(page.getByTestId("video-download")).toHaveAttribute("href", /\/videos\/video-\d{4}-\d{2}\.mp4$/);
  }
  await axe(page);
  await page.goto("/ar/video-du-mois/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("فيديو الشهر");
  await axe(page);
  expect(errors).toEqual([]);
});

test("réalité augmentée et galaxie retirées (doublons de la ville 3D) : les anciennes adresses ouvrent la ville", async ({ page }) => {
  for (const old of ["fr/realite-augmentee", "ar/realite-augmentee", "fr/galaxie", "ar/galaxie", "en/galaxie"]) {
    await page.goto(`/${old}/`);
    await expect(page).toHaveURL(new RegExp(`/${old.slice(0, 2)}/ville/$`));
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3D insurance city");
});

test("graphe de connaissances : clic sur un nœud, voisins, recherche, filtres, zoom, liste, arabe", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/graphe/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Graphe de connaissances");
  const svg = page.getByTestId("kg-svg");
  await expect(svg.locator("[data-node]")).not.toHaveCount(0);
  // un clic sur COMAR (id 11) : panneau, lien vers sa fiche, groupe et documents parmi les voisins, adresse partageable
  // point visible du nœud (un voisin ou une étiquette peut en recouvrir le centre selon la disposition calculée)
  await svg.locator('[data-node="c11"]').scrollIntoViewIfNeeded();
  const pt = await svg.locator('[data-node="c11"]').evaluate((g) => {
    g.scrollIntoView({ block: "center", inline: "center" });
    const r = g.getBoundingClientRect();
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      const x = r.left + (r.width * (i + 0.5)) / 9.5, y = r.top + (r.height * (j + 0.5)) / 9.5;
      if (document.elementFromPoint(x, y)?.closest("[data-node]") === g) return { x, y };
    }
    return null;
  });
  expect(pt, "nœud COMAR entièrement recouvert").not.toBeNull();
  await page.mouse.click(pt!.x, pt!.y);
  await expect(page.getByTestId("kg-selected")).toHaveText("COMAR");
  await expect(page).toHaveURL(/[?&]n=c11/);
  const panel = page.getByTestId("kg-panel");
  await expect(panel.getByTestId("kg-open")).toHaveAttribute("href", "/fr/compagnies/11/");
  await expect(panel.getByRole("button", { name: /Groupe COMAR.*membre du groupe/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /États financiers annuels \(CMF\).*\d+ documents/ })).toBeVisible();
  // passer au groupe depuis le panneau
  await panel.getByRole("button", { name: /Groupe COMAR/ }).click();
  await expect(page.getByTestId("kg-selected")).toHaveText(/^Groupe COMAR/);
  // recherche d'un nœud
  await page.getByTestId("kg-search").fill("code des assurances");
  await page.getByRole("button", { name: /Code des assurances/ }).first().click();
  await expect(page.getByTestId("kg-selected")).toContainText("Code des assurances");
  // filtres : masquer les textes retire leurs nœuds
  const texts = await svg.locator('[data-node^="r:"]').count();
  expect(texts).toBeGreaterThan(0);
  await page.getByTestId("kg-kind-text").click();
  await expect(page.getByTestId("kg-kind-text")).toHaveAttribute("aria-pressed", "false");
  await expect(svg.locator('[data-node^="r:"]')).toHaveCount(0);
  await page.getByTestId("kg-kind-text").click();
  await expect(svg.locator('[data-node^="r:"]')).toHaveCount(texts);
  // zoom avec les boutons, puis recentrage
  const g = svg.locator("> g");
  await page.getByTestId("kg-zoom-in").click();
  await expect(g).toHaveAttribute("transform", /scale\(1\.3\)/);
  await page.getByTestId("kg-reset").click();
  await expect(g).toHaveAttribute("transform", "translate(0 0) scale(1)");
  // la liste donne les mêmes liens en texte
  await page.getByTestId("kg-list").locator("summary").click();
  await expect(page.getByTestId("kg-list").getByRole("link", { name: "COMAR", exact: true })).toBeVisible();
  await axe(page);
  await page.goto("/ar/graphe/?n=c11");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("شبكة المعارف");
  await expect(page.getByTestId("kg-selected")).toHaveText("COMAR");
  await expect(page.getByTestId("kg-panel")).toContainText("عضو في المجموعة");
  await axe(page);
  expect(errors).toEqual([]);
});

test("agents : carte en relief 3D, mêmes valeurs, sélection et rotation", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/agents/");
  await page.getByTestId("agents-view-3d").click();
  await expect(page).toHaveURL(/vue=3d/);
  const map = page.getByTestId("agents-map-3d");
  await expect(map).toBeVisible();
  await expect(map.locator("polygon[role=button]")).not.toHaveCount(0);
  await expect(map.locator('[data-label3d="TN-11"]')).toHaveText("Tunis");
  await map.locator('polygon[data-code="TN-11"]').first().click();
  await expect(page.getByTestId("agents-gov")).toBeVisible();
  await page.getByTestId("agents-rotate").fill("20");
  await expect(map).toBeVisible();
  await axe(page);
  await page.getByTestId("agents-view-2d").click();
  await expect(page.getByTestId("agents-map")).toBeVisible();
  expect(errors).toEqual([]);
});

test("accessibilité : contraste élevé et texte simplifié, mémorisés", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  await expect(page.getByTestId("plain-note")).toBeHidden();
  // actif dès la première visite, sans aucun réglage
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
  await page.getByTestId("theme-menu").click();
  await expect(page.getByTestId("a11y-contrast")).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
  await page.getByTestId("a11y-simple").click();
  await expect(page.locator("html")).toHaveAttribute("data-simple", "1");
  await expect(page.getByTestId("plain-note")).toBeVisible();
  await expect(page.getByTestId("plain-note")).toContainText("primes");
  // réglages gardés d'une page à l'autre et après rechargement
  await page.goto("/ar/agents/");
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
  await expect(page.getByTestId("plain-note")).toContainText("وكيل التأمين");
  await axe(page);
  await page.goto("/fr/");
  await expect(page.getByTestId("plain-note")).toBeVisible();
  await page.getByTestId("theme-menu").click();
  await page.getByTestId("a11y-simple").click();
  await page.getByTestId("a11y-contrast").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-contrast", "high");
  await expect(page.getByTestId("plain-note")).toBeHidden();
  // désactivé à la main : le choix tient après rechargement et dans les autres langues ; le mode standard reste accessible
  for (const p of ["/fr/", "/ar/marche/", "/en/benchmark/", "/fr/veille/"]) {
    await page.goto(p);
    await expect(page.locator("html")).not.toHaveAttribute("data-contrast", "high");
    await axe(page);
  }
  expect(errors).toEqual([]);
});

test("benchmark : choix de la formule et preuve du calcul", async ({ page }) => {
  for (const loc of ["fr", "ar", "en"]) {
    await page.goto(`/${loc}/benchmark/?e=c5&y=2025&onglet=sp_net`);
    const row = page.getByTestId("bm-row-sp_net.vie"), avant = await row.getAttribute("data-value");
    await page.getByTestId("bm-formules").locator("summary").click();
    await page.getByTestId("bm-axe-vie").getByRole("radio").nth(1).click();
    await expect(row).not.toHaveAttribute("data-value", avant!);
    await expect(page).toHaveURL(/f=vie\.avec/);
    await axe(page);
    await page.getByTestId("proof-sp_net.vie").click();
    const box = page.getByTestId("bm-preuve");
    await expect(box.getByTestId("preuve-ligne")).toHaveCount(3);
    await expect(box.getByRole("link").first()).toHaveAttribute("href", /cmf\.tn.*#page=\d+/);
    await axe(page);
    await page.keyboard.press("Escape");
    await expect(box).toHaveCount(0);
  }
  // le lien partagé rouvre la même définition
  await page.goto("/fr/benchmark/?e=c5&y=2025&f=vie.avec");
  await expect(page.getByTestId("bm-formules-etat")).toHaveText("1 définition(s) modifiée(s)");
});

test("benchmark : comparer mon fichier, sans rien envoyer", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => { if (r.postData() || !["GET", "HEAD"].includes(r.method())) sent.push(r.url()); });
  for (const loc of ["fr", "ar", "en"]) {
    await page.goto(`/${loc}/benchmark/?e=c5&y=2025`);
    const box = page.getByTestId("bm-fichier");
    await box.locator("summary").first().click();
    // DEMO-TEST : placements rapportés en valeur brute, S/P faux exprès
    await page.getByTestId("bm-fichier-input").setInputFiles({ name: "demo-test.csv", mimeType: "text/csv", buffer: Buffer.from("Compagnie;Exercice;Placements / provisions techniques;S/P brut automobile\nSTAR;2025;1,1748;0,5\n") });
    await expect(page.getByTestId("bm-fichier-explained")).toHaveText("1");
    await expect(page.getByTestId("bm-fichier-check")).toHaveText("1");
    await axe(page);
    await page.getByTestId("bm-fichier-appliquer").click();
    await expect(page.getByTestId("bm-fichier-equal")).toHaveText("1");
    await expect(page).toHaveURL(/f=placements\.bruts/);
    await box.locator("tbody button").first().click();
    await expect(page.getByTestId("bm-preuve").getByTestId("preuve-ligne")).toHaveCount(2);
    await page.keyboard.press("Escape");
  }
  await page.getByTestId("bm-fichier-input").setInputFiles({ name: "x.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from("pas un classeur") });
  await expect(page.getByTestId("bm-fichier-note")).toContainText("could not be read");
  expect(sent.filter((u) => !/goatcounter|zgo/.test(u))).toEqual([]);
});

test("benchmark : avant et après cession, par branche, en trois langues", async ({ page }) => {
  for (const loc of ["fr", "ar", "en"]) {
    await page.goto(`/${loc}/benchmark/?e=c4&y=2025&onglet=cession`);
    const card = page.getByTestId("bm-cession");
    await expect(card).toBeVisible();
    await page.getByTestId("bm-cession-branch").selectOption("incendie");
    await expect(page.getByTestId("bm-cession-primes")).toHaveAttribute("data-avant", "14244382");
    await expect(page.getByTestId("bm-cession-resultat")).toHaveAttribute("data-avant", "5779374");
    await expect(page.getByTestId("bm-cession-resultat")).toHaveAttribute("data-apres", "847699");
    await expect(page.getByTestId("bm-cession-text")).toContainText("2025");
    await expect(page.getByTestId("bm-cession-thin")).toBeVisible();
    // la colonne « après cession » reste visible sans défilement, téléphone compris
    expect(await card.getByRole("region").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.getByTestId("bm-cession-branch").selectOption("vie");
    await expect(page.getByTestId("bm-cession-resultat")).toHaveAttribute("data-avant", "na");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
});

test("Benchmark en contraste élevé : la société garde sa couleur, la référence est hachurée", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/fr/benchmark/");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    const c = await page.getByTestId("bm-hero").evaluate((el) => {
      const s = getComputedStyle(el);
      return { brand: s.getPropertyValue("--brand").trim(), ink: s.getPropertyValue("--ink").trim(), ink2: s.getPropertyValue("--ink-2").trim() };
    });
    expect(c.brand).toMatch(/^#/);
    expect([c.ink, c.ink2]).not.toContain(c.brand);
    // le graphique n'est dessiné qu'une fois visible
    const section = page.locator("[data-testid^=bm-section-]").first();
    await show(section);
    await section.getByText(/^Évolution —/).scrollIntoViewIfNeeded();
    await expect(section.locator("[role=img] svg pattern").first()).toBeAttached();
  }
});

/** Voix simulée au plus près du navigateur : couper la voix termine la phrase en cours avec l'erreur « canceled ». */
const cancellingSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  type U = { text: string; onstart?: () => void; onend?: () => void; onerror?: (e: unknown) => void };
  const st = { spoken: [] as string[], now: null as U | null };
  w.__voice = st;
  w.SpeechSynthesisUtterance = class { text: string; constructor(t: string) { this.text = t; } };
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speak(u: U) { st.spoken.push(u.text); st.now = u; setTimeout(() => u.onstart?.(), 5); },
    cancel() { const u = st.now; st.now = null; if (u) setTimeout(() => u.onerror?.({ error: "canceled" }), 5); },
    pause() {}, resume() {}, getVoices() { return []; },
  } });
};

test("voix : la lecture s'arrête dès qu'on change de rubrique", async ({ page }) => {
  await page.addInitScript(cancellingSpeech);
  type W = { __voice: { spoken: string[]; now: unknown }; __same?: boolean };
  await page.goto("/fr/reglementation/reglement-2018-4/");
  await page.evaluate(() => { (window as unknown as W).__same = true; });
  await page.getByTestId("read-aloud-play").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__voice.spoken.length)).toBe(1);
  // navigation interne : même document, donc la voix n'est pas coupée par le navigateur lui-même
  await page.locator('a[href="/fr/marche/"]:visible').first().click();
  await expect(page).toHaveURL(/\/fr\/marche\/$/);
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__voice.now)).toBeNull();
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => { const w = window as unknown as W; return { same: w.__same, n: w.__voice.spoken.length, now: w.__voice.now }; });
  expect(after).toEqual({ same: true, n: 1, now: null });
});

test("voix : arrêter puis relancer lit une seule fois chaque phrase", async ({ page }) => {
  await page.addInitScript(cancellingSpeech);
  type W = { __voice: { spoken: string[] } };
  await page.goto("/fr/reglementation/reglement-2018-4/");
  await page.getByTestId("read-aloud-play").click();
  await page.getByTestId("read-aloud-stop").click();
  await expect(page.getByTestId("read-aloud-play")).toHaveAttribute("data-state", "idle");
  await page.getByTestId("read-aloud-play").click();
  await page.waitForTimeout(200);
  const spoken = await page.evaluate(() => (window as unknown as W).__voice.spoken);
  expect(spoken).toHaveLength(2);
  expect(spoken[1]).toBe(spoken[0]);
  await expect(page.getByTestId("read-aloud-play")).toHaveAttribute("data-state", "playing");
});

test("Tunisie, Maroc et Algérie : chiffres de l'ACAPS repris tels quels, sources et documents", async ({ page }) => {
  const errors = collectErrors(page);
  const maroc = load<{ series: Record<string, { valeurs: Record<string, number> }>; concentration: Record<string, { hhi: number }>; documents: unknown[] }>("maroc.json");
  await page.goto("/fr/maroc/");
  if (!maroc.series.penetration) {
    await expect(page.getByTestId("maroc-empty")).toBeVisible();
    return;
  }
  const last = Object.keys(maroc.series.penetration.valeurs).sort().at(-1)!;
  await expect(page.getByTestId("maroc-kpi-pen").locator("dd").nth(1)).toHaveAttribute("data-value", String(maroc.series.penetration.valeurs[last]));
  for (const id of ["penetration", "vie", "primes", "takaful", "structure", "concentration"]) { await show(page.getByTestId(`maroc-${id}`)); await expect(page.getByTestId(`maroc-${id}`)).toBeVisible(); }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tunisie, Maroc et Algérie");
  await expect(page.getByTestId("maroc-kpi-pen").locator("dt")).toHaveText(["Tunisie", "Maroc", "Algérie"]);
  // PIB et primes affichés sous le taux, chacun dans sa monnaie, avec les trois sources officielles
  for (const id of ["maroc-kpi-pib", "maroc-kpi-primes"]) await expect(page.getByTestId(id).locator("li")).toHaveCount(3);
  await expect(page.getByTestId("maroc-kpi-pib")).toContainText("DT");
  for (const dv of ["usd", "eur"]) await expect(page.getByTestId("maroc-kpi-pib").locator(`[data-devise=${dv}]`)).toHaveCount(3);
  await expect(page.getByTestId("maroc-kpi-pib-notes").getByRole("link", { includeHidden: true })).toHaveCount(3);
  const [cy, conc] = Object.entries(maroc.concentration).at(-1)!;
  await expect(page.getByTestId("maroc-concentration")).toContainText(cy);
  await expect(page.getByTestId("maroc-hhi-ma")).toHaveText(new Intl.NumberFormat("fr-FR").format(conc.hhi));
  await expect(page.getByTestId("maroc-micro-tn")).toContainText("non disponible");
  await expect(page.getByTestId("maroc-docs").locator("li")).toHaveCount(maroc.documents.length);
  await expect(page.getByTestId("maroc-penetration").getByRole("link", { name: /ACAPS/, includeHidden: true })).toHaveAttribute("href", /acaps\.ma/);
  // Comparabilité affichée sous chaque graphique (niveau + ce qui diffère), en plus de la définition et des sources.
  await expect(page.getByTestId("cmp-penetration")).toHaveAttribute("data-level", "same");
  await expect(page.getByTestId("cmp-penetration")).toContainText("Comparabilité : Comparable");
  await expect(page.getByTestId("cmp-structure")).toHaveAttribute("data-level", "close");
  if (await page.getByTestId("sinistres-3-pays").count()) {
    await expect(page.getByTestId("cmp-sinistres")).toHaveAttribute("data-level", "order");
    await expect(page.getByTestId("cmp-sinistres")).toContainText("Ordre de grandeur seulement");
  }
  if (maroc.series.roe) {
    for (const id of ["roe", "rendement", "operateurs", "distribution", "solidite", "placements", "prestations"]) { await show(page.getByTestId(`maroc-${id}`)); await expect(page.getByTestId(`maroc-${id}`)).toBeVisible(); }
    const agents = maroc.series.distribution_agents!.valeurs;
    const ay = Object.keys(agents).sort().at(-1)!;
    await expect(page.getByTestId("maroc-dist-ma-agents")).toHaveText(`${new Intl.NumberFormat("fr-FR").format(agents[ay]!)} (${ay})`);
    await expect(page.getByTestId("maroc-dist-tn-courtiers")).toHaveText("non disponible");
  }
  // Algérie (CNA) : dernier exercice repris de la note T4, lien vers la page du tableau 1
  const dz = load<{ algerie?: { annees: { annee: number; total: number; note: number; url: string; page: number }[] } | null }>("maroc.json").algerie;
  if (dz) {
    const r = dz.annees.at(-1)!;
    const mds = Math.round(r.total / 1e8) / 10;
    await expect(page.getByTestId("algerie-kpi-total").locator("[data-value]")).toHaveAttribute("data-value", String(mds));
    await show(page.getByTestId("algerie-indice"));
    await expect(page.getByTestId("algerie-indice")).toBeVisible();
    const pen = [...dz.annees].reverse().find((x) => (x as { penetration?: number }).penetration !== undefined) as { annee: number; penetration: number } | undefined;
    if (pen) {
      await expect(page.getByTestId("algerie-kpi-pen").locator("[data-value]")).toHaveAttribute("data-value", String(pen.penetration));
      // une source par publication de l'ONS utilisée (série base 2001, puis comptes 2021-2024)
      const ons = page.getByTestId("algerie-penetration").getByRole("link", { name: /ONS/, includeHidden: true });
      await expect(ons).toHaveCount(2);
      if ((dz.annees.at(-1) as { pib_source?: { organisme?: string } }).pib_source?.organisme === "FMI")
        await expect(page.getByTestId("algerie-penetration").getByRole("link", { name: /FMI/, includeHidden: true })).toHaveAttribute("href", /^https:\/\/www\.imf\.org\//);
      for (const l of await ons.all()) await expect(l).toHaveAttribute("href", /^https:\/\/www\.ons\.dz\/.*#page=\d+$/);
    }
    await expect(page.getByTestId("algerie-tableau").locator("tbody tr")).toHaveCount(dz.annees.length);
    await show(page.getByTestId("algerie-tableau"));
    await expect(page.getByTestId(`algerie-${r.annee}`).getByRole("link")).toHaveAttribute("href", `${r.url}#page=${r.page}`);
    await expect(page.getByTestId(`algerie-${r.annee}`)).toContainText(new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(mds));
    const fmt1 = (v: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);
    // exercice relu par OCR (note 2013) : mention à côté de sa source
    const ocr = dz.annees.find((x) => (x as { ocr?: boolean }).ocr);
    if (ocr) await expect(page.getByTestId(`algerie-${ocr.annee}`)).toContainText("relu par OCR");
    await expect(page.getByTestId("algerie-anciennes")).toContainText("2012");
    // branches et sinistres réglés : cartes présentes si le CNA les donne, lien vers la page du tableau
    type Sin = { annee: number; sinistres_regles?: { total: number }; sinistres_source?: { url: string; page: number } };
    const sin = (dz.annees as Sin[]).filter((x) => x.sinistres_regles);
    if ((dz.annees as { branches?: object }[]).some((x) => x.branches)) {
      await show(page.getByTestId("algerie-structure"));
      await expect(page.getByTestId("algerie-structure")).toBeVisible();
      await expect(page.getByTestId("algerie-branches")).toBeVisible();
    }
    if (sin.length) {
      const ls = sin.at(-1)!;
      await expect(page.getByTestId("algerie-sinistres").locator("tbody tr")).toHaveCount(sin.length);
      const row = page.getByTestId(`algerie-sin-${ls.annee}`);
      await show(row);
      await expect(row.getByRole("link")).toHaveAttribute("href", `${ls.sinistres_source!.url}#page=${ls.sinistres_source!.page}`);
      await expect(row.locator("[data-value]")).toHaveAttribute("data-value", String(Math.round(ls.sinistres_regles!.total / 1e8) / 10));
      await expect(row).toContainText(fmt1(Math.round(ls.sinistres_regles!.total / 1e8) / 10));
      // comparaison des trois marchés : prestations réglées non-vie / primes non-vie, sources des trois autorités
      const cmp = page.getByTestId("sinistres-3-pays");
      await show(cmp);
      await expect(cmp).toBeVisible();
      await expect(cmp.locator('a[href*="cga.gov.tn"]').first()).toBeVisible();
      await expect(cmp.locator('a[href*="acaps.ma"]').first()).toBeVisible();
      await expect(cmp.locator('a[href*="cna.dz"]').first()).toBeVisible();
    }
    const socs = load<{ algerie_societes?: { annees: unknown[]; ecartes: unknown[] } | null }>("maroc.json").algerie_societes;
    if (socs?.annees.length) {
      const soc = page.getByTestId("algerie-societes");
      await show(soc);
      await expect(soc).toBeVisible();
      await expect(soc.locator('a[href*="cna.dz"]').first()).toBeVisible();
      if (socs.ecartes.length) {
        const ec = soc.getByTestId("algerie-societes-ecartes");
        await ec.locator("summary").click();
        await expect(ec.locator("li").first()).toBeVisible();
      }
    }
  }
  await axe(page);
  await page.goto("/ar/maroc/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("تونس والمغرب والجزائر");
  await axe(page);
  expect(errors).toEqual([]);
});

test("mise à jour : la carte apparaît quand une nouvelle version est publiée et recharge le site", async ({ page }) => {
  // même version que la page : aucune carte
  await page.goto("/fr/");
  await page.waitForTimeout(2500);
  await expect(page.getByTestId("update-prompt")).toHaveCount(0);

  // une nouvelle version est publiée (version.json simulé)
  await page.route("**/version.json*", (r) => r.fulfill({ contentType: "application/json",
    body: JSON.stringify({ id: "nouvelle-version-test", builtAt: "2026-12-12T15:30:00Z" }) }));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const card = page.getByTestId("update-prompt");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Nouvelle version disponible");
  await expect(card).toContainText("12 décembre 2026");
  const results = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).include("[data-testid=update-prompt]").analyze();
  expect(results.violations).toEqual([]);

  // « Plus tard » : la carte disparaît et ne revient pas pour cette version
  await page.getByTestId("update-later").click();
  await expect(card).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForTimeout(500);
  await expect(card).toHaveCount(0);

  // nouvelle version suivante : « Mettre à jour » recharge la page, qui est alors à jour
  await page.route("**/version.json*", (r) => r.fulfill({ contentType: "application/json",
    body: JSON.stringify({ id: "encore-plus-recente", builtAt: "2026-12-12T16:00:00Z" }) }));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(card).toBeVisible();
  await page.unrouteAll();
  await Promise.all([page.waitForEvent("load"), page.getByTestId("update-now").click()]);
  await page.waitForTimeout(2500);
  await expect(page.getByTestId("update-prompt")).toHaveCount(0);
});

test("mise à jour : carte en arabe, de droite à gauche", async ({ page }) => {
  await page.route("**/version.json*", (r) => r.fulfill({ contentType: "application/json",
    body: JSON.stringify({ id: "nouvelle-version-test", builtAt: "2026-12-12T15:30:00Z" }) }));
  await page.goto("/ar/");
  const card = page.getByTestId("update-prompt");
  await expect(card).toBeVisible();
  await expect(card).toContainText("نسخة جديدة متاحة");
  await expect(page.getByTestId("update-now")).toHaveText("تحديث");
});

test("fiche d'une page : chiffres de la société, sources, et chaque fiche tient sur une page A4", async ({ page }, info) => {
  const companies = load<Companies>("companies.json");
  const star = companies.find((c) => c.cle === "STAR")!;
  await page.goto(`/fr/compagnies/${star.id}/`);
  await page.getByTestId("fiche-link").click();
  await expect(page).toHaveURL(new RegExp(`/fr/compagnies/${star.id}/fiche/$`));
  const fiche = page.getByTestId("fiche");
  await expect(fiche).toContainText("Fiche société");
  await expect(fiche).toContainText(star.nom);
  await expect(page.getByTestId("fiche-primes")).toContainText("MDT");
  await expect(page.getByTestId("fiche-ratios")).toContainText("Rentabilité des capitaux propres (ROE)");
  await expect(fiche).toContainText("Sources");
  await expect(page.getByTestId("print")).toBeVisible();

  if (info.project.name !== "desktop") return;
  // A4 moins 10 mm de marge de chaque côté : 190 × 277 mm (718 × 1047 px)
  await page.setViewportSize({ width: 718, height: 1047 });
  await page.emulateMedia({ media: "print" });
  for (const c of companies) {
    for (const lang of ["fr", "ar"]) {
      await page.goto(`/${lang}/compagnies/${c.id}/fiche/`);
      const h = await page.getByTestId("fiche").evaluate((e) => e.getBoundingClientRect().height);
      expect(h, `${c.nom} (${lang})`).toBeLessThanOrEqual(1047);
    }
  }
});

test("mon tableau de bord : épingler une société et une vue, réordonner, exporter, importer, retirer", async ({ page }) => {
  const list = load<Companies>("companies.json");
  const star = list.find((c) => c.cle === "STAR")!;
  const other = list.find((c) => c.id !== star.id && c.type !== "reassurance")!;

  await page.goto("/fr/tableaux-de-bord/?vue=epingles");
  await expect(page.getByTestId("pins-empty")).toBeVisible();

  // société épinglée depuis sa page
  await page.goto(`/fr/compagnies/${star.id}/`);
  await page.getByTestId("pin-company").click();
  await expect(page.getByTestId("pin-company")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("pin-company")).toContainText("Société épinglée");

  // vue épinglée avec ses filtres
  await page.goto(`/fr/analyse/?societe=${star.id}&groupe=liquidite`);
  await page.getByTestId("pin-view").click();
  await expect(page.getByTestId("pin-view")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/fr/tableaux-de-bord/?vue=epingles");
  await expect(page.getByTestId("pin-card")).toHaveCount(1);
  await expect(page.getByTestId("pin-card").first()).toContainText(star.nom);
  await expect(page.getByTestId("pin-card").first()).toContainText("Primes émises");
  const row = page.getByTestId("pin-view-row");
  await expect(row).toHaveCount(1);
  await expect(row.getByRole("link")).toHaveAttribute("href", new RegExp(`/fr/analyse/\\?societe=${star.id}&groupe=liquidite$`));
  await expect(page.getByTestId("pin-count")).toContainText("2 sur 40");

  // ajout depuis le tableau de bord : la plus récente en tête, puis « Descendre »
  await page.getByTestId("pin-add").selectOption(String(other.id));
  await expect(page.getByTestId("pin-card")).toHaveCount(2);
  await expect(page.getByTestId("pin-card").first()).toContainText(other.nom);
  await page.getByTestId("pin-card").first().getByRole("button", { name: "Descendre" }).click();
  await expect(page.getByTestId("pin-card").first()).toContainText(star.nom);

  // gardé après rechargement
  await page.reload();
  await expect(page.getByTestId("pin-card")).toHaveCount(2);

  // export puis import (fusion sans doublon)
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exporter (fichier)" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^mon-tableau-de-bord-\d{4}-\d{2}-\d{2}\.json$/);
  await page.getByTestId("pin-import").setInputFiles({ name: "pins.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ pins: [{ kind: "company", id: star.id, at: "2026-01-01T00:00:00Z" }, { kind: "view", path: "marche/", title: "Marché", at: "2026-01-01T00:00:00Z" }] })) });
  await expect(page.getByTestId("pins-status")).toContainText("1 épingle(s) ajoutée(s).");
  await expect(page.getByTestId("pin-view-row")).toHaveCount(2);

  // retrait
  // aucune carte ne dépasse la largeur de l'écran (téléphone compris)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByTestId("pin-card").first().getByTestId("pin-remove").click();
  await expect(page.getByTestId("pin-card")).toHaveCount(1);

  // la même liste en arabe
  await page.goto("/ar/tableaux-de-bord/?vue=epingles");
  await expect(page.getByTestId("pin-card")).toHaveCount(1);
  await expect(page.getByTestId("pin-view-row").first().getByRole("link")).toHaveAttribute("href", /\/ar\//);
});

test("phrase de tendance sous les graphiques : calculée sur les points tracés, en français et en arabe", async ({ page }) => {
  await page.goto("/fr/marche/");
  const trends = page.getByTestId("chart-trend");
  await expect(trends.first()).toBeVisible();
  expect(await trends.count()).toBeGreaterThan(3);
  // série longue des primes émises (FTUSA) : première et dernière année publiées, variation et moyenne annuelle
  await page.locator("#partie-tab-long").click();
  await expect(trends.filter({ hasText: /De 20\d\d à 20\d\d, en (hausse|baisse) : de [\d\s ,]+ MDT à [\d\s ,]+ MDT \([+-][\d,]+ %, soit [+-][\d,]+ % par an en moyenne\)/ }).first()).toBeVisible();
  // aucune phrase sur un classement (barres horizontales)
  await page.goto("/fr/taux/");
  await expect(page.getByTestId("chart-trend").first()).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await page.goto("/ar/marche/");
  await expect(page.getByTestId("chart-trend").first()).toContainText("الاتجاه");
});

test("export PowerPoint / Excel de la sélection : sociétés cochées seulement, chiffres publiés et sources", async ({ page }) => {
  const list = load<Companies>("companies.json");
  const star = list.find((c) => c.cle === "STAR")!;
  const other = list.find((c) => c.id !== star.id && c.type !== "reassurance")!;
  await page.addInitScript(([a, b]) => {
    if (!localStorage.getItem("oat-pins")) localStorage.setItem("oat-pins", JSON.stringify([
      { kind: "company", id: a, at: "2026-01-01T00:00:00Z" }, { kind: "company", id: b, at: "2026-01-01T00:00:00Z" }]));
  }, [star.id, other.id]);
  await page.goto("/fr/tableaux-de-bord/?vue=epingles");
  const panel = page.getByTestId("selection-export");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("sel-company")).toHaveCount(2);
  await panel.getByLabel(other.nom).uncheck();

  const JSZip = (await import("jszip")).default;
  const [pptx] = await Promise.all([page.waitForEvent("download"), panel.getByTestId("sel-pptx").click()]);
  expect(pptx.suggestedFilename()).toMatch(/^selection-observatoire-assurance-fr-\d{4}-\d{2}-\d{2}\.pptx$/);
  const deck = await JSZip.loadAsync(readFileSync((await pptx.path())!));
  const slides = Object.keys(deck.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  expect(slides.length).toBeGreaterThanOrEqual(4);
  const xml = (await Promise.all(slides.map((f) => deck.file(f)!.async("string")))).join("");
  expect(xml).toContain(star.nom);
  expect(xml).not.toContain(other.nom);
  expect(xml).toContain("FTUSA");
  expect(Object.keys(deck.files).some((f) => /^ppt\/media\/.*png$/.test(f))).toBe(true); // couverture et logo
  expect(Object.keys(deck.files).some((f) => f.startsWith("ppt/charts/"))).toBe(true); // graphiques natifs, modifiables
  await expect(panel.getByTestId("sel-status")).toContainText("téléchargé");

  const [xlsx] = await Promise.all([page.waitForEvent("download"), panel.getByTestId("sel-xlsx").click()]);
  const book = await JSZip.loadAsync(readFileSync((await xlsx.path())!));
  const wb = await book.file("xl/workbook.xml")!.async("string");
  for (const name of ["Couverture", "Synthèse", "Primes par année", "Parts par année", "Ratios", "Sources"]) expect(wb).toContain(name);
  const strings = await book.file("xl/sharedStrings.xml")!.async("string");
  expect(strings).toContain(star.nom);
  expect(strings).not.toContain(other.nom);
});

type Bench = { annees: number[]; entites: { id: string; nom: string; type: string; couleur: { clair: string; secondaire?: { clair: string } };
  annees: Record<string, { ratios: Record<string, string> }> }[] };
const bench = load<Bench>("benchmark.json");

test("benchmark : choix d'une compagnie, valeurs du collecteur, sources, ND, arabe et accessibilité", async ({ page }) => {
  const errors = collectErrors(page);
  const last = Math.max(...bench.annees);
  const e = bench.entites.find((x) => x.id === "c4")!;
  await page.goto("/fr/benchmark/?e=c4");
  await expect(page.getByTestId("bm-name")).toHaveText(e.nom);
  // la valeur affichée est celle calculée par le collecteur
  for (const code of ["roe", "sp_brut.global"]) {
    const r = e.annees[String(last)]?.ratios[code];
    const row = page.getByTestId(`bm-row-${code}`).first();
    if (r === undefined) await expect(row).toHaveAttribute("data-value", "na");
    else expect(Number(await row.getAttribute("data-value"))).toBeCloseTo(Number(r), 4);
  }
  await expect(page.getByTestId("bm-source").first()).toHaveAttribute("href", /^https:\/\/(www\.)?(cmf\.tn|ftusanet\.org)\//);
  // coût moyen par salarié : « non disponible » tant que l'effectif ou la masse salariale manque
  const cms = page.getByTestId("bm-row-cout_moyen_salarie").first();
  if (e.annees[String(last)]?.ratios["cout_moyen_salarie"] === undefined) {
    await expect(cms).toHaveAttribute("data-value", "na");
    await expect(cms).toContainText("non disponible");
  } else await expect(cms).not.toHaveAttribute("data-value", "na");
  // les deux couleurs du logo (bleu et rouge pour BH Assurance) : bandeau en dégradé
  expect(e.couleur.secondaire).toBeDefined();
  const band = await page.getByTestId("bm-band").evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(band).toContain("linear-gradient");
  const hex2rgb = (h: string) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ")})`;
  expect(band).toContain(hex2rgb(e.couleur.secondaire!.clair));
  // changement de compagnie et de référence : l'adresse garde le choix
  await page.getByTestId("bm-entity").selectOption("g-comar");
  await expect(page.getByTestId("bm-name")).toHaveText(bench.entites.find((x) => x.id === "g-comar")!.nom);
  await page.getByRole("radio", { name: "Top 5" }).click();
  await expect(page).toHaveURL(/e=g-comar/);
  await expect(page).toHaveURL(/m=top5/);
  await axe(page);
  // effectif 2024 de BH Assurance : notes des états financiers (CMF), sinon rapport annuel du CGA en repli
  await page.goto("/fr/benchmark/?e=c4&y=2024");
  const effRow = page.getByTestId("bm-row-effectifs").first();
  const eff = Number(e.annees["2024"]!.ratios["effectifs"]);
  await expect(effRow).toHaveAttribute("data-value", String(eff));
  await expect(effRow).toContainText(String(eff));
  await expect(page.getByTestId("bm-section-salaries").getByTestId("bm-source").first()).toContainText(/CMF|CGA/);
  await page.goto("/ar/benchmark/?e=c4");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("bm-hero")).toBeVisible();
  expect(errors).toEqual([]);
});

test("mobile : la barre d'onglets du bas reste alignée (aucune page plus large que l'écran)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 658 });
  for (const url of ["/fr/benchmark/?e=c4&y=2024", "/ar/benchmark/?e=c4&y=2024", "/fr/maroc/", "/ar/maroc/"]) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), url).toBeLessThanOrEqual(0);
    const nav = await page.locator("nav.fixed.bottom-0").boundingBox();
    if (nav) expect(Math.round(nav.x + nav.width), url).toBeLessThanOrEqual(320);
  }
});

test("apprendre : exercices sur les chiffres réels, correction, score et glossaire (FR/AR)", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/apprendre/?onglet=exercices");
  const qs = page.getByTestId("ap-question");
  await expect(qs).toHaveCount(5);
  // Cinq calculs différents, chacun avec son document source.
  const kinds = await qs.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.kind));
  expect(new Set(kinds).size).toBe(5);
  for (let i = 0; i < 5; i++) await expect(qs.nth(i).getByTestId("ap-source").first()).toHaveAttribute("href", /^https:\/\//);
  // Réponse fausse : correction affichée avec la bonne valeur, score mis à jour.
  const numeric = qs.filter({ has: page.getByTestId("ap-answer") });
  await numeric.nth(0).getByTestId("ap-answer").fill("9999");
  await numeric.nth(0).getByTestId("ap-check").click();
  const fb = numeric.nth(0).getByTestId("ap-feedback");
  await expect(fb).toHaveAttribute("data-ok", "false");
  await expect(fb).toContainText(/Réponse : -?[\d\s\u202f]+,\d %/);
  await expect(page.getByTestId("ap-score")).toHaveText("Score : 0 sur 1");
  await page.getByTestId("ap-new").click();
  await expect(page.getByTestId("ap-score")).toHaveText("Score : 0 sur 0");
  // Saisie invalide : message, pas de note.
  const n2 = page.getByTestId("ap-question").filter({ has: page.getByTestId("ap-answer") }).first();
  await n2.getByTestId("ap-answer").fill("abc");
  await n2.getByTestId("ap-check").click();
  await expect(n2).toContainText("Tapez un nombre");
  // Glossaire : recherche par sigle, exemple réel, lien vers la rubrique.
  await show(page.getByTestId("ap-search"));
  await page.getByTestId("ap-search").fill("S/P");
  await expect(page.getByTestId("ap-count")).toHaveText("1 terme");
  const sp = page.getByTestId("ap-term-sp");
  await expect(sp.getByTestId("ap-example")).toContainText("%");
  await expect(sp.getByRole("link", { name: /Benchmark/ })).toHaveAttribute("href", "/fr/benchmark/");
  await page.getByTestId("ap-search").fill("hhi");
  await expect(page.getByTestId("ap-term-hhi").getByTestId("ap-source")).toHaveAttribute("href", /ftusanet\.org.*#page=\d+/);
  await axe(page);
  await page.goto("/ar/apprendre/?onglet=glossaire");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("ap-question")).toHaveCount(5);
  await page.getByTestId("ap-search").fill("التكافلي");
  await expect(page.getByTestId("ap-term-takaful")).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test("données à une date : valeur publiée à la date, correction et document (FR/AR)", async ({ page }) => {
  await page.goto("/fr/millesimes/?s=5&d=2026-03-01");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Données à une date");
  await expect(page.getByTestId("ml-table")).toBeVisible();
  await expect(page.getByTestId("ml-date")).toHaveValue("2026-03-01");
  // STAR, primes émises 2025 : 483 985 kTND publiés le 21/01/2026, corrigés en 484 114 kTND le 21/04/2026
  const row = page.locator('[data-testid="ml-row"][data-periode="2025"]');
  await expect(row).toHaveAttribute("data-corrigee", "true");
  await expect(row).toContainText("484,11");
  await expect(row).toContainText("corrigée le 21/04/2026");
  await expect(row.getByTestId("ml-doc").first()).toHaveAttribute("href", /#page=1$/);
  await expect(page.getByTestId("ml-row")).toHaveCount(12);
  await page.getByTestId("ml-tout").click();
  expect(await page.getByTestId("ml-row").count()).toBeGreaterThan(12);
  // avant la première publication, la valeur n'existe pas encore
  await page.getByTestId("ml-date").fill("2026-01-01");
  await expect(row).toContainText("pas encore publiée");
  await expect(page).toHaveURL(/d=2026-01-01/);
  await expect(page.getByTestId("ml-corrections").locator("li").first()).toBeVisible();

  await page.goto("/ar/millesimes/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("المعطيات في تاريخ معيّن");
  await expect(page.getByTestId("ml-table")).toBeVisible();
});

test("marché : pénétration recalculée avec le PIB de l'INS, sources INS et FTUSA", async ({ page }) => {
  await page.goto("/fr/marche/");
  const card = page.getByTestId("penetration-ins");
  await expect(card).toContainText("Pénétration recalculée avec le PIB de l'INS");
  await show(card);
  await card.getByText("Voir le tableau").click();
  // 2024 : 3 819,6 MDT de primes (FTUSA) / 159 852,7 MDT de PIB (INS, édition 2026, semi-définitif) = 2,39 %
  await expect(card.locator("tr", { hasText: "2024" })).toContainText("2,39");
  await expect(card.locator("tr", { hasText: "2024" })).toContainText("semi-définitif");
  // 2025 : 4 242,6 / 171 642,1 (provisoire) = 2,47 %
  await expect(card.locator("tr", { hasText: "2025" })).toContainText("2,47");
  await expect(card.locator("tr", { hasText: "2025" })).toContainText("provisoire");
  await expect(card.getByRole("link", { name: /INS, comptes de la Nation/ })).toHaveAttribute("href", /ins\.tn.*#page=24$/);
});

test("branche santé : chiffres FTUSA, CGA et CMF sourcés, FR et AR accessibles", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/sante/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Branche santé");
  for (const id of ["sante-kpi-primes", "sante-kpi-part", "sante-kpi-growth", "sante-kpi-sp"]) {
    await expect(page.getByTestId(id).getByText(/Source/)).toBeVisible();
  }
  await expect(page.getByTestId("sante-kpi-primes").getByRole("link", { name: /FTUSA/ })).toHaveAttribute("href", /^https?:\/\//);
  await expect(page.getByTestId("sante-long")).toBeVisible();
  await show(page.getByTestId("sante-cga"));
  await expect(page.getByTestId("sante-cga")).toBeVisible();
  await expect(page.getByTestId("sante-shares").locator("table")).toHaveCount(1);
  await expect(page.getByTestId("sante-benchmark-link")).toHaveAttribute("href", /\/fr\/benchmark\/$/);
  await axe(page);
  await page.goto("/ar/sante/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("الصحة");
  await axe(page);
  expect(errors.filter((e) => !/gc\.zgo\.at|goatcounter|ERR_/i.test(e))).toEqual([]);
});

test("branche automobile : série FTUSA depuis 2003, calculs et sources, FR et AR accessibles", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/auto/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Branche automobile");
  for (const id of ["primes", "part", "prime", "sp", "combine", "result"])
    await expect(page.getByTestId(`auto-kpi-${id}`).getByText(/Source/)).toBeVisible();
  await expect(page.getByTestId("auto-kpi-primes").getByRole("link", { name: /FTUSA/ })).toHaveAttribute("href", /^https?:\/\//);
  const table = page.getByTestId("auto-table");
  await show(table);
  await table.getByText("Voir les données").click();
  // 2025 (rapport FTUSA 2025, p. 49 à 51) : prime moyenne 617,693 DT, S/P 67,84 %, S/P après frais 97,45 %
  const row = table.locator("tr", { hasText: "2025, p." }).last();
  for (const v of ["618", "67,8", "97,5", "257,3"]) await expect(row).toContainText(v);
  await expect(page.getByTestId("auto-shares").locator("table")).toHaveCount(1);
  await expect(page.getByTestId("auto-ratios").locator("table")).toHaveCount(1);
  await expect(page.getByTestId("auto-revisions").locator("tbody tr").first()).toContainText("2005");
  await expect(page.getByTestId("auto-benchmark-link")).toHaveAttribute("href", /\/fr\/benchmark\/$/);
  await axe(page);
  await page.goto("/ar/auto/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("السيارات");
  await axe(page);
  expect(errors.filter((e) => !/gc\.zgo\.at|goatcounter|ERR_/i.test(e))).toEqual([]);
});

test("assurance vie : série FTUSA depuis 2003, calculs et sources, FR et AR accessibles", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/vie/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Assurance vie");
  for (const id of ["primes", "part", "pm", "paid", "frais", "result"])
    await expect(page.getByTestId(`vie-kpi-${id}`).getByText(/Source/)).toBeVisible();
  const table = page.getByTestId("vie-table");
  await show(table);
  await table.getByText("Voir les données").click();
  // 2025 (rapport FTUSA 2025, p. 76 à 79)
  const row = table.locator("tr", { hasText: "2025, p." }).last();
  for (const v of ["570,9", "377,7", "169,9", "14,7", "12,7"]) await expect(row).toContainText(v);
  await expect(page.getByTestId("vie-shares").locator("table")).toHaveCount(1);
  await expect(page.getByTestId("vie-ratios")).not.toContainText("Ratio combiné");
  await expect(page.getByTestId("vie-revisions").locator("tbody tr").first()).toContainText("2015");
  await axe(page);
  await page.goto("/ar/vie/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("الحياة");
  await axe(page);
  expect(errors.filter((e) => !/gc\.zgo\.at|goatcounter|ERR_/i.test(e))).toEqual([]);
});

test("calendrier : échéances légales, délais par société, agenda, FR et AR accessibles", async ({ page, request }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/calendrier/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Calendrier des publications");
  await expect(page.getByTestId("cal-next").locator("ol > li")).toHaveCount(6);
  await expect(page.getByTestId("cal-next").getByRole("link", { name: /article 3$/ }).first()).toHaveAttribute("href", /loi_94117.*#page=2$/);
  await expect(page.getByTestId("cal-punct-trimestre").locator("tbody tr")).toHaveCount(7);
  await expect(page.getByTestId("cal-punct-annuel").locator("tbody tr", { hasText: "MAE" })).toContainText(/non disponible/i);
  await axe(page);
  await page.goto("/fr/calendrier/?onglet=operations");
  const op = page.getByTestId("operation").first();
  await expect(op.getByTestId("operation-avance")).toHaveText(/^3 étapes faites sur 7$/);
  await expect(op.locator("ol > li")).toHaveCount(7);
  await expect(op.getByRole("link", { name: /CMF/ })).toHaveAttribute("href", /star_communique_de_presse_30\.12\.2026\.pdf$/);
  await axe(page);
  const ics = await request.get("/agenda/echeances-fr.ics");
  expect((await ics.text()).match(/BEGIN:VEVENT/g)).toHaveLength(6);
  await page.goto("/ar/calendrier/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("رزنامة");
  await axe(page);
  expect(errors.filter((e) => !/gc\.zgo\.at|goatcounter|ERR_/i.test(e))).toEqual([]);
});

test("comprendre une compagnie : cinq phrases sourcées, donnée absente dite, FR et AR accessibles", async ({ page }) => {
  test.setTimeout(90_000); // deux analyses d'accessibilité de pages longues : 20 s seules, plus quand la machine est chargée
  await page.goto("/fr/compagnies/1/");
  const box = page.getByTestId("understand");
  await expect(box).toContainText("Comprendre ASTREE en 5 phrases");
  await expect(box.locator("ol > li")).toHaveCount(5);
  await expect(box.getByRole("link", { name: /page \d+/ })).toHaveCount(5);
  await axe(page);
  // réassureur : pas de branche dans l'annexe FTUSA, la page le dit
  await page.goto("/fr/compagnies/3/");
  await expect(page.getByTestId("understand-size")).toContainText("réassureur");
  await expect(page.getByTestId("understand-mix")).toContainText("Non disponible");
  await page.goto("/ar/compagnies/1/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("understand")).toContainText("فهم ASTREE في 5 جمل");
  await axe(page);
});

test("référencement : adresses FR/AR, image par rubrique, plan du site et jeu de données schema.org", async ({ page, request }) => {
  await page.goto("/ar/sante/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ar\/sante\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", /\/fr\/sante\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", /\/fr\/sante\/$/);
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/\/og\/health-ar\.jpg$/);
  expect((await request.get(`/og/health-ar.jpg`)).status()).toBe(200);
  const sm = await (await request.get("/sitemap.xml")).text();
  expect(sm).toContain("/fr/sante/</loc>");
  expect(sm).toContain('hreflang="ar"');
  await page.goto("/fr/");
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() ?? "[]") as Record<string, unknown>[];
  const ds = ld.find((x) => x["@type"] === "Dataset")!;
  expect(ds.isAccessibleForFree).toBe(true);
  expect((ds.distribution as { contentUrl: string }[]).length).toBeGreaterThan(10);
  expect(ld.find((x) => x["@type"] === "WebSite")).toBeTruthy();
});

/* ---------- Duel, fusion, « Pourquoi ce chiffre a changé ? » ---------- */

for (const [l, path] of [["fr", "duel"], ["ar", "duel"], ["en", "duel"], ["fr", "fusion"], ["ar", "fusion"], ["en", "fusion"], ["fr", "pourquoi"], ["ar", "pourquoi"], ["en", "pourquoi"], ["fr", "duel/fiche"], ["fr", "ville"], ["ar", "ville"], ["en", "ville"],
  ["fr", "resistance"], ["ar", "resistance"], ["en", "resistance"], ["fr", "rebours"], ["ar", "rebours"], ["en", "rebours"], ["fr", "dinar"], ["ar", "dinar"], ["en", "dinar"], ["fr", "verifier"], ["ar", "verifier"], ["en", "verifier"], ["fr", "detective"], ["ar", "detective"], ["en", "detective"], ["fr", "dirigeant"], ["ar", "dirigeant"], ["en", "dirigeant"], ["fr", "mes-chiffres"], ["ar", "mes-chiffres"], ["en", "mes-chiffres"]] as const) {
  test(`${l}/${path} : accessible, sans débordement`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${l}/${path}/`);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => `${v.id} : ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test("duel : choix, échange des camps, lien partageable et feuille PDF d'une seule page", async ({ page }) => {
  await page.goto("fr/duel/?a=c1&b=c5&y=2024");
  const duel = page.getByTestId("duel");
  await expect(duel).toHaveAttribute("data-a", "c1");
  const a = await page.getByTestId("duel-score-a").textContent(), b = await page.getByTestId("duel-score-b").textContent();
  await page.getByTestId("duel-swap").click();
  await expect(duel).toHaveAttribute("data-a", "c5");
  await expect(page.getByTestId("duel-score-a")).toHaveText(b!);
  await expect(page.getByTestId("duel-score-b")).toHaveText(a!);
  await page.getByTestId("duel-pdf").click();
  await expect(page).toHaveURL(/duel\/fiche\/\?a=c5&b=c1&y=2024/);
  await expect(page.getByTestId("duel-sheet").locator("h1")).toContainText("2024");
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
});

test("fusion : part = somme des deux parts, avertissement visible, même paire dans le duel", async ({ page }) => {
  await page.goto("fr/fusion/?a=c1&b=c5&y=2025");
  await expect(page.getByTestId("fusion-warning")).toContainText("pas une prévision");
  const [x, y, z] = ((await page.getByTestId("fusion-share").innerText()).match(/\d+,\d+/g) ?? []).map((v) => Number(v.replace(",", ".")));
  expect(Math.abs(x! - y! - z!)).toBeLessThanOrEqual(0.011);
  await expect(page.getByTestId("fusion-ranking").locator("[data-ensemble]")).toHaveCount(1);
  await page.getByRole("link", { name: "Voir le duel" }).click();
  await expect(page.getByTestId("duel")).toHaveAttribute("data-b", "c5");
});

test("filiale vie : du calendrier au simulateur, hypothèses et parts qui s'additionnent, trois langues", async ({ page }) => {
  await page.goto("fr/calendrier/?onglet=operations");
  await page.getByTestId("operation-simuler").click();
  const box = page.getByTestId("filiale");
  await expect(box).toHaveAttribute("data-soc", "c5");
  await expect(box).toBeVisible();
  const nombres = async (texte: string) => ((await page.getByTestId("filiale-partage").getByRole("row").filter({ hasText: texte }).innerText()).match(/−?-?\d+,\d/g) ?? []).map((v) => Number(v.replace("−", "-").replace(",", ".")));
  const [a, b, c] = await nombres("Primes émises");
  expect(Math.abs(a! - b! - c!)).toBeLessThanOrEqual(0.11);
  const avant = await page.getByTestId("filiale-rn").innerText(), solide = await page.getByTestId("filiale-solidite").innerText();
  await page.getByTestId("filiale-dividende").fill("100");
  await expect(page.getByTestId("filiale-rn")).not.toHaveText(avant);
  await page.getByTestId("filiale-capital").fill("30");
  await expect(page.getByTestId("filiale-solidite")).not.toHaveText(solide);
  // une vie en perte : message propre, aucune barre négative
  await page.getByTestId("filiale-soc").selectOption("c8");
  await expect(page.getByTestId("filiale-net")).toContainText("perd de l'argent");
  for (const l of ["fr", "ar", "en"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${l}/fusion/?onglet=filiale&soc=c5`);
    await expect(page.getByTestId("filiale-pairs")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await axe(page);
  }
});

test("pourquoi : depuis l'accueil, les contributions s'additionnent ; même exercice refusé", async ({ page }) => {
  await page.goto("fr/");
  await page.getByTestId("kpi-primes").getByTestId("why-link").click();
  await expect(page).toHaveURL(/pourquoi\/\?m=primes_cga/);
  await page.goto("fr/pourquoi/?s=c1&de=2024&a=2025");
  const deltas = await page.getByTestId("why-cascade").locator("li").evaluateAll((l) => l.map((x) => Number((x as HTMLElement).dataset.delta)));
  expect(deltas.slice(0, -1).reduce((s, v) => s + v, 0)).toBeCloseTo(deltas.at(-1)!, 3);
  await expect(page.getByTestId("why-text")).toContainText("Entre 2024 et 2025");
  await page.getByTestId("why-from").selectOption("2025");
  await expect(page.getByTestId("why-invalid")).toBeVisible();
});

/* ---------- Copilote vocal ---------- */

/** Voix simulée (DEMO-TEST) : retient ce qui est dit, une phrase « dure » jusqu'à son annulation. */
const fakeVoice = () => {
  const w = window as unknown as { __said: string[]; __cancel: number };
  w.__said = []; w.__cancel = 0;
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speaking: false, getVoices: () => [], speak: (u: { text: string }) => { if (u.text) w.__said.push(u.text); }, cancel: () => { w.__cancel++; }, pause: () => {}, resume: () => {},
  } });
};

test("copilote : ouvre le duel, affiche la source, parle, puis se tait quand on change de page", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("fr/");
  await page.getByTestId("copilot-open").click();
  await expect(page.getByTestId("copilot-input")).toBeFocused();
  await page.getByTestId("copilot-input").fill("compare STAR et GAT en 2025");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/fr\/duel\/\?a=c\d+&b=c\d+&y=2025/);
  await expect(page.getByTestId("copilot-text")).toContainText("STAR face à GAT");
  await expect(page.getByTestId("copilot-sources").getByRole("link").first()).toHaveAttribute("href", /^https?:/);
  await expect(page.getByTestId("duel")).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said.join(" "))).toContain("STAR face à GAT");
  await expect(page.getByTestId("copilot-hush")).toBeVisible();           // la voix continue sur la page qu'il a ouverte
  await page.getByTestId("duel-fusion").click();
  await expect(page.getByTestId("fusion")).toBeVisible();
  await expect(page.getByTestId("copilot-hush")).toHaveCount(0);          // le visiteur change de page : silence
  await page.keyboard.press("Tab");
  await page.getByTestId("copilot-input").focus();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("copilot")).toHaveCount(0);
  await expect(page.getByTestId("copilot-open")).toBeFocused();
});

test("copilote : questions, ordres en arabe et en anglais, demande incomprise", async ({ page }) => {
  await page.goto("ar/");
  await page.getByTestId("copilot-open").click();
  await page.getByTestId("copilot-input").fill("افتح فرع السيارات");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/ar\/auto\/$/);
  await page.goto("en/assistant/");
  await page.getByTestId("copilot-section").locator("summary").click();
  await page.getByTestId("copilot-prefill").filter({ hasText: "open motor insurance" }).click();
  await expect(page.getByTestId("copilot-input")).toHaveValue("open motor insurance");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/en\/auto\/$/);
  await page.goto("fr/assistant/");
  await page.getByTestId("copilot-launch").click();
  await page.getByTestId("copilot-input").fill("primes de STAR en 2024");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "true");
  await expect(page).toHaveURL(/fr\/assistant\/$/);                         // une question ne change pas de page
  await page.getByTestId("copilot-input").fill("quel temps fait-il demain");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "false");
});

test("copilote : conversation suivie, suggestion cliquable, historique, puis effacement", async ({ page }) => {
  await page.addInitScript(fakeVoice);
  await page.goto("fr/assistant/");
  await page.getByTestId("copilot-launch").click();
  const say = async (q: string) => { await page.getByTestId("copilot-input").fill(q); await page.keyboard.press("Enter"); };
  await say("que penses-tu de STAR");
  await expect(page.getByTestId("copilot-text")).toContainText("À surveiller");
  await say("et la COMAR");
  await expect(page.getByTestId("copilot-text")).toContainText(/^COMAR a gagné/);
  await expect(page).toHaveURL(/assistant\/$/);
  await expect(page.getByTestId("copilot")).toContainText("STAR a gagné");              // la réponse précédente reste lisible
  await page.getByTestId("copilot-suggest").first().click();
  await expect(page.getByTestId("copilot-text")).toContainText("primes émises");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said.join(" "))).toContain("millions de dinars");
  await page.getByTestId("copilot-clear").click();
  await expect(page.getByTestId("copilot-example").first()).toBeVisible();
});

test("copilote : la compréhension avancée ne se télécharge qu'après un clic, et son échec n'empêche rien", async ({ page }) => {
  const asked: string[] = [];
  await page.route(/huggingface\.co|hf\.co/, (r) => { asked.push(r.request().url()); return r.abort(); });
  await page.goto("fr/assistant/");
  await page.getByTestId("copilot-launch").click();
  await expect(page.getByTestId("copilot-ai")).toHaveAttribute("data-state", "off");
  await page.getByTestId("copilot-input").fill("y a des canards boiteux dans le lot");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "false");
  expect(asked).toEqual([]);
  await page.getByTestId("copilot-ai-toggle").click();                                  // proposé sous la réponse
  await expect(page.getByTestId("copilot-ai")).toHaveAttribute("data-state", "error");
  expect(asked.length).toBeGreaterThan(0);
  await page.getByTestId("copilot-input").fill("primes de STAR en 2024");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "true");
});

const MODELS = path.join(process.cwd(), "../tools/semantique/models");
test("copilote : comprend une phrase familière avec le vrai modèle", async ({ page }) => {
  test.skip(!existsSync(path.join(MODELS, "Xenova/multilingual-e5-small/onnx/model_quantized.onnx")), "modèle absent (118 Mo, non versionné)");
  // le modèle est lu sur un petit serveur local : trop lourd pour être transmis par l'outil de test
  const server = createServer((q, r) => {
    const f = path.join(MODELS, path.normalize(new URL(q.url!, "http://x").pathname.replace("/resolve/main", "")));
    r.setHeader("access-control-allow-origin", "*");
    if (!existsSync(f)) { r.statusCode = 404; r.end(); return; }
    r.setHeader("content-length", statSync(f).size);
    createReadStream(f).pipe(r);
  }).listen(0);
  const port = (server.address() as AddressInfo).port;
  await page.addInitScript((to) => {
    const real = window.fetch.bind(window);
    window.fetch = (u, o) => real(typeof u === "string" || u instanceof URL ? String(u).replace("https://huggingface.co", to) : u, o);
  }, `http://localhost:${port}`);
  await page.route(/cdn\.jsdelivr\.net/, (r) => r.fulfill({ path: path.join(process.cwd(), "node_modules/@huggingface/transformers/dist", path.basename(new URL(r.request().url()).pathname)), headers: { "access-control-allow-origin": "*" } }));
  await page.goto("fr/assistant/");
  await page.getByTestId("copilot-launch").click();
  const say = async (q: string) => { await page.getByTestId("copilot-input").fill(q); await page.keyboard.press("Enter"); };
  await say("combien de monde bosse pour COMAR");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "false");
  await page.getByTestId("copilot-ai-toggle").click();
  await expect(page.getByTestId("copilot-read")).toContainText("Combien d'employés à COMAR", { timeout: 60_000 });   // la question restée sans réponse est reprise
  await expect(page.getByTestId("copilot-text")).toContainText(/COMAR emploie \d+ personnes/);
  await say("y a des canards boiteux dans le lot");
  await page.getByTestId("copilot-suggest").filter({ hasText: "en perte" }).click();
  await expect(page.getByTestId("copilot-text")).toContainText("en perte en");
  await say("comment faire une pizza");
  await expect(page.getByTestId("copilot-reply")).toHaveAttribute("data-ok", "false");
  // page Assistant : l'option choisie dans le copilote y est déjà active
  await page.goto("fr/assistant/");
  await page.getByTestId("as-input").focus();
  await expect(page.getByTestId("as-ai")).toHaveAttribute("data-state", "ready", { timeout: 60_000 });
  const put = async (q: string) => { await page.getByTestId("as-input").fill(q); await page.getByTestId("as-submit").click(); };
  await put("combien de monde bosse pour COMAR");
  await expect(page.getByTestId("as-read").first()).toContainText("Combien d'employés à COMAR");
  await expect(page.getByTestId("as-answer").first()).toContainText(/COMAR emploie \d+ personnes/);
  await put("y a des canards boiteux dans le lot");
  await page.getByTestId("as-suggest").filter({ hasText: "en perte" }).click();
  await expect(page.getByTestId("as-answer").first()).toContainText("en perte en");
  await page.getByTestId("as-ai-toggle").click();
  await expect(page.getByTestId("as-ai")).toHaveAttribute("data-state", "off");
  await put("le champion de la voiture");
  await expect(page.getByTestId("as-log").locator("li").first()).toContainText("le champion de la voiture");
  await page.getByTestId("as-ai-toggle").click();                                     // la question restée sans réponse est reprise
  await expect(page.getByTestId("as-answer").first()).toContainText("STAR", { timeout: 60_000 });
  server.close();
});

test("copilote : mains libres, le micro se rouvre après la réponse et choisit la phrase la plus claire", async ({ page }) => {
  await page.addInitScript(() => {                                                      // DEMO-TEST : micro et voix simulés
    const w = window as unknown as Record<string, unknown> & { __starts: number };
    w.__starts = 0;
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      speaking: false, getVoices: () => [], speak: (u: { onend?: () => void }) => setTimeout(() => u.onend?.(), 5), cancel: () => {}, pause: () => {}, resume: () => {},
    } });
    class Fake {
      onresult?: (e: unknown) => void; onend?: () => void;
      start() {
        const n = ++w.__starts;
        if (n === 1) setTimeout(() => {
          this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: "primes de start en deux mille" }, { transcript: "primes de STAR en 2024" }], { isFinal: true })] });
          this.onend?.();
        }, 30);
        else setTimeout(() => this.onend?.(), 30);                                       // silence : le mode s'arrête seul
      }
      stop() { this.onend?.(); } abort() {}
    }
    w.SpeechRecognition = Fake; w.webkitSpeechRecognition = Fake;
  });
  await page.goto("fr/");
  await page.getByTestId("copilot-open").click();
  await page.getByTestId("copilot-hands").click();
  await expect(page.getByTestId("copilot-text")).toContainText("STAR en 2024");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __starts: number }).__starts)).toBe(2);
  await expect(page.getByTestId("copilot-hands")).toHaveAttribute("aria-pressed", "false");
});

/* ---------- Ville 3D ---------- */

test("ville 3D : années, choix d'une compagnie, promenade", async ({ page }) => {
  await page.goto("fr/ville/?annee=2025");
  const city = page.getByTestId("city");
  await expect(city).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
  await expect(page.getByTestId("city-total")).toContainText("2025 : 23 compagnies");
  await page.getByTestId("city-pick").selectOption({ label: "STAR" });
  await expect(page.getByTestId("city-card")).toContainText("Part de marché");
  await page.getByTestId("city-year").fill("0");
  await expect(city).not.toHaveAttribute("data-year", "2025");
  await page.getByTestId("city-walk").click();
  await expect(city).toHaveAttribute("data-mode", "walk");
  await expect(page.getByTestId("city-pad").getByRole("button")).toHaveCount(4);
  await page.getByTestId("city-over").click();
  await expect(page.getByTestId("city-pad")).toHaveCount(0);
});

test("ville 3D : sans WebGL, un message et le tableau", async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto("fr/ville/");
  await expect(page.getByTestId("city")).toHaveAttribute("data-state", "failed");
  await expect(page.getByText("Voir les chiffres")).toBeVisible();
});

/* ---------- Huit fonctions de décembre 2026 ---------- */

test("détecteur de faux chiffres : confirme, contredit, avoue ne pas savoir", async ({ page }) => {
  await page.goto("fr/verifier/");
  await page.getByTestId("fc-sample").click();
  await expect(page.getByTestId("fc-summary")).toContainText("8 chiffres lus");
  for (const v of ["match", "differs", "unknown"]) expect(await page.locator(`[data-testid=fc-claim][data-verdict=${v}]`).count()).toBeGreaterThan(0);
  await expect(page.getByTestId("fc-marked").locator("a").first()).toHaveAttribute("href", "#fc-0");
  await page.getByTestId("fc-text").fill("Le site est joli.");
  await page.getByTestId("fc-run").click();
  await expect(page.getByTestId("fc-summary")).toContainText("Aucun chiffre");
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});

test("détective : filtre par type d'indice, gardé dans le lien", async ({ page }) => {
  await page.goto("fr/detective/");
  const all = await page.getByTestId("det-case").count();
  const rule = await page.getByTestId("det-r").locator("option").nth(1).getAttribute("value");
  await page.getByTestId("det-r").selectOption(rule!);
  const some = await page.getByTestId("det-case").count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);
  await expect(page).toHaveURL(new RegExp(`indice=${rule}`));
  expect(await page.getByTestId("det-case").first().locator("a[href^=http]").count()).toBeGreaterThan(1);
});

test("dirigez une compagnie : cinq années, une fin, la même partie se rejoue", async ({ page }) => {
  await page.goto("fr/dirigeant/");
  await page.getByTestId("game-start").click();
  const round = async () => { for (let i = 1; i <= 5; i++) { await page.getByTestId("game-go").click(); await expect(page.getByTestId("game")).toHaveAttribute("data-turn", String(i)); } };
  await page.getByTestId("game-price").fill("3");
  await round();
  await expect(page.getByTestId("game-end")).toContainText("sur 3 médailles");
  const events = await page.getByTestId("game-log").locator("tbody tr td:nth-child(2)").allTextContents();
  expect(new Set(events).size).toBe(5);
  await page.getByTestId("game-again").click();
  await round();
  expect(await page.getByTestId("game-log").locator("tbody tr td:nth-child(2)").allTextContents()).toEqual(events);
});

test("mes chiffres : un fichier CSV est lu sur place, rien n'est envoyé", async ({ page }) => {
  await page.goto("fr/mes-chiffres/");
  const sent: string[] = [];
  page.on("request", (r) => { if (r.postData() || !["GET", "HEAD"].includes(r.method())) sent.push(r.url()); });
  await page.getByTestId("my-file").setInputFiles({ name: "demo-test.csv", mimeType: "text/csv", buffer: Buffer.from("Poste;2025\nPrimes émises;1000\nPrimes acquises;900\nCharge de sinistres;600\nFrais de gestion;200\n") });
  await expect(page.getByTestId("my-lines").locator("li")).toHaveCount(4);
  await expect(page.getByTestId("my-sp")).toContainText("66,7");
  await expect(page.getByTestId("my-combine")).toContainText("Secteur");
  await page.getByTestId("my-file").setInputFiles({ name: "x.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from("pas un classeur") });
  await expect(page.getByTestId("my-note")).toContainText("n'a pas pu être lu");
  expect(sent.filter((u) => !/goatcounter|zgo/.test(u))).toEqual([]);
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByTestId("my-template").click()]);
  expect(d.suggestedFilename()).toBe("mes-chiffres.xlsx");
});

test("lisible par les IA : sommaire, fiches et programme servis", async ({ page }) => {
  const index = await (await page.request.get("llms.txt")).text();
  expect(index).toMatch(/^# Observatoire Assurance Tunisie/);
  const sheets = [...index.matchAll(/ia\/compagnie-\d+\.md/g)].map((m) => m[0]);
  expect(sheets.length).toBeGreaterThan(15);
  for (const f of [...sheets.slice(0, 3), "llms-full.txt", "ia/serveur-mcp.mjs"]) expect((await page.request.get(f)).status(), f).toBe(200);
  await page.goto("fr/donnees-ouvertes/");
  await expect(page.getByTestId("ai-section")).toContainText("llms-full.txt");
});

test("indicateurs expliqués au toucher (marge nette, ROE, S/P, solvabilité…), dans le duel et le benchmark", async ({ page }) => {
  const cases = [["ror", "Marge nette (ROR", "Pour 100 dinars de primes acquises, ce qui reste"], ["roe", "ROE", "Ce que rapportent 100 dinars"], ["combine.nv", "Ratio combiné", "ce que coûtent les sinistres et les frais"],
    ["sp_brut.global", "S/P brut", "sinistres sur primes"], ["sp_net.global", "S/P net", "ce que la compagnie garde pour elle"], ["solvabilite", "marge de solvabilité", "pas un chiffre officiel"],
    ["rendement_plac", "Rendement des placements", "Ce que rapportent 100 dinars placés"]] as const;
  for (const path of ["fr/duel/?a=c1&b=c5&y=2024", "fr/benchmark/"]) {
    await page.goto(path);
    for (const [code, name, text] of cases) {
      const hint = page.getByTestId(`hint-${code}`).last();
      await show(hint);
      await expect(hint).toHaveAttribute("aria-expanded", "false");
      await hint.click();
      await expect(hint).toHaveAttribute("aria-expanded", "true");
      await expect(hint.locator("..")).toContainText(name);
      await expect(hint.locator("..").getByText(text)).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  // en vie, le S/P contient l'épargne : explication à part
  const life = page.getByTestId("hint-sp_brut.vie");
  await show(life);
  await life.click();
  await expect(life.locator("..").getByText("L'épargne des clients y compte")).toBeVisible();
  // dans le benchmark seulement
  for (const [code, name, text] of [["cession.nv", "Taux de cession", "verse à ses réassureurs"], ["frais.nv", "Taux de frais", "pour vendre et gérer ses contrats"],
    ["masse_salariale", "Masse salariale", "Tout ce que le personnel coûte"], ["effectifs.croissance", "Évolution des effectifs", "le nombre d'employés a augmenté ou baissé"]] as const) {
    const h = page.getByTestId(`hint-${code}`);
    await show(h);
    await h.click();
    await expect(h.locator("..")).toContainText(name);
    await expect(h.locator("..").getByText(text)).toBeVisible();
  }
  await axe(page);
  // l'explication tient dans la largeur visible du tableau, dans les trois langues
  for (const loc of ["fr", "ar", "en"]) {
    await page.goto(`/${loc}/benchmark/`);
    for (const code of ["cession.nv", "frais.nv", "rendement_plac", "sp_brut.vie", "solvabilite", "immo_brut_fp", "creances_pe", "primes_par_salarie"]) {
      const h = page.getByTestId(`hint-${code}`).last();
      await show(h);
      await h.click();
      const cut = await h.evaluate((e) => {
        const box = document.getElementById(e.getAttribute("aria-controls")!)!.getBoundingClientRect();
        const table = e.closest("table")!.parentElement!.getBoundingClientRect();
        return Math.max(table.left - box.left, box.right - table.right);
      });
      expect(cut, `${loc} ${code}`).toBeLessThanOrEqual(1);
    }
  }
});

test("rubriques réunies : les anciennes adresses mènent à la bonne partie et gardent leurs paramètres", async ({ page }) => {
  for (const [old, url, seen] of [
    ["fr/comparateur/?societes=1,5", /fr\/duel\/\?.*onglet=evolution/, "compare-ranking"], ["ar/simulateur/?choc=20", /ar\/projections\/\?.*onglet=hypotheses/, "sim-kpis"],
    ["en/copilote/", /en\/assistant\/$/, "as-input"], ["fr/mon-tableau/", /fr\/tableaux-de-bord\/\?vue=epingles/, "pins-empty"],
  ] as const) {
    await page.goto(old);
    await expect(page).toHaveURL(url);
    await expect(page.getByTestId(seen)).toBeVisible();
  }
  await page.goto("fr/comparateur/?societes=1,5");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
  await page.goto("fr/simulateur/?choc=20");
  await expect(page.getByTestId("sim-choc")).toHaveValue("20");
});

test("page en onglets : adresse, rechargement, bouton Précédent, ancre, ancien lien, clavier", async ({ page }) => {
  await page.goto("fr/marche/");
  await expect(page.locator("[data-page-tab]:visible")).toHaveCount(1);
  await page.locator("#partie-tab-profils").click();
  await expect(page).toHaveURL(/onglet=profils/);
  await expect(page.locator("[data-page-tab]:visible")).toHaveAttribute("data-page-tab", "profils");
  await page.reload();
  await expect(page.locator("#partie-tab-profils")).toHaveAttribute("aria-selected", "true");
  await page.locator("#partie-tab-profils").press("Home");
  await expect(page.locator("#partie-tab-apercu")).toHaveAttribute("aria-selected", "true");
  await expect(page).not.toHaveURL(/onglet=/);
  await page.goto("fr/marche/?profil-vue=groupe");                 // lien partagé avant les onglets
  await expect(page.getByTestId("company-profiles")).toBeVisible();
  await page.goto("fr/apprendre/#terme-sp");
  await expect(page.getByTestId("ap-term-sp")).toBeVisible();
  await expect(page.getByTestId("ap-term-sp")).toBeInViewport();
});

test("méthodologie : tableaux de référence par pages, toutes les lignes gardées dans le HTML", async ({ page }) => {
  await page.goto("/fr/methodologie/?onglet=postes");
  const rows = page.getByTestId("method-postes").locator("tbody tr");
  const n = await rows.count();
  expect(n).toBeGreaterThan(10);
  await expect(rows.nth(9)).toBeVisible();
  await expect(rows.nth(10)).toBeHidden();
  await page.getByTestId("method-postes").getByTestId("pager").getByRole("button").last().click();
  await expect(rows.nth(0)).toBeHidden();
  await expect(rows.nth(10)).toBeVisible();
});

test("accueil : indicateurs d'abord, dernières publications à un clic ; cinq compagnies puis le reste sur téléphone", async ({ page }, info) => {
  await page.goto("/fr/");
  await expect(page.getByTestId("kpi-hhi")).toBeVisible();
  await page.locator("#partie-tab-actualites").click();
  await expect(page.getByTestId("home-news")).toBeVisible();
  await expect(page.getByTestId("kpi-hhi")).toBeHidden();
  if (info.project.name !== "mobile") return;
  const list = page.getByTestId("market-list");
  await expect(list.locator("li:visible")).toHaveCount(5);
  await list.locator("summary").click();
  expect(await list.locator("li:visible").count()).toBeGreaterThan(5);
});

test("page en onglets : un lien vers un onglet éloigné le montre dans la rangée, FR et AR", async ({ page }) => {
  for (const l of ["fr", "ar"]) {
    await page.goto(`${l}/maroc/?onglet=algtab`);
    await expect(page.getByTestId("algerie-tableau")).toBeVisible();
    await expect(page.locator("#partie-tab-algtab")).toBeInViewport({ ratio: 0.9 });
  }
});

test("actualités du secteur : article à la une, photos, filtres, lien vers l'éditeur, FR, AR et EN", async ({ page }) => {
  const items = load<{ titre: string; url: string; avis: boolean; image: string | null; source_id: string }[]>("actualites.json");
  const une = items.find((n) => !n.avis && n.image && n.source_id === "ftusa_actualites")!;
  await page.goto("fr/");
  await expect(page.getByTestId("press-strip")).toContainText(une.titre);
  await page.getByTestId("press-strip").click();
  await expect(page).toHaveURL(/\/fr\/actualites\/$/);
  await expect(page.getByTestId("press-lead").getByRole("link").first()).toHaveAttribute("href", une.url);
  const img = page.getByTestId("press-lead").locator("img");
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  await expect(page.getByTestId("press-card")).toHaveCount(Math.min(6, items.length - 1));
  // résumé de la semaine : texte prêt à coller ; sous une nouvelle, chiffres de la compagnie et chapitre
  const week = page.getByTestId("press-week");
  if (await week.locator("summary").count()) {
    await week.locator("summary").click();
    await expect(week.getByTestId("week-text").locator("pre")).toContainText("#Assurance");
    await week.getByRole("button", { name: "WhatsApp", exact: true }).click();
    await expect(week.getByTestId("week-text").locator("pre")).toContainText("*Assurance en Tunisie");
  }
  await page.getByTestId("press-societes").click();
  const star = page.getByTestId("press-card").filter({ hasText: "Alyssa Vie" });
  await expect(star.getByTestId("press-context")).toContainText(/Primes \d{4}/);
  await expect(star.getByRole("link", { name: /Fusion, redressement/ })).toHaveAttribute("href", /cours\/fusion\/$/);
  // document publié avec autorisation : fichier complet, auteur, droits et lien vers l'original
  const doc = load<PressItem[]>("actualites.json").find((n) => n.document)!;
  await page.getByTestId("press-societes").click();
  const carte = page.getByTestId("press-lead").or(page.getByTestId("press-card")).filter({ hasText: doc.titre });
  await expect(carte.getByTestId("press-rights")).toContainText(doc.droits!);
  await expect(carte.getByTestId("press-rights").getByRole("link")).toHaveAttribute("href", doc.url);
  expect((await page.request.get((await carte.getByRole("link").first().getAttribute("href"))!)).status()).toBe(200);
  await page.getByTestId("press-avis").click();
  await expect(page).toHaveURL(/source=avis/);
  await expect(page.getByTestId("press-avis")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByTestId("press-avis")).toHaveAttribute("aria-pressed", "true");
  for (const lang of ["fr", "ar", "en"]) {
    await page.goto(`${lang}/actualites/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => `${v.id} : ${v.nodes[0]?.html}`)).toEqual([]);
  }
});

test("onglets trop nombreux : « Tout voir » les déplie tous, le choix les replie", async ({ page }, info) => {
  await page.goto("fr/maroc/");
  const all = page.getByTestId("page-tabs").getByTestId("tabs-all").first();
  if (info.project.name !== "mobile") { await expect(all).toBeHidden(); return; }
  await expect(page.locator("#partie-tab-methode")).not.toBeInViewport();
  await all.click();
  for (const x of await page.locator("[id^=partie-tab-]").all()) await expect(x).toBeInViewport({ ratio: 1 });
  await page.locator("#partie-tab-methode").click();
  await expect(page.locator("#partie-panel-methode")).toBeVisible();
  await expect(all).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#partie-tab-methode")).toBeInViewport({ ratio: 0.9 });
});

test("pages d'un même espace : onglets en haut de page, page courante indiquée", async ({ page }) => {
  await page.goto("fr/benchmark/");
  const nav = page.getByTestId("space-tabs");
  await expect(nav.getByRole("link")).toHaveCount(4);
  await expect(page.getByTestId("space-benchmark")).toHaveAttribute("aria-current", "page");
  await page.getByTestId("space-duel").click();
  await expect(page).toHaveURL(/fr\/duel\/$/);
  // toutes les pages de l'espace se voient sans rien faire glisser, dans chaque langue
  for (const path of ["fr/marche/", "ar/marche/", "en/veille/", "fr/reglementation/"]) {
    await page.goto(path);
    for (const a of await nav.getByRole("link").all()) await expect(a).toBeInViewport({ ratio: 1 });
  }
  await page.goto("fr/agents/");                                   // espace d'une seule page : pas d'onglets
  await expect(nav).toHaveCount(0);
});

test("longues listes : pages suivante et précédente, retour en haut de la liste", async ({ page }) => {
  await page.goto("fr/reglementation/");
  const list = page.getByTestId("reg-list").locator("li:visible");
  const first = await list.first().textContent();
  await page.getByTestId("pager").getByRole("button").last().click();
  await expect(list.first()).not.toHaveText(first!);
  await page.getByTestId("pager").getByRole("button").first().click();
  await expect(list.first()).toHaveText(first!);
});

// Chaque partie d'une page longue est contrôlée, pas seulement la première.
for (const path of ["", "marche/", "maroc/", "auto/", "vie/", "sante/", "bourse/", "agents/", "analyse/", "benchmark/", "calendrier/", "compagnies/", "compagnies/1/", "resistance/", "apprendre/", "methodologie/", "preuves/", "projections/", "duel/"]) {
  test(`accessibilité de chaque onglet : /${path}`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const l of ["fr", "ar"]) {
      await page.goto(`${l}/${path}`);
      for (const tab of (await page.locator("[id^=partie-tab-]").all()).slice(1)) { await tab.click(); await axe(page); }
    }
  });
}

test("outils des graphiques : couleur reliée, note gardée et effaçable, « Dessinez la suite »", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/marche/");
  // nommé : les graphiques se dessinent dans un ordre variable
  const open = page.getByRole("button", { name: /^Outils : .*Vie et non-vie/ });
  await open.click();
  const panel = page.getByTestId("chart-tools");
  await panel.locator("select").first().selectOption("Vie");
  // le même nom est mis en couleur sur les deux graphiques de la page
  // (le second n'est dessiné qu'à l'approche de l'écran)
  await page.locator("[data-page-tab]:visible h2, [data-page-tab]:visible h3").filter({ hasText: "Par branche" }).first().scrollIntoViewIfNeeded();
  await expect(page.locator('[data-testid="chart-focus"]:visible')).toHaveCount(2);
  await panel.getByTestId("note-text").fill("Remarque DEMO-TEST");
  await panel.getByTestId("note-add").click();
  await expect(page.getByTestId("chart-notes").first()).toContainText("DEMO-TEST");
  await axe(page);
  // valeur réelle cachée jusqu'à la demande, points déplaçables au clavier
  await page.getByTestId("draw-open").click();
  await expect(page.getByTestId("draw-real")).toHaveCount(0);
  const point = page.getByTestId("draw-point").last();
  const before = await point.getAttribute("aria-valuenow");
  await point.focus();
  await page.keyboard.press("ArrowUp");
  expect(Number(await point.getAttribute("aria-valuenow"))).toBeGreaterThan(Number(before));
  await axe(page);
  await page.getByTestId("draw-reveal").click();
  await expect(page.getByTestId("draw-real")).toHaveCount(1);
  await expect(page.getByTestId("draw-verdict")).toContainText("%");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("draw-dialog")).toHaveCount(0);
  // la note reste sur l'appareil, puis s'efface
  await page.reload();
  await expect(page.getByTestId("chart-notes").first()).toContainText("DEMO-TEST");
  await open.click();
  await page.getByTestId("note-list").getByRole("button").click();
  await expect(page.getByTestId("chart-notes")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("depuis votre visite et mes seuils : rien à la première visite, puis un seuil franchi signalé et effaçable", async ({ page }) => {
  const errors = collectErrors(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await page.goto("/fr/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("visit-strip")).toHaveCount(0);
  // depuis la fiche d'une compagnie : le seuil est préparé pour elle
  await page.goto("/fr/compagnies/5/");
  await page.getByTestId("company-threshold-link").click();
  const box = page.getByTestId("thresholds");
  await expect(box.locator("select").first()).toHaveValue("5");
  await expect(page.getByTestId("threshold-now")).toContainText("publiée");
  await box.locator("select").nth(2).selectOption({ index: 0 });
  await page.getByTestId("threshold-value").fill("0,5");
  await page.getByTestId("threshold-add").click();
  await expect(page.getByTestId("threshold-state")).toHaveCount(1);
  await axe(page);
  expect(await wide()).toBe(true);
  // visite suivante : un seuil franchi depuis et un taux différent sont annoncés à l'accueil
  await page.evaluate(() => {
    localStorage.setItem("oat.visite", JSON.stringify({ cur: { at: "2026-01-05T09:00:00.000Z", taux: { TMM: "1.23" } }, prev: null }));
    localStorage.setItem("oat.seuils", JSON.stringify([{ id: "x", sujet: 5, code: "combine", dessus: true, limite: 1, vu: false }]));
  });
  await page.goto("/fr/");
  const strip = page.getByTestId("visit-strip");
  await expect(strip).toContainText("5 janvier 2026");
  await expect(strip).toContainText("Seuil franchi");
  await expect(strip).toContainText(/avant 1,23/);
  await axe(page);
  expect(await wide()).toBe(true);
  await strip.getByRole("link", { name: /Seuil franchi/ }).click();
  await expect(page.getByTestId("threshold-state")).toContainText("Franchi");
  // la liste a été vue : l'accueil ne le répète pas ; puis le seuil est supprimé
  await page.goto("/fr/");
  await expect(strip).not.toContainText("Seuil franchi");
  await page.goto("/fr/nouveautes/?vue=suivi");
  await page.getByTestId("threshold-list").getByRole("button").click();
  await expect(page.getByTestId("threshold-state")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("oat.seuils") ?? "[]"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("partage : QR code de la vue filtrée, carte d'un chiffre en image, dossier de réunion", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/fr/duel/?a=5&b=2");
  await page.getByTestId("qr-open").click();
  await expect(page.getByTestId("qr-dialog")).toContainText("a=5");
  await expect(page.getByTestId("qr-code")).toBeVisible();
  await axe(page);
  const qr = page.waitForEvent("download");
  await page.getByTestId("qr-download").click();
  expect((await qr).suggestedFilename()).toMatch(/\.png$/);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("qr-dialog")).toHaveCount(0);
  for (const l of ["fr", "ar"]) {
    await page.goto(`/${l}/`);
    await page.getByTestId("card-open").first().click();
    await expect(page.getByTestId("card-canvas")).toHaveAttribute("data-state", "ok");
    await axe(page);
    const png = page.waitForEvent("download");
    await page.getByTestId("card-download").click();
    expect((await png).suggestedFilename()).toMatch(/^carte-.*\.png$/);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("card-dialog")).toHaveCount(0);
  }
  await page.goto("/fr/compagnies/5/");
  await page.getByTestId("dossier-link").click();
  await expect(page.getByTestId("dossier-page")).toHaveCount(3);
  await expect(page.getByTestId("dossier-peers").locator("tbody tr")).toHaveCount(5);
  await expect(page.getByTestId("dossier-ratios").locator("tbody tr")).toHaveCount(10);
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // une compagnie hors classement garde un dossier complet, sans tableau inventé
  const out = companies.find((c) => !market.secteur!.parts.at(-1)!.societes.some((s) => s.company_id === c.id));
  if (out) {
    await page.goto(`/fr/compagnies/${out.id}/dossier/`);
    await expect(page.getByTestId("dossier-page")).toHaveCount(3);
    await expect(page.getByTestId("dossier-peers")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("détecteur : photo d'un document lue sur l'appareil, relue puis vérifiée", async ({ page, context }) => {
  test.setTimeout(90_000);
  const errors = collectErrors(page);
  // photo DEMO-TEST : une phrase imprimée, rendue en image par le navigateur
  const paper = await context.newPage();
  await paper.setContent('<body style="margin:0;background:#f4f1ea"><p style="margin:60px;width:900px;font:34px/1.6 Georgia,serif;color:#222">En 2025, le ratio combiné de la compagnie STAR est de 55 %.</p>');
  const buffer = await paper.screenshot({ clip: { x: 0, y: 0, width: 1020, height: 260 } });
  // tableau quadrillé, photographié de travers (quart de tour) et à moitié dans l'ombre
  await paper.setViewportSize({ width: 700, height: 1000 });
  await paper.setContent('<body style="margin:0;background:#f4f1ea"><div style="position:absolute;transform-origin:0 0;transform:translate(640px,60px) rotate(90deg);font:32px/1.5 Georgia,serif;color:#222"><table border="1" cellpadding="12" style="border-collapse:collapse;width:860px"><tr><th>Compagnie<th>Ratio combiné 2025<tr><td>STAR<td>55,5 %<tr><td>COMAR<td>12,5 %</table></div><div style="position:fixed;inset:0;background:linear-gradient(100deg,rgba(0,0,0,.6),transparent 60%)"></div>');
  const table = await paper.screenshot();
  await paper.close();
  const away: string[] = [];
  page.on("request", (r) => { if (!["GET", "HEAD"].includes(r.method()) || r.postDataBuffer() || !/^(blob:|data:|http:\/\/localhost)/.test(r.url())) away.push(r.url()); });
  await page.goto("/fr/verifier/");
  away.length = 0;
  await page.getByTestId("photo-open").click();
  await page.getByTestId("photo-file").setInputFiles({ name: "page.png", mimeType: "image/png", buffer });
  await expect(page.getByTestId("photo-status")).toHaveAttribute("data-state", "done", { timeout: 60_000 });
  await expect(page.getByTestId("fc-text")).toHaveValue(/ratio combiné.*STAR.*55 ?%/s);
  // rien n'est vérifié avant la relecture, et la photo ne part nulle part
  await expect(page.getByTestId("fc-summary")).toHaveCount(0);
  expect(away).toEqual([]);
  await axe(page);
  await page.getByTestId("fc-run").click();
  await expect(page.locator('[data-testid="fc-claim"][data-verdict="differs"]')).toHaveCount(1);
  // chaque valeur du tableau est rapprochée de sa compagnie et de sa colonne
  await page.getByTestId("photo-file").setInputFiles({ name: "tableau.png", mimeType: "image/png", buffer: table });
  await expect(page.getByTestId("fc-text")).toHaveValue(/STAR\t55[,.]?5/, { timeout: 60_000 });
  await page.getByTestId("fc-run").click();
  await expect(page.locator('[data-testid="fc-claim"][data-verdict="differs"]')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("cours : onglet, plan des 79 chapitres, PDF, navigation, avis en arabe et en anglais", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/");
  await expect(page.locator("#partie-tab-cours")).toHaveAttribute("aria-selected", "true");
  const plan = page.locator("#plan");
  await expect(plan.getByRole("link")).toHaveCount(79);
  const pdf = page.getByTestId("cours-pdf");
  expect(await pdf.textContent()).toMatch(/\d{3} pages, \d+ Mo/);
  const r = await page.request.get((await pdf.getAttribute("href"))!);
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("pdf");
  await axe(page);
  await plan.getByRole("link", { name: "Le calcul de la prime" }).click();
  await expect(page).toHaveURL(/\/fr\/apprendre\/cours\/prime\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Le calcul de la prime");
  await axe(page);
  await page.locator('a[rel="next"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Le sinistre");
  for (const [l, mot] of [["ar", "بالفرنسية"], ["en", "written in French"]] as const) {
    await page.goto(`${l}/apprendre/`);
    await expect(page.getByTestId("cours")).toContainText(mot);
    await page.goto(`${l}/apprendre/cours/utilite/`);
    await expect(page.getByTestId("cours-francais")).toContainText(mot);
    await expect(page.locator("article.cours")).toHaveAttribute("lang", "fr");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/apprendre\/cours\/utilite\/$/);
    await axe(page);
  }
  expect(errors).toEqual([]);
});

test("cours : recherche par mots-clés, du champ à la bonne section", async ({ page }) => {
  await page.goto("fr/apprendre/#cours");
  const r = page.getByTestId("cours-recherche"), champ = r.getByRole("textbox"), liens = r.getByTestId("cours-resultats").getByRole("listitem");
  await champ.fill("arrieres");
  await expect(liens.first()).toContainText("Les arriérés");
  await expect(liens.first().locator("mark").first()).toBeVisible();
  await expect(liens.first().getByRole("link", { name: /PDF, page \d+/ })).toHaveAttribute("href", /cours-assurance-tunisie\.pdf#page=\d+$/);
  await axe(page);
  await champ.fill("zzzzqq");
  await expect(r.getByTestId("cours-total")).toContainText("Aucun résultat");
  await r.getByRole("button", { name: "Effacer la recherche" }).click();
  await r.getByRole("button", { name: "TUA" }).click();
  await liens.getByRole("link", { name: /prime TTC/ }).first().click();
  await expect(page).toHaveURL(/\/cours\/prime\/#ttc$/);
  await expect(page.locator("#ttc")).toBeInViewport();
  // le champ existe aussi dans le chapitre, et la recherche est retrouvée au retour
  await page.getByTestId("cours-recherche").getByRole("textbox").fill("franchise");
  await expect(page.getByTestId("cours-resultats").getByRole("listitem").first()).toContainText("franchise");
  await page.goto("ar/apprendre/#cours");
  await expect(page.getByTestId("cours-recherche").getByRole("textbox")).toHaveValue("franchise");
  await axe(page);
});

test("cours : questions-réponses, une question entière donne sa réponse et mène à la section", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/");
  await page.getByTestId("cours-questions-lien").click();
  await expect(page).toHaveURL(/\/cours\/questions\/$/);
  await expect(page.locator("details")).toHaveCount(13);
  await page.locator("#voiture summary").click();
  await expect(page.locator("#voiture li").first()).toBeVisible();
  await axe(page);
  const champ = page.getByRole("textbox", { name: "Posez votre question" }), reponses = page.getByTestId("questions-resultats").getByRole("listitem");
  await champ.fill("zzzzqq");
  await expect(page.getByTestId("questions-total")).toContainText("Aucune question");
  await champ.fill("ma voiture est volée");
  await expect(reponses.first()).toContainText("incendie et vol");
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await reponses.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/cours\/auto\/#garanties$/);
  // la réponse directe apparaît aussi au-dessus des sections, dans la recherche du livre
  await page.getByTestId("cours-recherche").getByRole("textbox").fill("accident sans constat");
  await expect(page.getByTestId("cours-directes").getByRole("listitem").first()).toContainText("police");
  await page.goto("ar/apprendre/cours/questions/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("أسئلة وأجوبة");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/apprendre\/cours\/questions\/$/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : question du jour, explication, série et lendemain", async ({ page }) => {
  const errors = collectErrors(page);
  await page.clock.setFixedTime(new Date("2027-03-10T10:00:00Z"));
  await page.goto("fr/apprendre/");
  const q = page.getByTestId("question-jour");
  await expect(q.getByTestId("jour-serie")).toContainText("Commencez votre série");
  const enonce = await q.locator("p.text-lg").textContent();
  await expect(q.getByTestId("jour-reponse")).toHaveCount(0);
  await axe(page);
  await q.getByTestId("jour-choix-0").click();
  await expect(q.getByTestId("jour-reponse")).toBeVisible();
  await expect(q.locator("[data-verdict=juste]")).toHaveCount(1);
  await expect(q.getByTestId("jour-serie")).toContainText("1 jour");
  await axe(page);
  // la réponse reste après un rechargement ; le lendemain, autre question et série de deux jours
  await page.reload();
  await expect(q.getByTestId("jour-choix-0")).toBeDisabled();
  await page.clock.setFixedTime(new Date("2027-03-11T10:00:00Z"));
  await page.reload();
  await expect(q.locator("p.text-lg")).not.toHaveText(enonce!);
  await q.getByTestId("jour-choix-1").click();
  await expect(q.getByTestId("jour-serie")).toContainText("2 jours de suite");
  const lien = q.getByRole("link", { name: /Lire l'explication/ });
  const cible = (await lien.getAttribute("href"))!.split("#")[1]!;
  await lien.click();
  await expect(page.locator(`[id="${cible}"]`)).toBeVisible();
  // un jour manqué : la série repart
  await page.clock.setFixedTime(new Date("2027-03-14T10:00:00Z"));
  await page.goto("en/apprendre/");
  await expect(q.getByTestId("jour-serie")).toContainText("best: 2");
  expect(errors).toEqual([]);
});

for (const l of ["fr", "ar", "en"]) test(`apprendre : étude guidée d'une compagnie sur ses vrais comptes, ${l}`, async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${l}/apprendre/?onglet=exercices`);
  const e = page.getByTestId("etude"), lire = (x: string | null) => Number(x!.replace(/[^\d.,−-]/g, "").replace("−", "-").replace(",", "."));
  const d = load<{ entites: { id: string; annees: Record<string, { v: Record<string, string>; ratios: Record<string, string> }> }[] }>("benchmark.json").entites.find((x) => x.id === "c5")!.annees["2025"]!;
  await e.getByTestId("etude-compagnie").selectOption("c5");
  await e.getByTestId("etude-annee").selectOption("2025");
  await expect(e.getByTestId("etude-source").first()).toHaveAttribute("href", /^https:\/\/.+\.pdf/);
  const saisir = async (x: string) => { await e.getByTestId("etude-saisie").fill(x); await e.getByTestId("etude-verifier").click(); };
  // S/P : avec les primes émises, l'erreur est reconnue ; puis la bonne réponse ouvre la correction
  await e.getByTestId("etude-etape-2").click();
  await expect(e.getByTestId("etude-question")).toHaveAttribute("data-code", "sp_brut.nv");
  await saisir("abc");
  await expect(e.getByTestId("etude-verdict")).toContainText("72");
  await saisir(((Number(d.v["nv.charges"]) / Number(d.v["nv.pe"])) * 100).toFixed(1).replace(".", ","));
  await expect(e.getByTestId("etude-verdict")).toContainText({ fr: "primes émises", ar: "الأقساط المصدرة", en: "written premiums" }[l]!);
  await expect(e.getByTestId("etude-correction")).toBeHidden();
  const juste = Number(d.ratios["sp_brut.nv"]) * 100;
  await saisir(juste.toFixed(1));
  await expect(e.getByTestId("etude-correction")).toBeVisible();
  expect(Math.abs(lire(await e.getByTestId("etude-resultat").textContent()) - juste)).toBeLessThan(0.06);
  await expect(e.getByTestId("etude-score")).toContainText("1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await axe(page);
  await page.reload();
  await e.getByTestId("etude-compagnie").selectOption("c5");
  await expect(e.getByTestId("etude-etape-2")).toHaveAttribute("data-ok", "true");
  // toutes les corrections ouvertes : la lecture d'ensemble paraît
  for (let i = 1; i <= 8; i++) { await e.getByTestId(`etude-etape-${i}`).click(); await e.getByTestId("etude-voir").click(); }
  await expect(e.getByTestId("etude-bilan").locator("tbody tr")).toHaveCount(8);
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : cartes de révision, reprise de lecture et chapitres lus", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/");
  await expect(page.getByTestId("reprendre")).toHaveCount(0);
  await page.getByTestId("cours-cartes-lien").click();
  const cartes = page.getByTestId("cartes");
  await expect(cartes.getByTestId("cartes-compte")).toContainText("Aucune carte à revoir");
  await axe(page);
  await cartes.getByLabel("Thème").selectOption("takaful");
  await cartes.getByRole("button", { name: "Commencer une séance" }).click();
  await expect(cartes).toContainText("Cartes restantes : 10");
  await expect(cartes.getByTestId("carte-reponse")).toHaveCount(0);
  const question = await cartes.getByTestId("carte").locator("p.font-display").textContent();
  await page.keyboard.press("Enter");
  await expect(cartes.getByTestId("carte-reponse")).toBeVisible();
  await axe(page);
  // une carte ratée reste dans la séance et revient ; elle n'est pas comptée comme sue du premier coup
  await cartes.getByRole("button", { name: "À revoir" }).click();
  await expect(cartes).toContainText("Cartes restantes : 10");
  let revenue = false;
  for (let i = 0; i < 10; i++) {
    revenue ||= (await cartes.getByTestId("carte").locator("p.font-display").textContent()) === question;
    await cartes.getByRole("button", { name: "Voir la réponse" }).click();
    await cartes.getByRole("button", { name: "Je savais" }).click();
  }
  expect(revenue).toBe(true);
  await expect(cartes.getByTestId("cartes-fin")).toContainText("Sues du premier coup : 9 sur 10.");
  // la carte ratée est attendue aujourd'hui si l'on recharge ; les autres reviennent demain
  await page.clock.setFixedTime(new Date(Date.now() + 86_400_000));
  await page.reload();
  await expect(cartes.getByTestId("cartes-compte")).toContainText("À revoir aujourd'hui : 10");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // lecture : la section vue et le chapitre coché se retrouvent dans l'onglet
  await page.goto("fr/apprendre/cours/prime/#ttc");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("oat-cours-lecture") ?? "")).toContain('"s":"ttc"');
  await page.getByTestId("chapitre-lu").getByRole("checkbox").check();
  await expect(page.getByTestId("chapitre-lu")).toContainText("Chapitres lus : 1 sur 79");
  await page.evaluate(() => document.getElementById("ttc")!.scrollIntoView());
  await expect.poll(() => page.evaluate(() => localStorage.getItem("oat-cours-lecture") ?? "")).toContain('"s":"ttc"');
  await page.goto("fr/apprendre/#cours");
  await expect(page.getByTestId("reprendre")).toContainText("Le calcul de la prime");
  await expect(page.getByTestId("lu-prime")).toBeVisible();
  await axe(page);
  await page.getByTestId("reprendre").getByRole("link", { name: /Reprendre/ }).click();
  await expect(page).toHaveURL(/\/cours\/prime\/#ttc$/);
  await page.goto("ar/apprendre/cours/questions/");
  await expect(page.getByTestId("cartes")).toContainText("للمراجعة اليوم: 10");
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : surligner un passage, noter, retrouver et télécharger en Word", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/cours/prime/");
  const bloc = page.getByTestId("notes-chapitre"), barre = page.getByTestId("barre-notes");
  // sélection d'un passage qui traverse plusieurs éléments d'un même paragraphe
  const choisir = (n: number) => page.evaluate((k) => {
    const p = document.querySelectorAll("#franchise .c-bloc p")[k]!, r = document.createRange();
    r.selectNodeContents(p); const x = getSelection()!; x.removeAllRanges(); x.addRange(r); p.scrollIntoView({ block: "center" });
    return p.textContent!;
  }, n);
  const surligne = () => page.evaluate(() => [...(CSS.highlights.get("oat-notes") ?? [])].map((r) => String(r)));
  const un = await choisir(0);
  await barre.getByRole("button", { name: "Surligner" }).click();
  await expect(barre).toHaveCount(0);
  await expect.poll(surligne).toEqual([un]);
  const deux = await choisir(1);
  await barre.getByRole("button", { name: "Noter" }).click();
  await axe(page);
  await barre.getByLabel("Votre note").fill("À revoir avec <Khalil> & l'équipe");
  await barre.getByRole("button", { name: "Enregistrer" }).click();
  await expect(bloc.getByTestId("note")).toHaveCount(2);
  await expect(bloc).toContainText("À revoir avec <Khalil> & l'équipe");
  await bloc.getByRole("button", { name: "Écrire une note sur ce chapitre" }).click();
  await bloc.getByLabel("Votre note").fill("Chapitre à relire.");
  await bloc.getByRole("button", { name: "Enregistrer" }).click();
  await expect(bloc.getByTestId("note")).toHaveCount(3);
  await axe(page);
  // après rechargement, les passages sont toujours surlignés au même endroit
  await page.reload();
  await expect.poll(async () => (await surligne()).sort()).toEqual([un, deux].sort());
  await bloc.getByTestId("note").filter({ hasText: "relire" }).getByRole("button", { name: "Supprimer" }).click();
  await expect(bloc.getByTestId("note")).toHaveCount(2);
  await bloc.getByRole("button", { name: "Annuler" }).click();
  await expect(bloc.getByTestId("note")).toHaveCount(3);
  await page.goto("fr/apprendre/#cours");
  const mes = page.getByTestId("mes-notes");
  await mes.locator("summary").click();
  await expect(mes.getByTestId("note")).toHaveCount(3);
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const [fichier] = await Promise.all([page.waitForEvent("download"), mes.getByRole("button", { name: /Word/ }).click()]);
  expect(fichier.suggestedFilename()).toBe("notes-grand-livre.docx");
  const word = readFileSync((await fichier.path())!).toString("utf8");
  expect(word.startsWith("PK")).toBe(true);
  expect(word).toContain("À revoir avec &lt;Khalil&gt; &amp; l'équipe");
  await page.goto("ar/apprendre/cours/prime/");
  await expect(page.getByTestId("notes-chapitre")).toContainText("ملاحظاتي (3)");
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : attestation à la fin de l'examen, à partir de 35 bonnes réponses", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/cours/examen/");
  const bilan = page.getByTestId("examen-bilan");
  await expect(bilan).toContainText(/À partir de 35 bonnes réponses sur/);
  // une première réponse à tout révèle les bonnes ; on rejoue ensuite avec un nombre choisi de réponses justes
  const bonnes = await page.evaluate(async () => {
    const qs = [...document.querySelectorAll<HTMLElement>("[data-testid^='quiz-'] fieldset")];
    for (const q of qs) q.querySelector<HTMLInputElement>("input")!.click();
    await new Promise((f) => setTimeout(f, 300));
    return Object.fromEntries(qs.map((q) => [q.querySelector<HTMLInputElement>("input")!.name.replace("question-", ""), [...q.querySelectorAll("label")].findIndex((l) => l.dataset.etat === "bonne")]));
  });
  expect(Object.keys(bonnes)).toHaveLength(50);
  const rejouer = async (justes: number) => {
    await page.evaluate(([b, n]) => localStorage.setItem("oat-cours-examen", JSON.stringify(Object.fromEntries(Object.entries(b).map(([q, k], i) => [q, i < n ? k : (k + 1) % 3])))), [bonnes, justes] as const);
    await page.reload();
    await expect(bilan).toContainText(new RegExp(`${justes} sur 50`));
  };
  await rejouer(34);
  await expect(page.getByTestId("attestation")).toHaveCount(0);
  await rejouer(41);
  const form = page.getByTestId("attestation");
  await expect(form.getByRole("button")).toBeDisabled();
  await form.getByLabel(/Votre nom/).fill("محمد عزيز Ben Salah");
  await axe(page);
  const [fichier] = await Promise.all([page.waitForEvent("download"), form.getByRole("button", { name: "Télécharger en PDF" }).click()]);
  expect(fichier.suggestedFilename()).toBe("attestation-grand-livre-assurance.pdf");
  const pdf = readFileSync((await fichier.path())!);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(100_000);
  expect(errors).toEqual([]);
});

test("cours : lettres à remplir et fiches à cocher", async ({ page, context }) => {
  const errors = collectErrors(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("fr/apprendre/");
  await page.getByTestId("cours-modeles-lien").click();
  await expect(page).toHaveURL(/\/cours\/modeles\/$/);
  await page.locator("#resilier summary").click();
  const lettre = page.locator("#resilier"), apercu = page.getByTestId("apercu-resilier");
  await expect(apercu).toContainText("[Numéro du contrat]");
  await lettre.getByLabel("Numéro du contrat").fill("A-77");
  await lettre.getByLabel("Destinataire : nom et adresse").fill("Compagnie A");
  await expect(apercu).toContainText("contrat n° A-77");
  await expect(apercu).not.toContainText("[Numéro du contrat]");
  await lettre.getByRole("button", { name: "Copier la lettre" }).click();
  await expect(lettre.getByRole("button", { name: "Lettre copiée" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("contrat n° A-77");
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // l'impression ne montre que la lettre
  await page.evaluate(() => { window.print = () => undefined; });
  await lettre.getByRole("button", { name: "Imprimer" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".feuille-modele")).toContainText("A-77");
  await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.evaluate(() => { window.dispatchEvent(new Event("afterprint")); });
  await expect(page.locator(".feuille-modele")).toHaveCount(0);
  // un champ partagé suit d'une lettre à l'autre, sauf le destinataire
  const champ = page.getByRole("textbox", { name: "Chercher un modèle" });
  await champ.fill("voisin");
  await page.locator("#prevenir-voisin summary").click();
  await expect(page.locator("#prevenir-voisin").getByLabel("Numéro du contrat")).toHaveValue("A-77");
  await expect(page.locator("#prevenir-voisin").getByLabel("Destinataire : nom et adresse")).toHaveValue("");
  await champ.fill("zzzzqq");
  await expect(page.getByTestId("modeles-total")).toContainText("Aucun modèle");
  // les coches restent après un rechargement ; l'adresse ouvre la fiche
  await page.goto("fr/apprendre/cours/modeles/#caisse");
  await page.locator("#caisse").getByRole("checkbox").first().check();
  await expect(page.locator("#caisse summary")).toContainText("1 sur 8");
  await page.reload();
  await expect(page.locator("#caisse").getByRole("checkbox").first()).toBeChecked();
  await axe(page);
  await page.locator("#caisse").getByRole("button", { name: "Tout décocher" }).click();
  await expect(page.locator("#caisse summary")).toContainText("0 sur 8");
  // la recherche du livre propose aussi les modèles
  await page.goto("fr/apprendre/");
  await page.getByTestId("cours-recherche").getByRole("textbox").fill("résilier mon contrat");
  await page.getByTestId("cours-modeles-trouves").getByRole("link", { name: "Résilier mon contrat à l’échéance" }).click();
  await expect(page.getByTestId("apercu-resilier")).toBeVisible();
  await page.goto("ar/apprendre/cours/modeles/#caisse");
  await expect(page.locator("#caisse").getByRole("checkbox")).toHaveCount(8);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/apprendre\/cours\/modeles\/$/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : examen corrigé question par question, score gardé, sections à relire", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/cours/examen/");
  const serie = page.getByTestId("quiz-bases").locator("> li"), bilan = page.getByTestId("examen-bilan");
  await expect(bilan).toContainText("Aucune réponse");
  await serie.nth(0).getByRole("radio", { name: /À partager entre beaucoup/ }).check();
  await expect(serie.nth(0)).toHaveAttribute("data-verdict", "juste");
  await serie.nth(3).getByRole("radio", { name: /La compagnie/ }).check();
  await expect(serie.nth(3)).toContainText("La bonne réponse est C.");
  await page.reload();
  await expect(bilan).toContainText("1 sur 50");
  await expect(bilan).toContainText("Une section à relire");
  await axe(page);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await bilan.locator('a[href^="../"]').click();
  await expect(page).toHaveURL(/\/cours\/acteurs\/#intermediaires$/);
  await page.goBack();
  await bilan.getByRole("button", { name: "Effacer mes réponses" }).click();
  await expect(bilan).toContainText("Aucune réponse");
  expect(errors).toEqual([]);
});

test("cours : exercice corrigé et gardé, simulateur qui réagit", async ({ page }) => {
  await page.goto("fr/apprendre/cours/utilite/");
  const ex = page.getByTestId("exercice-1");
  await ex.locator("input").first().fill("1");
  await ex.locator('button[type="submit"]').click();
  await expect(ex).toContainText("À revoir");
  await page.reload();
  await expect(ex.locator("input").first()).toHaveValue("1");
  const atelier = page.locator('[id^="atelier-"]').first();
  const curseur = atelier.locator('input[type="range"]').first();
  const avant = await atelier.innerText();
  await curseur.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  expect(await atelier.innerText()).not.toBe(avant);
});

// le livre grandit : chaque partie contrôle un chapitre sur six, ensemble elles les contrôlent tous
const PARTIES = 6;
for (let partie = 0; partie < PARTIES; partie++) test(`cours : aucun chapitre ne déborde sur un petit téléphone, clair et sombre accessibles (${partie + 1}/${PARTIES})`, async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("fr/apprendre/");
  const liens = await page.locator("#plan a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  expect(liens.length).toBeGreaterThan(PARTIES);
  for (const [i, url] of liens.entries()) {
    if (i % PARTIES !== partie) continue;
    await page.emulateMedia({ colorScheme: i % 2 ? "dark" : "light" });
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), url).toBeLessThanOrEqual(0);
    await axe(page);
  }
});

test("apparence : le thème clair résiste au mode sombre forcé du navigateur (Android)", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  // Chrome ne force l'assombrissement que si le téléphone est réglé sur sombre
  await page.emulateMedia({ colorScheme: "dark" });
  await cdp.send("Emulation.setAutoDarkModeOverride", { enabled: true });
  await page.addInitScript(() => localStorage.setItem("theme", "light"));
  await page.goto("fr/agents/");
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "light dark");
  // le navigateur ne modifie pas les styles calculés : on lit la couleur réellement peinte dans l'en-tête
  const png = (await page.screenshot({ clip: { x: 2, y: 2, width: 4, height: 4 } })).toString("base64");
  const clair = await page.evaluate(async (b64) => {
    const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode();
    const c = document.createElement("canvas"); c.width = c.height = 4;
    const x = c.getContext("2d")!; x.drawImage(i, 0, 0);
    return x.getImageData(1, 1, 1, 1).data[0]!;
  }, png);
  expect(clair).toBeGreaterThan(230);
});

test("cours : lexique, index des textes de loi et recherche affinée", async ({ page, request }) => {
  const errors = collectErrors(page);
  await page.goto("fr/apprendre/");
  // une partie du livre en PDF
  await page.getByTestId("cours-tomes").locator("summary").click();
  const tomes = page.getByTestId("cours-tomes").getByRole("listitem").getByRole("link");
  await expect(tomes).toHaveCount(11);
  const pdf = await request.get((await tomes.first().getAttribute("href"))!);
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(tomes.first()).toContainText(/Pages 7 à \d+, [1-9]/);
  // « article 11 » dans la recherche du livre
  const boite = page.getByTestId("cours-recherche"), champ = boite.getByRole("textbox");
  await champ.fill("article 11");
  const textes = page.getByTestId("cours-textes-trouves");
  await expect(textes.getByRole("heading", { name: "Code des assurances" })).toBeVisible();
  await expect(textes.getByRole("link", { name: /^5\.9 / })).toBeVisible();
  await expect(textes.getByRole("link", { name: "Article 11" }).first()).toHaveAttribute("href", /reglementation\/code-assurances\/#art-11$/);
  await axe(page);
  await champ.fill("franchise");
  await expect(page.getByTestId("cours-termes-trouves")).toContainText("deductible");
  // affiner : une partie, un type de contenu, les mots exacts
  await boite.getByText("Affiner la recherche").click();
  await boite.getByLabel("Partie du livre").selectOption({ label: "2. Les branches" });
  await expect(page.getByTestId("cours-resultats").locator("li").first()).toContainText(/Chapitre (8|9|1[0-5]),/);
  await boite.getByLabel("Que cherchez-vous ?").selectOption("questions");
  await expect(page.getByTestId("cours-resultats")).toHaveCount(0);
  await expect(page.getByTestId("cours-termes-trouves")).toHaveCount(0);
  await boite.getByLabel("Partie du livre").selectOption("");
  await expect(page.getByTestId("cours-directes").locator("li").first()).toBeVisible();
  await boite.getByLabel("Les mots exacts, dans cet ordre").check();
  await champ.fill("prime pure");
  await expect(page.getByTestId("cours-resultats").locator("li").first()).toContainText(/prime pure/i);
  await champ.fill("pure prime");
  await expect(page.getByTestId("cours-total")).toContainText("Élargissez");
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // la page du lexique
  await page.getByTestId("cours-lexique-lien").click();
  await expect(page).toHaveURL(/\/cours\/lexique\/$/);
  const lex = page.getByTestId("cours-lexique").getByRole("textbox");
  await lex.fill("القسط الصافي");
  await expect(page.locator("#prime-pure")).toContainText("pure premium");
  await lex.fill("zzzzqq");
  await expect(page.getByTestId("lexique-total")).toContainText("Aucun mot");
  await lex.fill("art. 11 code des assurances");
  await page.getByRole("link", { name: /^44\.6 / }).click();
  await expect(page).toHaveURL(/\/cours\/distribution\/#recouvrement$/);
  await page.goto("fr/apprendre/cours/lexique/#texte-ccm");
  await expect(page.locator("#texte-ccm").getByRole("link", { name: "Article 330" })).toBeVisible();
  await axe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.goto("ar/apprendre/cours/lexique/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("المصطلحات والنصوص القانونية");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/apprendre\/cours\/lexique\/$/);
  await axe(page);
  expect(errors).toEqual([]);
});

test("cours : un an chez Jasmin, affiche, parcours par métier et dossiers à résoudre", async ({ page, request }) => {
  const errors = collectErrors(page), large = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.goto("fr/apprendre/cours/prime/");
  const episode = page.getByTestId("episode");
  await expect(episode).toContainText("épisode 5 sur 79");
  await expect(episode.getByText("142,40")).toBeHidden();
  await episode.getByText("Voir ce que Jasmin a fait").click();
  await expect(episode.getByText("142,40")).toBeVisible();
  await expect(episode.getByRole("link", { name: /^section 5\./ })).toHaveAttribute("href", "#ttc");
  for (const quoi of ["affiche", "fiche"]) {
    const pdf = await request.get((await page.getByTestId(quoi).getAttribute("href"))!);
    expect(pdf.ok()).toBe(true);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
  await page.goto("fr/apprendre/");
  await page.getByTestId("cours-parcours-lien").click();
  await expect(page).toHaveURL(/\/cours\/parcours\/$/);
  // un parcours : on coche un chapitre, l'avancée reste
  const agent = page.locator("#parcours-agent");
  await agent.locator("summary").click();
  await agent.getByRole("checkbox", { name: "Chapitre 5 lu" }).check();
  await expect(agent.locator("summary")).toContainText("1 / 9");
  await axe(page);
  await page.reload();
  await expect(agent.locator("summary")).toContainText("1 / 9");
  // un dossier, du début à la fin
  await agent.locator("summary").click();
  await agent.getByRole("link", { name: /La boutique qui ferme/ }).click();
  const d = page.locator("#dossier-boutique");
  await expect(d.getByTestId("etape-1")).toBeVisible();
  await expect(d.getByTestId("etape-2")).toHaveCount(0);
  const repondre = async (n: number, x: string) => { const e = d.getByTestId(`etape-${n}`); await e.getByRole("textbox").fill(x); await e.getByRole("button", { name: "Vérifier" }).click(); };
  await repondre(1, "400");
  await expect(d.getByTestId("etape-1")).toContainText("Pas encore");
  await repondre(1, "480");
  await expect(d.getByTestId("etape-1")).toContainText("Juste.");
  await repondre(2, "537,60");
  await repondre(3, "1");
  await d.getByTestId("etape-3").getByRole("button", { name: "Voir la réponse" }).click();
  await expect(d.getByTestId("etape-3")).toContainText("Voici la réponse.");
  await repondre(4, "1 880 DT");
  await d.getByRole("button", { name: /Je n.y touche pas/ }).click();
  await expect(d.getByTestId("dossier-fin")).toContainText("3 sur 5");
  await expect(d.locator("summary")).toContainText("Résolu");
  await axe(page);
  expect(await large()).toBeLessThanOrEqual(0);
  // adresse directe d'un dossier, puis renvoi vers la section du livre
  await page.goto("fr/apprendre/cours/parcours/#dossier-atelier");
  await page.locator("#dossier-atelier").getByRole("button", { name: "Non, six jours ont passé" }).click();
  await page.locator("#dossier-atelier").getByRole("link", { name: /^4\.\d / }).click();
  await expect(page).toHaveURL(/\/cours\/contrat\/#delais$/);
  await page.goto("ar/apprendre/cours/parcours/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("مسارات وملفات");
  await page.locator("#dossier-atelier summary").click();
  await axe(page);
  expect(await large()).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("mots expliqués : souligner, ouvrir, lire le chapitre, éteindre", async ({ page }) => {
  await page.goto("/fr/marche/");
  const liste = page.getByTestId("mots-page");
  await expect(liste).toBeVisible();
  // la position d'un mot souligné, prise dans le navigateur
  const ouvrir = async () => {
    const p = await page.evaluate(() => {
      const r = [...(CSS.highlights.get("oat-mots") as unknown as Set<Range>)].find((x) => x.getClientRects().length)!;
      r.startContainer.parentElement!.scrollIntoView({ block: "center", behavior: "instant" });
      const b = r.getClientRects()[0]!;
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    });
    await page.mouse.click(p.x, p.y);
  };
  await ouvrir();
  const carte = page.getByTestId("mot-carte");
  await expect(carte).toBeVisible();
  await expect(carte.getByRole("link")).toHaveAttribute("href", /\/fr\/apprendre\/cours\/\w+\/#/);
  await page.keyboard.press("Escape");
  await expect(carte).toBeHidden();
  await liste.locator("summary").click();
  await expect(liste.locator("dt").first()).toBeVisible();
  await liste.getByRole("checkbox").uncheck();
  expect(await page.evaluate(() => CSS.highlights.has("oat-mots"))).toBe(false);
});

test("records du secteur : onglet de la page Marché, trois groupes, sources, arabe", async ({ page }) => {
  await page.goto("/fr/marche/?onglet=records");
  const r = page.getByTestId("records");
  await expect(r.getByRole("heading", { level: 3 })).toHaveText(["Le marché", "Les compagnies", "Les branches"]);
  await expect(page.getByTestId("record-primes")).toContainText("MDT");
  await expect(page.getByTestId("record-primes").getByRole("link")).toHaveAttribute("href", /^https:.*#page=\d+$/);
  await axe(page);
  await page.goto("/ar/marche/?onglet=records");
  await expect(page.getByTestId("records").getByRole("heading", { level: 3 }).first()).toHaveText("السوق");
  await axe(page);
});

test("note de réunion : fichier Word d'une compagnie, d'une branche et choix libre", async ({ page }) => {
  const lire = async (clic: () => Promise<void>) => {
    const [d] = await Promise.all([page.waitForEvent("download"), clic()]);
    return { nom: d.suggestedFilename(), xml: readFileSync((await d.path())!).toString("utf-8") };
  };
  await page.goto("/fr/compagnies/5/");
  const a = await lire(() => page.getByTestId("note-reunion").click());
  expect(a.nom).toMatch(/^note-reunion-.+\.docx$/);
  await page.goto("/ar/auto/");
  expect((await lire(() => page.getByTestId("note-reunion").click())).nom).toBe("note-reunion-auto.docx");
  await page.goto("/fr/rapport-mensuel/");
  await page.getByTestId("note-choix").getByRole("combobox").selectOption("sante");
  expect((await lire(() => page.getByTestId("note-reunion").click())).nom).toBe("note-reunion-sante.docx");
  await axe(page);
});

test("Benchmark : le rapport d'analyse se télécharge en Word, PowerPoint et Excel, pour une compagnie ou pour toutes, et s'imprime en PDF", async ({ page }) => {
  await page.goto("/fr/benchmark/?e=c5");
  const boite = page.getByTestId("bm-export");
  for (const [sorte, motif] of [["docx", /^rapport-benchmark-star-\d{4}-fr\.docx$/], ["pptx", /star.*\.pptx$/], ["xlsx", /star.*\.xlsx$/]] as const) {
    const [d] = await Promise.all([page.waitForEvent("download"), boite.getByTestId(`bm-export-${sorte}`).click()]);
    expect(d.suggestedFilename()).toMatch(motif);
    await expect(page.getByTestId("bm-export-note")).toContainText(d.suggestedFilename());
    // couverture dessinée et logo de la compagnie dans les trois fichiers
    const { default: JSZip } = await import("jszip"), { readFile } = await import("node:fs/promises");
    const z = await JSZip.loadAsync(await readFile(await d.path()));
    expect(Object.keys(z.files).filter((f) => /\/media\/.+\.png$/.test(f)).length, sorte).toBeGreaterThan(1);
  }
  await boite.getByRole("radio", { name: "Toutes les compagnies" }).click();
  const [d] = await Promise.all([page.waitForEvent("download"), boite.getByTestId("bm-export-docx").click()]);
  expect(d.suggestedFilename()).toMatch(/^rapport-benchmark-marche-\d{4}-fr\.docx$/);
});

for (const l of ["fr", "ar", "en"]) test(`Benchmark : la page du rapport à imprimer est complète (${l})`, async ({ page }) => {
  await page.goto(`/${l}/benchmark/rapport/?e=c4&y=2024`);
  const r = page.getByTestId("rapport");
  await expect(r.locator("h1")).toHaveText("BH ASSURANCE");
  await expect(r.locator(".rap-sous").first()).toContainText("2024");
  expect(await r.locator("nav a").count()).toBe(await r.locator("h2").count());
  expect(await r.locator("svg").count()).toBeGreaterThan(5);
  // charte de la compagnie : son logo chargé, ses quatre chiffres, et la mention d'indépendance
  expect(await r.locator(".rap-logo").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100);
  await expect(r.locator(".rap-chiffres dd")).toHaveCount(4);
  await expect(r.locator(".rap-statut")).toContainText("BH ASSURANCE");
  const resultat = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).include("[data-testid=rapport]").analyze();
  expect(resultat.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
});

for (const l of ["fr", "ar", "en"]) {
  test(`Taux : une source officielle fermée est signalée, sinon aucun message (${l})`, async ({ page }) => {
    const sources: { id: string; statut: string }[] = load("sources.json");
    const down = sources.some((s) => /^(bct_|ins_ipc)/.test(s.id) && ["en_panne", "bloquee"].includes(s.statut));
    await page.goto(`/${l}/taux/`);
    const note = page.getByTestId("rates-outage");
    await expect(note).toHaveCount(down ? 1 : 0);
    if (down) await expect(note).toContainText(/%|TND/);
  });
}
