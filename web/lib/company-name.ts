/** Nom de société lisible : les tableaux officiels impriment souvent les noms en capitales (« ASSURANCES
 *  MAGHREBIA VIE ») ; on garde les sigles en capitales et on écrit les autres mots normalement
 *  (« Assurances Maghrebia Vie »). Un nom qui contient déjà des minuscules est laissé tel quel. */
const ACRONYMS = new Set(["AMI", "BH", "BIAT", "BNA", "CARTE", "COMAR", "COTUNACE", "CTAMA", "GAT", "MAE", "MGA", "STAR", "UIB"]);
const SPECIAL: Record<string, string> = { ASTREE: "Astrée", ASSURCREDIT: "Assurcrédit" };

export function companyName(nom: string): string {
  if (/[a-zà-ÿ]/.test(nom) || !/[A-Z]/.test(nom)) return nom;
  return nom.split(/(\s+|-)/).map((w) => {
    if (!/[A-Z]/.test(w)) return w;
    if (ACRONYMS.has(w)) return w;
    if (SPECIAL[w]) return SPECIAL[w];
    return w.charAt(0) + w.slice(1).toLowerCase();
  }).join("");
}
