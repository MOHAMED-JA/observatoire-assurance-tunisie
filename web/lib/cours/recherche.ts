/** Recherche par mots-clés dans le cours, sans serveur : accents, majuscules, pluriels et sigles ne gênent pas. */
export interface SectionIndexee {
  /** chapitre : identifiant, numéro, titre */ c: string; n: number; ch: string;
  /** section : ancre, numéro, titre */ s: string; sn: string; t: string;
  /** textes affichés */ x: string[];
  /** titres, définitions et formules */ f: string[];
  /** termes traduits « français · anglais · arabe » */ m: string[];
  /** page du PDF */ p?: number;
  /** questions-réponses qui renvoient à cette section */ q?: [string, string][];
  /** lettres et fiches liées à cette section : identifiant, titre, quand s'en servir */ l?: [string, string, string][];
}
export interface Trouvaille { e: SectionIndexee; extrait: string; score: number }

export const plier = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\bs\/p\b/g, "sp").replace(/[\s\u2019'’-]+/g, " ");
const VIDES = new Set("de la le les des du et en a au aux un une l d pour par sur dans est ce que qui quoi quel quelle quels quelles comment calculer calcul the of and what how is ou c se son sa ses avec sans il y".split(" "));
/** Autres façons de dire la même chose, déjà pliées. */
const SENS: Record<string, string[]> = {
  tua: ["taxe unique"], ttc: ["prime totale", "toutes taxes comprises"], ht: ["hors taxe", "prime nette"], rc: ["responsabilite civile"], ppna: ["primes non acquises", "prime non acquise"], psap: ["sinistres a payer"], sap: ["sinistres a payer"],
  arriere: ["impaye"], impaye: ["arriere"], retard: ["arriere", "impaye"], exonere: ["exoneration"], exoneration: ["exonere"], blanchiment: ["soupcon"], kyc: ["connaissance du client", "beneficiaire effectif"], maladie: ["sante"], voiture: ["automobile"], auto: ["automobile"], commercant: ["commerce"],
  echeancier: ["fractionne"], mensualite: ["fractionne"], echelonne: ["fractionne"], remboursement: ["ristourne"], bordereau: ["feuille de caisse"], irpp: ["impot sur le revenu"], defiscalisation: ["avantage fiscal", "deduction"], relance: ["recouvrement"],
  tromperie: ["fraude"], escroquerie: ["fraude"], arnaque: ["fraude"], triche: ["fraude"], plainte: ["reclamation"], contestation: ["reclamation", "litige"], parc: ["flotte"], inondation: ["crue"], crue: ["inondation"], tempete: ["catastrophe"], secheresse: ["calamite"], hacker: ["cyber"], piratage: ["cyber"], rancon: ["cyber"], ia: ["apprentissage automatique", "intelligence artificielle"], quiz: ["examen"], qcm: ["examen"], fissure: ["decennale"], chantier: ["construction"],
  pret: ["credit", "emprunteur"], logement: ["pret", "habitation"], hypotheque: ["pret"], usine: ["industriel", "grand risque"], medecin: ["medical", "responsabilite"], clinique: ["medical", "sante"], avocat: ["responsabilite"], restaurant: ["restaurateur"],
  stress: ["resistance"], cartographie: ["carte des risques"], alm: ["duration", "echeances"], per: ["multiple"], pbr: ["capitaux propres"], bourse: ["cotees"], action: ["bourse"], valorisation: ["valeur"], dividendes: ["dividende"], glm: ["multiplicatif"], date: ["histoire"], passe: ["histoire"], lancement: ["produit"],
  maison: ["habitation"], locataire: ["preneur", "habitation"], fuite: ["degat des eaux"], cambriolage: ["vol"], voleur: ["vol"], voisin: ["responsabilite civile familiale"], visa: ["schengen"], etranger: ["voyage", "frontiere"], valise: ["bagages"], hopital: ["hospitalisation"], proces: ["protection juridique", "litige"], chute: ["accident"], blessure: ["accident", "invalidite"], vieillesse: ["retraite", "dependance"], aidant: ["dependance"], fauteuil: ["handicap"], mariage: ["conjoint"], divorce: ["beneficiaire"], bebe: ["enfant"], heritage: ["succession", "heritier"], pension: ["retraite"], expatrie: ["etranger"], immigre: ["etranger"],
  ouvrier: ["accident du travail", "salarie"], rente: ["incapacite permanente"], smig: ["salaire"], patron: ["dirigeant", "gerant"], gerant: ["dirigeant"], associe: ["dirigeant", "parts"], panne: ["bris de machine"], ordinateur: ["informatique"], solaire: ["panneaux"], photovoltaique: ["panneaux", "solaire"], bateau: ["navire", "plaisance"], voilier: ["plaisance"], pecheur: ["navire", "peche"], avion: ["aeronef"], drone: ["aeronef"], garant: ["caution"], garantie: ["caution"], marche: ["cautionnement"], soumission: ["cautionnement provisoire"], pme: ["entreprise"], cafe: ["restaurant"], hotel: ["activite"], pharmacie: ["activite"], agriculteur: ["agricole", "activite"], garage: ["activite"], creche: ["activite"],
  expertise: ["expert"], suie: ["incendie", "expert"], stock: ["inventaire", "expert"], blesse: ["corporel", "incapacite"], jambe: ["corporel"], ipp: ["incapacite permanente"], itt: ["arret de travail"], bareme: ["point"], juge: ["tribunal"], tribunal: ["proces"], justice: ["proces", "decision"], arbitre: ["arbitrage"], mediateur: ["mediation"], accord: ["transaction"], cassation: ["jurisprudence"], arret: ["jurisprudence", "arret de travail"], ida: ["convention", "recours"], catastrophe: ["evenement", "climat"], crise: ["sinistre geant"], emeute: ["2011"], explosion: ["incendie"],
  remise: ["negocier", "marge"], negociation: ["negocier"], negocier: ["remise", "objection"], cher: ["prix", "objection"], refus: ["objection"], local: ["agence", "loyer"], ouvrir: ["agence"], creer: ["ouvrir"], tresorerie: ["caisse"], publicite: ["marketing", "campagne"], affiche: ["marketing"], marketing: ["campagne", "client"], campagne: ["marketing"], fidelite: ["valeur"], guichet: ["bancassurance", "accueil"], banque: ["bancassurance"], tuneps: ["marche public", "appel"], marches: ["appel d'offres"], cahier: ["charges"], attente: ["accueil", "file"], file: ["attente", "accueil"], telephone: ["appel", "accueil"], colere: ["accueil"], nps: ["recommandation"], satisfaction: ["recommandation", "accueil"], handicap: ["domicile", "accueil"],
  fonder: ["agrement", "capital"], fondateur: ["agrement"], licence: ["agrement"], conseil: ["administration"], gouvernance: ["conseil", "comite"], comite: ["conseil"], administrateur: ["conseil"], recruter: ["recrutement", "embauche"], recrutement: ["recruter"], embauche: ["recruter"], embaucher: ["recruter"], effectif: ["personnel"], personnel: ["equipe", "effectif"], rh: ["equipe", "recruter"], demission: ["depart", "rotation"], turnover: ["rotation"], cdd: ["contrat", "duree"], logiciel: ["informatique"], informatique: ["logiciel", "sauvegarde"], backup: ["sauvegarde"], donnees: ["fichier"], externaliser: ["externalisation"], impot: ["fiscal"], impots: ["impot", "fiscal"], fiscalite: ["impot", "taxe"], fisc: ["impot"], fusionner: ["fusion"], absorption: ["fusion"], faillite: ["liquidation"], insolvable: ["liquidation"], redressement: ["surveillance"], xl: ["etage", "excedent"], reconstitution: ["etage"], catbond: ["catastrophe"],
  excel: ["tableur", "classeur"], tableur: ["classeur", "excel"], classeur: ["tableur"], formule: ["fonction"], doublon: ["double"], statistique: ["statistiques", "moyenne"], statistiques: ["moyenne"], hasard: ["probabilite", "chance"], chance: ["probabilite"], proba: ["probabilite"], bayes: ["alarme", "conditionnelle"], alarme: ["alerte"], sondage: ["echantillon"], poisson: ["evenements"], gauss: ["normale", "cloche"], percentile: ["centile"], tabarru: ["don"], tabarrou: ["don"], charia: ["charaique"], islamique: ["takaful", "charaique"], ristourner: ["surplus"], surplus: ["excedent"], tva: ["taxe"],
  monde: ["pays", "etranger"], solvency: ["solvabilite"], europe: ["solvabilite", "union"], scr: ["besoin", "capital"], mcr: ["minimum", "capital"], japon: ["seisme"], microassurance: ["microfinance", "petite"], micro: ["microassurance"], pauvre: ["microassurance"], microcredit: ["microfinance", "microassurance"], enda: ["microfinance"], ethique: ["juste", "honnete"], morale: ["ethique"], psychologie: ["peur", "ethique"], peur: ["perte", "aversion"], manipulation: ["trompeuse", "pieger"], discrimination: ["unisexe", "juste"], futur: ["demain"], avenir: ["demain"], demain: ["avenir"], autonome: ["conducteur", "automatisee"], prevention: ["prevenir", "capteur"], capteur: ["prevenir"], longevite: ["vieillir"], tendance: ["demain", "veille"],
};
export interface Mot { mot: string; formes: string[] }

export function mots(q: string): Mot[] {
  const vus = new Set<string>(), out: Mot[] = [];
  for (const w of plier(q).split(/[^\p{L}\p{N}]+/u)) {
    if (w.length < 2 || VIDES.has(w)) continue;
    const mot = w.length > 3 ? w.replace(/(?<=[a-z]{3})[sx]$/, "") : w;
    if (vus.has(mot)) continue;
    vus.add(mot);
    out.push({ mot, formes: [mot, ...(SENS[mot] ?? [])] });
  }
  return out;
}

/** Début de mot en français et en anglais ; n'importe où en arabe, à cause des préfixes. Un sigle de deux ou trois lettres doit être entier. */
const cherche = (f: string) => {
  const s = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(/[\u0600-\u06ff]/.test(f) ? s : `(?<![\\p{L}\\p{N}])${s}${f.length <= 3 ? "(?![\\p{L}\\p{N}])" : ""}`, "gu");
};
const compter = (texte: string, m: Mot) => m.formes.reduce((n, f, i) => n + (texte.match(cherche(f))?.length ?? 0) * (i ? 0.5 : 1), 0);

/** Le texte plié de chaque section, préparé une seule fois. */
export interface Prepare { e: SectionIndexee; ch: string; t: string; f: string; m: string; x: string[] }
export const preparer = (index: SectionIndexee[]): Prepare[] =>
  index.map((e) => ({ e, ch: plier(e.ch), t: plier(e.t), f: plier(e.f.join(" | ")), m: plier(e.m.join(" | ")), x: e.x.map(plier) }));

const RAYON = 110;
function extraire(p: Prepare, ms: Mot[]): string {
  // le passage qui réunit le plus de mots ; à égalité, le premier
  let iMax = 0, max = -1;
  p.x.forEach((x, i) => { const n = ms.filter((m) => compter(x, m) > 0).length; if (n > max) { max = n; iMax = i; } });
  const brut = p.e.x[iMax] ?? "";
  if (brut.length <= 2 * RAYON + 40) return brut;
  const plie = p.x[iMax]!, debuts = ms.flatMap((m) => m.formes.map((f) => plie.search(cherche(f)))).filter((k) => k >= 0);
  // le texte plié garde presque la longueur du texte affiché : la position suffit pour cadrer
  const k = debuts.length ? Math.min(...debuts) : 0;
  let a = Math.max(0, k - RAYON), b = Math.min(brut.length, k + RAYON);
  if (a > 0) a = brut.indexOf(" ", a) + 1;
  if (b < brut.length) b = Math.max(a + 40, brut.lastIndexOf(" ", b));
  return `${a > 0 ? "… " : ""}${brut.slice(a, b)}${b < brut.length ? " …" : ""}`;
}

/** Des guillemets autour de la demande : les mots exacts, dans cet ordre. */
const GUILLEMETS = /["«»“”]/;
/** Sections qui contiennent tous les mots, les plus utiles d'abord ; à défaut, les plus proches (`proches`). `exact` : la suite de mots telle quelle. */
export function chercher(index: Prepare[], q: string, exact = GUILLEMETS.test(q)): { mots: Mot[]; proches: boolean; trouvailles: Trouvaille[] } {
  const suite = exact ? plier(q.replace(/["«»“”]/g, " ")).trim() : "", ms = suite ? [{ mot: suite, formes: [suite] }] : mots(q);
  if (!ms.length) return { mots: ms, proches: false, trouvailles: [] };
  const notes = index.map((p) => {
    let score = 0, vus = 0;
    for (const m of ms) {
      const texte = p.x.reduce((n, x) => n + compter(x, m), 0);
      const n = compter(p.t, m) * 12 + compter(p.ch, m) * 2 + compter(p.f, m) * 5 + Math.min(compter(p.m, m), 2) * 4 + Math.min(texte, 8);
      if (n > 0) vus++;
      score += n;
    }
    // l'essentiel et les exercices passent après l'explication
    return { p, vus, score: p.e.sn ? score : score * 0.4 };
  });
  const max = Math.max(...notes.map((n) => n.vus));
  if (!max) return { mots: ms, proches: false, trouvailles: [] };
  const seuil = max === ms.length ? max : Math.max(1, max);
  return {
    mots: ms, proches: max < ms.length,
    trouvailles: notes.filter((n) => n.vus >= seuil).sort((a, b) => b.score - a.score || a.p.e.n - b.p.e.n).map(({ p, score }) => ({ e: p.e, score, extrait: extraire(p, ms) })),
  };
}

/** Une question du livre, avec l'endroit qui l'explique. */
export interface Reponse { q: string; r: string; n: number; ch: string; sn: string; t: string; lien: string }
export interface ReponsePreparee { e: Reponse; q: string; r: string }
export const preparerReponses = (xs: Reponse[]): ReponsePreparee[] => xs.map((e) => ({ e, q: plier(e.q), r: plier(e.r) }));
export const reponsesDe = (index: SectionIndexee[]): Reponse[] =>
  index.flatMap((e) => (e.q ?? []).map(([q, r]) => ({ q, r, n: e.n, ch: e.ch, sn: e.sn, t: e.t, lien: `${e.c}/#${e.s}` })));

/** Lettres et fiches, chacune une seule fois. */
export const modelesDe = (index: SectionIndexee[]): Reponse[] =>
  index.flatMap((e) => (e.l ?? []).map(([id, q, r]) => ({ q, r, n: e.n, ch: e.ch, sn: e.sn, t: e.t, lien: `modeles/#${id}` })));

/** Mots de liaison d'une question tapée en entier. */
const LIAISONS = new Set("je tu il elle on nous vous ils elles me te mon ma mes ton ta tes votre vos notre nos leur leurs si suis es ont ai as sont etre avoir faire fait peut puis dois doit faut quand combien pourquoi ou apres avant sans avec etait".split(" "));
/** Formes d'un même mot que la simple coupe des finales ne réunit pas. */
const PROCHES: Record<string, string[]> = {
  vole: ["vol"], volee: ["vol"], voler: ["vol"], paie: ["payer", "paye", "impayee"], payer: ["paie", "paye", "impayee"], paye: ["payer", "paie"], vend: ["vendre", "vendu"], vendre: ["vends", "vendue"], blesse: ["accident", "blessure"], salarie: ["travail"], travail: ["salarie"],
  constat: ["choc", "accident"], refuse: ["refus"], refus: ["refuse"], brule: ["incendie", "feu"], feu: ["incendie"], incendie: ["feu", "brule"], mort: ["deces"], meurt: ["deces"], deces: ["meurt"], choisir: ["choix"], quitter: ["resilier"], resilier: ["quitter", "resiliation"], annuler: ["resilier"], arreter: ["resilier"], cout: ["prix", "coute"], coute: ["prix"], tarif: ["prix"],
};
/** Coupe les finales courantes : « inondée » et « inondation » se rejoignent. */
const racine = (m: string) => { const r = m.replace(/(ations?|ements?|ees?|er|es?|ant)$/, ""); return r !== m && r.length >= 4 ? [r] : []; };
/** Les questions les plus proches. Un mot rare compte plus qu'un mot courant ; il faut réunir l'essentiel de la demande. */
export function repondre(xs: ReponsePreparee[], q: string): { mots: Mot[]; reponses: Reponse[] } {
  const tous = mots(q).map(({ mot, formes }) => ({ mot, formes: [...new Set([mot, ...(PROCHES[mot] ?? []), ...racine(mot), ...formes.slice(1)])], voisins: formes.slice(1) })), forts = tous.filter((m) => !LIAISONS.has(m.mot)), ms = forts.length ? forts : tous;
  if (!ms.length) return { mots: ms, reponses: [] };
  // présence d'un mot : entière dans la question, moindre dans la réponse ou par un synonyme
  const presence = (p: ReponsePreparee, m: (typeof ms)[number]) => Math.max(...m.formes.map((f, i) => {
    const re = cherche(f), force = !i ? 1 : m.voisins.includes(f) ? 0.7 : 0.95;
    return p.q.search(re) >= 0 ? force : p.r.search(re) >= 0 ? force * 0.8 : 0;
  }));
  const grille = xs.map((p) => ms.map((m) => presence(p, m)));
  const poids = ms.map((_, k) => Math.log(1 + xs.length / (1 + grille.filter((g) => g[k]! > 0).length)));
  const total = poids.reduce((a, b) => a + b, 0);
  return {
    mots: ms,
    reponses: grille.map((g, i) => ({ e: xs[i]!.e, score: g.reduce((n, x, k) => n + x * poids[k]!, 0) / total, long: xs[i]!.q.length }))
      .filter((x) => x.score >= 0.5).sort((a, b) => b.score - a.score || a.long - b.long).map((x) => x.e),
  };
}
