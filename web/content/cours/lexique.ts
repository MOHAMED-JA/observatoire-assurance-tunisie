/** Lexique et index des textes, tirés des chapitres : rien n'est écrit deux fois. */
import { TERMES, type TermeCours } from "@/lib/cours/termes";
import type { ArticleVu, Renvoi, TermeVu, TexteVu } from "@/lib/cours/lexique";
import { typo } from "@/lib/cours/typo";
import { lireChapitre } from "./edition";
import { IDS } from "./plan";
import { brut } from "./recherche";
import { adresseArticle, citations, TEXTES } from "./textes";

const renvoi = (c: string, s: string): Renvoi => { const x = lireChapitre(c).sections.find((y) => y.id === s)!; return { n: x.n, titre: brut(x.titre), lien: `${c}/#${s}` }; };
const uniques = (xs: { c: string; s: string }[]) => [...new Map(xs.map((x) => [`${x.c}#${x.s}`, x])).values()].map((x) => renvoi(x.c, x.s));
const alpha = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** Termes employés dans le livre. La section qui définit le terme vient d'abord, puis les autres sections, trois au plus. */
export function termesDuLivre(): TermeVu[] {
  const def = new Map<string, { x: string; c: string; s: string }>(), ou = new Map<string, { c: string; s: string }[]>();
  for (const c of IDS) for (const s of lireChapitre(c).sections) {
    for (const b of s.blocs) if (b.t === "definition" && !def.has(b.terme)) def.set(b.terme, { x: brut(b.x), c, s: s.id });
    for (const m of JSON.stringify(s.blocs).matchAll(/\[\[([^\]|]+)|"terme":"([^"]+)"/g)) { const id = (m[1] ?? m[2])!; ou.set(id, [...(ou.get(id) ?? []), { c, s: s.id }]); }
  }
  return (Object.entries(TERMES) as [string, TermeCours][]).filter(([id]) => ou.has(id)).map(([id, x]) => {
    const d = def.get(id);
    return { id, fr: typo(x.fr), ar: x.ar, en: x.en, ...(x.usage && { usage: true as const }), ...(d && { def: d.x }), ou: uniques([...(d ? [{ c: d.c, s: d.s }] : []), ...ou.get(id)!]).slice(0, 4) };
  }).sort((a, b) => alpha.compare(a.fr, b.fr));
}

/** Textes cités, avec leurs articles dans l'ordre et les sections qui en parlent. */
export function textesDuLivre(): TexteVu[] {
  const cs = citations();
  return TEXTES.flatMap((t): TexteVu[] => {
    const xs = cs.filter((c) => c.texte === t.id);
    if (!xs.length) return [];
    const articles = [...new Set(xs.flatMap((c) => (c.article ? [c.article] : [])))].sort(alpha.compare)
      .map((n): ArticleVu => { const page = adresseArticle(t.id, n); return { n, ...(page && { page }), ou: uniques(xs.filter((c) => c.article === n)) }; });
    // un texte cité seulement en entier garde ses sections ; sinon, celles qui ne citent aucun article
    const dits = new Set(xs.filter((c) => c.article).map((c) => `${c.c}#${c.s}`));
    const page = adresseArticle(t.id);
    return [{ id: t.id, nom: typo(t.nom), ...(page && { page }), ...(t.ailleurs && { ailleurs: true as const }), articles, ou: uniques(xs.filter((c) => !dits.has(`${c.c}#${c.s}`))) }];
  });
}
