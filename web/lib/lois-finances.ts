// Lois de finances découpées en articles (lois_finances.json) : types et fonctions pures (filtrage, rapprochement).

export type LfCible = { cle: string; fr: string };
export type LfArticle = { n: number; titre: string; partie: string; texte: string; assurance: string[]; cibles: LfCible[] };
export type LfLoi = {
  annee: number; titre: string; langue: string; url: string; source_id: string; slug: string | null; pages: number | null;
  date_collecte: string; nb_articles: number; nb_assurance: number;
  /** faux : loi hors comparaison, seuls ses articles qui touchent l'assurance sont exportés */
  complet?: boolean;
  articles: LfArticle[];
};
export type LfStatut = "proche" | "voisin" | "meme_disposition" | "nouveau";
export type LfLigne = { n: number; statut: LfStatut; avec: number | null; score: number | null; cibles_communes: string[];
  /** Les deux textes rapprochés ne citent pas les mêmes nombres (montants, taux ; années comptées par rapport à leur loi). */
  chiffres_differents: boolean | null };
export type LoisFinances = {
  date_export: string;
  methode: { version: number; seuil_proche: number; seuil_voisin: number };
  categories: Record<string, { fr: string; ar: string }>;
  lois: LfLoi[];
  comparaison: { recente: number; precedente: number; lignes: LfLigne[]; sans_suite: number[] } | null;
};

export const LF_STATUTS: LfStatut[] = ["proche", "voisin", "meme_disposition", "nouveau"];

export type LfRow = { ligne: LfLigne; recent: LfArticle; ancien: LfArticle | null };

/** Lignes de la comparaison avec les deux articles (le plus récent, et son correspondant s'il y en a un). */
export function comparisonRows(data: LoisFinances): LfRow[] {
  const c = data.comparaison;
  if (!c) return [];
  const recente = data.lois.find((l) => l.annee === c.recente);
  const precedente = data.lois.find((l) => l.annee === c.precedente);
  if (!recente || !precedente) return [];
  const byN = (loi: LfLoi) => new Map(loi.articles.map((a) => [a.n, a]));
  const rec = byN(recente);
  const old = byN(precedente);
  return c.lignes.flatMap((ligne) => {
    const recent = rec.get(ligne.n);
    if (!recent) return [];
    return [{ ligne, recent, ancien: ligne.avec !== null ? old.get(ligne.avec) ?? null : null }];
  });
}

export type LfFilter = { statut: LfStatut | "tous"; assurance: boolean; q: string };
export const LF_NO_FILTER: LfFilter = { statut: "tous", assurance: false, q: "" };

/** Texte sans voyelles brèves, tatwil ni casse, pour une recherche tolérante en arabe et en français. */
export function foldAr(s: string): string {
  return s.normalize("NFKD").replace(/[\u064B-\u0655\u0670\u0640\u0300-\u036f]/g, "").replace(/[\u0622\u0623\u0625]/g, "\u0627").toLowerCase();
}

function matches(a: LfArticle | null, q: string): boolean {
  if (!a) return false;
  return foldAr(`${a.n} ${a.titre} ${a.texte} ${a.cibles.map((c) => c.fr).join(" ")}`).includes(q);
}

/** Lignes retenues par le filtre : statut, « touche l'assurance » (dans l'une ou l'autre loi), recherche. */
export function filterRows(rows: LfRow[], f: LfFilter): LfRow[] {
  const q = foldAr(f.q.trim());
  return rows.filter((r) =>
    (f.statut === "tous" || r.ligne.statut === f.statut)
    && (!f.assurance || r.recent.assurance.length > 0 || (r.ancien?.assurance.length ?? 0) > 0)
    && (!q || matches(r.recent, q) || matches(r.ancien, q)));
}

/** Nombre de lignes par statut. */
export function countByStatut(rows: LfRow[]): Record<LfStatut, number> {
  const out: Record<LfStatut, number> = { proche: 0, voisin: 0, meme_disposition: 0, nouveau: 0 };
  for (const r of rows) out[r.ligne.statut] += 1;
  return out;
}

/** Articles de la loi précédente restés sans correspondant dans la plus récente. */
export function withoutFollowUp(data: LoisFinances): LfArticle[] {
  const c = data.comparaison;
  const precedente = c ? data.lois.find((l) => l.annee === c.precedente) : undefined;
  if (!c || !precedente) return [];
  const set = new Set(c.sans_suite);
  return precedente.articles.filter((a) => set.has(a.n));
}

/** Correspondant d'un article de la loi la plus récente (pour l'afficher sous l'article). */
export function counterpart(data: LoisFinances, annee: number, n: number): { ligne: LfLigne; ancien: LfArticle | null } | null {
  const c = data.comparaison;
  if (!c || c.recente !== annee) return null;
  const ligne = c.lignes.find((l) => l.n === n);
  if (!ligne) return null;
  const precedente = data.lois.find((l) => l.annee === c.precedente);
  return { ligne, ancien: ligne.avec !== null ? precedente?.articles.find((a) => a.n === ligne.avec) ?? null : null };
}

/** Article de la loi la plus récente qui reprend un article donné de la loi précédente. */
export function followUpOf(data: LoisFinances, annee: number, n: number): LfLigne | null {
  const c = data.comparaison;
  if (!c || c.precedente !== annee) return null;
  return c.lignes.find((l) => l.avec === n) ?? null;
}
