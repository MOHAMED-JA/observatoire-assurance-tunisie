// Fonctions pures des résumés et de la tonalité (sans modèle), testées par test-resumes.mjs.

/** Phrases d'un passage : 40 à 350 caractères, surtout des lettres (les lignes de tableaux sont écartées). */
export function sentences(text) {
  return text.split(/(?<=[.!?؟؛])\s+/).map((s) => s.replace(/^[•▪·*\-–\s]+/, "").trim()).filter((s) => {
    if (s.length < 60 || s.length > 350) return false;
    const letters = (s.match(/\p{L}/gu) ?? []).length;
    if (letters / s.length < 0.5) return false;
    const words = s.split(/\s+/);
    if (words.filter((w) => /^\p{L}$/u.test(w)).length > words.length / 4) return false; // « F é d é r a t i o n »
    const upper = (s.match(/\p{Lu}/gu) ?? []).length;
    if (upper > letters * 0.4) return false; // titres et en-têtes de tableaux en capitales
    if (/…|\.{3}|\d+\s+[IVX]+\s*[-–.]|^ANNEXE|^APPENDIX/i.test(s)) return false;
    if ((s.match(/\b(19|20)\d\d\b/g) ?? []).length >= 5) return false; // en-tête de tableau : suite d'années // sommaire : « … 27 II- LA RÉASSURANCE »
    const en = words.filter((w) => /^(the|of|and|which|has|have|is|are|was|to|in|its|by|with|as|for)$/i.test(w)).length;
    if (en >= 2) return false; // passage anglais ou colonnes FR/EN mêlées par l'extraction du PDF
    return /[.!?؟؛]$/.test(s) && /^[\p{Lu}\p{Script=Arabic}«"(]/u.test(s); // une phrase complète, pas un intitulé
  });
}

/** Références de textes juridiques (listes de lois et décrets des rapports) : ni résumé ni tonalité. */
export const isLegalRef = (s) => /^(articles?|arr[êe]t[ée]|d[ée]cret|loi|circulaire|note|ordonnance|الفصل|قرار|أمر|قانون|منشور)(?=[\s\d:,.(°n]|$)/iu.test(s);

export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export function normalize(v) { const n = Math.sqrt(dot(v, v)) || 1; return v.map((x) => x / n); }

/** Sélection MMR : k éléments proches du centre et peu semblables entre eux. */
export function mmr(vecs, centre, k, lambda = 0.5) {
  const chosen = [];
  const rel = vecs.map((v) => dot(v, centre));
  while (chosen.length < Math.min(k, vecs.length)) {
    let best = -1, bestScore = -Infinity;
    vecs.forEach((v, i) => {
      if (chosen.includes(i)) return;
      const red = chosen.length ? Math.max(...chosen.map((j) => dot(v, vecs[j]))) : 0;
      const s = lambda * rel[i] - (1 - lambda) * red;
      if (s > bestScore) { bestScore = s; best = i; }
    });
    chosen.push(best);
  }
  return chosen;
}

/** Indice de tonalité (−100 à +100) et comptes, à partir des probabilités [positive, neutre, négative]. */
export function toneOf(probs) {
  if (!probs.length) return null;
  let sum = 0, pos = 0, neg = 0;
  for (const [p, , n] of probs) { sum += p - n; if (p > 0.5) pos++; else if (n > 0.5) neg++; }
  return { indice: Math.round((100 * sum) / probs.length), phrases: probs.length, positives: pos, negatives: neg, neutres: probs.length - pos - neg };
}

/** Phrase qui cite un texte juridique (« la loi n° 2008-8 », « l'article 2 de l'arrêté du… ») : annexes réglementaires
 *  des rapports annuels, écartées du résumé de l'activité et de la tonalité. */
export const citesLaw = (s) => /(loi|d[ée]cret|arr[êe]t[ée]|articles?|circulaire|r[èe]glement)s?\s+(n\s*°|du\s+\d|\d|du\s+ministre|d[ue]s?\s+minist|cga|g[ée]n[ée]ral)|(القانون|الأمر|القرار|الفصل|المنشور)\s+(عدد|\d)/iu.test(s);
