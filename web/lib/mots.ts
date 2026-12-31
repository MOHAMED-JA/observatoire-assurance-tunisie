/** Un mot expliqué : `m` les écritures cherchées dans la page, `x` la suite qui l'écarte, `c` la section du Grand Livre (numéro, titre, adresse). */
export interface Mot { id: string; t: string; s?: string; d: string; f?: string; m: string[]; x?: string; c: [n: string, titre: string, lien: string] }

const proteger = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const DIACRITIQUES = "[\\u064B-\\u0652]*";
/** Écriture d'un terme sous forme de motif : pluriels, apostrophes et espaces insécables ; en arabe, articles, préfixes et voyelles. */
function motif(forme: string, langue: string): string {
  return forme.split(/[\s\u00a0\u202f]+/).map((m) => {
    if (langue === "ar") {
      const nu = m.replace(/[\u064B-\u0652]/g, "").replace(/^ال/, "");
      return `(?:[وفبك]?(?:ال|لل|ل)?)${[...nu].map(proteger).join(DIACRITIQUES)}${DIACRITIQUES}`;
    }
    const x = proteger(m).replace(/['’]/g, "['’]");
    return /\p{L}{3}$/u.test(m) && !/[sxz]$/i.test(m) ? `${x}${langue === "fr" ? "[sx]?" : "s?"}` : /[^s]s$/i.test(m) && m.length > 4 ? `${x}?` : x;
  }).join("[\\s\\u00a0\\u202f]+");
}
const longueur = (m: Mot) => Math.max(...m.m.map((x) => x.length));

/** Cherche les mots dans un texte. Le plus long l'emporte ; un sigle doit garder ses majuscules. */
export function chercheur(liste: Mot[], langue: string): (texte: string) => { mot: Mot; de: number; a: number }[] {
  const mots = [...liste].sort((a, b) => longueur(b) - longueur(a));
  const re = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${mots.map((m) => `(${[...m.m].sort((a, b) => b.length - a.length).map((x) => motif(x, langue)).join("|")})`).join("|")})(?![\\p{L}\\p{N}_])`, "giu");
  return (texte) => {
    const out: { mot: Mot; de: number; a: number }[] = [];
    for (const m of texte.matchAll(re)) {
      const mot = mots[m.slice(1).findIndex((x) => x !== undefined)]!;
      if (mot.s && m[0].toLowerCase() === mot.s.toLowerCase() && m[0] !== mot.s) continue;
      if (mot.x && new RegExp(`^s?[\\s\\u00a0](?:${mot.x})`, "iu").test(texte.slice(m.index + m[0].length))) continue;
      out.push({ mot, de: m.index, a: m.index + m[0].length });
    }
    return out;
  };
}
