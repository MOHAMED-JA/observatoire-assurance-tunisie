/** Champs d'une lettre : « {Étiquette|exemple} ». La même étiquette désigne le même champ dans toute la page. */
export interface Champ { nom: string; exemple: string }
export interface LettreAffichee { objet: string; corps: string[]; pieces: string[]; ouverture: string; fin: string; envoi: string }
const CHAMP = /\{([^}|]+)(?:\|([^}]+))?\}/g;

export const EXPEDITEUR = "Expéditeur : nom et adresse", DESTINATAIRE = "Destinataire : nom et adresse", LIEU = "Ville et date", SIGNATURE = "Nom de la personne qui signe";
/** Texte découpé : chaîne fixe, ou champ avec sa valeur. */
export type Morceau = string | { nom: string; valeur: string };
export function morceler(texte: string, valeurs: Record<string, string> = {}): Morceau[] {
  const r: Morceau[] = []; let i = 0;
  for (const m of texte.matchAll(CHAMP)) { if (m.index > i) r.push(texte.slice(i, m.index)); r.push({ nom: m[1]!, valeur: (valeurs[m[1]!] ?? "").trim() }); i = m.index + m[0].length; }
  if (i < texte.length) r.push(texte.slice(i));
  return r;
}
/** Un champ vide reste visible entre crochets. */
export const remplir = (texte: string, valeurs: Record<string, string> = {}) => morceler(texte, valeurs).map((m) => (typeof m === "string" ? m : m.valeur || `[${m.nom}]`)).join("");

export function champs(l: Pick<LettreAffichee, "objet" | "corps">): Champ[] {
  const r = new Map<string, string>();
  for (const m of [l.objet, ...l.corps].join("\n").matchAll(CHAMP)) r.set(m[1]!, r.get(m[1]!) || m[2] || "");
  return [...r].map(([nom, exemple]) => ({ nom, exemple }));
}
/** Mention d'envoi à écrire en haut de la lettre. */
export const mention = (envoi: string) => envoi.match(/^Lettre recommandée(?: avec accusé de réception)?/)?.[0] ?? "";

/** Lettre complète en texte simple, pour le presse-papiers. */
export function enTexte(l: LettreAffichee, v: Record<string, string>): string {
  const f = (nom: string) => remplir(`{${nom}}`, v);
  return [
    f(EXPEDITEUR), f(DESTINATAIRE), f(LIEU), mention(l.envoi), `Objet : ${remplir(l.objet, v)}`, l.ouverture, ...l.corps.map((x) => remplir(x, v)), l.fin, f(SIGNATURE),
    l.pieces.length ? `Pièces jointes :\n${l.pieces.map((x) => `- ${x}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
}
