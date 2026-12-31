/** Mots expliqués au toucher sur tout le site : le glossaire (trois langues), complété en français par les définitions du Grand Livre. */
import { termesDuLivre } from "@/content/cours/lexique";
import { GLOSSAIRE } from "@/lib/apprendre";
import type { Locale } from "@/lib/format";
import type { Mot } from "@/lib/mots";
import { brut } from "./recherche";
import { lireChapitre } from "./edition";
import { typo } from "@/lib/cours/typo";

/** Section du Grand Livre qui explique chaque terme du glossaire. */
export const SECTIONS: Record<string, string> = {
  "franchise": "prime/#franchise",
  "plafond": "sinistre/#franchise",
  "vetuste": "sinistre/#vetuste",
  "bonus-malus": "prime/#bonus-malus",
  "courtier": "acteurs/#intermediaires",
  "agent": "acteurs/#intermediaires",
  "actuaire": "acteurs/#evaluer",
  "reassureur": "acteurs/#reassureurs",
  "cedante": "reassurance/#pourquoi",
  "ibnr": "provisions/#ibnr",
  "sap": "provisions/#sap",
  "prime-non-acquise": "prime/#temps",
  "resiliation": "prime/#temps",
  "prescription": "contrat/#delais",
  "avenant": "contrat/#documents",
  "subrogation": "contrat/#combien",
  "regle-capitaux": "sinistre/#sous",
  "rachat": "vie/#sortir",
  "quittance": "prime/#quittance",
  "taxe-unique": "prime/#quittance",
  "groupe-maladie": "sante/#etages",
  "opcvm": "placements/#catalogue",
  "flux-tresorerie": "comptes/#net",
  "prime-emise": "prime/#temps",
  "prime-acquise": "prime/#temps",
  "sinistre": "sinistre/#parcours",
  "sp": "ratios/#combine",
  "ratio-combine": "ratios/#combine",
  "frais-gestion": "ratios/#combine",
  "provisions-techniques": "provisions/#dette",
  "provision-mathematique": "vie/#pm",
  "placements": "placements/#catalogue",
  "rendement-placements": "placements/#catalogue",
  "resultat-technique": "comptes/#technique",
  "fonds-propres": "solvabilite/#coussin",
  "roe": "ratios/#roe",
  "reassurance": "reassurance/#pourquoi",
  "taux-cession": "ratios/#net",
  "marge-solvabilite": "solvabilite/#coussin",
  "assurance-vie": "vie/#familles",
  "non-vie": "acteurs/#compagnies",
  "takaful": "takaful/#principe",
  "part-marche": "marche/#parts",
  "hhi": "acteurs/#compagnies",
  "penetration": "utilite/#mesurer",
  "densite": "utilite/#mesurer",
  "intermediaire": "acteurs/#intermediaires",
  "etats-financiers": "comptes/#carte",
  "exercice": "comptabilite/#inventaire",
  "cga": "acteurs/#cga",
  "ftusa": "acteurs/#autres",
  "cmf": "acteurs/#autres",
};
/** Autres façons d'écrire un terme dans les pages. */
const AUTRES: Partial<Record<Locale, Record<string, string[]>>> = {
  fr: { sp: ["rapport S/P", "rapport sinistres à primes"], "assurance-vie": ["assurance vie"], takaful: ["takaful"], hhi: ["indice de concentration"], densite: ["densité d'assurance"], roe: ["rentabilité des fonds propres"], "fonds-propres": ["capitaux propres"], intermediaire: ["intermédiaire"], ibnr: ["sinistres tardifs"], cmf: ["Conseil du marché financier"], "prime-non-acquise": ["provision pour primes non acquises"], "taxe-unique": ["taxe unique"], agent: ["agent général"], "groupe-maladie": ["groupe maladie"], plafond: ["plafond de garantie"] },
  ar: { takaful: ["تكافلي"], "assurance-vie": ["التأمين على الحياة"], densite: ["كثافة التأمين"] },
  en: { "assurance-vie": ["life insurance"], takaful: ["takaful"], "groupe-maladie": ["group health"] },
};
/** Mots du livre trop courants, ou qui ont un autre sens ailleurs sur le site. */
const COURANTS = new Set(["assurance", "risque", "garantie", "faute", "fusion", "tranche", "segment", "independance", "cadrage", "assiette", "administrateur", "contrepartie", "dependance", "rotation", "sauvegarde", "transaction", "arbitrage", "exclusion", "objection", "drone", "polyvalence", "privilege", "rapprochement", "caution", "liquidation", "consolidation", "scr", "per", "pbr", "apprentissage", "echantillon", "probabilite", "habilitation", "externalisation", "assistance", "effet-diversification", "reduction", "cdi", "allegation", "note-recommandation", "conformite", "itt", "format-tableau"]);

/** « Exercice » désigne aussi les exercices corrigés, et « الاستهلاك » veut aussi dire « la consommation ». */
const AMBIGUS: Partial<Record<Locale, string[]>> = { fr: ["exercice"], ar: ["vetuste"] };
/** Suite qui donne un autre sens au mot. */
const SUITES: Record<string, string> = { rachat: "de parts|des parts|d’actions|d'actions" };

const renvoi = (lien: string): Mot["c"] => {
  const [c = "", s = ""] = lien.split("/#"), x = lireChapitre(c).sections.find((y) => y.id === s);
  if (!x) throw new Error(`Section inconnue : ${lien}`);
  return [x.n, brut(x.titre), lien];
};
export function mots(l: Locale): Mot[] {
  const site = GLOSSAIRE.filter((g) => !AMBIGUS[l]?.includes(g.id)).map((g): Mot => {
    const lien = SECTIONS[g.id];
    if (!lien) throw new Error(`Terme sans chapitre : ${g.id}`);
    const tx = (s: string) => (l === "fr" ? typo(s) : s);
    return { id: g.id, t: tx(g.terme[l]), ...(g.sigle && { s: g.sigle }), d: tx(g.def[l]), ...(g.formule && { f: tx(g.formule[l]) }), m: [g.terme[l], ...(g.sigle ? [g.sigle] : []), ...(AUTRES[l]?.[g.id] ?? [])], ...(SUITES[g.id] && { x: SUITES[g.id] }), c: renvoi(lien) };
  });
  if (l !== "fr") return site;
  const vus = new Set(site.map((x) => x.id));
  return [...site, ...termesDuLivre().filter((x) => x.def && !COURANTS.has(x.id) && !vus.has(x.id)).map((x): Mot => ({ id: x.id, t: x.fr.charAt(0).toUpperCase() + x.fr.slice(1), d: x.def!, m: [x.fr], c: renvoi(x.ou[0]!.lien) }))];
}
