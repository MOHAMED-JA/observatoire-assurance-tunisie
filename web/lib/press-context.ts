/** Ce qui aide à lire une nouvelle : les chiffres publiés de la compagnie, et le chapitre du Grand Livre qui explique le sujet. */
import { numero, planDe } from "@/content/cours/plan";
import { fmtNumber, type SiteLocale } from "./format";
import { fill } from "./i18n-plus";
import type { PressItem } from "./press";
import { CONTEXT_TXT, type PressContext, type Repere } from "./press-context-txt";
import type { Understanding } from "./understand";

/** Premier sujet reconnu dans le titre, puis dans l'extrait. Sujet inconnu : aucun chapitre, plutôt qu'un lien au hasard. */
const SUJETS: [RegExp, string][] = [
  [/transfert du portefeuille|fusion|scission|liquidation judiciaire/i, "fusion"],
  [/blanchiment|\bBA\/FT\b|connaissance des relations/i, "conformite"],
  [/contrat de liquidité|dividende/i, "valorisation"],
  [/administrateur|commissaire aux comptes/i, "gouvernance"],
  [/arrêté les états financiers|états financiers/i, "comptes"],
  [/assurance transport|interopérabilité.*douane|douane.*transport/i, "transport"],
  [/experts? d.assurance|commissaires? d.avaries/i, "expert"],
  [/service client/i, "accueil"],
  [/licence|étudiants/i, "metiers"],
  [/constat|accidents? de la route|prévention routière|البطاقة البرتقالية/i, "sinistre"],
  [/actuaire/i, "actuariat"],
  [/externalisation|évaluation des risques/i, "risques"],
  [/collecte automatique|système d.information/i, "systemes"],
  [/assurance vie|protection sociale/i, "vie"],
  [/appel d.offres|consultation n/i, "appeloffres"],
  [/rapport annuel|marché tunisien/i, "marche"],
];
export function chapitrePour(n: Pick<PressItem, "titre" | "extrait">): string | null {
  for (const texte of [n.titre, n.extrait ?? ""]) for (const [re, id] of SUJETS) if (re.test(texte)) return id;
  return null;
}

/** Trois repères au plus, chacun avec son exercice ; un chiffre absent n'est pas affiché. */
export function reperes(u: Understanding, locale: SiteLocale): Repere[] {
  const t = CONTEXT_TXT[locale], out: Repere[] = [];
  const md = (v: number) => fill(t.md, { v: `${v < 0 ? "−" : ""}${fmtNumber(Math.abs(v), locale, 1)}` });
  if (u.size) out.push({ label: fill(t.primes, { y: u.size.annee }), nom: md(u.size.primes) });
  if (u.size?.share != null) out.push({ label: fill(t.part, { y: u.size.annee }), nom: `${fmtNumber(u.size.share, locale, 1)}${locale === "en" ? "%" : "\u00a0%"}` });
  if (u.result) out.push({ label: fill(t.net, { y: u.result.annee }), nom: md(u.result.net) });
  return out;
}

export function pressContext(n: PressItem, locale: SiteLocale, societe: (id: number) => { nom: string; u: Understanding } | null): PressContext {
  const s = n.societe_id === undefined ? null : societe(n.societe_id);
  const id = chapitrePour(n);
  const r = s ? reperes(s.u, locale) : [];
  return {
    ...(s && r.length ? { societe: { id: n.societe_id!, nom: s.nom, reperes: r } } : {}),
    ...(id ? { chapitre: { id, n: numero(id), titre: planDe(id).titre } } : {}),
  };
}
