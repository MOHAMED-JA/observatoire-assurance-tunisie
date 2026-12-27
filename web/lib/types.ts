import type { AutoBranch } from "./auto-branch";
import type { LifeBranch } from "./life-branch";
// Formes des fichiers JSON produits par le collecteur (data/public/*.json).

export interface Meta {
  genere_le: string;
  version_collecteur: string;
  derniere_collecte_reussie: string | null;
  avertissement: string;
}

export type Couleur = "vert" | "orange" | "rouge" | "gris";

export interface SourceStatus {
  id: string;
  nom: string;
  url: string;
  frequence: string;
  statut: string;
  couleur: Couleur;
  derniere_verification: string | null;
  dernier_succes: string | null;
  derniere_publication: string | null;
  message: string | null;
  /** Dernières exécutions, la plus récente d'abord : [début, statut, lignes ajoutées]. */
  historique?: [string, "succes" | "rien_de_neuf" | "partiel" | "echec", number][];
}

export interface RatePoint {
  date: string;
  valeur: string;
  source_id: string;
}

export interface RateLatest extends RatePoint {
  url_document: string;
  date_publication: string | null;
  date_collecte: string;
}

export interface Rate {
  code: string;
  libelle_fr: string;
  libelle_ar: string;
  unite: string;
  frequence: string;
  definition: string;
  derniere: RateLatest | null;
  serie: RatePoint[];
}

export interface IndicatorMeta {
  code: string;
  libelle_fr: string;
  libelle_ar: string;
  unite: string; // MDT | kTND | nombre
  frequence: string;
  branche: string;
  definition: string;
}

export interface MarketPoint {
  periode: string;
  valeur: string;
  source_id: string;
  url_document: string;
  date_collecte: string;
}

export interface MarketShare {
  company_id: number;
  valeur_mdt: string;
  part_pct: string;
}

export interface ConcentrationYear {
  annee: number;
  nb_societes: number;
  hhi: string;
  somme_primes_mdt: string;
  parts: MarketShare[];
}

/** Valeur citée ou contrôlée dans un rapport annuel de la FTUSA, avec sa page. */
export interface SectorValue { annee: number; valeur: string; url: string; page: number | null; rapport_annee: number }

export interface SectorShareYear {
  annee: number;
  nb_societes: number;
  total_dt: string;
  hhi: string;
  cr3_pct: string;
  url: string;
  page: number | null;
  rapport_annee: number;
  societes: { cle: string; libelle: string; company_id: number | null; rang: number; primes_dt: string; part_pct: string; nom_lu_par_ocr: boolean }[];
}

export interface Sector {
  source_id: string;
  methode: string;
  penetration: SectorValue[];
  primes_par_habitant: SectorValue[];
  primes_totales_md: SectorValue[];
  /** PIB nominal de l'INS (comptes de la Nation, base 2015), en millions de dinars. */
  pib_ins?: { source: string; unite: string; methode: string; verifie_le: string;
    valeurs: { annee: number; valeur_md: string; statut: string; edition: string; url: string; page: number }[] } | null;
  /** Pénétration recalculée par l'observatoire : primes FTUSA / PIB INS. */
  penetration_ins?: { annee: number; valeur: string; primes_md: string; primes_url: string; primes_page: number | null;
    pib_md: string; pib_statut: string; pib_url: string; pib_page: number }[];
  parts: SectorShareYear[];
  annees_non_controlees: number[];
  rapports: { url: string; rapport_annee: number; annees_parts: number[]; message: string | null }[];
  /** Chiffre d'affaires par branche et par société (annexe du rapport annuel de la FTUSA). */
  branches?: SectorBranches;
}

export interface BranchCompany {
  cle: string;
  libelle: string;
  company_id: number | null;
  /** Ligne mal imprimée, reconstituée par différence avec la ligne TOTAL (total de la société vérifié). */
  deduite: boolean;
  /** Montants en dinars par branche (auto, sante, …, vie) et total des affaires directes ; branche absente = vide. */
  valeurs: Record<string, string>;
}

export interface BranchYear {
  annee: number;
  url: string;
  page: number | null;
  rapport_annee: number;
  total: Record<string, string>;
  notes: string[];
  societes: BranchCompany[];
}

export interface SectorBranches {
  source_id: string;
  methode: string;
  annees: BranchYear[];
  non_lus: { annee: number; motif: string }[];
}

export interface Market {
  /** Chapitre automobile des rapports annuels de la FTUSA (depuis 2003). */
  auto?: AutoBranch;
  /** Chapitre vie des rapports annuels de la FTUSA (depuis 2003). */
  vie?: LifeBranch;
  series: Record<string, IndicatorMeta & { serie: MarketPoint[] }>;
  /** Séries longues tirées des rapports annuels de la FTUSA (absentes tant que la collecte n'a pas tourné). */
  secteur?: Sector;
  concentration: {
    methode: string;
    source_id: string;
    url_document?: string;
    date_collecte?: string;
    annees: ConcentrationYear[];
  };
}

export interface Company {
  id: number;
  nom: string;
  cle: string;
  type: "vie" | "non_vie" | "mixte" | "reassurance" | null;
  alias: string[];
  cotee: boolean | null;
  /** Source et date du statut coté (liste APE du CMF), et lien vers ce document. */
  cotee_source_id: string | null;
  cotee_verifiee_le: string | null;
  cotee_url: string | null;
  code_bvmt: string | null;
  /** Site officiel (liste de la CGA) et logo pris sur ce site ; logo null = monogramme. */
  site_web?: string | null;
  logo?: string | null;
  logo_url?: string | null;
  logo_verifie_le?: string | null;
  sources: string[];
}

/** Point compact : [période, valeur, index du document, page]. */
export type ActivityPoint = [string, string, number, number | null];

export interface ActivityDocument {
  url: string;
  date_publication: string | null;
  date_collecte: string;
  source_id: string;
}

export interface Activity {
  format_point: string[];
  periodes: string;
  indicateurs: Record<string, IndicatorMeta>;
  documents: ActivityDocument[];
  societes: Record<string, {
    dernier_trimestre?: string;
    documents?: number;
    indicateurs: Record<string, ActivityPoint[]>;
  }>;
}

export interface NewsItem {
  titre: string;
  source_id: string;
  url: string;
  date: string | null;
  categorie: string;
  langue: string;
  date_collecte: string;
  /** Société concernée (rapports annuels publiés au CMF). */
  company_id: number | null;
}

/** analyse.json : postes lus dans les états financiers (NCT 26, CMF) et ratios du cours d'analyse financière. */
export interface AnalysisPoste { fr: string; ar: string; definition: string }
export interface AnalysisRatio {
  code: string; fr: string; ar: string; cible: string | null; groupe: string;
  numerateur: string[]; moins: string[]; denominateur: string[]; coef: string;
}
export interface AnalysisExercise {
  annee: number;
  url_document: string;
  date_publication: string | null;
  date_collecte: string | null;
  postes: Record<string, { valeur: string; page: number | null }>;
  /** Ratio en fraction (0,0912 = 9,12 %), null si un poste manque */
  ratios: Record<string, string | null>;
  /** Contrôles de cohérence comptable : seuls ceux dont les postes sont publiés */
  controles?: Record<string, { statut: "ok" | "a_verifier"; mesure?: string; postes?: string[]; depassement?: string[] }>;
}
export interface AnalysisAggregate { valeur: string | null; societes: number[] }
export interface StockSheet {
  company_id: number; isin: string | null; mnemonique: string | null; marche: string | null;
  compartiment: string | null; mode_cotation: string | null; url: string | null; verifie_le: string | null;
  /** clé → année → valeur (dinars, ou dinars par action, ou % ou multiple pour les ratios) */
  series: Record<string, Record<string, string>>;
  rapprochement: { annee: number; poste: string; bourse: string; etats_financiers: string; ecart: string | null }[];
}
export interface Analysis {
  postes: Record<string, AnalysisPoste>;
  ratios: AnalysisRatio[];
  controles?: { code: string; fr: string; ar: string; regle: string; regle_ar: string }[];
  bourse_items: Record<string, { fr: string; ar: string; unite: string }>;
  societes: { company_id: number; cotee: boolean; exercices: AnalysisExercise[] }[];
  marche: {
    annee: number; secteur: Record<string, AnalysisAggregate>; cotees: Record<string, AnalysisAggregate>;
    /** somme de chaque poste sur les sociétés d'assurance directe lues (au moins trois), en dinars */
    postes_secteur?: Record<string, { valeur: string; societes: number[] }>;
  }[];
  bourse: StockSheet[];
}

export interface AgentsCompany { nom_publie: string; company_id: number | null; total: number; valeurs: Record<string, number> }
/** Tableau d'un rapport annuel du CGA (un exercice). */
export interface AgentsYear {
  annee: number; source_id: string; url_document: string; page: number; date_collecte: string; total: number;
  gouvernorats: { code: string; nom_fr: string; nom_ar: string; total: number }[];
  societes: AgentsCompany[];
}
export interface Agents {
  annee: number | null;
  source_id?: string; url_document?: string; page?: number; date_collecte?: string; total?: number;
  gouvernorats?: { code: string; nom_fr: string; nom_ar: string; total: number }[];
  societes?: AgentsCompany[];
  historique?: { annee: number; total: number }[];
  rapports_non_lus: { annee: number; url: string }[];
  /** tous les exercices lus, du plus récent au plus ancien */
  exercices?: AgentsYear[];
  /** population par gouvernorat (INS, RGPH 2024), pour la densité */
  population?: { source: string; url: string; page: number; date_reference: string; verifie_le: string; valeurs: Record<string, number> } | null;
  /** effectifs d'intermédiaires et d'experts cités par le rapport annuel du CGA */
  intermediaires?: import("./intermediaries").Intermediaries;
}

/** Cadre législatif et réglementaire (reglementation.json) */
export interface RegAmendment { type: string; annee: number; numero: number }
export interface RegVersion {
  source_id: string; url: string; page: string; lisible: boolean;
  /** pourquoi le texte n'est pas lisible : scan, police, chiffres, partiel, erreur, vide */
  motif: string | null; pages: number | null; nb_articles: number; nb_caracteres: number;
  /** texte reconnu par OCR (document numérisé) : erreurs de reconnaissance possibles */
  ocr?: boolean;
  /** date de relecture sur l'image du PDF : de quelques passages, ou du texte entier si `relu_integral` (data/reference/relectures.json) */
  relu_le?: string; relu_integral?: boolean;
  /** base : « source » (mise à jour annoncée), « modificatifs » (dernier texte modificatif cité), « texte » (année du texte) */
  version: { annee: number | null; date: string | null; base: string | null };
  modificatifs: RegAmendment[]; date_collecte: string;
  /** chemin du texte intégral sous la racine du site (textes/….json), null si non extrait */
  fichier: string | null;
}
export interface RegDuplicate { langue: string; source_id: string; url: string; version_annee: number | null; raison: string }
export interface RegDocument {
  slug: string; cle: string | null; type: string; numero: number | null; annee: number | null; date: string | null;
  code: string | null; theme: string; titres: Partial<Record<"fr" | "ar", string>>;
  versions: Partial<Record<"fr" | "ar", RegVersion>>; doublons: RegDuplicate[];
  /** Articles signalés en tête du lecteur (bloc : position de l'article dans le texte publié, null s'il n'a pas été trouvé) */
  dispositions?: RegDisposition[];
  /** Comparaisons article par article avec une version plus ancienne du même texte */
  comparaisons?: import("./versions").RegComparison[];
  /** Changements faits au texte depuis la copie que publie la source (data/reference/textes_modifies.json) */
  modifie_depuis?: { statut: "modifie" | "abroge"; changements: RegChange[] };
}
export interface RegChange {
  /** article touché (null : tout le texte) ; pour une abrogation, article du texte qui abroge */
  article: string | null; nature: "remplace" | "modifie" | "complete" | "ajoute" | "abroge";
  acte: { type: string; numero?: string; date?: string };
  /** copies auxquelles le changement manque */
  langues: ("fr" | "ar")[];
  precision?: Record<"fr" | "ar" | "en", string>; du?: Record<"fr" | "ar" | "en", string>;
  /** page du texte à jour et, par langue, position du passage dans ce texte */
  dans: string; blocs: Partial<Record<"fr" | "ar", number>>;
}
export interface RegDisposition {
  langue: "fr" | "ar"; num: string; bloc: number | null; etiquette: Record<"fr" | "ar", string>;
  resume: Record<"fr" | "ar", string>; publication: Record<"fr" | "ar", string>;
}
export interface Reglementation {
  date_export: string;
  themes: Record<string, { fr: string; ar: string }>;
  documents: RegDocument[];
  /** pages publiées autrefois -> page du même texte aujourd'hui */
  anciennes_adresses?: Record<string, string>;
  codes_manquants: { code: string; fr: string; ar: string }[];
  nb_doublons: number;
}
/** Traduction automatique d'un texte publié dans une seule langue (traductions/index.json) */
export interface MachineTranslation { fichier: string; langue: "fr" | "ar"; modele: string; genere_le: string; segments: number; segments_non_traduits: number }
/** Bloc de texte : h titre (niveau n), a article (numéro num, alinéas séparés par \n), p paragraphe */
export interface RegBlock { t: "h" | "a" | "p"; x: string; n?: number; num?: string; note?: string }

/** publications.json : documents déposés au CMF (états financiers annuels, indicateurs d'activité trimestriels),
 *  lus ou non, avec les chiffres clés lus dans chaque document. */
/** « non_repris » : état financier intermédiaire recensé avec son lien sans que ses chiffres soient lus (autre date que le 30/06). */
export type ReadStatus = "lu" | "partiel" | "non_lu" | "non_repris";
export interface EfDocument {
  company_id: number | null; societe: string; annee: number | null; date_publication: string | null; url: string;
  /** annuel (au 31/12) ou intermédiaire (semestriel au 30/06, parfois au 30/09) */
  nature: "annuel" | "intermediaire"; periode: string;
  statut: ReadStatus;
  /** en dinars */
  chiffres: Partial<Record<"primes_emises" | "resultat_technique" | "resultat_net" | "fonds_propres" | "total_bilan", string>>;
  date_collecte: string | null;
}
export interface TrimDocument {
  company_id: number | null; societe: string; annee: number; trimestre: number; date_publication: string | null;
  url: string; statut: ReadStatus; periode_chiffres: string;
  /** en milliers de dinars, cumul depuis le 1er janvier */
  chiffres: Partial<Record<"primes_emises" | "primes_cedees" | "sinistres_regles" | "charges_sinistres" | "produits_placements", string>>;
  date_collecte: string | null;
}
export interface Publications {
  unites: { etats_financiers: string; indicateurs_trimestriels: string };
  etats_financiers: EfDocument[];
  indicateurs_trimestriels: TrimDocument[];
}

/** Journal des nouveautés (changes.json) : documents détectés et valeurs corrigées par un document plus récent. */
export interface ChangeEvent {
  type: "indicateurs" | "etats" | "etats_semestre" | "rapport" | "actualite";
  company_id: number | null;
  annee?: number | null;
  trimestre?: number | null;
  titre?: string;
  url: string;
  date: string | null;
  date_collecte: string | null;
  source_id: string;
  lu?: boolean;
}
export interface Revision {
  indicateur: string;
  libelle_fr: string;
  libelle_ar: string;
  unite: string;
  company_id: number;
  periode: string;
  ancienne_valeur: string;
  nouvelle_valeur: string;
  document_initial: string | null;
  document: string | null;
  date: string | null;
  source_id: string;
}
export interface Changes { evenements: ChangeEvent[]; revisions: Revision[] }

/** Rapports CGA / FTUSA dont le texte est extrait (rapports.json) ; le texte page par page est dans public/rapports. */
export interface RapportTexte {
  slug: string;
  source_id: string;
  titre: string;
  annee: number;
  url: string;
  nb_pages: number;
  lisible: boolean;
  fichier: string | null;
  synthese: { texte: string; page: number }[];
  date_collecte: string | null;
}
