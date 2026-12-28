/** Textes de loi cités dans le livre, et index de leurs articles.
 *  L'index est lu dans le texte même des chapitres. Un article cité sans son texte (« article 11 ») est rattaché, dans l'ordre :
 *  au texte nommé juste après ou juste avant, à celui de l'encadré, à celui de la section, à celui du chapitre, puis au code des assurances. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Bloc } from "@/lib/cours/types";
import { blockAnchors } from "@/lib/reglementation";
import type { RegBlock } from "@/lib/types";
import { IDS } from "./plan";
import { lireChapitre } from "./edition";

export interface TexteCite { id: string; nom: string; /** page « réglementation » du site */ page?: string; re: RegExp; /** texte étranger, convention, projet */ ailleurs?: true }
const t = (id: string, nom: string, re: RegExp, page?: string, ailleurs?: true): TexteCite => ({ id, nom, re, ...(page && { page }), ...(ailleurs && { ailleurs }) });
/** « loi n° 80-88 », « Loi 80-88 », « loi organique n° 2015-26 » */
const loi = (n: string) => new RegExp(`(?:loi|décret|décret-loi)(?: organique)?(?: n°)? ?${n}(?!\\d)`, "i");
const cga = (type: string, n: number, an: number, date = "x{9}") => new RegExp(`${type}(?: du)?(?: CGA)?(?: n°)? ?(?:0?${n}(?: de | du [^,.;]{0,18}|/|-)${an}|${an}-0?${n}|${date})(?!\\d)`, "i");

export const TEXTES: TexteCite[] = [
  t("ca", "Code des assurances", /code des assurances|loi n° 92-24|(?<=, )code(?=, article)|^code(?=, article)/i, "code-assurances"),
  t("80-88-29", "Loi n° 80-88 (loi de finances 1981), article 29 : incendie des entreprises", /x{9}/, "loi-1980-88-art29"),
  t("80-88-30", "Loi n° 80-88 (loi de finances 1981), article 30 : transport à l'importation", /x{9}/, "loi-1980-88-art30"),
  t("80-88", "Loi n° 80-88 du 31 décembre 1980", loi("80-88")),
  t("94-9", "Loi n° 94-9 du 31 janvier 1994, construction", loi("94-9"), "loi-1994-9-art1"),
  t("94-28", "Loi n° 94-28 du 21 février 1994, accidents du travail", loi("94-28")),
  t("2000-98", "Loi n° 2000-98 du 25 décembre 2000, fonds de garantie des assurés", loi("2000-98"), "loi-2000-98-art35"),
  t("2002-418", "Décret n° 2002-418", loi("2002-418")),
  t("2004-63", "Loi organique n° 2004-63 du 27 juillet 2004, données personnelles", loi("2004-63")),
  t("2015-26", "Loi organique n° 2015-26 du 7 août 2015, terrorisme et blanchiment", loi("2015-26"), "loi-2015-26"),
  t("2016-41", "Loi n° 2016-41", loi("2016-41")),
  t("2024-32", "Loi n° 2024-32 du 19 juin 2024, responsabilité médicale", loi("2024-32")),
  t("2025-9", "Loi n° 2025-9, contrats de travail et sous-traitance", loi("2025-9")),
  t("92-117", "Loi n° 92-117 du 7 décembre 1992, protection du consommateur", loi("92-117")),
  t("2011-40", "Décret-loi n° 2011-40 du 19 mai 2011, dommages des émeutes", loi("2011-40")),
  t("2023-17", "Décret-loi n° 2023-17 du 11 mars 2023, cybersécurité", loi("2023-17")),
  t("lf2018", "Loi de finances pour 2018, fonds des calamités agricoles", /loi de finances (?:pour )?2018/i),
  t("lf2025", "Loi de finances pour 2025", /loi de finances (?:pour )?2025/i, "loi-2024-48-art1"),
  t("lf2026", "Loi de finances pour 2026", /loi de finances (?:pour )?2026/i, "loi-2025-17-art1"),
  t("lf2027", "Loi de finances pour 2027", /loi de finances (?:pour )?2027/i, "loi-2026-22"),
  t("coc", "Code des obligations et des contrats", /code des obligations et des contrats/i, "code-obligations-contrats"),
  t("ccm", "Code de commerce maritime", /code de commerce maritime/i, "code-commerce-maritime"),
  t("csc", "Code des sociétés commerciales", /code des sociétés commerciales/i),
  t("cpcc", "Code de procédure civile et commerciale", /code de procédure civile et commerciale/i),
  t("arbitrage", "Code de l'arbitrage", /code de l'arbitrage|loi n° 93-42/i),
  t("aero", "Code de l'aéronautique civile", /code de l'aéronautique civile/i),
  t("penal", "Code pénal", /code pénal/i),
  t("irpp", "Code de l'impôt sur le revenu et de l'impôt sur les sociétés", /code de l'(?:impôt|IRPP)/i, "code-irpp-is"),
  t("enreg", "Code des droits d'enregistrement et de timbre", /code des droits d'enregistrement/i),
  t("deonto", "Code de déontologie de l'agent d'assurance", /code de déontologie de l'agent/i, "code-des-regles-deontologiques-de-lagent-dassuranc-d5a8ec"),
  t("traite-agent", "Traité de nomination type des agents", /traité (?:de nomination )?type/i, "traite-de-nomination-type-fdba74"),
  t("a1993", "Arrêté du 2 janvier 1993, branches d'assurance", /arrêté du (?:ministre des finances du )?2 janvier 1993/i, "arrete-1993-01-02-art1"),
  t("a2001", "Arrêté du 27 février 2001, provisions et placements", /arrêté du (?:ministre des finances du )?27 février 2001/i, "arrete-2001-02-27-art1"),
  t("a2001-11", "Arrêté du 22 novembre 2001", /arrêté du 22 novembre 2001/i, "arrete-2001-11-22-art1"),
  t("a2002", "Arrêté du 8 août 2002, vente par les banques et la Poste", /arrêté du (?:ministre des finances du )?8 août 2002/i, "arrete-2002-08-08-art1"),
  t("a2022", "Arrêté du 15 mars 2022, takaful", /arrêté (?:de la ministre des finances )?du 15 mars 2022/i, "arrete-2022-03-15"),
  t("d2002-544", "Décret n° 2002-544 du 5 mars 2002, experts", loi("2002-544"), "decret-2002-543-art1"),
  t("d2006-873", "Décret n° 2006-873 du 27 mars 2006, plafond de l'assurance obligatoire", loi("2006-873")),
  t("d2006-1477", "Décret n° 2006-1477 du 30 mai 2006, handicap", loi("2006-1477")),
  t("d2014-1039", "Décret n° 2014-1039 du 13 mars 2014, marchés publics", loi("2014-1039")),
  t("d2019-54", "Décret n° 2019-54, bénéficiaire effectif", loi("2019-54"), "decret-2019-54"),
  t("d1931", "Décret du 26 mars 1931", /décret du 26 mars 1931/i, "decret-1931-03-26"),
  t("bm2019", "Décision du 8 mai 2019, bonus-malus", /décision du 8 mai 2019/i, "decision-2019-05-08"),
  t("c2017", "Circulaire n° 1/2017, tarif automobile", /circulaire (?:n° 1\/2017|de 2017)/i, "circulaire-2017-1"),
  t("r2018-2", "Règlement du CGA n° 2 de 2018", cga("règlement", 2, 2018, "2 du 2 avril 2018"), "reglement-2018-2"),
  t("r2018-3", "Règlement du CGA n° 3 de 2018", cga("règlement", 3, 2018), "reglement-2018-3"),
  t("r2019-2", "Règlement du CGA n° 2 de 2019, blanchiment", cga("règlement", 2, 2019), "reglement-2019-2"),
  t("r2021-1", "Règlement du CGA n° 1 de 2021", cga("règlement", 1, 2021), "reglement-2021-1"),
  t("r2022-1", "Règlement du CGA n° 1 de 2022", cga("règlement", 1, 2022), "reglement-2022-1"),
  t("r2022-2", "Règlement du CGA n° 2 de 2022, agents", cga("règlement", 2, 2022), "reglement-2022-2"),
  t("r2022-3", "Règlement du CGA n° 3 de 2022, bancassurance", cga("règlement", 3, 2022), "reglement-2022-3"),
  t("r2023-1", "Règlement du CGA n° 1 de 2023", cga("règlement", 1, 2023), "reglement-2023-1"),
  t("r2025-2", "Règlement du CGA n° 2 de 2025", cga("règlement", 2, 2025), "reglement-2025-2"),
  t("r2025-3", "Règlement du CGA n° 3 de 2025", cga("règlement", 3, 2025), "reglement-2025-3"),
  t("d2016-1", "Décision du CGA n° 1 de 2016, gouvernance", cga("décision", 1, 2016), "decision-2016-1"),
  t("d2020-1", "Décision du CGA n° 1 de 2020", cga("décision", 1, 2020), "decision-2020-1"),
  t("d2021-1", "Décision du CGA n° 1 de 2021, créances impayées", cga("décision", 1, 2021), "decision-2021-1"),
  t("ctaf", "Décision de la CTAF n° 2017-02", /décision de la CTAF n° 2017-02/i, "decision-2017-2"),
  ...[["26", "présentation des états financiers"], ["27", "contrôle interne et organisation comptable"], ["28", "revenus"], ["29", "provisions techniques"], ["30", "charges techniques"], ["31", "placements"]]
    .map(([n, x]) => t(`nc${n}`, `Norme comptable NC ${n}, ${x}`, new RegExp(`NC ${n}(?!\\d)`), `norme-${n}`)),
  t("ftusa-ida", "Convention hors IDA de la FTUSA, 17 décembre 1993", /convention hors IDA|^convention signée en 1993/i),
  t("cleiss", "Convention franco-tunisienne de sécurité sociale, 26 juin 2003", /convention générale du 26 juin 2003/i),
  t("visa", "Règlement européen n° 810/2009, visas", /règlement \(CE\) n° 810\/2009/i, undefined, true),
  t("s2", "Directive européenne 2009/138/CE, Solvabilité II", /directive 2009\/138/i, undefined, true),
  t("aeva", "Automated and Electric Vehicles Act 2018, Royaume-Uni", /Automated and Electric Vehicles Act/i, undefined, true),
];
const PAR_ID = new Map(TEXTES.map((x) => [x.id, x]));
export const texteCite = (id: string) => PAR_ID.get(id)!;

/** Texte sous-entendu : pour tout un chapitre, une section, ou un article précis d'une section. */
const SOUS_ENTENDU: Record<string, string> = {
  accidentstravail: "94-28", navires: "ccm", avions: "aero", appeloffres: "d2014-1039",
  "responsabilites#sante": "2024-32", "caution#trois": "coc", "caution#solidaire": "coc", "caution#marche": "d2014-1039", "dirigeants#responsable": "csc",
  "prime#quittance@4": "c2017", "vie#fiscalite@38": "irpp", "proces#tribunal@201": "cpcc",
  "comptabilite#arrieres@5": "d2021-1", "comptabilite#arrieres@12": "irpp", "conformite#audit@11": "traite-agent",
};

const NUM = String.raw`(?:premier|\d+)(?:er)?(?: (?:bis|ter|quater))?`;
const ARTICLES = new RegExp(String.raw`(?<![\p{L}\d])articles? (${NUM}(?:(?:, | et | à | ou )${NUM})*)(?![\p{L}\d]|\s?%)`, "giu");
const nombres = (s: string): string[] => {
  const out: string[] = [];
  const re = new RegExp(`(, | et | à | ou )?(${NUM})`, "g");
  for (const m of s.matchAll(re)) {
    const n = m[2] === "premier" ? "1" : m[2]!.replace(/er$/, "");
    // « 48 à 54 » : tous les articles de la suite
    if (m[1] === " à " && /^\d+$/.test(n) && /^\d+$/.test(out.at(-1) ?? "")) for (let k = Number(out.at(-1)) + 1; k < Number(n); k++) out.push(String(k));
    out.push(n);
  }
  return out;
};
/** Toutes les phrases d'un bloc, sans ses clés techniques. */
const phrases = (x: unknown, cle = ""): string[] =>
  typeof x === "string" ? (["t", "texte", "id", "terme", "unite", "c"].includes(cle) && !/ /.test(x) ? [] : [x])
    : Array.isArray(x) ? (x.every((y) => typeof y === "string") && cle !== "items" ? [x.join(" | ")] : x.flatMap((y) => phrases(y, cle)))
      : x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => phrases(v, k)) : [];
const nommes = (s: string) => TEXTES.flatMap((x) => [...s.matchAll(new RegExp(x.re.source, `${x.re.flags}g`))].map((m) => ({ id: x.id, a: m.index, b: m.index + m[0].length }))).sort((p, q) => p.a - q.a);

export interface Citation { c: string; s: string; texte: string; /** absent : le texte est cité sans article */ article?: string; extrait: string }
const loi8088 = (id: string, n?: string) => (id === "80-88" && (n === "29" || n === "30") ? `80-88-${n}` : id);

function dansBloc(c: string, s: string, b: Bloc): Citation[] {
  const out: Citation[] = [];
  const encadre = b.t === "loi" ? nommes(b.ref)[0]?.id : undefined;
  for (const x of phrases(b)) {
    const noms = nommes(x), pris = new Set<number>();
    for (const m of x.matchAll(ARTICLES)) {
      const a = m.index, z = a + m[0].length;
      const apres = noms.find((k) => k.a >= z && /^(?:,? et [^.;|]{0,12})?\)? (?:du |de la |de l'|de )$/.test(x.slice(z, k.a)));
      const avant = noms.filter((k) => k.b <= a && /^(?: \(|[^.;|(]*)$/.test(x.slice(k.b, a)) && a - k.b < 45).at(-1);
      const court = /^ du code(?![\p{L} ]*(?:des|de))/u.test(x.slice(z)) ? "ca" : undefined;
      const nom = apres ?? (court ? undefined : avant);
      if (nom) pris.add(nom.a);
      for (const n of nombres(m[1]!)) {
        const id = nom?.id ?? court ?? SOUS_ENTENDU[`${c}#${s}@${n}`] ?? encadre ?? SOUS_ENTENDU[`${c}#${s}`] ?? SOUS_ENTENDU[c] ?? "ca";
        out.push({ c, s, texte: loi8088(id, n), ...(id !== "80-88" && { article: n }), extrait: x.slice(Math.max(0, a - 60), z + 40) });
      }
    }
    for (const k of noms) if (!pris.has(k.a)) out.push({ c, s, texte: k.id, extrait: x.slice(Math.max(0, k.a - 40), k.b + 40) });
  }
  return out;
}

/** Articles cités à titre d'exemple d'écriture, ou qui n'appartiennent à aucun texte. */
const FICTIFS = new Set(["appeloffres#lire@14", "accueil#telephone@9"]);
export const citations = (): Citation[] => IDS.flatMap((c) => lireChapitre(c).sections.flatMap((s) => s.blocs.filter((b) => b.t !== "bilan").flatMap((b) => dansBloc(c, s.id, b)))).filter((x) => !FICTIFS.has(`${x.c}#${x.s}@${x.article}`));

const blocs = new Map<string, { b: RegBlock[]; ancres: string[] } | null>();
const lireTexte = (page: string) => {
  if (!blocs.has(page)) {
    const f = ["fr", "ar"].map((l) => join(process.cwd(), "public/textes", `${page}.${l}.json`)).find(existsSync);
    const b = f ? (JSON.parse(readFileSync(f, "utf8")) as { blocs: RegBlock[] }).blocs : null;
    blocs.set(page, b && { b, ancres: blockAnchors(b) });
  }
  return blocs.get(page)!;
};
/** Adresse d'un article sur le site ; sans repère sûr dans le texte lu, l'adresse du texte. `null` : le texte n'est pas sur le site. */
export function adresseArticle(id: string, article?: string): string | null {
  const { page } = texteCite(id);
  if (!page) return null;
  const base = `reglementation/${page}/`, lu = article ? lireTexte(page) : null;
  if (!lu) return base;
  // le recueil du code commence par la loi de 1992, qui a ses propres articles 1 à 5
  const depart = id === "ca" ? lu.b.findIndex((y) => /CODE DES ASSURANCES\s*$/.test(y.x)) + 1 : 0;
  const plat = (n?: string | null) => (n ?? "").replace(/^0+(?=\d)/, "");
  const parNumero = lu.b.findIndex((y, i) => i >= depart && plat(y.num) === article);
  const i = parNumero >= 0 ? parNumero : lu.b.findIndex((y) => new RegExp(`(?<!\\p{L})Article ${article} ?\\(`, "u").test(y.x));
  return i >= 0 ? `${base}#${lu.ancres[i]}` : base;
}
