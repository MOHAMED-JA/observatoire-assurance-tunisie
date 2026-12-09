// Construction de la base de l'assistant à partir des JSON publiés (fonction pure, testée sur les vraies données).
import { AR_ALIASES, type Kb } from "./assistant";
import type { Agents, Analysis, Company, Market, Rate } from "./types";

export function buildKb(companies: Company[], analysis: Analysis, market: Market, agents: Agents, rates: Record<string, Rate>): Kb {
  const ef: Kb["ef"] = {};
  for (const s of analysis.societes) {
    for (const e of s.exercices) {
      const postes: Record<string, string> = {};
      for (const k of ["CA", "RN", "RT", "CP", "TA"]) { const v = e.postes[k]?.valeur; if (v != null) postes[k] = v; }
      if (Object.keys(postes).length) (ef[String(s.company_id)] ??= {})[String(e.annee)] = { postes, url: e.url_document };
    }
  }
  const conc = market.concentration;
  const parts = [...conc.annees].sort((a, b) => b.annee - a.annee).map((a) => ({
    annee: a.annee, url: conc.url_document ?? "", nb: a.nb_societes,
    parts: [...a.parts].sort((x, y) => Number(y.part_pct) - Number(x.part_pct)).map((p) => ({ id: p.company_id, mdt: p.valeur_mdt, pct: p.part_pct })),
  }));
  const marche = (market.series["primes_nettes_marche.total"]?.serie ?? []).map((p) => ({ annee: p.periode, valeur: p.valeur, url: p.url_document }));
  const ag = agents.annee !== null && agents.gouvernorats && agents.societes ? {
    annee: agents.annee, url: agents.url_document ?? "", page: agents.page ?? 1, total: agents.total ?? 0,
    gouv: agents.gouvernorats.map((g) => ({ code: g.code, fr: g.nom_fr, ar: g.nom_ar, total: g.total })),
    societes: agents.societes.map((s) => ({ id: s.company_id, nom: s.nom_publie, total: s.total })),
  } : null;
  const taux = Object.values(rates).filter((r) => r.derniere).map((r) => ({
    code: r.code, fr: r.libelle_fr, ar: r.libelle_ar, unite: r.unite, date: r.derniere!.date, valeur: r.derniere!.valeur, url: r.derniere!.url_document ?? "",
  }));
  return {
    companies: companies.map((c) => ({ id: c.id, nom: c.nom, keys: [c.cle, c.nom, ...c.alias, ...(AR_ALIASES[c.cle] ?? [])] })),
    ef, parts, marche, agents: ag, taux,
  };
}
