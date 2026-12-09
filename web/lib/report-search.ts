// Recherche plein texte dans les rapports annuels (texte page par page), sans serveur.
export interface ReportText { slug: string; pages: string[] }
export interface Passage { slug: string; page: number; start: number; extrait: string; score: number }

/** Texte sans accents ni casse ; la longueur peut changer (ligatures), on ne s'en sert que pour tester. */
export const foldText = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

const STOP = new Set(["de", "la", "le", "les", "des", "du", "et", "en", "a", "au", "aux", "un", "une", "l", "d", "pour", "par", "sur", "dans"]);

/** Mots de la requête (au moins 2 caractères, sans mots vides). */
export function queryWords(q: string): string[] {
  return [...new Set(foldText(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2 && !STOP.has(w)))];
}

/** Passages contenant tous les mots, avec un extrait autour de la première occurrence ;
 *  du rapport le plus récent au plus ancien (ordre des rapports fournis), puis par page. */
export function findPassages(q: string, reports: ReportText[], radius = 160): { words: string[]; passages: Passage[] } {
  const words = queryWords(q);
  const passages: Passage[] = [];
  if (!words.length) return { words, passages };
  for (const r of reports) {
    r.pages.forEach((raw, i) => {
      const text = raw.replace(/[-_.·]{6,}/g, " … ").replace(/\s+/g, " ").trim();
      const f = foldText(text);
      if (!words.every((w) => f.includes(w))) return;
      // la décomposition NFKD garde en pratique la même longueur pour le français et l'arabe courants
      const at = f.indexOf(words[0]!);
      const start = Math.max(0, at - radius);
      const end = Math.min(text.length, at + words[0]!.length + radius);
      const extrait = `${start > 0 ? "… " : ""}${text.slice(start, end).trim()}${end < text.length ? " …" : ""}`;
      const score = words.reduce((s, w) => s + (f.split(w).length - 1), 0);
      passages.push({ slug: r.slug, page: i + 1, start, extrait, score });
    });
  }
  return { words, passages };
}

/** Pages les plus proches d'une liste de mots (tous s'il y en a deux au plus, sinon au moins la moitié), pour l'assistant :
 *  score = mots distincts trouvés, puis nombre d'occurrences ; un extrait autour du premier mot trouvé. */
export function rankPassages(words: string[], reports: ReportText[], limit = 3, radius = 180): Passage[] {
  const ws = [...new Set(words.map(foldText).filter((x) => x.length >= 3))];
  if (!ws.length) return [];
  // un ou deux mots : tous ; au-delà : au moins la moitié
  const need = ws.length <= 2 ? ws.length : Math.ceil(ws.length / 2);
  const out: Passage[] = [];
  for (const r of reports) {
    r.pages.forEach((raw, i) => {
      const text = raw.replace(/[-_.·]{6,}/g, " … ").replace(/\s+/g, " ").trim();
      const f = foldText(text);
      const found = ws.filter((w) => f.includes(w));
      if (found.length < need) return;
      const occ = found.reduce((s, w) => s + (f.split(w).length - 1), 0);
      const at = Math.min(...found.map((w) => f.indexOf(w)));
      const start = Math.max(0, at - radius);
      const end = Math.min(text.length, at + radius);
      const extrait = `${start > 0 ? "… " : ""}${text.slice(start, end).trim()}${end < text.length ? " …" : ""}`;
      out.push({ slug: r.slug, page: i + 1, start, extrait, score: found.length * 1000 + Math.min(occ, 999) });
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
