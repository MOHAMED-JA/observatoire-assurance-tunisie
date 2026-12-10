// Recherche par le sens : comparaison de la question aux vecteurs pré-calculés des passages (textes
// réglementaires, rapports annuels). Tout se passe dans le navigateur ; seule la question est vectorisée sur place.

/** Modèle libre (licence MIT) qui a calculé l'index : la question doit passer par le même. */
export const SEMANTIC_MODEL = "Xenova/multilingual-e5-small";
/** Taille approximative du modèle quantifié téléchargé une fois depuis Hugging Face. */
export const SEMANTIC_MODEL_MB = 118;

/** [type, slug, langue, bloc ou page, début, longueur, empreinte] */
export type SemPassage = ["r" | "p", string, string, number, number, number, string];

export interface SemIndex {
  modele: string;
  dim: number;
  nb: number;
  genere_le: string;
  passages: SemPassage[];
}

export interface SemHit { k: number; score: number; passage: SemPassage }

/** Vecteurs quantifiés : pour chaque passage, un float32 (échelle) puis `dim` entiers sur 8 bits. */
export class SemVectors {
  readonly n: number;
  private readonly view: DataView;
  private readonly ints: Int8Array;

  constructor(buf: ArrayBuffer, readonly dim: number) {
    this.view = new DataView(buf);
    this.ints = new Int8Array(buf);
    this.n = Math.floor(buf.byteLength / (4 + dim));
  }

  /** Produit scalaire du passage k avec la question (vecteur normalisé). */
  dot(k: number, q: Float32Array | number[]): number {
    const rec = 4 + this.dim;
    const scale = this.view.getFloat32(k * rec, true);
    const base = k * rec + 4;
    let s = 0;
    for (let d = 0; d < this.dim; d++) s += this.ints[base + d]! * q[d]!;
    return s * scale;
  }
}

/** Les `limit` passages les plus proches, filtrés au besoin (type, langue), un seul par bloc ou page. */
export function topK(vectors: SemVectors, index: SemIndex, q: Float32Array | number[], limit = 20,
  keep: (p: SemPassage) => boolean = () => true): SemHit[] {
  const best: SemHit[] = [];
  const n = Math.min(vectors.n, index.passages.length);
  for (let k = 0; k < n; k++) {
    const p = index.passages[k]!;
    if (!keep(p)) continue;
    const score = vectors.dot(k, q);
    if (best.length < limit * 3 || score > best[best.length - 1]!.score) {
      best.push({ k, score, passage: p });
      best.sort((a, b) => b.score - a.score);
      if (best.length > limit * 3) best.pop();
    }
  }
  // un passage par unité (bloc de texte ou page de rapport) : le meilleur
  const seen = new Set<string>();
  const out: SemHit[] = [];
  for (const h of best) {
    const key = `${h.passage[0]}|${h.passage[1]}|${h.passage[2]}|${h.passage[3]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(h);
    if (out.length >= limit) break;
  }
  return out;
}

/** Proximité affichée (0 à 100) : les scores de ce modèle varient en pratique entre ≈ 0,75 et 0,92. */
export function closeness(score: number): number {
  return Math.max(0, Math.min(100, Math.round(((score - 0.75) / 0.17) * 100)));
}

/** Texte normalisé comme lors du calcul de l'index (les positions de début et de longueur s'y réfèrent). */
export const cleanText = (s: string) => s.replace(/[-_.·]{6,}/g, " … ").replace(/\s+/g, " ").trim();
