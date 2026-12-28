/** Structure d'un chapitre du cours. Le même contenu sert à l'onglet du site (interactif) et au PDF (figures fixes).
 *  Dans les textes : **gras**, _italique_, [[terme]] ou [[terme|texte affiché]] (traduction en marge), [texte](lien). */

export interface Ligne { nom: string; calcul: string; resultat: string; fort?: boolean }

export type Unite = "DT" | "MD" | "%" | "";
export type Couleur = "prix" | "cout" | "cie" | "taxe" | "secu" | "gain";
/** Données des figures génériques (components/cours/figures/generiques.tsx). `alt` : ce que dit la figure, pour un lecteur d'écran. */
export interface Barres { alt: string; unite: Unite; dec?: number; items: { nom: string; v: number; c?: Couleur; fort?: boolean }[] }
export interface Colonnes { alt: string; unite: Unite; dec?: number; axe?: string; items: { nom: string; v: number; c?: Couleur }[] }
export interface Lignes { alt: string; unite: Unite; dec?: number; axe?: string; min?: number; x: (string | number)[]; series: { nom: string; c: "prix" | "cout" | "cie" | "taxe"; tirets?: boolean; v: (number | null)[] }[] }
export interface Empile { alt: string; unite: Unite; dec?: number; sansTotal?: boolean; parts: { nom: string; c: Couleur }[]; rows: { nom: string; v: number[] }[] }
export interface Etapes { cote?: boolean; etapes: { t: string; x: string; c?: "prix" | "cout" | "cie" | "taxe"; quand?: string }[] }
export interface Triangle { alt: string; coin: string; dec?: number; cols: string[]; rows: { nom: string; v: (number | null)[]; /** nombre de cases observées */ vus: number }[] }

/** Carte des risques : f = probabilité, g = gravité, de 1 à 5. */
export interface Matrice { alt: string; items: { nom: string; f: number; g: number }[] }
/** Frise verticale : une date, un fait, son importance. */
export interface Frise { alt: string; items: { an: string; t: string; x: string; c: "prix" | "cout" | "cie" | "taxe" }[] }

/** Question de l'examen ; `revoir` : la section où trouver la réponse. */
export interface Question { n: number; q: string; choix: string[]; bonne: number; pourquoi: string; revoir: { c: string; s: string; n: string; titre: string } }
export interface Serie { id: string; titre: string; x: string; questions: Question[] }

export type Bloc =
  | ({ t: "quiz" } & Serie)
  | { t: "bilan"; series: Serie[] }
  | { t: "p"; x: string }
  | { t: "h3"; x: string }
  | { t: "liste"; items: string[] }
  | { t: "definition"; terme: string; x: string }
  /** Phrase d'une personne réelle, traduite, avec le texte d'origine et son auteur. */
  | { t: "citation"; x: string; origine: string; auteur: string }
  | { t: "formule"; membre: string; facteurs: string[]; signe: string }
  | { t: "calcul"; reel?: true; titre: string; intro?: string; lignes: Ligne[]; fin?: string }
  | { t: "loi"; titre: string; ref: string; texte: string; x?: string; items?: string[] }
  | { t: "erreur"; titre: string; x: string; faux: { calcul: string; suite: string }; juste: { calcul: string; suite: string } }
  | { t: "tableau"; n: string; titre: string; cols: string[]; rows: string[][]; droite?: number[]; /** part de chaque colonne, en % */ largeurs?: number[]; total?: boolean; note?: string }
  | { t: "figure"; id: string; n: string; titre: string; note?: string; source?: string; data?: unknown }
  | { t: "atelier"; id: string; titre: string; x: string };

export interface Section { id: string; n: string; titre: string; blocs: Bloc[] }

export interface Reponse { label: string; valeur: number; unite: "DT" | "%" | "MD" | "ans" | "jours" | "" }
export interface Exercice { titre: string; enonce: string; reponses: Reponse[]; corrige: string[] }
export interface Source { titre: string; detail: string; url?: string }

export interface Chapitre {
  id: string;
  numero: number;
  partie: string;
  titre: string;
  chapeau: string;
  objectifs: string[];
  ouverture: { titre: string; blocs: Bloc[]; note: string };
  sections: Section[];
  essentiel: string[];
  exercices: Exercice[];
  sources: Source[];
}
