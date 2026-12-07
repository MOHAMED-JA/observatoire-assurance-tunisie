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

export interface Market {
  series: Record<string, IndicatorMeta & { serie: MarketPoint[] }>;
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
