// Données de la vidéo du mois (côté serveur) : chiffres FTUSA, taux BCT/INS, publications détectées, page à découvrir.
import "server-only";
import { arBars } from "./ar-data";
import { getChanges, getCompanies, getMarket, getRates } from "./data";
import { toNumber } from "./format";
import { getDict } from "./i18n";
import { buildScenario, coveredMonth, featureOfMonth, type VideoScenario } from "./monthly-video";
import { PATHS } from "./nav";
import { SITE_URL } from "./seo";

export function videoScenario(now = new Date(process.env.VIDEO_DATE ?? Date.now())): VideoScenario {
  const sec = getMarket().secteur;
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const num = (v: string | null | undefined) => toNumber(v ?? null);
  const primes = (sec?.primes_totales_md ?? []).flatMap((p) => { const v = num(p.valeur); return v === null ? [] : [{ annee: p.annee, valeur: v, url: p.url, page: p.page }]; });
  const pen = sec?.penetration.at(-1);
  const penV = num(pen?.valeur);
  const lastYear = sec?.parts.at(-1)?.annee;
  const bars = lastYear ? arBars(lastYear) : null;
  const rates = Object.values(getRates()).flatMap((r) => {
    const v = num(r.derniere?.valeur);
    return r.derniere && v !== null ? [{ code: r.code, libelle: r.code === "TAUX_DIRECTEUR" ? "Taux directeur (BCT)" : r.code === "IPC_GLISSEMENT" ? "Inflation sur un an (INS)" : r.libelle_fr, valeur: v, date: r.derniere.date, url: r.derniere.url_document }] : [];
  });
  const key = featureOfMonth(coveredMonth(now).mois);
  const d = getDict("fr");
  return buildScenario({
    primes,
    penetration: pen && penV !== null ? { annee: pen.annee, valeur: penV, url: pen.url, page: pen.page } : null,
    top: bars && lastYear ? { annee: lastYear, url: bars.url, page: bars.page, societes: bars.bars.map((b) => ({ nom: b.nom, part: b.part, couleur: b.couleur })) } : null,
    rates,
    events: getChanges().evenements.map((e) => ({ type: e.type, nom: (e.company_id !== null ? names.get(e.company_id) : undefined) ?? e.source_id.toUpperCase(),
      annee: e.annee ?? null, trimestre: e.trimestre ?? null, publie: e.date, url: e.url })),
    feature: { key, titre: d.nav[key], desc: d.navDesc[key as keyof typeof d.navDesc] ?? "", path: PATHS[key] },
    sourceId: sec?.source_id ?? "ftusa_secteur",
  }, now, SITE_URL);
}
