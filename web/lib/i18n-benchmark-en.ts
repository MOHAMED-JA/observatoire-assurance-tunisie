// Textes anglais de la rubrique « Benchmark ». Traduction de l'observatoire, à titre d'information.
import type { Indicateur } from "./benchmark";
import type { BenchDict } from "./i18n-benchmark";

export const benchEn: BenchDict = {
  title: "Benchmark",
  intro: "Choose a company or a group: each indicator is compared with the market, the same category, the top 5 or the competitors of your choice. Accounts published by the CMF (financial statements and appendix 13) and FTUSA premiums, since 2022.",
  entity: "Company or group",
  companies: "Companies",
  groups: "Groups (without elimination)",
  year: "Financial year",
  versus: "Compare with",
  modes: { marche: "Market", categorie: "Same category", top5: "Top 5", pairs: "Chosen competitors" },
  modeHelp: {
    marche: "All direct insurance companies (the reinsurer Tunis Re is excluded from the benchmark).",
    categorie: "Companies of the same category; for a group, the other groups.",
    top5: "The five largest companies by written premiums of the year (FTUSA).",
    pairs: "Choose the companies and groups to compare.",
  },
  pickPeers: "Competitors",
  noPeers: "Choose at least one competitor.",
  categories: { mixte: "Composite company (life and non-life)", non_vie: "Non-life", vie: "Life", reassurance: "Reinsurance", groupe: "Group" },
  members: "Companies of the group",
  reference: "Reference",
  own: "Value",
  gap: "Gap",
  rank: "Rank",
  rankOf: "{r} of {n}",
  median: "Median",
  counted: "{n} out of {t} companies publish this ratio",
  better: "Better than the reference",
  worse: "Worse than the reference",
  neutral: "No norm (for information)",
  estimate: "Estimate",
  sources: "Sources",
  page: "page {p}",
  na: "not available",
  ptsUnit: "pt",
  primes: "Written premiums (FTUSA)",
  share: "Market share",
  kpiTitle: "At a glance",
  sectionsTitle: "Detailed indicators",
  sections: {
    synthese: "Key indicators", sp_brut: "Gross loss ratio by line of business", sp_net: "Loss ratio net of reinsurance by line of business",
    placements: "Investment yield", rentabilite: "Compared profitability", impot: "Tax and profitability before tax",
    rt_pa: "Technical result", combine: "Combined ratio and expenses", salaries: "Staff and personnel expenses",
    creances: "Receivables", immobilisations: "Tangible and intangible assets", cession: "Reinsurance: before and after",
    parts: "Market shares by line of business", solvabilite: "Solvency margin (estimate)",
  },
  cessionCard: {
    title: "Before and after reinsurance", branch: "Line of business", item: "Item", before: "Before reinsurance", share: "Reinsurers' share", after: "After reinsurance",
    rows: { primes: "Earned premiums", charges: "Claims incurred", sp: "Loss ratio (claims / premiums)", resultat: "Technical result" },
    help: "Before reinsurance: everything the company sold and paid out. After reinsurance: what it bears once the reinsurers' share is removed.",
    cost: "In {y}, reinsurance cost the company {v} on this line: premiums paid to reinsurers, less the claims and commissions they paid back. That is the price of protection; it falls, or becomes a gain, in a year with a large claim.",
    gain: "In {y}, reinsurance earned the company {v} on this line: reinsurers paid back more, in claims and commissions, than the premiums they received.",
    zero: "In {y}, reinsurance had no effect on the result of this line.",
    thin: "Caution: {p} of premiums are ceded. The loss ratio after reinsurance rests on very few premiums and says little.",
    vie: "For life insurance, the accounts do not show the reinsurance balance separately: the result before reinsurance is not available.",
    scope: "Investment yield, ROE and staff have no “before reinsurance” version: they concern the whole company. Published results are always after reinsurance.",
    chart: "Technical result", none: "Accounts by line of business not published for this year.", life: "Life", unit: "TND m",
  },
  salariesNa: "Staff and personnel expenses: notes to the company's financial statements (headcount from the presentation note or from the table by category, note on the breakdown of personnel expenses, table of expenses by nature). When the company does not publish its headcount: annual report of the General Insurance Committee. A company that does not publish its personnel expenses stays “not available”.",
  evolution: "Trend",
  positioning: "Position within the set",
  positioningHelp: "Each dot is a company of the set; the large dot is the chosen company, the line is the weighted reference.",
  attention: "Points to note",
  attentionHelp: "Gaps of more than 5 points from the reference (0.25 for a multiple), from the widest to the narrowest. An estimated solvency below 100% is always reported.",
  strengths: "Strengths",
  watch: "Points to watch",
  none: "No marked gap.",
  method: "Method",
  methodItems: [
    "Ratios are calculated from published items; the reference is an aggregate ratio (sums of the items of the companies that publish all of them), that is, a weighted average and not a simple average.",
    "Ceded expenses (net loss ratio) = reinsurers' share of benefits paid and of provision charges, from appendix 13; failing that, reinsurance balance + ceded premiums − commissions received.",
    "A missing item gives “not available”: no value is estimated, except the solvency margin, always labelled as an estimate.",
  ],
  solvTitle: "Solvency margin: regulatory formula applied",
  colors: "Colours",
  exportTitle: "Export",
  exportPptx: "PowerPoint",
  exportXlsx: "Excel",
  exportDark: "Dark",
  exportLight: "Light",
  exportLang: "File language",
  exporting: "Preparing…",
  exportIntro: "Presentation and workbook following the outline of the reference benchmark (technical accounts by line of business, ranking, loss ratios, investments, profitability, income tax, technical result, staff, receivables, assets, points to note), in the company's colours. The files are made on your device: nothing is sent.",
  exportTheme: "Theme",
  exportDone: "File ready: {f}",
  exportFailed: "The export failed. Please try again.",
  table: "See the table",
  indicator: "Indicator",
  emptyYear: "No ratio published for this financial year.",
  coverage: "{n} indicators available out of {t}",
  groupNote: "Groups: consolidated view without elimination (sum of the published accounts of the group's companies). An item missing for one company of the group makes the group's item not available.",
  colorsMethod: "dominant colour of the official logo (coloured pixels, excluding white, black and grey), adjusted for a contrast of at least 4.5:1 on the dark background and on the light background",
  solvArticles: "Insurance Code, articles 58 and 58 bis (Law No. 2002-37 of 1 April 2002)",
};

/** Libellé d'un indicateur : le code est « ratio » ou « ratio.branche ». */
const RATIOS: Record<string, string> = {
  sp_brut: "Gross loss ratio", sp_net: "Loss ratio net of reinsurance", rt_pa: "Technical result / earned premiums",
  combine: "Gross combined ratio", frais: "Expense ratio", cession: "Cession rate", part: "Market share",
};
const BRANCHES: Record<string, string> = {
  auto: "Motor", incendie: "Fire", transport: "Marine and transport", sante: "Health (group health)", rds: "Miscellaneous risks",
  nv: "Total non-life", vie: "Life", total: "Total", global: "Overall",
};
const SEULS: Record<string, string> = {
  croissance: "Growth in written premiums",
  roe: "ROE (net result / average equity N, N-1)",
  ror: "Net margin (ROR: net result / earned premiums)",
  rendement_plac: "Investment yield (result / average investments N, N-1)",
  plac_pt: "Investments / gross technical provisions",
  taux_is: "Effective tax rate",
  rentabilite_brute: "Result before tax / average equity",
  creances_pe: "Receivables / written premiums",
  immo_fp: "Intangible and tangible operating assets / equity",
  immo_brut_fp: "Intangible and tangible operating assets (gross value) / equity",
  effectifs: "Staff (number of employees)",
  "effectifs.croissance": "Change in staff",
  masse_salariale: "Payroll (personnel expenses)",
  cout_moyen_salarie: "Average cost per employee",
  part_personnel: "Personnel expenses / total expenses by nature",
  primes_par_salarie: "Written premiums per employee",
  solvabilite: "Solvency margin coverage rate (estimate)",
};
export const benchBranchEn = (code: string): string | undefined => BRANCHES[code];
export function benchLabelEn(ind: Pick<Indicateur, "code">): string | undefined {
  if (SEULS[ind.code]) return SEULS[ind.code];
  const [r, b] = ind.code.split(".") as [string, string | undefined];
  return RATIOS[r] && b && BRANCHES[b] ? `${RATIOS[r]} — ${BRANCHES[b]}` : undefined;
}

/** Notes des indicateurs, rédigées en français par le collecteur. */
export const NOTES_EN: Record<string, string> = {
  "Capitaux propres avant affectation (y compris le résultat de l'exercice).": "Equity before appropriation (including the result of the year).",
  "Charges cédées = part des réassureurs dans les prestations payées et dans les charges de provisions ; à défaut, solde de réassurance + primes cédées − commissions reçues.": "Ceded expenses = reinsurers' share of benefits paid and of provision charges; failing that, reinsurance balance + ceded premiums − commissions received.",
  "Charges de personnel / effectif de l'exercice.": "Personnel expenses / staff of the year.",
  "Charges de personnel de l'exercice, notes des états financiers (note « Ventilation des charges de personnel » ou charges par nature).": "Personnel expenses of the year, notes to the financial statements (note on the breakdown of personnel expenses, or expenses by nature).",
  "Effectif publié par la société dans les notes de ses états financiers ; à défaut, rapport annuel du Comité général des assurances (annexe « Principaux indicateurs du secteur d'assurance par compagnie »).": "Headcount published by the company in the notes to its financial statements; failing that, annual report of the General Insurance Committee (appendix of the main insurance indicators by company).",
  "Estimation à partir des seuls comptes publiés : voir la méthode.": "Estimate based on published accounts only: see the method.",
  "Non-vie et vie, colonnes « opérations nettes » des états techniques.": "Non-life and life, “net operations” columns of the technical statements.",
  "Prestations et variation des provisions d'assurance vie (CHV1 + CHV2) / primes acquises vie.": "Benefits and change in life insurance provisions (CHV1 + CHV2) / life earned premiums.",
  "Primes cédées / primes acquises, avant réassurance (annexe 13).":
    "Ceded premiums / earned premiums, before reinsurance (annex 13).",
  "Solde financier du compte de résultat (après charges des placements et part revenant aux assurés) / placements nets moyens. Un calcul sur les seuls produits bruts des placements donne un taux plus élevé.":
    "Financial balance of the income statement (after investment expenses and the share owed to policyholders) / average net investments. A calculation on gross investment income alone gives a higher rate.",
  "Placements nets d'amortissements et de provisions (bilan).":
    "Investments net of depreciation and provisions (balance sheet).",
  "Rubrique « risques divers » du rapport annuel de la FTUSA ; l'assurance agricole et le crédit sont des rubriques à part.":
    "“Miscellaneous risks” line of the FTUSA annual report; agricultural and credit insurance are separate lines.",
  "Primes du rapport annuel de la FTUSA.": "Premiums from the FTUSA annual report.",
  "Primes émises (états financiers) / effectif du même exercice.": "Written premiums (financial statements) / staff of the same year.",
  "Total des charges par nature imprimé dans les notes (tableau de passage aux charges par destination) ; non disponible quand la société ne l'imprime pas.": "Total expenses by nature printed in the notes (reconciliation table with expenses by function); not available when the company does not print it.",
  "Valeurs brutes (colonne « Brut » de l'actif) ; fonds propres avant affectation.": "Gross values (“gross” column of the assets); equity before appropriation.",
  "Valeurs nettes (après amortissements et provisions).": "Net values (after depreciation and provisions).",
  "État technique vie, colonne « opérations nettes » : (CHV1 + CHV2) / PRV1, chaque montant contrôlé par brut ± cessions = net.": "Life technical statement, “net operations” column: (CHV1 + CHV2) / PRV1, each amount checked by gross ± cessions = net.",
};

/** Méthode de la marge de solvabilité, dans l'ordre des paragraphes publiés. */
export const SOLV_EN: string[] = [
  "Available margin (estimate) = equity before result − intangible assets (art. 58: after deduction of losses and intangible assets). Revaluation gains and the other items accepted by the General Insurance Committee are not published: they are not counted.",
  "Non-life requirement (art. 58 bis a) = the higher of: 20% of written premiums × max(50%, retained premiums / written premiums); 25% of the average claims incurred over the last three years × max(50%, retained claims / gross claims). Premiums, ceded premiums and claims incurred come from appendix 13; the claims method is applied only if the three years could be read (otherwise: premium method alone, stated as such).",
  "Life requirement (art. 58 bis b) = 4% of life insurance provisions (PA32) × max(85%, provisions net of cessions / gross provisions, AC52). The share of 3‰ of the sums at risk cannot be calculated (sums insured are not published): the life requirement is therefore understated by that amount.",
  "Composite company (art. 58 bis c): sum of the two requirements. Group: sum of the companies.",
];
