// Textes anglais des pages par branche (santé, automobile, vie). Traduction de l'observatoire, à titre d'information.
import type { AutoOwn } from "./i18n-auto";
import type { BranchDict, SanteDict } from "./i18n-sante";
import type { VieOwn } from "./i18n-vie";

export const santeEn: SanteDict = {
  title: "Health insurance (group health)",
  intro: "Supplementary health insurance, mostly group policies taken out by employers for their staff, on top of the public scheme (CNAM). All the figures come from the official publications already collected by the observatory: FTUSA (premiums by company), CGA (market statistics) and the financial statements filed with the CMF (technical accounts by line of business).",
  kpi: {
    primes: "Health premiums {y}",
    primesSub: "direct business, all companies (FTUSA)",
    part: "Share of total premiums",
    partSub: "health / direct business of all lines, {y}",
    growth: "Change over one year",
    growthSub: "{y} compared with {p}",
    sp: "Gross market loss ratio {y}",
    spSub: "claims incurred / earned premiums, {n} companies (CMF)",
  },
  long: {
    title: "Health premiums of the market since {from}",
    sub: "Million dinars, and share of health in direct business (%).",
    primes: "Health premiums (m TND)",
    part: "Share of direct business (%)",
    missing: "Years without data (FTUSA appendix missing or unreadable): {list}. They stay empty, with no interpolation.",
  },
  cga: {
    title: "Premiums, claims paid and technical expenses",
    sub: "Market statistics published by the CGA, in million dinars.",
    primes: "Net premiums",
    indemn: "Claims paid",
    charges: "Technical expenses",
    ratio: "Claims paid / premiums (%)",
    ratioTitle: "Claims paid relative to premiums",
    ratioSub: "Calculated by the observatory from the amounts paid during the year: this is not the accounting loss ratio (which includes provisions), shown further down.",
  },
  shares: {
    title: "Health insurance market shares in {y}",
    sub: "Health premiums of each company / health premiums of the market (direct business, FTUSA).",
    company: "Company",
    primes: "Premiums (m TND)",
    share: "Share (%)",
    prevShare: "Share {p} (%)",
    growth: "Change (%)",
    top3: "Top three companies",
    hhi: "Concentration index (HHI)",
    hhiNote: "HHI: sum of the squared market shares (in %). Below 1,500: low concentration; 1,500 to 2,500: moderate concentration; above 2,500: high concentration.",
    deduite: "row rebuilt by difference (see method)",
  },
  ratios: {
    title: "Technical profitability of health insurance by company, {y}",
    sub: "Technical accounts by line of business from the financial statements (CMF). The lower the loss ratio, the more profitable the line before expenses.",
    spBrut: "Gross loss ratio",
    spNet: "Loss ratio net of reinsurance",
    combine: "Gross combined ratio",
    market: "Market ({n} companies)",
    note: "Gross loss ratio = claims incurred / earned premiums. Combined ratio = (claims incurred + expenses) / earned premiums; above 100%, the line loses money before investment income. A company that does not publish the breakdown by line of business is not shown.",
    none: "No year yet has enough companies publishing the technical account of health insurance.",
    more: "All the health ratios, company by company, are in the Benchmark (“Health” line).",
  },
  table: "See the data",
  exportLabel: "Download",
  method: "Method",
  methodText: [
    "Premiums: direct business, excluding accepted reinsurance (which FTUSA does not break down by line of business).",
    "The FTUSA, CGA and CMF amounts do not match exactly: scope (direct business or net premiums), closing dates and definitions differ. Each chart states its source.",
    "Shares, changes, concentration and claims paid / premiums ratios: calculated by the observatory.",
  ],
};

const revisions = {
  title: "Figures revised by FTUSA",
  sub: "A later edition changed the value by more than 0.5%. The observatory keeps the most recent one.",
  field: "Item", first: "First published", kept: "Value kept",
};
const edition = "Each FTUSA annual report covers three years: the value kept is the one from the most recent edition, with its page number.";

export const autoEn: AutoOwn = {
  title: "Motor insurance",
  intro: "The largest line of the Tunisian market by premiums, with compulsory third-party liability cover. Premiums, claims, expenses, result, vehicle fleet and accidents since {from}, from the motor chapter of the FTUSA annual reports, completed by the CGA (market statistics) and the financial statements filed with the CMF (ratios by company).",
  kpi: {
    primes: "Written premiums {y}", primesSub: "{g}% over one year",
    part: "Share of total premiums {y}", partSub: "motor / direct business of all lines",
    prime: "Average premium per vehicle {y}", primeSub: "written premiums / vehicle fleet",
    sp: "Loss ratio {y}", spSub: "claims incurred / earned premiums",
    combine: "Loss ratio after management expenses {y}", combineSub: "above 100%, premiums do not cover claims and expenses",
    result: "Technical result {y}", resultSub: "after financial balance and reinsurance",
  },
  premiums: {
    title: "Premiums and claims incurred since {from}", sub: "Million dinars.",
    earned: "Earned premiums", claims: "Claims incurred",
    partTitle: "Share of motor insurance in direct business", partSub: "Appendix by line of business of the FTUSA reports; a year without a readable appendix stays empty.", part: "Share (%)",
  },
  tech: {
    title: "Loss ratio and management expenses", sub: "In % of earned premiums. The “after expenses” line adds the two: above 100%, the line only breaks even thanks to investment income.",
    sp: "Loss ratio", frais: "Management expenses", combine: "Loss ratio after expenses",
    resTitle: "Technical result of the line", resSub: "Million dinars, after management expenses, financial balance and reinsurance balance.", res: "Technical result",
  },
  fleet: {
    title: "Vehicle fleet", sub: "Number of vehicles, according to the FTUSA report.", parc: "Vehicle fleet",
    primeTitle: "Average premium per vehicle", primeSub: "Written premiums / fleet, in current dinars (not adjusted for inflation).", prime: "Average premium (TND)",
  },
  road: {
    title: "Road accidents", sub: "Figures from the National Road Safety Observatory (ONSR), as reported by FTUSA.",
    accidents: "Accidents", tues: "Deaths", blesses: "Injuries",
    rateTitle: "Accidents relative to the fleet", rateSub: "Per 10,000 vehicles in the fleet.", acc10k: "Accidents per 10,000 vehicles", tues10k: "Deaths per 10,000 vehicles",
    note: "These are the accidents recorded by the ONSR, not the claims reported to insurers.",
  },
  tableTitle: "All values, by year",
  fields: {
    accidents: "Accidents", tues: "Deaths", blesses: "Injuries", parc: "Vehicle fleet", primes_emises: "Written premiums (m TND)",
    primes_acquises: "Earned premiums (m TND)", sinistres_payes: "Claims paid (m TND)", variation_provision: "Change in provisions (m TND)",
    charges_sinistres: "Claims incurred (m TND)", frais_gestion: "Management expenses (m TND)", resultat_technique: "Technical result (m TND)",
  },
  report: "FTUSA report",
  revisions,
  method: "Method",
  methodText: [
    edition,
    "Automatic checks: the printed changes are recalculated, and claims incurred must equal claims paid + change in provisions. In 2018 and 2022, the total printed in some editions does not match this sum: the value kept is the one from an edition where it adds up.",
    "Loss ratio, expenses in % of premiums, average premium, share and rates per 10,000 vehicles: calculated by the observatory.",
    santeEn.methodText[1]!,
  ],
};

export const vieEn: VieOwn = {
  title: "Life insurance",
  intro: "Policies payable on survival or on death, endowment, capitalisation and unit-linked policies. Premiums, benefits, mathematical provisions, expenses and result since {from}, from the life chapter of the FTUSA annual reports, completed by the CGA (market statistics) and the financial statements filed with the CMF (ratios by company).",
  kpi: {
    primes: "Written premiums {y}", primesSub: "{g}% over one year",
    part: "Share of total premiums {y}", partSub: "life / direct business of all lines",
    pm: "Mathematical provisions {y}", pmSub: "commitments to policyholders; {g}% over one year",
    paid: "Benefits paid {y}", paidSub: "claims paid and matured policies",
    frais: "Management expenses {y}", fraisSub: "in % of written premiums",
    result: "Technical result {y}", resultSub: "or {p}% of written premiums",
  },
  flows: {
    title: "Premiums and benefits since {from}", sub: "Million dinars. Benefits: claims paid and matured policies.",
    primes: "Written premiums", paid: "Benefits paid",
    note: "The amount of benefits depends on the policies reaching maturity: in 2024, a single company (ASTREE) paid 163.7 m TND, against 34.1 m TND in 2023 (FTUSA report 2025, p. 77).",
  },
  pm: { title: "Mathematical provisions", sub: "Million dinars. This is what insurers set aside to honour the policies in force.", name: "Mathematical provisions" },
  part: { title: "Share of life insurance in direct business", sub: "Appendix by line of business of the FTUSA reports; a year without a readable appendix stays empty.", name: "Share (%)" },
  frais: { title: "Management expenses relative to premiums", sub: "Acquisition costs and other net management expenses, in % of written premiums.", name: "Expenses / premiums (%)" },
  result: {
    title: "Technical result and financial balance", sub: "Million dinars. The financial balance (investment income) is part of the technical result.",
    result: "Technical result", fin: "Financial balance",
  },
  rate: { title: "Technical result relative to premiums", sub: "In % of written premiums.", name: "Result / premiums (%)" },
  tableTitle: "All values, by year",
  fields: {
    primes_emises: "Written premiums (m TND)", prestations_payees: "Benefits paid (m TND)", variation_provision: "Change in provisions (m TND)",
    provision_mathematique: "Mathematical provisions (m TND)", frais_gestion: "Management expenses (m TND)", solde_financier: "Financial balance (m TND)",
    resultat_technique: "Technical result (m TND)",
  },
  report: "FTUSA report",
  revisions,
  method: "Method",
  methodText: [
    edition,
    "Automatic checks: the printed changes are recalculated, and the operating account of each edition must add up (underwriting − expenses + financial balance + reinsurance = technical result).",
    "A loss ratio does not mean the same thing as in non-life insurance: the expense includes the savings set aside for policyholders. A ratio close to 100% or above therefore does not indicate a loss.",
    "Share, changes, concentration and ratios to premiums: calculated by the observatory.",
    "The FTUSA, CGA and CMF amounts do not match exactly: scope, closing dates and definitions differ. Each chart states its source.",
  ],
};

const s = santeEn;
const common = { table: s.table, exportLabel: s.exportLabel };

/** Sections communes aux pages par branche : libellés qui nomment l'automobile ou la vie. */
export const autoBranchEn: BranchDict = {
  ...common, cga: s.cga,
  shares: { ...s.shares, title: "Motor insurance market shares in {y}", sub: "Motor premiums of each company / motor premiums of the market (direct business, FTUSA)." },
  ratios: { ...s.ratios, title: "Technical profitability of motor insurance by company, {y}", none: "No year yet has enough companies publishing the technical account of motor insurance.",
    more: "All the motor ratios, company by company, are in the Benchmark." },
};
export const vieBranchEn: BranchDict = {
  ...common, cga: { ...s.cga, ratioSub: "Calculated by the observatory from the amounts paid during the year, without the savings set aside in provisions." },
  shares: { ...s.shares, title: "Life insurance market shares in {y}", sub: "Life premiums of each company / life premiums of the market (direct business, FTUSA)." },
  ratios: { ...s.ratios, title: "Benefits and provisions relative to premiums, by company, {y}", sub: "Life technical accounts from the financial statements (CMF).",
    spBrut: "(Benefits + change in provisions) / premiums", spNet: "Same ratio, net of reinsurance",
    note: "The expense includes the savings set aside for policyholders: a ratio above 100% does not indicate a loss, because investment income also feeds these provisions. A company that does not publish this breakdown is not shown.",
    none: "No year yet has enough companies publishing the life technical account.", more: "All the life ratios, company by company, are in the Benchmark." },
};
