// Libellés des données dans la langue de la page. Les fichiers publics portent le français et l'arabe ; l'anglais
// vient des tables ci-dessous. Un code absent de la table reste en français plutôt que d'être deviné (un test vérifie
// que tous les codes publiés sont traduits).
import { unitD, unitM, type SiteLocale } from "./format";

type Named = { fr: string; ar: string };

export const RATIO_EN: Record<string, string> = {
  roe: "Return on equity (ROE)",
  taux_profit: "Profit rate",
  rotation_cp: "Equity turnover",
  trt: "Technical result rate",
  sp: "Loss ratio",
  frais: "Expense ratio",
  combine: "Combined ratio",
  trp: "Investment result rate",
  rendement_plac: "Investment yield",
  levier_plac: "Leverage (investments / premiums)",
  trnt: "Non-technical result rate",
  roa: "Return on assets (ROA)",
  marge: "Profit margin",
  productivite: "Asset turnover",
  levier_fin: "Financial leverage (assets / written premiums)",
  tms: "Solvency margin rate (simplified)",
  couverture: "Coverage of technical provisions (simplified)",
  autonomie: "Financial autonomy (equity after result / total balance sheet)",
  liquidite: "Immediate liquidity (cash / other payables)",
  part_disp: "Share of cash in the total balance sheet",
  croissance: "Growth in written premiums",
  taux_marge: "Underwriting balance rate (insurance margin)",
  taux_primes: "Premium rate (written premiums / technical provisions)",
  pt_primes: "Technical provisions / written premiums",
  pt_cp: "Technical provisions / equity (reserving risk)",
  taux_is: "Effective tax rate (tax / result before tax)",
  creances_pe: "Receivables / written premiums",
  immo_fp: "Operating fixed assets / equity",
};

/** Nom comptable et composition de chaque poste des états financiers. */
export const POSTE_EN: Record<string, [name: string, definition: string]> = {
  TA: ["Total assets", "Balance sheet total (net assets, or equity and liabilities)."],
  AI: ["Intangible assets", "Item AC1, net value."],
  PLAC: ["Investments", "Item AC3, net value."],
  CP: ["Equity before result", "Items CP1 to CP5."],
  RN: ["Net result for the year", "Item CP6."],
  PT: ["Gross technical provisions", "Item PA3."],
  CA: ["Written and accepted premiums", "PRNV11 + PRV11, gross."],
  PA: ["Earned premiums", "PRNV1 + PRV1, gross."],
  CS: ["Claims incurred", "Claims and change in other technical provisions, gross: CHNV1 + CHNV2 + CHV1 + CHV2."],
  FG: ["Management expenses", "Operating expenses and other technical expenses net of other technical income, gross: CHNV4 + CHNV5 − PRNV2 + CHV4 + CHV5 − PRV4."],
  CAP: ["Share capital", "Item CP1, net of uncalled subscribed capital."],
  ACQ: ["Acquisition costs", "CHNV41 + CHNV42 + CHV41 + CHV42, gross (acquisition costs and change in deferred costs). Kept if the operating expense items add up to the printed total."],
  ADM: ["Administrative expenses", "CHNV43 + CHV43, gross. Kept if the operating expense items add up to the printed total."],
  COMR: ["Commissions received from reinsurers", "CHNV4 + CHV4, ceded column (CHNV44 and CHV44)."],
  SREA: ["Reinsurance balance", "Net technical result minus gross technical result (RTNV and RTV): negative when reinsurance costs the company money. Kept if gross + ceded = net."],
  CDI: ["Direct insurance receivables", "Item AC61, net value. Kept if consistent with item AC6."],
  CRR: ["Receivables from reinsurers", "Item AC62, net value. Kept if consistent with item AC6."],
  DRR: ["Payables to reinsurers", "Item PA62. Kept if consistent with item PA6."],
  PSAP: ["Outstanding claims provisions", "Item PA33 (life and non-life), gross; PA33 + PA34 for a takaful company. Kept if consistent with item PA3."],
  PIMM: ["Real estate investments", "Item AC31, net value. Kept if the investment items add up to item AC3."],
  PLIE: ["Investments in related companies", "Item AC32, net value. Kept if the investment items add up to item AC3."],
  PACT: ["Shares and other variable-income securities", "Item AC331, net value. Kept if the investment items add up to item AC3."],
  POBL: ["Bonds and other fixed-income securities", "Item AC332, net value. Kept if the investment items add up to item AC3."],
  PAUT: ["Other investments (loans, deposits, claims on cedants)", "Item AC3 minus AC31, AC32, AC331 and AC332, net value."],
  RT: ["Technical result", "RTNV + RTV (after reinsurance)."],
  RTNV: ["Non-life technical result", "Item RTNV of the non-life technical income statement (after reinsurance). Published only if the company writes non-life business and if RTNV + RTV equals the technical result of the income statement."],
  RTV: ["Life technical result", "Item RTV of the life technical income statement (after reinsurance). Published only if the company writes life business and if RTNV + RTV equals the technical result of the income statement."],
  RPLAC: ["Investment result (financial balance)", "Investment income allocated to non-life (PRNT3) and net life investment income (PRV2 + PRV3 − CHV9 − CHV10), less profit sharing (CHNV3 + CHV3)."],
  RNT: ["Non-technical result", "Other non-technical income and expenses, extraordinary gains and losses: PRNT2 − CHNT3 + PRNT4 − CHNT5."],
  DISP: ["Cash", "Item AC71: bank balances, postal accounts, cheques and cash. Kept if positive and, when item AC7 (other assets) is printed with its sub-items, if consistent with them."],
  DCT: ["Other payables", "Item PA6: payables from direct insurance and reinsurance, other payables (deposits received, staff, State and social bodies, sundry creditors). Kept if positive and equal to the sum of its sub-items when they are printed."],
  CRE: ["Receivables", "Item AC6: receivables from direct insurance and reinsurance, other receivables. Kept if positive and equal to the sum of its sub-items when they are printed."],
  ACE: ["Tangible operating assets", "Item AC2, net value (technical installations, machinery, other tangible assets)."],
  AIB: ["Intangible assets (gross value)", "Item AC1, gross column of the assets. Kept if gross − depreciation and provisions = net."],
  ACEB: ["Tangible operating assets (gross value)", "Item AC2, gross column of the assets. Kept if gross − depreciation and provisions = net."],
  IS: ["Income tax", "Item CHNT4 of the income statement. Kept only if the result of ordinary activities before tax, less this tax, equals the result of ordinary activities after tax (printed subtotals)."],
  PM: ["Life insurance provisions (mathematical provisions)", "Item PA32 of the liabilities, gross of reinsurance. Kept if positive and consistent with item PA3."],
  PMC: ["Reinsurers' share of life insurance provisions", "Item AC52 of the assets. Kept if positive and consistent with item AC5."],
  PAV: ["Life earned premiums", "PRV1, life technical statement, gross."],
  CAV: ["Life written premiums", "PRV11, life technical statement, gross."],
  CSV: ["Life claims incurred", "CHV1 + CHV2, life technical statement, gross (benefits and change in life insurance provisions)."],
  PAVN: ["Life earned premiums net of reinsurance", "PRV1, life technical statement, “net operations” column (gross − cessions)."],
  CSVN: ["Life claims incurred net of reinsurance", "CHV1 + CHV2, life technical statement, “net operations” column."],
  PBV: ["Life profit sharing", "CHV3, life technical statement, gross (profit sharing and rebates)."],
  PBVN: ["Life profit sharing net of reinsurance", "CHV3, life technical statement, “net operations” column."],
  PLACB: ["Investments (gross value)", "Item AC3, gross column of the assets. Kept if gross − depreciation and provisions = net."],
  CPLAC: ["Investment expenses", "CHNT1 (income statement) + CHV9 (life technical statement): management, impairment and realised losses."],
  PPLAC: ["Gross investment income", "PRNT1 (income statement) + PRV2 (life technical statement), before investment expenses and the policyholders' share."],
  PANN: ["Non-life earned premiums net of reinsurance", "PRNV1, non-life technical statement, “net operations” column."],
  CSNN: ["Non-life claims incurred net of reinsurance", "CHNV1 + CHNV2, non-life technical statement, “net operations” column."],
  RAI: ["Result of ordinary activities before tax", "Printed subtotal of the income statement before item CHNT4; kept together with income tax."],
  TREV: ["Total revenue", "Earned premiums, investment income (PRNT1, PRV2, PRV3) and other income (PRNV2, PRV4, PRNT2, PRNT4)."],
  CA_1: ["Written premiums of the previous year", "Written and accepted premiums (CA) read in the previous year's financial statements."],
};

export const CONTROLE_EN: Record<string, [name: string, rule: string]> = {
  bilan: ["Items below the balance sheet total", "Technical provisions, investments, intangible assets and equity after result do not exceed the balance sheet total (1% margin)."],
  primes: ["Earned premiums close to written premiums", "Earned premiums differ from written premiums only by the change in unearned premiums: gap of 25% at most."],
  continuite_bilan: ["Balance sheet total from one year to the next", "The balance sheet total does not double or halve from one year to the next."],
  continuite_pt: ["Technical provisions from one year to the next", "Technical provisions do not double or halve from one year to the next."],
  continuite_cp: ["Equity and result of the previous year", "Equity before result of year N ≈ equity before result of N-1 + result of N-1; the gap (dividends, capital increase, reserves) does not exceed 50% of the equity of N-1."],
};

export const TAUX_EN: Record<string, string> = {
  TAUX_DIRECTEUR: "Key interest rate of the central bank (BCT)",
  TM_JOUR: "Money market rate (daily)",
  TMM: "Average monthly money market rate (TMM)",
  FX_EUR: "Average interbank rate EUR/TND",
  FX_USD: "Average interbank rate USD/TND",
  FX_MAD: "Average interbank rate MAD/TND",
  FX_DZD: "Average interbank rate DZD/TND",
  IPC_GLISSEMENT: "Inflation (year-on-year consumer prices)",
  IPC_MENSUEL: "Monthly inflation (one-month change in consumer prices)",
};

const pick = (x: Named | undefined, en: string | undefined, locale: SiteLocale) =>
  (locale === "en" ? en ?? x?.fr : locale === "ar" ? x?.ar : x?.fr) ?? "";

export const ratioLabel = (r: (Named & { code: string }) | undefined, locale: SiteLocale) => (r ? pick(r, RATIO_EN[r.code], locale) : "");
export const posteLabel = (code: string, p: Named | undefined, locale: SiteLocale) => pick(p, POSTE_EN[code]?.[0], locale);
export const controleLabel = (k: Named & { code: string }, locale: SiteLocale) => pick(k, CONTROLE_EN[k.code]?.[0], locale);
export const controleRule = (k: { code: string; regle: string; regle_ar: string }, locale: SiteLocale) =>
  pick({ fr: k.regle, ar: k.regle_ar }, CONTROLE_EN[k.code]?.[1], locale);
export const rateLabel = (code: string, r: { libelle_fr: string; libelle_ar: string } | undefined, locale: SiteLocale) =>
  pick(r && { fr: r.libelle_fr, ar: r.libelle_ar }, TAUX_EN[code], locale) || code;

/** Composition d'un poste : publiée en français (codes de la norme NCT 26), traduite seulement sur les pages anglaises. */
export function posteDefinition(code: string, definition: string, locale: SiteLocale): { text: string; lang: "fr" | "en" } {
  const en = locale === "en" ? POSTE_EN[code]?.[1] : undefined;
  return en ? { text: en, lang: "en" } : { text: definition, lang: "fr" };
}

const COLONNES_EN: Record<string, string> = { accidents_travail: "workers' compensation", auto: "motor", sante: "group health", vie: "life",
  risques_divers: "miscellaneous risks", incendie: "fire", transport: "marine and transport", credit: "credit", agricole: "hail and livestock" };
const enNumber = (s: string) => s.trim().replace(/\s/g, ",");

/** Remarques du collecteur sur un tableau FTUSA (phrases fixes) ; une remarque inconnue reste en français. */
export function branchNote(note: string, locale: SiteLocale): { text: string; lang: "fr" | "en" } {
  if (locale === "en") {
    if (note.startsWith("tableau transposé")) return { lang: "en", text: "transposed table (companies in columns, rotated page): read character by character with its position, sums checked by row and by column" };
    if (note.startsWith("page tournée")) return { lang: "en", text: "rotated page: amounts read character by character with their position, sums checked by row and by column" };
    let m = /^(.+?) : espaces mal placés/.exec(note);
    if (m) return { lang: "en", text: `${m[1]}: misplaced spaces in the printed amounts: one amount per block, row sum checked` };
    m = /^(.+?) : ligne mal imprimée.*vérifié : ([\d\s]+)\)$/.exec(note);
    if (m) return { lang: "en", text: `${m[1]}: badly printed row, rebuilt by difference with the TOTAL row (total direct business checked: ${enNumber(m[2]!)})` };
    m = /^(.+?) : valeur imprimée ([\d\s]+) en « (\w+) » écartée/.exec(note);
    if (m) return { lang: "en", text: `${m[1]}: printed value ${enNumber(m[2]!)} under “${COLONNES_EN[m[3]!] ?? m[3]}” discarded (contradicts the row and the column)` };
  }
  return { text: note, lang: "fr" };
}

const METHODE_HHI = "Parts calculées sur la somme des primes nettes des entreprises d'assurance directe publiées par le CGA (réassurance exclue) ; HHI = somme des carrés des parts en %. Indicateur dérivé, calculé par l'observatoire.";
/** Méthode des parts de marché, telle qu'écrite par le collecteur ; si sa phrase change, le français est gardé. */
export function concentrationMethod(methode: string, locale: SiteLocale): { text: string; lang: "fr" | "en" } {
  return locale === "en" && methode === METHODE_HHI
    ? { lang: "en", text: "Shares calculated on the sum of the net premiums of direct insurance companies published by the CGA (reinsurance excluded); HHI = sum of the squared shares in %. Derived indicator, calculated by the observatory." }
    : { lang: "fr", text: methode };
}

/** Définitions des indicateurs (marché CGA, activité CMF, taux), rédigées en français par le collecteur. */
export const DEFINITION_EN: Record<string, string> = {
  primes_nettes_marche: "Premium income of the Tunisian insurance market, by line of business (CGA).",
  indemnisations_marche: "Claims paid by the whole market, by line of business (CGA).",
  charges_techniques_marche: "Technical expenses of the whole market, by line of business (CGA).",
  primes_emises: "Written premiums net of cancellations and refunds, published by the company (CMF).",
  primes_acquises: "Written premiums adjusted for the change in unearned premiums (CMF).",
  primes_cedees: "Share of premiums ceded to reinsurers (or retroceded, for a reinsurer) (CMF).",
  commissions: "Commissions paid to intermediaries (CMF).",
  sinistres_regles: "Amounts paid to policyholders and victims over the period (CMF).",
  charges_sinistres: "Claims reported or paid, including the change in provisions, depending on the company (CMF).",
  nb_sinistres_declares: "Number of claim files opened over the period (CMF).",
  produits_placements: "Income from financial and property investments (CMF).",
  TAUX_DIRECTEUR: "Rate at which the BCT refinances banks (tenders).",
  TM_JOUR: "Weighted average rate of the day's interbank transactions, published by the BCT.",
  TMM: "Monthly average of money market rates; benchmark for variable-rate loans.",
  FX_EUR: "Number of dinars for 1 euro, average rate on the interbank market (BCT).",
  FX_USD: "Number of dinars for 1 US dollar, average rate on the interbank market (BCT).",
  FX_MAD: "Number of dinars for 1 Moroccan dirham, average rate on the interbank market (BCT).",
  FX_DZD: "Number of Tunisian dinars for 1 Algerian dinar, average rate on the interbank market (BCT).",
  IPC_GLISSEMENT: "Change in the consumer price index over 12 months (INS, base 2015).",
  IPC_MENSUEL: "Change in the consumer price index compared with the previous month (INS).",
};

/** Définition d'un indicateur : en français, traduite seulement sur les pages anglaises. */
export function indicatorDefinition(code: string, definition: string, locale: SiteLocale): { text: string; lang: "fr" | "en" } {
  const en = locale === "en" ? DEFINITION_EN[code] : undefined;
  return en ? { text: en, lang: "en" } : { text: definition, lang: "fr" };
}

/** Noms des sources collectées (page « Sources »). */
export const SOURCES_EN: Record<string, string> = {
  acaps_maroc: "ACAPS (Morocco): Moroccan insurance market, for the Tunisia-Morocco comparison",
  bct_cours: "BCT: average rates of the interbank foreign exchange market",
  bct_indicateurs: "BCT: daily monetary and financial indicators",
  bct_taux_directeur: "BCT: key interest rate (monthly series)",
  bct_tmm: "BCT: average monthly money market rate (TMM)",
  bna_documents: "BNA (Banque Nationale Agricole): code of obligations and contracts",
  bvmt: "Tunis Stock Exchange: pages of the listed companies",
  cga_actualites: "CGA: news",
  cga_agents: "CGA: annual report, geographical distribution of insurance agents",
  cga_rapports: "CGA: annual reports on the insurance sector",
  cga_reglementation: "CGA: legal framework (Insurance Code, texts, circulars, regulations)",
  cga_societes: "CGA: list of companies (official websites), logos taken from these websites",
  cga_stats: "CGA: insurance market statistics",
  cmf_ape: "CMF: list of companies that raise funds from the public (listing status)",
  cmf_etats: "CMF: annual financial statements of the companies",
  cmf_indic_trim: "CMF: quarterly activity indicators",
  cmf_communiques: "CMF: announcements of the insurers",
  cmf_rapports: "CMF: annual reports of the companies",
  cna_algerie: "CNA (Algeria): Algerian insurance market, for the three-country comparison",
  finances_lois: "Ministry of Finance: finance laws",
  ftusa_actualites: "FTUSA: news",
  ftusa_rapport: "FTUSA: annual market report",
  ftusa_reglementation: "FTUSA: institutional framework, common notes, agreements and tariffs",
  ftusa_secteur: "FTUSA: premiums by company, penetration rate and premium per capita",
  societes_actualites: "Insurers and brokers: news from their official websites",
  ins_ipc: "INS: consumer price index",
  jibaya_codes: "jibaya.tn (Ministry of Finance): personal and corporate income tax code, common notes",
  jort_lapresse: "JORT: finance laws posted online by La Presse (unofficial copy)",
  rapports_texte: "CGA and FTUSA: full text of the annual reports on the sector (search, summary)",
  sites_rapports: "Official company websites: annual reports and financial statements",
  transport_reglementation: "Ministry of Transport: maritime trade code",
};
export function sourceName(x: { id: string; nom: string }, locale: SiteLocale): { text: string; lang: "fr" | "en" } {
  const en = locale === "en" ? SOURCES_EN[x.id] : undefined;
  return en ? { text: en, lang: "en" } : { text: x.nom, lang: "fr" };
}

/** Chiffres et ratios des fiches de la Bourse de Tunis. */
export const BOURSE_EN: Record<string, string> = {
  capitaux_propres: "Equity (Tunis Stock Exchange)",
  primes_emises: "Written premiums (Tunis Stock Exchange)",
  resultat_technique: "Technical result (Tunis Stock Exchange)",
  resultat_net: "Net result (Tunis Stock Exchange)",
  dividende_action: "Dividend per share",
  bpa: "Earnings per share (EPS)",
  rendement_dividende: "Dividend yield",
  pbr: "Price-to-book ratio (P/B)",
  per: "Price-earnings ratio (P/E)",
};
export const stockItemLabel = (code: string, p: Named | undefined, locale: SiteLocale) => pick(p, BOURSE_EN[code], locale);
/** Mode de cotation publié (« Continu », « Fixing ») ; le marché « Principal » s'écrit de la même façon en anglais. */
export const quoteMode = (m: string | null, locale: SiteLocale) => (locale === "en" && m === "Continu" ? "Continuous" : m);

/** Gouvernorats dont l'usage anglais diffère du nom français (sans accent, sans article). */
const GOUVERNORAT_EN: Record<string, string> = { "TN-31": "Beja", "TN-33": "Kef", "TN-73": "Kebili", "TN-81": "Gabes", "TN-82": "Medenine" };
export const governorateLabel = (g: { code: string; nom_fr: string; nom_ar: string }, locale: SiteLocale) =>
  (locale === "ar" ? g.nom_ar : (locale === "en" ? GOUVERNORAT_EN[g.code] : undefined) ?? g.nom_fr);

/** Libellés français publiés (ou écrits dans le code) et leur équivalent anglais. Une expression « A – B » est traduite
 *  partie par partie. */
const LABEL_EN: Record<string, string> = {
  // indicateurs d'activité (CMF) et du marché (CGA)
  "Charges de sinistres": "Claims incurred", Commissions: "Commissions", "Nombre de sinistres déclarés": "Number of claims reported",
  "Primes acquises": "Earned premiums", "Primes cédées": "Ceded premiums", "Primes émises": "Written premiums", "Produits des placements": "Investment income",
  "Sinistres réglés": "Claims paid", "Charges techniques du marché": "Market technical expenses", "Indemnisations réglées du marché": "Market claims paid", "Primes nettes du marché": "Market net premiums",
  // branches
  Automobile: "Motor", "Autres branches": "Other lines", "Incendie et risques divers": "Fire and miscellaneous risks", "Non-vie": "Non-life", "Risques techniques": "Engineering risks",
  "Santé / maladie": "Health", Total: "Total", Transport: "Marine and transport", Vie: "Life", "Accidents et risques divers": "Accident and miscellaneous risks", Aviation: "Aviation", Retakaful: "Retakaful",
  "prévoyance": "protection", "épargne": "savings", Acceptations: "Accepted reinsurance", "Accidents du travail": "Workers' compensation", Agricole: "Agricultural", "Crédit et exportation": "Credit and export",
  "Incendie et éléments naturels": "Fire and natural events", "Autres risques divers": "Other miscellaneous risks", "Groupe maladie (santé)": "Group health", "Risques divers": "Miscellaneous risks",
  Incendie: "Fire", "Crédit et caution": "Credit and surety", "Grêle et bétail": "Hail and livestock", "Total affaires directes": "Total direct business",
  // états financiers (versions publiées)
  "Primes émises et acceptées": "Written and accepted premiums", "Résultat net de l'exercice": "Net result for the year", "Résultat technique": "Technical result",
  "Capitaux propres avant résultat": "Equity before result", "Total de l'actif": "Total assets", "Résultat net": "Net result", "Capitaux propres": "Equity", "Total du bilan": "Total assets",
  // FTUSA
  "Primes émises (FTUSA)": "Written premiums (FTUSA)", "Part de marché (primes)": "Market share (premiums)", "Taux de pénétration (primes / PIB)": "Penetration rate (premiums / GDP)", "Prime par habitant": "Premium per inhabitant",
  Secteur: "Sector", "Marché (CGA)": "Market (CGA)",
  // thèmes de la réglementation
  "Code des assurances": "Insurance Code", "Lois, décrets et arrêtés": "Laws, decrees and orders", Circulaires: "Circulars", "Règlements et décisions du CGA": "CGA regulations and decisions", Mutuelles: "Mutual societies",
  "Normes comptables": "Accounting standards", "Fiscalité": "Taxation", "Lois de finances": "Finance laws", "Lutte contre le blanchiment (LBA/FT)": "Anti-money laundering (AML/CFT)", "Accès à l'information": "Access to information",
  "Déontologie des intermédiaires": "Ethics of intermediaries", "Conventions et accords": "Agreements and conventions", "Tarifs et bonus-malus": "Tariffs and no-claims bonus system", "Commerce et assurance maritimes": "Maritime trade and insurance",
  "Obligations et contrats (droit civil)": "Obligations and contracts (civil law)",
  // articles des lois de finances
  "Entreprises d'assurance": "Insurance companies", "Contrats et primes d'assurance": "Insurance contracts and premiums", "Réassurance": "Reinsurance", "Assurance takaful": "Takaful insurance", "Assurance vie": "Life insurance",
  "Automobile et fonds de garantie (FGVAC)": "Motor and guarantee fund (FGVAC)", "Code des assurances et contrôle": "Insurance Code and supervision", "Assurance maladie et perte d'emploi (régimes sociaux)": "Health insurance and loss of employment (social schemes)",
  // graphe de connaissances
  "Assurance non-vie": "Non-life insurance", "Compagnies mixtes (vie et non-vie)": "Composite companies (life and non-life)", "Comité général des assurances (CGA)": "General Insurance Committee (CGA)", "Cotées à la Bourse de Tunis": "Listed on the Tunis Stock Exchange",
  "États financiers annuels (CMF)": "Annual financial statements (CMF)", "États financiers du 1er semestre (CMF)": "First-half financial statements (CMF)", "Indicateurs trimestriels (CMF)": "Quarterly indicators (CMF)", "Rapports annuels des sociétés": "Annual reports of the companies",
};
/** Libellé bilingue des données dans la langue de la page ; un libellé inconnu en anglais reste en français. */
export function trLabel(x: Named, locale: SiteLocale): string {
  if (locale !== "en") return x[locale];
  const whole = LABEL_EN[x.fr] ?? (x.fr.startsWith("CA ") && LABEL_EN[x.fr.slice(3)] ? `Premiums: ${LABEL_EN[x.fr.slice(3)]}` : undefined);
  if (whole) return whole;
  const parts = x.fr.split(" – ").map((p) => LABEL_EN[p]);
  return parts.every(Boolean) ? parts.join(" – ") : x.fr;
}
export const isTranslated = (fr: string) => trLabel({ fr, ar: "" }, "en") !== fr || LABEL_EN[fr] === fr;
/** Mesure du constructeur de graphiques, de la console SQL et des versions publiées (code « famille.code »). */
export function measureLabel(m: Named & { code: string }, locale: SiteLocale): string {
  const [fam, code] = m.code.split(".") as [string, string];
  const en = locale !== "en" ? undefined : fam === "ratio" ? RATIO_EN[code] : fam === "poste" ? POSTE_EN[code]?.[0] : undefined;
  return en ?? trLabel(m, locale);
}
/** Unités des fichiers de données (« MDT », « DT ») telles qu'on les écrit dans la langue de la page. */
export const unitLabel = (u: string, locale: SiteLocale) => (u === "MDT" ? (locale === "ar" ? "م.د" : unitM(locale)) : u === "DT" ? (locale === "ar" ? "د" : unitD(locale)) : u);

/** Dispositions signalées de la réglementation (résumés rédigés par l'observatoire), par texte et article. */
export const DISPOSITION_EN: Record<string, { etiquette: string; resume: string; publication: string }> = {
  "arrete-2015-12-31|4": {
    etiquette: "4 bis",
    resume: "Article 4 (bis): when taking out or renewing a motor insurance contract, the following must be provided: a copy of the valid technical inspection certificate, a copy of the national identity card (or of the trade register for a legal person) and a copy of the registration document (or of an equivalent document for a vehicle not registered in Tunisia).",
    publication: "JORT no. 3 of 8 January 2016, p. 64",
  },
  "loi-2015-53|56": {
    etiquette: "56",
    resume: "Article 56: insurance companies and intermediaries may issue motor insurance certificates only on presentation of a copy of the receipt for the vehicle taxes due (addition to article 109 bis of the code of tax duties and procedures); administrative tax fine equal to five times the unpaid taxes (new article 84 septies).",
    publication: "JORT no. 104 of 29 December 2015, p. 3154",
  },
};
type Bi = { fr: string; ar: string };
export function disposition(slug: string, k: { num: string; etiquette: Bi; resume: Bi; publication: Bi }, locale: SiteLocale) {
  if (locale !== "en") return { etiquette: k.etiquette[locale], resume: k.resume[locale], publication: k.publication[locale], lang: locale };
  const en = DISPOSITION_EN[`${slug}|${k.num}`];
  return en ? { ...en, lang: "en" } : { etiquette: k.etiquette.fr, resume: k.resume.fr, publication: k.publication.fr, lang: "fr" };
}
/** Langue d'un texte officiel affiché dans une page : l'arabe se reconnaît à son écriture. */
export const textLang = (s: string): "fr" | "ar" => (/[\u0600-\u06FF]/.test(s) ? "ar" : "fr");
/** Guillemets selon l'usage de la langue. */
export const quoted = (s: string, locale: SiteLocale) => (locale === "en" ? `“${s}”` : `« ${s} »`);
