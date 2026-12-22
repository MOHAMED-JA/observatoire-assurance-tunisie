// Images d'aperçu (Open Graph, 1200 × 630) de chaque rubrique, en français, en arabe et, pour les pages traduites, en anglais : public/og/<rubrique>-<langue>.jpg.
// Elles ne contiennent que le nom et la description de la rubrique (aucun chiffre, qui vieillirait) ; à relancer
// quand une rubrique est ajoutée ou renommée :  node scripts/og-images.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createJiti } from "jiti";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url, { alias: { "@": root } });
const { getDict } = await jiti.import(join(root, "lib/i18n.ts"));
const { NAV, NAV_ABOUT, PATHS, hasEnglish } = await jiti.import(join(root, "lib/nav.ts"));
const { NAV_ICONS } = await jiti.import(join(root, "lib/nav-icons.ts"));

const font = (p) => `data:font/woff2;base64,${readFileSync(join(root, "node_modules", p)).toString("base64")}`;
const FONTS = `
@font-face{font-family:Unbounded;src:url(${font("@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2")}) format("woff2");font-weight:200 900}
@font-face{font-family:Plex;src:url(${font("@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2")}) format("woff2");font-weight:400}
@font-face{font-family:Plex;src:url(${font("@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2")}) format("woff2");font-weight:600}
@font-face{font-family:PlexAr;src:url(${font("@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2")}) format("woff2");font-weight:400}
@font-face{font-family:PlexAr;src:url(${font("@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2")}) format("woff2");font-weight:600}`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function html(locale, key) {
  const d = getDict(locale);
  const ar = locale === "ar";
  const icon = renderToStaticMarkup(createElement(NAV_ICONS[key], { size: 220, strokeWidth: 1.4, color: "#8fb0ff" }));
  const display = ar ? "PlexAr" : "Unbounded";
  return `<!doctype html><html lang="${locale}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;font-family:Plex,PlexAr,sans-serif;color:#e6ecff;
 background:radial-gradient(900px 600px at ${ar ? "0%" : "100%"} 0%,#1b3f9a 0%,rgba(27,63,154,0) 60%),#0b1a3f;position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:60px 60px}
.wrap{position:absolute;inset:64px 72px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:20px}
.logo{width:76px;height:76px;border-radius:18px;background:#fff;color:#0b1a3f;font:700 34px Unbounded;display:flex;align-items:center;justify-content:center;position:relative}
.logo i{position:absolute;bottom:-8px;${ar ? "left" : "right"}:-10px;width:30px;height:18px;background:#e70013;border-radius:2px}
.logo i:after{content:"";position:absolute;left:10px;top:4px;width:10px;height:10px;border-radius:50%;background:#fff}
.site{font:${ar ? "600 34px PlexAr" : "600 30px/1.15 Unbounded"};color:#fff;max-width:520px}
h1{margin-top:auto;font:${ar ? "600 76px/1.25" : "650 64px/1.1"} ${display};color:#fff;max-width:760px;letter-spacing:${ar ? 0 : "-.01em"}}
p{margin-top:22px;font-size:${ar ? 34 : 30}px;line-height:1.35;color:#b9c6ea;max-width:760px}
.chips{margin-top:40px;display:flex;gap:12px;direction:ltr;${ar ? "justify-content:flex-end" : ""}}
.chips span{border:2px solid rgba(185,198,234,.45);border-radius:999px;padding:6px 18px;font:600 20px Plex;color:#dfe6fb}
.icon{position:absolute;top:150px;${ar ? "left" : "right"}:56px;width:300px;height:300px;border-radius:64px;background:rgba(143,176,255,.10);border:2px solid rgba(143,176,255,.25);display:flex;align-items:center;justify-content:center}
</style></head><body><div class="grid"></div><div class="icon">${icon}</div>
<div class="wrap"><div class="brand"><div class="logo">OA<i></i></div><div class="site">${esc(d.site)}</div></div>
<h1>${esc(d.nav[key])}</h1><p>${esc(d.navDesc[key])}</p>
<div class="chips">${["CGA", "FTUSA", "CMF", "BCT", "INS"].map((s) => `<span>${s}</span>`).join("")}</div></div></body></html>`;
}

const keys = [...NAV.filter((k) => k !== "home"), ...NAV_ABOUT];
const out = join(root, "public", "og");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
let n = 0;
for (const locale of ["fr", "ar", "en"]) {
  for (const key of keys.filter((k) => locale !== "en" || hasEnglish(PATHS[k]))) {
    n++;
    await page.setContent(html(locale, key));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(out, `${key}-${locale}.jpg`), type: "jpeg", quality: 88 });
  }
}
await browser.close();
console.log(`${n} images dans public/og/`);
