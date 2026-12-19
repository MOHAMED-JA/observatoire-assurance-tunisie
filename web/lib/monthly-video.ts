// Vidéo du mois : scénario (scènes, chiffres, texte de la voix off) calculé à partir des données publiées.
// Fonction pure, testée ; la page /video/scenario.json la sert au script de rendu (scripts/monthly-video.mjs).
// Rien n'est inventé : une scène sans donnée est retirée, et un mois sans publication le dit.

export interface VideoInput {
  primes: { annee: number; valeur: number; url: string; page: number | null }[];          // millions de dinars
  penetration: { annee: number; valeur: number; url: string; page: number | null } | null;  // % du PIB
  top: { annee: number; url: string; page: number | null; societes: { nom: string; part: number; couleur: string }[] } | null;
  rates: { code: string; libelle: string; valeur: number; date: string; url: string }[];
  events: { type: string; nom: string; annee: number | null; trimestre: number | null; publie: string | null; url: string }[];
  feature: { key: string; titre: string; desc: string; path: string };
  sourceId: string;
}

export type VideoScene =
  | { id: "intro"; voix: string; mois: string }
  | { id: "primes"; voix: string; annee: number; valeur: number; croissance: number | null; serie: { annee: number; valeur: number }[]; source: string }
  | { id: "top"; voix: string; annee: number; societes: { nom: string; part: number; couleur: string }[]; source: string }
  | { id: "indicateurs"; voix: string; cartes: { libelle: string; valeur: number; unite: string; note: string }[] }
  | { id: "nouveautes"; voix: string; total: number; recentes: boolean; depuis?: string; lignes: string[] }
  | { id: "decouvrir"; voix: string; titre: string; desc: string; capture: string }
  | { id: "outro"; voix: string; url: string };

export interface VideoScenario {
  mois: string;            // AAAA-MM couvert par la vidéo
  libelle: string;         // « décembre 2026 »
  genere_le: string;
  periode: { du: string; au: string };
  titre: string;
  scenes: VideoScene[];
  captures: { id: string; path: string }[];
  sources: { libelle: string; url: string }[];
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const TYPES: Record<string, string> = { indicateurs: "indicateurs trimestriels", etats: "états financiers annuels", etats_semestre: "états financiers semestriels", rapport: "rapports", actualite: "actualités" };

/** Pages présentées à tour de rôle dans la scène « À découvrir » (une par mois). */
export const FEATURES = ["galaxy", "time", "graph", "fan", "ar3d", "control", "benchmark", "agents", "story", "learn"] as const;
export const featureOfMonth = (mois: string) => FEATURES[(Number(mois.slice(0, 4)) * 12 + Number(mois.slice(5, 7)) - 1) % FEATURES.length]!;

/** Mois couvert : le mois précédent pendant la première semaine (vidéo du 1er), sinon le mois en cours jusqu'à ce jour. */
export function coveredMonth(now: Date): { mois: string; du: Date; au: Date } {
  const y = now.getUTCFullYear(), m = now.getUTCMonth();
  if (now.getUTCDate() <= 7) {
    const du = new Date(Date.UTC(y, m - 1, 1));
    return { mois: du.toISOString().slice(0, 7), du, au: new Date(Date.UTC(y, m, 1) - 1) };
  }
  return { mois: now.toISOString().slice(0, 7), du: new Date(Date.UTC(y, m, 1)), au: now };
}

/** Nombre lu par la voix : virgule décimale, sans séparateur de milliers (la synthèse vocale le lit en toutes lettres). */
export function spoken(v: number, digits: number): string {
  return String(Number(v.toFixed(digits))).replace(".", ",");
}

/** Nom lisible par la voix : « ASSURANCES BIAT » → « Assurances Biat », sigles courts épelés (« GAT » → « G.A.T. »). */
export function spokenName(nom: string): string {
  return nom.split(/\s+/).map((w) => (/^[A-Z]{2,3}$/.test(w) ? w.split("").join(".") + "." : /^[A-ZÉÈ'-]+$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w)).join(" ");
}

/** « au 18 décembre 2026 », ou « novembre 2026 » pour un indice mensuel. */
export function dateNote(iso: string, monthly: boolean): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return monthly ? `${MOIS[m! - 1]} ${y}` : `au ${d === 1 ? "1er" : d} ${MOIS[m! - 1]} ${y}`;
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs.at(-1)}`);

export function buildScenario(input: VideoInput, now: Date, siteUrl: string): VideoScenario {
  const { mois, du, au } = coveredMonth(now);
  const libelle = `${MOIS[Number(mois.slice(5, 7)) - 1]} ${mois.slice(0, 4)}`;
  const scenes: VideoScene[] = [];
  const sources = new Map<string, string>();
  scenes.push({ id: "intro", mois: libelle, voix: `L'assurance en Tunisie : le point de ${libelle}, d'après les chiffres officiels.` });

  const pr = [...input.primes].sort((a, b) => a.annee - b.annee);
  const last = pr.at(-1), prev = pr.find((p) => last && p.annee === last.annee - 1);
  if (last) {
    const g = prev ? (last.valeur / prev.valeur - 1) * 100 : null;
    const sens = g === null ? "" : g >= 0 ? `, en hausse de ${spoken(g, 1)} pour cent sur un an` : `, en baisse de ${spoken(-g, 1)} pour cent sur un an`;
    scenes.push({ id: "primes", annee: last.annee, valeur: last.valeur, croissance: g, serie: pr.slice(-10).map(({ annee, valeur }) => ({ annee, valeur })), source: `FTUSA, données ${last.annee}`,
      voix: `En ${last.annee}, les primes du secteur ont atteint ${spoken(last.valeur, 0)} millions de dinars${sens}.` });
    sources.set(`FTUSA, primes du secteur ${last.annee}`, last.url);
  }

  const top = input.top;
  if (top && top.societes.length >= 3) {
    const s = [...top.societes].sort((a, b) => b.part - a.part).slice(0, 6);
    scenes.push({ id: "top", annee: top.annee, societes: s, source: `FTUSA, parts de marché ${top.annee}`,
      voix: `${spokenName(s[0]!.nom)} est en tête avec ${spoken(s[0]!.part, 1)} pour cent du marché, devant ${spokenName(s[1]!.nom)} et ${spokenName(s[2]!.nom)}.` });
    sources.set(`FTUSA, parts de marché ${top.annee}`, top.url);
  }

  const cartes: { libelle: string; valeur: number; unite: string; note: string }[] = [];
  const phrases: string[] = [];
  if (input.penetration) {
    cartes.push({ libelle: "Pénétration de l'assurance", valeur: input.penetration.valeur, unite: "% du PIB", note: String(input.penetration.annee) });
    phrases.push(`L'assurance pèse ${spoken(input.penetration.valeur, 2)} pour cent du PIB.`);
    sources.set(`FTUSA, pénétration ${input.penetration.annee}`, input.penetration.url);
  }
  const rate = (c: string) => input.rates.find((r) => r.code === c);
  const td = rate("TAUX_DIRECTEUR"), ipc = rate("IPC_GLISSEMENT");
  for (const r of [td, ipc]) if (r) { cartes.push({ libelle: r.libelle, valeur: r.valeur, unite: "%", note: dateNote(r.date, r.code === "IPC_GLISSEMENT") }); sources.set(r.libelle, r.url); }
  if (td && ipc) phrases.push(`Taux directeur : ${spoken(td.valeur, 2)} pour cent. Inflation : ${spoken(ipc.valeur, 1)} pour cent sur un an.`);
  else if (td) phrases.push(`Le taux directeur est à ${spoken(td.valeur, 2)} pour cent.`);
  else if (ipc) phrases.push(`L'inflation est à ${spoken(ipc.valeur, 1)} pour cent sur un an.`);
  if (cartes.length) scenes.push({ id: "indicateurs", cartes, voix: phrases.join(" ") });

  // nouveautés : publications officielles parues pendant le mois couvert (date de publication, pas de collecte) ;
  // s'il n'y en a pas, la vidéo le dit et rappelle les dernières parues, avec leur date
  const dated = input.events.filter((e) => e.publie).sort((x, y) => y.publie!.localeCompare(x.publie!));
  const inMonth = dated.filter((e) => new Date(e.publie!) >= du && new Date(e.publie!) <= au);
  const label = (e: VideoInput["events"][number]) => e.type === "indicateurs" && e.trimestre && e.annee
    ? `les indicateurs du ${e.trimestre === 1 ? "1er" : `${e.trimestre}e`} trimestre ${e.annee}` : `les ${TYPES[e.type] ?? e.type}${e.annee ? ` ${e.annee}` : ""}`;
  const groupsOf = (evs: typeof dated) => {
    const g = new Map<string, { n: number; label: string; date: string }>();
    for (const e of evs) { const k = label(e); const x = g.get(k) ?? { n: 0, label: k, date: e.publie! }; x.n++; g.set(k, x); }
    return [...g.values()].sort((x, y) => y.n - x.n);
  };
  const phrase = (x: { n: number; label: string }) => `${x.n} ${x.n > 1 ? "compagnies ont" : "compagnie a"} publié ${x.label}`;
  const short = (e: VideoInput["events"][number]) => `${e.nom} — ${e.type === "indicateurs" && e.trimestre ? `indicateurs T${e.trimestre} ${e.annee}` : `${TYPES[e.type] ?? e.type}${e.annee ? ` ${e.annee}` : ""}`}`;
  if (inMonth.length) {
    scenes.push({ id: "nouveautes", total: inMonth.length, recentes: false, lignes: inMonth.slice(0, 6).map(short),
      voix: `Ce mois-ci, ${list(groupsOf(inMonth).slice(0, 3).map(phrase))}.` });
  } else if (dated.length) {
    const lastDate = dated[0]!.publie!.slice(0, 7);
    const recent = dated.filter((e) => e.publie!.startsWith(lastDate));
    const [m1, y1] = [MOIS[Number(lastDate.slice(5, 7)) - 1], lastDate.slice(0, 4)];
    scenes.push({ id: "nouveautes", total: 0, recentes: true, depuis: `${m1} ${y1}`, lignes: recent.slice(0, 6).map(short),
      voix: `Aucune publication officielle datée de ce mois-ci. Les dernières, en ${m1} ${y1} : ${list(groupsOf(recent).slice(0, 1).map(phrase))}.` });
  }

  const f = input.feature;
  scenes.push({ id: "decouvrir", titre: f.titre, desc: f.desc, capture: "feature", voix: `À découvrir sur le site : ${f.titre}. ${f.desc}.` });
  scenes.push({ id: "outro", url: siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""), voix: "Toutes les données et leurs sources sont sur l'Observatoire Assurance Tunisie." });

  return {
    mois, libelle, genere_le: now.toISOString(), periode: { du: du.toISOString().slice(0, 10), au: au.toISOString().slice(0, 10) },
    titre: `L'assurance en Tunisie — ${libelle}`, scenes,
    captures: [{ id: "feature", path: `/fr/${f.path}` }, { id: "nouveautes", path: "/fr/nouveautes/" }, { id: "marche", path: "/fr/marche/" }],
    sources: [...sources].map(([libelle, url]) => ({ libelle, url })),
  };
}
