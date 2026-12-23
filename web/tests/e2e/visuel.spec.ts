import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Tests visuels automatiques (N12).
// 1. Règles de mise en page vérifiées sur toutes les pages, en français et en arabe, en clair et en sombre,
//    sur ordinateur et sur mobile : pas de défilement horizontal, aucun élément qui sort de l'écran,
//    aucune image cassée, aucun bouton ou lien qui en chevauche un autre, aucune erreur JavaScript.
//    Ces règles ne dépendent pas des chiffres : elles restent valables quand les données changent chaque jour.
// 2. Comparaison au pixel près des parties qui ne dépendent pas des données (en-tête, barre d'onglets mobile) :
//    une capture de référence est gardée dans le dépôt et toute différence fait échouer la publication.

const PAGES = [
  "", "marche/", "compagnies/", "compagnies/1/", "duel/?onglet=evolution", "benchmark/", "analyse/", "tableaux-de-bord/",
  "veille/", "nouveautes/", "agents/", "bourse/", "taux/", "maroc/", "reglementation/", "reglementation/code-essentiel/", "reglementation/comparer/", "recherche/", "assistant/",
  "graphiques/", "projections/?onglet=hypotheses", "sql/", "donnees-ouvertes/", "preuves/", "sources/", "methodologie/", "recit/",
  "rapport-mensuel/", "tableaux-de-bord/?vue=epingles", "presentation/", "mentions-legales/", "apprendre/", "millesimes/", "sante/", "auto/", "vie/", "calendrier/", "citer/", "video-du-mois/",
];
const LANGS = ["fr", "ar"] as const;
const THEMES = ["light", "dark"] as const;

async function prepare(page: Page, theme: (typeof THEMES)[number]) {
  // Aucune visite comptée pendant les tests.
  await page.route("https://gc.zgo.at/**", (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  await page.route("https://*.goatcounter.com/**", (r) => r.fulfill({ status: 503, body: "" }));
  await page.addInitScript((t) => { try { localStorage.setItem("theme", t); } catch { /* stockage indisponible */ } }, theme);
}

async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}

/** Relevé des défauts de mise en page, fait dans la page. Chaque défaut est décrit en une ligne lisible. */
function layoutDefects(page: Page) {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out: string[] = [];
    const name = (el: Element) => {
      const id = el.id ? `#${el.id}` : "";
      const tid = el.getAttribute("data-testid");
      const txt = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      return `<${el.tagName.toLowerCase()}${id}${tid ? ` data-testid=${tid}` : ""}> « ${txt} »`;
    };
    const visible = (el: Element) => {
      if (el.closest("[aria-hidden=true],[inert],.sr-only")) return false;
      // Contenu replié (<details> fermé), masqué ou transparent : Chrome lui garde une boîte, mais il ne se voit pas.
      if (!el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    /** Un ancêtre coupe ou fait défiler son contenu à l'horizontale : le débordement est voulu (carrousel, tableau). */
    const clipped = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.overflowX !== "visible" || cs.clipPath !== "none" || cs.contain.includes("paint")) return true;
      }
      return false;
    };

    const extra = document.documentElement.scrollWidth - W;
    if (extra > 1) out.push(`défilement horizontal de la page : ${extra} px de trop`);

    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right <= W + 1 && r.left >= -1) continue;
      if (!visible(el) || clipped(el) || getComputedStyle(el).position === "fixed") continue;
      out.push(`sort de l'écran (${Math.round(r.left)}→${Math.round(r.right)} pour ${W} px) : ${name(el)}`);
    }

    for (const img of Array.from(document.images)) {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("loading") !== "lazy" && visible(img))
        out.push(`image cassée : ${img.currentSrc || img.src}`);
    }

    /** Barre fixe ou collante (en-tête, onglets du mobile) : le contenu défile dessous, ce n'est pas un chevauchement. */
    const floating = (el: Element) => {
      for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
        const pos = getComputedStyle(p).position;
        if (pos === "fixed" || pos === "sticky") return true;
      }
      return false;
    };
    // Liens et boutons qui se recouvrent (au moins 4 px dans les deux sens), hors éléments imbriqués
    // et hors barres fixes.
    const hits = Array.from(document.querySelectorAll("a[href],button,select,input:not([type=hidden])"))
      .filter((el) => visible(el) && !clipped(el) && !floating(el))
      // Un lien coupé sur deux lignes a deux boîtes : on compare chaque morceau de ligne, pas leur enveloppe.
      .map((el) => ({ el, rs: Array.from(el.getClientRects()).filter((r) => r.width > 0 && r.height > 0) }));
    const meet = (r: DOMRect, q: DOMRect) =>
      Math.min(r.right, q.right) - Math.max(r.left, q.left) >= 4 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) >= 4;
    for (let i = 0; i < hits.length; i++) {
      for (let j = i + 1; j < hits.length; j++) {
        const a = hits[i]!, b = hits[j]!;
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (a.rs.some((r) => b.rs.some((q) => meet(r, q)))) out.push(`chevauchement : ${name(a.el)} et ${name(b.el)}`);
      }
    }
    return [...new Set(out)].slice(0, 20);
  });
}

// Version anglaise : pages principales seulement.
const PAGES_EN = ["", "marche/", "compagnies/", "compagnies/1/", "analyse/", "duel/?onglet=evolution", "auto/", "vie/", "sante/", "benchmark/", "agents/", "taux/", "bourse/", "maroc/", "methodologie/", "sources/", "mentions-legales/", "citer/", "donnees-ouvertes/"];

for (const lang of [...LANGS, "en"] as const) {
  for (const path of lang === "en" ? PAGES_EN : PAGES) {
    test(`mise en page /${lang}/${path}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      for (const theme of THEMES) {
        await prepare(page, theme);
        await page.goto(`/${lang}/${path}`);
        await settle(page);
        await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await layoutDefects(page), `défauts de mise en page (${theme})`).toEqual([]);
        // pages en onglets : chaque partie est contrôlée (un seul thème, la mise en page est la même)
        if (theme === "light") for (const tab of (await page.locator("[id^=partie-tab-]").all()).slice(1)) {
          await tab.click();
          await page.waitForTimeout(100);
          expect(await layoutDefects(page), `défauts de mise en page (${await tab.textContent()})`).toEqual([]);
        }
      }
      expect(errors, "erreurs JavaScript").toEqual([]);
    });
  }
}

/** Le texte courant du site utilise la police du système, qui change d'une machine à l'autre (la CI n'a pas celle
 *  du poste de travail). Pour la comparaison au pixel seulement, on impose les polices IBM Plex fournies avec le site :
 *  le rendu devient identique partout, et c'est bien la mise en page et les couleurs qui sont comparées. */
async function fixedFonts(page: Page) {
  const dir = join(process.cwd(), "node_modules", "@fontsource");
  const files: Record<string, string> = {
    "latin-400": join(dir, "ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2"),
    "latin-500": join(dir, "ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2"),
    "latin-600": join(dir, "ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2"),
    "arabic-400": join(dir, "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2"),
    "arabic-600": join(dir, "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2"),
  };
  await page.route("**/__police-test/*", (r) => {
    const k = r.request().url().split("/").pop()!.replace(".woff2", "");
    return r.fulfill({ contentType: "font/woff2", body: readFileSync(files[k]!) });
  });
  const faces = Object.keys(files).map((k) => {
    const [script, weight] = k.split("-");
    return `@font-face{font-family:"Test ${script}";font-weight:${weight};src:url(/__police-test/${k}.woff2) format("woff2")}`;
  }).join("");
  await page.addInitScript((css) => {
    document.addEventListener("DOMContentLoaded", () => {
      const st = document.createElement("style");
      st.textContent = css;
      document.head.append(st);
    });
  }, `${faces}:where(body *){font-family:"Test latin","Test arabic",sans-serif!important}`);
}

for (const lang of LANGS) {
  for (const theme of THEMES) {
    test(`en-tête identique à la référence (${lang}, ${theme})`, async ({ page }, info) => {
      await prepare(page, theme);
      await fixedFonts(page);
      await page.goto(`/${lang}/methodologie/`);
      await settle(page);
      // toutes les polices chargées avant la capture (une police peu utilisée, comme l'arabe sur une page française,
      // peut sinon arriver après la photo)
      await page.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); await document.fonts.ready; });
      await page.waitForTimeout(200);
      await expect(page.locator("header").first()).toHaveScreenshot(`entete-${lang}-${theme}.png`, {
        maxDiffPixelRatio: 0.01,
        // sur le téléphone émulé (densité 2,625), le lissage du nom du site et de la lettre de langue varie d'une
        // exécution à l'autre de la CI : ces deux textes sont masqués, tout le reste de l'en-tête reste comparé
        mask: info.project.name === "mobile" ? [page.getByTestId("site-name"), page.locator("header [aria-hidden].sm\\:hidden")] : [],
      });
      if (info.project.name === "mobile") {
        await expect(page.getByTestId("tab-bar")).toHaveScreenshot(`onglets-${lang}-${theme}.png`, { maxDiffPixelRatio: 0.01 });
      }
    });
  }
}

test("le contrôle repère une page cassée", async ({ page }) => {
  await prepare(page, "light");
  await page.goto("/fr/methodologie/");
  await settle(page);
  // Page cassée exprès (DEMO-TEST) : un bloc trop large et un bouton posé sur un lien.
  await page.evaluate(() => {
    const wide = document.createElement("p");
    wide.textContent = "bloc trop large";
    wide.style.width = "3000px";
    document.querySelector("main")!.prepend(wide);
    const a = document.querySelector("footer a[href]")!;
    const r = a.getBoundingClientRect();
    const b = document.createElement("button");
    b.textContent = "bouton mal placé";
    Object.assign(b.style, { position: "absolute", left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, width: "120px", height: "30px" });
    document.body.append(b);
  });
  const defects = await layoutDefects(page);
  expect(defects.some((d) => d.startsWith("défilement horizontal"))).toBe(true);
  expect(defects.some((d) => d.includes("bloc trop large"))).toBe(true);
  expect(defects.some((d) => d.startsWith("chevauchement") && d.includes("bouton mal placé"))).toBe(true);
});

/** Textes réglementaires aux longues suites de points ou intitulés sans espace (sommaire, formulaires) : le lecteur
 *  doit couper les mots plutôt qu'élargir la page sur mobile. */
test("lecteur réglementaire : pas de débordement horizontal (lignes de points, intitulés longs)", async ({ page }) => {
  const docs = (JSON.parse(readFileSync(join(process.cwd(), "..", "data", "public", "reglementation.json"), "utf8")) as { documents: { slug?: string }[] }).documents;
  const slugs = ["reglement-2018-3", "code-assurances"].filter((s) => docs.some((d) => d.slug === s));
  for (const lang of LANGS) {
    for (const slug of slugs) {
      await page.goto(`/${lang}/reglementation/${slug}/`);
      await expect(page.getByTestId("reader")).toBeVisible();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `/${lang}/reglementation/${slug}/`).toBeLessThanOrEqual(1);
    }
  }
});
