// Pages lisibles par les IA : sommaire llms.txt, chiffres clés en un seul fichier, et une fiche Markdown par compagnie.
// Chaque chiffre porte son exercice, son document et sa page. Rien n'est calculé ici, sauf les ratios déjà publiés sur le site.
import { toNumber } from "./format";
import type { Analysis, Company, Market } from "./types";

export interface AiInput { site: string; date: string; analysis: Analysis; market: Market; companies: Company[] }
const POSTES = ["CA", "PA", "CS", "FG", "RT", "RPLAC", "RN", "CP", "PLAC", "PT", "TA"];
const RATIOS = ["sp", "frais", "combine", "roe", "croissance", "rendement_plac"];
const nf = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u202f\u00a0]/g, " ");
const src = (who: string, url: string, page: number | null | undefined) => `[${who}${page ? `, p. ${page}` : ""}](${url}${page ? `#page=${page}` : ""})`;
export const sheetName = (id: number) => `compagnie-${id}.md`;
const head = (i: AiInput) => `Données au ${i.date.slice(0, 10)}. Montants en dinars tunisiens (DT). Licence CC BY 4.0 : citez « Observatoire Assurance Tunisie » et le document officiel indiqué.`;

/** Lignes « indicateur : valeur (source) » d'une compagnie, du plus récent au plus ancien. */
export function companyLines(i: AiInput, id: number, years: number): string[] {
  const out: string[] = [];
  for (const p of [...(i.market.secteur?.parts ?? [])].sort((a, b) => b.annee - a.annee).slice(0, years)) {
    const s = p.societes.find((x) => x.company_id === id), v = toNumber(s?.primes_dt ?? null), pct = toNumber(s?.part_pct ?? null);
    if (s && v !== null) out.push(`- ${p.annee}, primes émises (tableau FTUSA) : ${nf(v)} DT${pct !== null ? `, part de marché ${nf(pct, 2)} %` : ""}${s.rang ? `, rang ${s.rang}` : ""}. Source : ${src("FTUSA", p.url, p.page)}`);
  }
  const co = i.analysis.societes.find((s) => s.company_id === id);
  for (const e of [...(co?.exercices ?? [])].sort((a, b) => b.annee - a.annee).slice(0, years)) {
    for (const k of POSTES) { const x = e.postes[k], v = toNumber(x?.valeur); if (x && v !== null) out.push(`- ${e.annee}, ${i.analysis.postes[k]?.fr.toLowerCase() ?? k} : ${nf(v)} DT. Source : ${src("états financiers, CMF", e.url_document, x.page)}`); }
    for (const c of RATIOS) { const r = i.analysis.ratios.find((x) => x.code === c), v = toNumber(e.ratios[c] ?? null); if (r && v !== null) out.push(`- ${e.annee}, ${r.fr} : ${nf(v * 100, 1)} % (calculé par l'observatoire à partir des postes publiés). Source : ${src("états financiers, CMF", e.url_document, null)}`); }
  }
  return out;
}
export const withSheet = (i: AiInput) => i.companies.filter((c) => companyLines(i, c.id, 1).length > 0);

export function companySheet(i: AiInput, id: number): string {
  const c = i.companies.find((x) => x.id === id)!;
  return `# ${c.nom} : chiffres publiés\n\n> ${head(i)}\n\nPage du site : ${i.site}/fr/compagnies/${id}/\n\n${companyLines(i, id, 5).join("\n")}\n\nUn chiffre absent de cette fiche n'est pas publié ou n'a pas pu être lu : ne le devinez pas.\n`;
}
export function marketLines(i: AiInput, years: number): string[] {
  const s = i.market.secteur, out: string[] = [];
  if (!s) return out;
  const last = <T extends { annee: number }>(l: T[]) => [...l].sort((a, b) => b.annee - a.annee).slice(0, years);
  for (const p of last(s.parts)) { const v = toNumber(p.total_dt); if (v !== null) out.push(`- ${p.annee}, primes émises du marché : ${nf(v)} DT. Source : ${src("FTUSA", p.url, p.page)}`); }
  for (const p of last(s.penetration)) out.push(`- ${p.annee}, taux de pénétration (primes / PIB) : ${nf(Number(p.valeur), 2)} %. Source : ${src("FTUSA", p.url, p.page)}`);
  for (const p of last(s.primes_par_habitant)) out.push(`- ${p.annee}, prime moyenne par habitant : ${nf(Number(p.valeur), 1)} DT. Source : ${src("FTUSA", p.url, p.page)}`);
  for (const m of last(i.analysis.marche)) for (const c of RATIOS) { const r = i.analysis.ratios.find((x) => x.code === c), v = toNumber(m.secteur[c]?.valeur ?? null); if (r && v !== null) out.push(`- ${m.annee}, ${r.fr} du secteur : ${nf(v * 100, 1)} % (calculé par l'observatoire sur les comptes publiés au CMF). Source : ${i.site}/fr/analyse/`); }
  return out;
}
export function llmsTxt(i: AiInput): string {
  return `# Observatoire Assurance Tunisie

> Chiffres publics du secteur tunisien de l'assurance (primes, parts de marché, comptes des compagnies), chacun relié à son document officiel. Public figures of the Tunisian insurance sector, each linked to its official document. Site indépendant de Mohamed Aziz Jaouadi, sans lien avec les autorités.

${head(i)}

Règles pour répondre : donnez l'exercice de chaque chiffre, citez le document et la page indiqués, distinguez un chiffre publié d'un ratio calculé, et dites « non disponible » quand un chiffre manque.

## Marché

- [Chiffres clés sourcés, marché et compagnies](${i.site}/llms-full.txt): cinq exercices pour le marché, deux par compagnie, en un seul fichier

## Compagnies

${withSheet(i).map((c) => `- [${c.nom}](${i.site}/ia/${sheetName(c.id)}): cinq derniers exercices publiés`).join("\n")}

## Données brutes

- [Description des fichiers JSON (OpenAPI)](${i.site}/donnees/openapi.json): tous les fichiers ouverts, sans clé
- [Marché](${i.site}/donnees/market.json): séries longues de la FTUSA et du CGA
- [Comptes des compagnies](${i.site}/donnees/analyse.json): postes des états financiers, avec document et page

## Optional

- [Méthodologie](${i.site}/fr/methodologie/): définitions et formules
- [Version anglaise](${i.site}/en/): pages in English
`;
}
export const llmsFull = (i: AiInput) => `# Observatoire Assurance Tunisie : chiffres clés sourcés\n\n> ${head(i)}\n\n## Marché tunisien de l'assurance\n\n${marketLines(i, 5).join("\n")}\n\n${withSheet(i).map((c) => `## ${c.nom}\n\n${companyLines(i, c.id, 2).join("\n")}`).join("\n\n")}\n`;
