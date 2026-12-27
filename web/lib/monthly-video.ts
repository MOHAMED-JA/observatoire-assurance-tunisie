// Vidéo du mois : scénario (scènes, chiffres, texte de la voix off) calculé à partir des données publiées.
// Fonction pure, testée ; la page /video/scenario.json la sert au script de rendu (scripts/monthly-video.mjs).
// Rien n'est inventé : une scène sans donnée est retirée, et un mois sans publication le dit.

/** Une tuile de chiffre : libellé court, valeur, unité, précision. */
export interface Tuile { libelle: string; valeur: number; decimales: number; unite: string; note: string }
/** Une ligne de classement en barres. */
export interface Barre { nom: string; valeur: number; etiquette: string; note?: string; couleur?: string; variation?: number | null }
/** v null : année sans donnée publiée, laissée vide dans le graphique. */
export interface Point { x: string; v: number | null }
/** Page d'une branche : courbe des dix dernières années et tuiles. */
export interface BrancheInput { annee: number; url: string; serie: { annee: number; valeur: number }[]; croissance: number | null }

export type Ratio = { valeur: number; n: number } | null;

export interface VideoInput {
  primes: { annee: number; valeur: number; url: string; page: number | null }[];          // millions de dinars
  penetration: { annee: number; valeur: number; url: string; page: number | null } | null;  // % du PIB
  top: { annee: number; url: string; page: number | null; societes: { nom: string; part: number; couleur: string }[] } | null;
  rates: { code: string; libelle: string; valeur: number; date: string; url: string }[];
  /** organisme : publication du CGA ou de la FTUSA, pas d'une compagnie */
  events: { organisme?: boolean; type: string; nom: string; annee: number | null; trimestre: number | null; publie: string | null; url: string }[];
  /** primes par habitant (dinars) et concentration du dernier exercice */
  parHabitant?: { annee: number; valeur: number } | null;
  concentration?: { cr3: number; hhi: number; societes: number } | null;
  /** affaires directes par branche, en millions de dinars (`dit` : nom avec son article, pour la voix) */
  branches?: { annee: number; url: string; lignes: { nom: string; dit: string; mdt: number; part: number; croissance: number | null }[] } | null;
  auto?: (BrancheInput & { sp: number | null; combine: number | null; primeMoyenne: number | null; accidents: number | null; tues: number | null }) | null;
  vie?: (BrancheInput & { prestations: number | null; epargne: number | null; epargnePrec: number | null }) | null;
  sante?: (BrancheInput & { part: number | null; premiere: { nom: string; part: number } | null; sp: { annee: number; valeur: number; n: number } | null }) | null;
  /** ratios du secteur, chacun avec le nombre de sociétés qui le publient */
  resultats?: { annee: number; url: string; roe: Ratio; sp: Ratio; combine: Ratio; placements: Ratio } | null;
  /** sociétés d'assurance cotées : primes émises cumulées depuis janvier (millions de dinars), réassureur à part */
  trimestre?: { annee: number; trimestre: number; url: string; lignes: { nom: string; mdt: number; prec: number; couleur: string }[] } | null;
  agents?: { annee: number; url: string; total: number; prec: { annee: number; total: number } | null; gouvernorats: { code: string; nom: string; total: number }[] } | null;
  maghreb?: { url: string; pays: { nom: string; serie: { annee: number; valeur: number }[] }[] } | null;
  /** historique mensuel du taux directeur (dernière valeur de chaque mois) */
  tauxHistorique?: Point[];
  reglementation?: { total: number; loi: { annee: number; url: string; articles: number; assurance: { n: number; themes: string[] }[] } | null } | null;
  feature: { key: string; titre: string; desc: string; path: string };
  sourceId: string;
}

/** Scène sans texte affichable ; `type` choisit le dessin (video/studio.js), `chapitre` nomme la scène dans la page. */
type Contenu =
  | { type: "intro"; mois: string }
  | { type: "sommaire"; lignes: string[] }
  | { type: "primes"; annee: number; valeur: number; croissance: number | null; parHabitant: number | null; serie: { annee: number; valeur: number }[]; source: string }
  | { type: "barres"; sur: string; titre: string; barres: Barre[]; pied: string | null; source: string }
  | { type: "fiche"; sur: string; titre: string; serieTitre: string; serie: Point[]; forme: "barres" | "ligne"; tuiles: Tuile[]; source: string }
  | { type: "tuiles"; sur: string; titre: string; cartes: Tuile[]; pied: string | null; source: string }
  | { type: "carte"; titre: string; total: number; gouvernorats: { code: string; nom: string; total: number }[]; source: string }
  | { type: "lignes"; sur: string; titre: string; unite: string; annees: number[]; pays: { nom: string; valeurs: (number | null)[] }[]; source: string }
  | { type: "liste"; sur: string; titre: string; lignes: string[]; capture: string; source: string | null }
  | { type: "decouvrir"; titre: string; desc: string; capture: string }
  | { type: "outro"; url: string };
/** `voix` : texte lu par la synthèse (sigles épelés, « pour cent ») ; `texte` : le même, écrit normalement (sous-titres, page). */
export type VideoScene = { id: string; chapitre: string; voix: string; texte: string } & Contenu;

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
export const FEATURES = ["time", "graph", "fan", "city", "control", "benchmark", "agents", "story", "learn"] as const;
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

const ORDINAUX = ["premier", "deuxième", "troisième", "quatrième"];
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs.at(-1)}`);

/** Version écrite d'une phrase de la voix : « 11,1 % », « 4 243 millions », « GAT ». Une année reste telle quelle. */
export function readable(voix: string, noms: readonly string[] = []): string {
  const ecrit = [...noms].sort((a, b) => b.length - a.length).reduce((t, n) => t.replaceAll(spokenName(n), n), voix);
  return ecrit.replace(/ pour cent/g, "\u00a0%")
    .replace(/\b((?:[A-Z]\.){2,})(\s+[a-zà-ÿ,]|\s*$|[,;])?/g, (_, sigle: string, suite: string | undefined) => sigle.replace(/\./g, "") + (suite ?? ""))
    .replace(/\b\d{4,}\b/g, (n) => (Number(n) >= 1900 && Number(n) <= 2100 ? n : n.replace(/\B(?=(\d{3})+$)/g, "\u202f")));
}
/** « , en hausse de 11,1 pour cent », « , en baisse de … », ou rien sans comparaison. */
const evolution = (g: number | null | undefined, fin = " sur un an") => (g === null || g === undefined ? "" : `, en ${g >= 0 ? "hausse" : "baisse"} de ${spoken(Math.abs(g), 1)} pour cent${fin}`);
const signe = (g: number) => `${g >= 0 ? "+" : "−"}${fr(Math.abs(g), 1)} %`;
const fr = (v: number, d: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

export function buildScenario(input: VideoInput, now: Date, siteUrl: string): VideoScenario {
  const { mois, du, au } = coveredMonth(now);
  const libelle = `${MOIS[Number(mois.slice(5, 7)) - 1]} ${mois.slice(0, 4)}`;
  const scenes: VideoScene[] = [];
  const sources = new Map<string, string>();
  const noms = [...(input.top?.societes ?? []), ...(input.trimestre?.lignes ?? []), ...(input.sante?.premiere ? [input.sante.premiere] : []), { nom: "FTUSA" }].map((x) => x.nom);
  const add = (id: string, chapitre: string, voix: string, contenu: Contenu) => scenes.push({ id, chapitre, voix, texte: readable(voix, noms), ...contenu });
  const tuile = (libelle: string, valeur: number | null | undefined, decimales: number, unite: string, note: string): Tuile[] =>
    (valeur === null || valeur === undefined ? [] : [{ libelle, valeur, decimales, unite, note }]);

  add("intro", "Introduction", `L'assurance en Tunisie : le point de ${libelle}, d'après les chiffres officiels.`, { type: "intro", mois: libelle });

  // ——— le marché ———
  const pr = [...input.primes].sort((a, b) => a.annee - b.annee);
  const last = pr.at(-1), prev = pr.find((p) => last && p.annee === last.annee - 1);
  if (last) {
    const g = prev ? (last.valeur / prev.valeur - 1) * 100 : null;
    const serie = pr.slice(-10).map(({ annee, valeur }) => ({ annee, valeur }));
    const debut = serie[0]!;
    const parHab = input.parHabitant?.annee === last.annee ? input.parHabitant.valeur : null;
    const tcam = last.annee - debut.annee >= 5 ? ((last.valeur / debut.valeur) ** (1 / (last.annee - debut.annee)) - 1) * 100 : null;
    add("primes", "Le marché", `En ${last.annee}, les primes du secteur ont atteint ${spoken(last.valeur, 0)} millions de dinars${evolution(g)}.`
      + (parHab !== null ? ` Cela représente ${spoken(parHab, 0)} dinars par habitant.` : "")
      + (tcam !== null ? ` Depuis ${debut.annee}, le marché progresse en moyenne de ${spoken(tcam, 1)} pour cent par an.` : ""),
    { type: "primes", annee: last.annee, valeur: last.valeur, croissance: g, parHabitant: parHab, serie, source: `FTUSA, données ${last.annee}` });
    sources.set(`FTUSA, primes du secteur ${last.annee}`, last.url);
  }

  const top = input.top;
  if (top && top.societes.length >= 3) {
    const s = [...top.societes].sort((a, b) => b.part - a.part).slice(0, 8);
    const c = input.concentration;
    const niveau = !c ? "" : c.hhi < 1500 ? "peu concentré" : c.hhi <= 2500 ? "modérément concentré" : "très concentré";
    add("top", "Parts de marché", `${spokenName(s[0]!.nom)} est en tête avec ${spoken(s[0]!.part, 1)} pour cent du marché, devant ${spokenName(s[1]!.nom)} et ${spokenName(s[2]!.nom)}.`
      + (c ? ` À elles trois, elles réunissent ${spoken(c.cr3, 1)} pour cent des primes : le marché reste ${niveau}, avec ${c.societes} sociétés.` : ""),
    { type: "barres", sur: "Parts de marché", titre: `Les premières compagnies en ${top.annee}`, source: `FTUSA, parts de marché ${top.annee}`,
      barres: s.map((x) => ({ nom: x.nom, valeur: x.part, etiquette: `${fr(x.part, 1)} %`, couleur: x.couleur })),
      pied: c ? `Trois premières : ${fr(c.cr3, 1)} % des primes · indice de concentration HHI : ${fr(c.hhi, 0)} (${niveau}) · ${c.societes} sociétés` : null });
    sources.set(`FTUSA, parts de marché ${top.annee}`, top.url);
  }

  // ——— les branches ———
  const br = input.branches;
  if (br && br.lignes.length >= 3) {
    const l = [...br.lignes].sort((a, b) => b.mdt - a.mdt);
    const rapide = l.filter((x) => x.croissance !== null && x.part >= 5).sort((a, b) => b.croissance! - a.croissance!)[0];
    add("branches", "Les branches", `Par branche, ${l[0]!.dit} pèse ${spoken(l[0]!.part, 1)} pour cent des affaires directes. Viennent ensuite ${l[1]!.dit}, avec ${spoken(l[1]!.part, 1)} pour cent, et ${l[2]!.dit}, avec ${spoken(l[2]!.part, 1)} pour cent.`
      + (rapide && rapide.croissance! > 0 ? ` La plus forte hausse parmi les grandes branches : ${rapide.dit}, avec ${spoken(rapide.croissance!, 1)} pour cent de plus sur un an.` : ""),
    { type: "barres", sur: "Les branches", titre: `Primes par branche en ${br.annee}`, source: `FTUSA, affaires directes ${br.annee}`, pied: null,
      barres: l.slice(0, 8).map((x) => ({ nom: x.nom, valeur: x.mdt, etiquette: `${fr(x.mdt, 1)} MDT · ${fr(x.part, 1)} %`, variation: x.croissance })) });
    sources.set(`FTUSA, primes par branche ${br.annee}`, br.url);
  }
  /** dix dernières années, sans trou d'axe : une année sans donnée garde sa place, vide */
  const points = (s: { annee: number; valeur: number }[]): Point[] => {
    const fin = s.at(-1)!.annee, debut = Math.max(s[0]!.annee, fin - 9);
    return Array.from({ length: fin - debut + 1 }, (_, i) => ({ x: String(debut + i), v: s.find((p) => p.annee === debut + i)?.valeur ?? null }));
  };
  const derniere = (b: BrancheInput) => b.serie.at(-1)!.valeur;

  const au_ = input.auto;
  if (au_ && au_.serie.length) {
    add("auto", "Assurance automobile", `L'assurance automobile a encaissé ${spoken(derniere(au_), 0)} millions de dinars de primes en ${au_.annee}${evolution(au_.croissance)}.`
      + (au_.sp !== null ? ` Pour 100 dinars de primes acquises, ${spoken(au_.sp, 0)} dinars ont couvert les sinistres.` : "")
      + (au_.primeMoyenne !== null ? ` La prime moyenne est de ${spoken(au_.primeMoyenne, 0)} dinars par véhicule.` : ""),
    { type: "fiche", sur: "Automobile", titre: "La branche automobile", serieTitre: "Primes émises, millions de dinars", serie: points(au_.serie), forme: "barres", source: `FTUSA, rapport annuel, données ${au_.annee}`,
      tuiles: [...tuile("Sinistres / primes (S/P)", au_.sp, 1, "%", "des primes acquises"), ...tuile("Ratio combiné", au_.combine, 1, "%", "sinistres et frais"),
        ...tuile("Prime moyenne", au_.primeMoyenne, 0, "DT", "par véhicule du parc"), ...tuile("Accidents", au_.accidents, 0, "", au_.tues !== null ? `dont ${fr(au_.tues, 0)} tués` : "corporels")] });
    sources.set(`FTUSA, branche automobile ${au_.annee}`, au_.url);
  }
  const vi = input.vie;
  if (vi && vi.serie.length) {
    const gE = vi.epargne !== null && vi.epargnePrec ? (vi.epargne / vi.epargnePrec - 1) * 100 : null;
    add("vie", "Assurance vie", `L'assurance vie atteint ${spoken(derniere(vi), 0)} millions de dinars${evolution(vi.croissance)}.`
      + (vi.epargne !== null ? ` Les provisions mathématiques, c'est-à-dire l'épargne gérée pour les assurés, s'élèvent à ${spoken(vi.epargne, 0)} millions de dinars${evolution(gE, "")}.` : ""),
    { type: "fiche", sur: "Vie", titre: "L'épargne et la prévoyance", serieTitre: "Primes émises, millions de dinars", serie: points(vi.serie), forme: "barres", source: `FTUSA, rapport annuel, données ${vi.annee}`,
      tuiles: [...tuile("Primes", derniere(vi), 0, "MDT", vi.croissance !== null ? `${signe(vi.croissance)} sur un an` : String(vi.annee)), ...tuile("Prestations payées", vi.prestations, 0, "MDT", `en ${vi.annee}`),
        ...tuile("Épargne gérée", vi.epargne, 0, "MDT", "provisions mathématiques"), ...tuile("Hausse de l'épargne", gE !== null && gE >= 0 ? gE : null, 1, "%", "sur un an")] });
    sources.set(`FTUSA, assurance vie ${vi.annee}`, vi.url);
  }
  const sa = input.sante;
  if (sa && sa.serie.length) {
    add("sante", "Assurance santé", `La santé, surtout des contrats de groupe pour les salariés, pèse ${spoken(derniere(sa), 0)} millions de dinars${evolution(sa.croissance)}.`
      + (sa.premiere ? ` ${spokenName(sa.premiere.nom)} en est le premier assureur, avec ${spoken(sa.premiere.part, 1)} pour cent des primes de la branche.` : ""),
    { type: "fiche", sur: "Santé", titre: "Le groupe maladie", serieTitre: "Primes, millions de dinars", serie: points(sa.serie), forme: "barres", source: `FTUSA, affaires directes ${sa.annee}${sa.sp ? ` ; S/P : états financiers (CMF)` : ""}`,
      tuiles: [...tuile("Primes", derniere(sa), 0, "MDT", sa.croissance !== null ? `${signe(sa.croissance)} sur un an` : String(sa.annee)), ...tuile("Part du marché", sa.part, 1, "%", "des affaires directes"),
        ...(sa.premiere ? tuile("Premier assureur", sa.premiere.part, 1, "%", sa.premiere.nom) : []), ...(sa.sp ? tuile("Sinistres / primes (S/P)", sa.sp.valeur, 1, "%", `${sa.sp.n} sociétés, ${sa.sp.annee}`) : [])] });
    sources.set(`FTUSA, branche santé ${sa.annee}`, sa.url);
  }

  // ——— les comptes et l'année en cours ———
  const re = input.resultats;
  if (re) {
    const r = (libelle: string, x: Ratio) => (x ? tuile(libelle, x.valeur, 1, "%", `${x.n} sociétés`) : []);
    const cartes = [...r("Rendement des fonds propres (ROE)", re.roe), ...r("Sinistres / primes (S/P) brut", re.sp), ...r("Ratio combiné brut", re.combine), ...r("Rendement des placements", re.placements)];
    if (re.roe && cartes.length >= 2) {
      add("resultats", "La rentabilité", `Côté comptes, le rendement des fonds propres du secteur est de ${spoken(re.roe.valeur, 1)} pour cent en ${re.annee}, sur ${re.roe.n} sociétés.`
        + (re.combine ? ` Le ratio combiné est de ${spoken(re.combine.valeur, 1)} pour cent : ${Math.abs(re.combine.valeur - 100) < 0.5 ? "les primes couvrent tout juste les sinistres et les frais" : re.combine.valeur < 100 ? "les primes couvrent les sinistres et les frais" : "les primes ne suffisent pas à couvrir les sinistres et les frais"}.` : ""),
      { type: "tuiles", sur: "Rentabilité", titre: `Les comptes de ${re.annee}`, cartes, pied: "Calculs de l'observatoire sur les états financiers des sociétés qui publient chaque poste", source: `CMF, états financiers ${re.annee}` });
      sources.set(`CMF, états financiers ${re.annee}`, re.url);
    }
  }
  const tr = input.trimestre;
  if (tr && tr.lignes.length >= 3) {
    const l = [...tr.lignes].sort((a, b) => b.mdt - a.mdt);
    const total = l.reduce((a, x) => a + x.mdt, 0), avant = l.reduce((a, x) => a + x.prec, 0), g = (total / avant - 1) * 100;
    const meilleur = [...l].sort((a, b) => b.mdt / b.prec - a.mdt / a.prec)[0]!;
    const periode = tr.trimestre === 4 ? `l'année ${tr.annee}` : tr.trimestre === 1 ? `le premier trimestre ${tr.annee}` : `les ${tr.trimestre * 3} premiers mois de ${tr.annee}`;
    const gm = (meilleur.mdt / meilleur.prec - 1) * 100;
    add("trimestre", "L'année en cours", `Sur ${periode}, les ${l.length} assureurs cotés en bourse totalisent ${spoken(total, 0)} millions de dinars de primes${evolution(g, " sur un an")}.`
      + (gm > 0 ? ` La plus forte progression est celle de ${spokenName(meilleur.nom)} : ${spoken(gm, 1)} pour cent.` : ""),
    { type: "barres", sur: "Sociétés cotées", titre: `${periode.charAt(0).toUpperCase()}${periode.slice(1)}`, source: `CMF, indicateurs trimestriels T${tr.trimestre} ${tr.annee}`,
      barres: l.map((x) => ({ nom: x.nom, valeur: x.mdt, etiquette: `${fr(x.mdt, 1)} MDT`, couleur: x.couleur, variation: (x.mdt / x.prec - 1) * 100 })),
      pied: `Primes émises cumulées depuis janvier : ${fr(total, 1)} MDT, ${signe(g)} sur un an · évolution par société sur la même période` });
    sources.set(`CMF, indicateurs trimestriels T${tr.trimestre} ${tr.annee}`, tr.url);
  }

  // ——— le réseau et les voisins ———
  const ag = input.agents;
  if (ag && ag.gouvernorats.length) {
    const g = [...ag.gouvernorats].sort((a, b) => b.total - a.total);
    const plus = ag.prec ? ag.total - ag.prec.total : null;
    add("agents", "Le réseau d'agents", `Le réseau compte ${ag.total} agents d'assurance en ${ag.annee}`
      + (plus !== null && plus !== 0 ? `, soit ${Math.abs(plus)} de ${plus > 0 ? "plus" : "moins"} qu'en ${ag.prec!.annee}` : "")
      + `. ${g[0]!.nom} arrive en tête avec ${g[0]!.total} agents${g[2] ? `, devant ${g[1]!.nom} et ${g[2]!.nom}` : ""}.`,
    { type: "carte", titre: `${fr(ag.total, 0)} agents en ${ag.annee}`, total: ag.total, gouvernorats: g, source: `CGA, rapport annuel ${ag.annee}` });
    sources.set(`CGA, agents d'assurance ${ag.annee}`, ag.url);
  }
  if (input.penetration) sources.set(`FTUSA, pénétration ${input.penetration.annee}`, input.penetration.url);
  const mg = input.maghreb;
  if (input.penetration && mg && mg.pays.length >= 2) {
    const fin = Math.max(...mg.pays.flatMap((p) => p.serie.map((x) => x.annee)));
    const annees = Array.from({ length: 11 }, (_, i) => fin - 10 + i).filter((y) => mg.pays.some((p) => p.serie.some((x) => x.annee === y)));
    const autres = mg.pays.filter((p) => p.nom !== "Tunisie" && p.serie.length).map((p) => ({ nom: p.nom, ...p.serie.at(-1)! }));
    const le = (n: string) => (/^[AEIOUÉ]/.test(n) ? `en ${n}` : `au ${n}`);
    add("maghreb", "Tunisie, Maroc, Algérie", `L'assurance pèse ${spoken(input.penetration.valeur, 2)} pour cent du PIB tunisien, contre ${list(autres.map((p) => `${spoken(p.valeur, 2)} pour cent ${le(p.nom)}${p.annee === input.penetration!.annee ? "" : `, chiffre ${p.annee}`}`))}.`,
      { type: "lignes", sur: "Maghreb", titre: "Primes d'assurance en % du PIB", unite: "%", annees, source: "FTUSA, ACAPS, CNA, ONS et FMI",
        pays: mg.pays.map((p) => ({ nom: p.nom, valeurs: annees.map((y) => p.serie.find((x) => x.annee === y)?.valeur ?? null) })) });
    sources.set("Comparaison avec le Maroc et l'Algérie", mg.url);
  }

  // ——— repères économiques ———
  const rate = (c: string) => input.rates.find((r) => r.code === c);
  const td = rate("TAUX_DIRECTEUR"), ipc = rate("IPC_GLISSEMENT"), tmm = rate("TMM"), eur = rate("FX_EUR");
  const cartes: Tuile[] = [];
  if (input.penetration && !scenes.some((s) => s.id === "maghreb")) cartes.push(...tuile("Pénétration de l'assurance", input.penetration.valeur, 2, "% du PIB", String(input.penetration.annee)));
  for (const r of [td, tmm, ipc, eur]) if (r) {
    cartes.push(...tuile(r.libelle, r.valeur, r.code === "FX_EUR" ? 3 : 2, r.code === "FX_EUR" ? "DT" : "%", dateNote(r.date, r.code === "IPC_GLISSEMENT" || r.code === "TMM")));
    sources.set(r.libelle, r.url);
  }
  const phrases: string[] = [];
  if (input.penetration && !scenes.some((s) => s.id === "maghreb")) phrases.push(`L'assurance pèse ${spoken(input.penetration.valeur, 2)} pour cent du PIB.`);
  if (td) phrases.push(`Le taux directeur de la Banque centrale est à ${spoken(td.valeur, 2)} pour cent.`);
  if (ipc) phrases.push(`L'inflation est à ${spoken(ipc.valeur, 1)} pour cent sur un an.`);
  const th = input.tauxHistorique ?? [];
  if (cartes.length) add("indicateurs", "Repères économiques", phrases.join(" ") || "Voici les repères économiques du moment.", td && th.length >= 12
    ? { type: "fiche", sur: "Repères", titre: "Les taux et l'inflation", serieTitre: "Taux directeur de la BCT, %", serie: th, forme: "ligne", tuiles: cartes.slice(0, 4), source: "BCT et INS" }
    : { type: "tuiles", sur: "Repères", titre: "Le secteur et l'économie", cartes: cartes.slice(0, 4), pied: null, source: "FTUSA, BCT et INS" });

  // ——— l'actualité du mois ———
  // nouveautés : publications officielles parues pendant le mois couvert (date de publication, pas de collecte) ;
  // s'il n'y en a pas, la vidéo le dit et rappelle les dernières parues, avec leur date
  const dated = input.events.filter((e) => e.publie).sort((x, y) => y.publie!.localeCompare(x.publie!));
  const inMonth = dated.filter((e) => new Date(e.publie!) >= du && new Date(e.publie!) <= au);
  const label = (e: VideoInput["events"][number]) => e.type === "indicateurs" && e.trimestre && e.annee
    ? `les indicateurs du ${ORDINAUX[e.trimestre - 1]} trimestre ${e.annee}` : `les ${TYPES[e.type] ?? e.type}${e.annee ? ` ${e.annee}` : ""}`;
  const groupsOf = (evs: typeof dated) => {
    const g = new Map<string, { n: number; label: string; date: string; organisme: string | null }>();
    for (const e of evs) {
      const organisme = e.organisme ? e.nom : null;
      const l = organisme ? `son rapport annuel${e.annee ? ` ${e.annee}` : ""}` : label(e), k = `${organisme ?? ""}|${l}`;
      const x = g.get(k) ?? { n: 0, label: l, date: e.publie!, organisme }; x.n++; g.set(k, x);
    }
    return [...g.values()].sort((x, y) => Number(!!y.organisme) - Number(!!x.organisme) || y.n - x.n);   // CGA et FTUSA d'abord
  };
  const phrase = (x: { n: number; label: string; organisme: string | null }) => x.organisme ? `${x.organisme === "FTUSA" ? "la Ftusa" : `le ${spokenName(x.organisme)}`} a publié ${x.label}` : `${x.n} ${x.n > 1 ? "compagnies ont" : "compagnie a"} publié ${x.label}`;
  const short = (e: VideoInput["events"][number]) => `${e.nom} — ${e.organisme ? `rapport annuel${e.annee ? ` ${e.annee}` : ""}`
    : e.type === "indicateurs" && e.trimestre ? `indicateurs T${e.trimestre} ${e.annee}` : `${TYPES[e.type] ?? e.type}${e.annee ? ` ${e.annee}` : ""}`}`;
  if (inMonth.length) {
    add("nouveautes", "Les publications du mois", `Ce mois-ci, ${list(groupsOf(inMonth).slice(0, 3).map(phrase))}.`,
      { type: "liste", sur: "Nouveautés du mois", titre: `${inMonth.length} publication${inMonth.length > 1 ? "s" : ""} officielle${inMonth.length > 1 ? "s" : ""}`, lignes: inMonth.slice(0, 6).map(short), capture: "nouveautes", source: null });
  } else if (dated.length) {
    const lastDate = dated[0]!.publie!.slice(0, 7);
    const recent = dated.filter((e) => e.publie!.startsWith(lastDate));
    const [m1, y1] = [MOIS[Number(lastDate.slice(5, 7)) - 1], lastDate.slice(0, 4)];
    add("nouveautes", "Les dernières publications", `Aucune publication officielle datée de ce mois-ci. Les dernières, en ${m1} ${y1} : ${list(groupsOf(recent).slice(0, 1).map(phrase))}.`,
      { type: "liste", sur: "Dernières publications", titre: `Parues en ${m1} ${y1}`, lignes: recent.slice(0, 6).map(short), capture: "nouveautes", source: null });
  }
  const rg = input.reglementation;
  if (rg?.loi && rg.loi.assurance.length) {
    const l = rg.loi, n = l.assurance.length;
    add("reglementation", "La réglementation", `Côté réglementation, la loi de finances ${l.annee} compte ${l.articles} articles, dont ${n} ${n > 1 ? "touchent" : "touche"} l'assurance. Le site réunit ${rg.total} textes, avec recherche par mot.`,
      { type: "liste", sur: "Réglementation", titre: `Loi de finances ${l.annee}`, capture: "reglementation", source: `Loi de finances ${l.annee}`,
        lignes: l.assurance.slice(0, 6).map((a) => `Article ${a.n} — ${a.themes.join(", ")}`) });
    sources.set(`Loi de finances ${l.annee}`, l.url);
  }

  const f = input.feature;
  add("decouvrir", "À découvrir", `À découvrir sur le site : ${f.titre}. ${f.desc}.`, { type: "decouvrir", titre: f.titre, desc: f.desc, capture: "feature" });
  add("outro", "Pour aller plus loin", "Toutes les données et leurs sources sont sur l'Observatoire Assurance Tunisie. L'accès est libre et gratuit.", { type: "outro", url: siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") });

  // sommaire, une fois les scènes connues (rien n'y est annoncé qui ne soit montré)
  const THEMES: [string, string[]][] = [["Le marché et les compagnies", ["primes", "top"]], ["Les branches : auto, vie, santé", ["branches", "auto", "vie", "sante"]], ["La rentabilité", ["resultats"]], ["L'année en cours", ["trimestre"]],
    ["Le réseau d'agents", ["agents"]], ["Tunisie, Maroc, Algérie", ["maghreb"]], ["Les repères économiques", ["indicateurs"]], ["Les publications et les textes", ["nouveautes", "reglementation"]]];
  const lignes = THEMES.filter(([, ids]) => scenes.some((s) => ids.includes(s.id))).map(([t]) => t);
  if (lignes.length >= 4) {
    const voix = "Au programme : le marché, les branches, les comptes, et l'actualité du secteur.";
    scenes.splice(1, 0, { id: "sommaire", chapitre: "Au programme", voix, texte: voix, type: "sommaire", lignes });
  }

  return {
    mois, libelle, genere_le: now.toISOString(), periode: { du: du.toISOString().slice(0, 10), au: au.toISOString().slice(0, 10) },
    titre: `L'assurance en Tunisie — ${libelle}`, scenes,
    captures: [{ id: "feature", path: `/fr/${f.path}` }, { id: "nouveautes", path: "/fr/nouveautes/" }, { id: "reglementation", path: "/fr/reglementation/" }],
    sources: [...sources].map(([libelle, url]) => ({ libelle, url })),
  };
}
