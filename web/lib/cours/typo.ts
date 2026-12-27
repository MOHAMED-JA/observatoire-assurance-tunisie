/** Nombres, montants et espaces insécables du cours (français). Aucun nombre du texte n'est mis en forme à la main. */

const FINE = "\u202f"; // espace fine insécable : milliers, %, ; ! ?
const INSEC = "\u00a0"; // espace insécable : unités, deux-points, guillemets

/** Arrondi décimal sans le défaut des nombres binaires (1,005 → 1,01). */
export const arrondi = (x: number, dec: number): number => Math.round((x + Math.sign(x) * 1e-9) * 10 ** dec) / 10 ** dec;

/** 1234.5 → « 1 234,5 ». Sans `dec`, garde jusqu'à trois décimales utiles. */
export function nb(x: number, dec?: number): string {
  const s = dec === undefined ? String(arrondi(x, 3)) : arrondi(x, dec).toFixed(dec);
  const [ent = "0", frac] = s.replace("-", "").split(".");
  const milliers = ent.replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
  return `${x < 0 && Number(s) !== 0 ? "\u2212" : ""}${milliers}${frac ? `,${frac}` : ""}`;
}

/** Montant en dinars. Un dinar compte 1 000 millimes : trois décimales dès que le montant n'est pas rond. */
export const dt = (x: number, dec?: number): string => `${dec === undefined ? montant(x) : nb(x, dec)}${INSEC}DT`;
/** Le même montant sans l'unité (colonnes de tableaux). */
export const montant = (x: number): string => nb(x, Number.isInteger(arrondi(x, 3)) ? 0 : 3);
/** 0.08 → « 8 % ». */
export const pct = (x: number, dec?: number): string => `${nb(x * 100, dec)}${FINE}%`;

/** Typographie : apostrophes, guillemets, espaces insécables devant la ponctuation double, les unités et les renvois. */
export function typo(s: string): string {
  return s
    .replace(/'/g, "\u2019")
    .replace(/\.\.\./g, "\u2026")
    .replace(/« ?/g, `«${INSEC}`)
    .replace(/ ?»/g, `${INSEC}»`)
    .replace(/ ([;!?])/g, `${FINE}$1`)
    .replace(/ :/g, `${INSEC}:`)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${FINE}`)
    .replace(/(\d) ([%‰])/g, `$1${FINE}$2`)
    .replace(/(\d) (DT|dinars?|millimes?|millions?|milliards?|chevaux|CV|km|ans|années?|jours|mois|heures)\b/g, `$1${INSEC}$2`)
    .replace(/(\d|1er) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/g, `$1${INSEC}$2`)
    .replace(/\b(n°|[Aa]rt\.|[Aa]rticles?|[Cc]hapitres?|[Ss]ections?|[Ff]igures?|[Tt]ableaux?|[Cc]lasses?|p\.|pages?|NC) (\d)/g, `$1${INSEC}$2`)
    .replace(/([\d%‰T)]) ([×÷+=−]) (?=[\d(−])/g, `$1${INSEC}$2${INSEC}`)
    .replace(/ × (?=\p{L})/gu, `${INSEC}×${INSEC}`);
}
