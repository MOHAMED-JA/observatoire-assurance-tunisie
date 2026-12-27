/** Calculs des chapitres emprunteur, produit, grand risque, actuariat, gestion des risques, valorisation et responsabilités. */
import { actualiser, deces, l, restantDu } from "./viager";

/** Assurance décès d'un prêt à annuités constantes. Capital garanti d'une année : le capital restant dû au début de cette année. Table d'école, frais compris dans `frais`. */
export function emprunteur(x: { pret: number; taux: number; ans: number; age: number; technique?: number; frais?: number }) {
  const t = x.technique ?? 0.04, f = x.frais ?? 0.25, { annuite, soldes } = restantDu(x.pret, x.taux, x.ans);
  const annees = Array.from({ length: x.ans }, (_, k) => {
    const q = deces(x.age + k) / l(x.age + k), du = soldes[k]!;
    return { annee: k + 1, age: x.age + k, du, q, prime: du * q, valeur: (deces(x.age + k) / l(x.age)) * actualiser(du, t, k + 1) };
  });
  const pure = annees.reduce((s, a) => s + a.valeur, 0);
  return { annuite, soldes, annees, pure, unique: pure / (1 - f), somme: annees.reduce((s, a) => s + a.prime, 0) };
}
/** Capital réglé selon la quotité : la part du prêt couverte sur chaque tête. */
export const quotite = (du: number, part: number) => ({ banque: du * part, reste: du * (1 - part) });

/** Un produit nouveau : ce que laisse un contrat, puis le nombre de contrats qui paie les frais fixes. */
export function lancer(x: { prime: number; frequence: number; cout: number; commission: number; gestion: number; fixes: number; contrats: number }) {
  const sinistre = x.frequence * x.cout, marge = x.prime * (1 - x.commission) - x.gestion - sinistre;
  return { sinistre, commission: x.prime * x.commission, marge, seuil: marge > 0 ? Math.ceil(x.fixes / marge - 1e-9) : 0, resultat: marge * x.contrats - x.fixes, sp: sinistre / x.prime };
}

/** Grille du souscripteur : [critère, poids]. Notes de 1 (mauvais) à 5 (excellent) ; 3 = tarif de référence, 15 % par point d'écart. */
export const GRILLE = [["Construction", 25], ["Activité et procédés", 20], ["Protection contre le feu", 25], ["Prévention et entretien", 20], ["Voisinage et nature", 10]] as const;
export function noter(notes: readonly number[]) {
  const note = GRILLE.reduce((s, [, w], i) => s + (w * (notes[i] ?? 3)) / 100, 0);
  return { note, coefficient: 1 + (3 - note) * 0.15 };
}
/** Où va un grand risque : conservation, traité, puis facultative ou coassurance pour ce qui dépasse. */
export const placer = (smp: number, plein: number, traite: number) => { const garde = Math.min(smp, plein), t = Math.min(Math.max(0, smp - plein), traite); return { garde, traite: t, reste: Math.max(0, smp - garde - t) }; };

/** Crédibilité partielle : racine du nombre de sinistres rapporté à la norme (90 % de chances d'être à 5 % près). */
export const NORME = 1082;
export const credibilite = (n: number) => Math.min(1, Math.sqrt(n / NORME));
export const credible = (observe: number, marche: number, n: number) => { const z = credibilite(n); return { z, retenu: z * observe + (1 - z) * marche }; };
/** Tarif multiplicatif à deux critères, par la méthode des marges : les totaux de chaque ligne et de chaque colonne sont respectés. */
export function marges(expo: number[][], charge: number[][], tours = 200) {
  const a = expo.map(() => 1), b = expo[0]!.map(() => 1), som = (v: number[]) => v.reduce((x, y) => x + y, 0);
  for (let t = 0; t < tours; t++) {
    expo.forEach((r, i) => { a[i] = som(charge[i]!) / som(r.map((e, j) => e * b[j]!)); });
    b.forEach((_, j) => { b[j] = som(charge.map((r) => r[j]!)) / som(expo.map((r, i) => r[j]! * a[i]!)); });
  }
  const base = a[0]! * b[0]!;
  return { base, lignes: a.map((x) => x / a[0]!), colonnes: b.map((x) => x / b[0]!) };
}
/** Bornhuetter-Ferguson : reste à payer = coût attendu × part non encore payée. `reste` : facteur jusqu'au terme. */
export const bornhuetter = (attendu: number, reste: number) => attendu * (1 - 1 / reste);
/** Erreur type de Mack (1993) sur les restes à payer d'un triangle cumulé. */
export function mack(t: readonly (readonly number[])[]) {
  const n = t.length, f: number[] = [], s2: number[] = [], C = t.map((r) => [...r]);
  for (let j = 0; j < n - 1; j++) {
    let h = 0, b = 0; for (let i = 0; i < n - 1 - j; i++) { h += t[i]![j + 1]!; b += t[i]![j]!; }
    f.push(h / b);
    const m = n - 1 - j; let s = 0; for (let i = 0; i < m; i++) s += t[i]![j]! * (t[i]![j + 1]! / t[i]![j]! - f[j]!) ** 2;
    s2.push(m > 1 ? s / (m - 1) : Math.min(s2[j - 1]! ** 2 / s2[j - 2]!, s2[j - 2]!, s2[j - 1]!));
  }
  C.forEach((r) => { while (r.length < n) r.push(r[r.length - 1]! * f[r.length - 1]!); });
  const S = f.map((_, j) => { let b = 0; for (let i = 0; i < n - 1 - j; i++) b += t[i]![j]!; return b; });
  const lignes = C.map((r, i) => { const u = r[n - 1]!; let e = 0; for (let j = n - 1 - i; j < n - 1; j++) e += (s2[j]! / f[j]! ** 2) * (1 / r[j]! + 1 / S[j]!); return { reste: u - t[i]![t[i]!.length - 1]!, u, erreur: Math.sqrt(u * u * e) }; });
  let v = 0;
  lignes.forEach((x, i) => { let c = 0; for (let j = n - 1 - i; j < n - 1; j++) c += (2 * s2[j]!) / f[j]! ** 2 / S[j]!; v += x.erreur ** 2 + x.u * lignes.slice(i + 1).reduce((q, y) => q + y.u, 0) * c; });
  return { reste: lignes.reduce((q, x) => q + x.reste, 0), erreur: Math.sqrt(v), lignes };
}

/** Durée moyenne des paiements, pondérée par leur valeur actuelle, puis sensibilité à un point de taux. */
export function duree(flux: readonly number[], taux: number) {
  const va = flux.map((x, i) => actualiser(x, taux, i + 1)), valeur = va.reduce((a, b) => a + b, 0), d = va.reduce((s, v, i) => s + v * (i + 1), 0) / valeur;
  return { valeur, duree: d, sensibilite: d / (1 + taux) };
}
export const valeurFlux = (flux: readonly number[], taux: number) => flux.reduce((s, x, i) => s + actualiser(x, taux, i + 1), 0);
/** Test de résistance : fonds propres après des chocs, comparés à l'exigence. */
export const resister = (x: { fp: number; exige: number; actions: number; baisse: number; provisions: number; derive: number; crue: number; retention: number }) => {
  const a = x.actions * x.baisse, p = x.provisions * x.derive, c = Math.min(x.crue, x.retention), apres = x.fp - a - p - c;
  return { a, p, c, apres, avantTaux: x.fp / x.exige, taux: apres / x.exige };
};

/** Valeur d'un portefeuille qui s'éteint : résultat de l'année × part qui reste, chaque année. */
export const portefeuille = (resultat: number, garde: number, taux: number, ans: number) => { let v = 0; const a: number[] = []; for (let k = 1; k <= ans; k++) { const r = resultat * garde ** k; a.push(r); v += actualiser(r, taux, k); } return { valeur: v, annees: a }; };
/** Société qui verse un dividende croissant à un rythme constant. */
export const gordon = (dividende: number, exige: number, croissance: number) => dividende / (exige - croissance);

/** Réclamations successives face à un plafond par sinistre et à un plafond par an. */
export function plafonds(reclamations: number[], parSinistre: number, parAn: number) {
  let dispo = parAn;
  const paye = reclamations.map((r) => { const v = Math.min(r, parSinistre, dispo); dispo -= v; return v; });
  const total = paye.reduce((s, v) => s + v, 0);
  return { paye, total, reste: reclamations.reduce((s, v) => s + v, 0) - total };
}

/** Produit fictif du chapitre « Créer un produit » : assurance d'un téléphone. */
export const PRODUIT = { prime: 60, frequence: 0.08, cout: 350, commission: 0.15, gestion: 8, fixes: 45_000, contrats: 2_000 };
