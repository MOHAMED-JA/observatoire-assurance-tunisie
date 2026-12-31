/** Calcul des délais du code des assurances. Les dates sont des jours sans heure, au format AAAA-MM-JJ. */
export type Regle = { unite: "ouvres" | "jours" | "mois" | "ans"; n: number; avant?: true };
export interface Echeance { id: string; num: string; regle: Regle }
/** Chaque durée est celle de l'article cité ; tests/unit/delais.test.ts la relit dans le texte officiel. */
export const SITUATIONS = [
  { id: "sinistre", echeances: [{ id: "declarer", num: "7", regle: { unite: "ouvres", n: 5 } }, { id: "agir", num: "14", regle: { unite: "ans", n: 2 } }] },
  { id: "vol", echeances: [{ id: "declarerVol", num: "7", regle: { unite: "ouvres", n: 2 } }, { id: "agir", num: "14", regle: { unite: "ans", n: 2 } }] },
  { id: "betail", echeances: [{ id: "declarerBetail", num: "7", regle: { unite: "jours", n: 1 } }, { id: "agir", num: "14", regle: { unite: "ans", n: 2 } }] },
  { id: "blesse", echeances: [{ id: "agirRoute", num: "125", regle: { unite: "ans", n: 3 } }] },
  { id: "nonAssure", echeances: [{ id: "saisir", num: "173", regle: { unite: "ans", n: 3 } }] },
  { id: "pv", echeances: [{ id: "reclamer", num: "148", regle: { unite: "mois", n: 1 } }] },
  { id: "reclamation", echeances: [{ id: "offre", num: "148", regle: { unite: "mois", n: 6 } }] },
  { id: "transaction", echeances: [{ id: "payer", num: "160", regle: { unite: "jours", n: 30 } }] },
  { id: "impaye", echeances: [{ id: "suspension", num: "11", regle: { unite: "jours", n: 20 } }, { id: "resiliation", num: "11", regle: { unite: "jours", n: 30 } }] },
  { id: "resilier", echeances: [{ id: "prevenir", num: "5", regle: { unite: "mois", n: 2, avant: true } }] },
  { id: "changement", echeances: [{ id: "signaler", num: "7", regle: { unite: "jours", n: 8 } }] },
  { id: "vente", echeances: [{ id: "suspendu", num: "22", regle: { unite: "jours", n: 10 } }, { id: "fini", num: "22", regle: { unite: "mois", n: 2 } }] },
] as const satisfies readonly { id: string; echeances: readonly Echeance[] }[];
export type SituationId = (typeof SITUATIONS)[number]["id"];
export type EcheanceId = (typeof SITUATIONS)[number]["echeances"][number]["id"];

const JOUR = 86_400_000;
const lire = (d: string) => new Date(`${d}T00:00:00Z`);
const ecrire = (d: Date) => d.toISOString().slice(0, 10);
export const dateValide = (d: string): boolean => /^(19|20)\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(lire(d).getTime()) && ecrire(lire(d)) === d;
export const ecart = (a: string, b: string): number => Math.round((lire(b).getTime() - lire(a).getTime()) / JOUR);

/** Le jour de départ n'est pas compté. Un mois finit au même quantième, ou au dernier jour du mois s'il n'existe pas. */
export function echeance(depart: string, r: Regle): string {
  const d = lire(depart), sens = r.avant ? -1 : 1;
  if (r.unite === "jours") return ecrire(new Date(d.getTime() + sens * r.n * JOUR));
  if (r.unite === "ouvres") {
    for (let n = r.n; n > 0;) { d.setUTCDate(d.getUTCDate() + sens); if (d.getUTCDay() % 6 !== 0) n--; }
    return ecrire(d);
  }
  const mois = d.getUTCMonth() + sens * r.n * (r.unite === "ans" ? 12 : 1);
  const dernier = new Date(Date.UTC(d.getUTCFullYear(), mois + 1, 0));
  return ecrire(new Date(Date.UTC(dernier.getUTCFullYear(), dernier.getUTCMonth(), Math.min(d.getUTCDate(), dernier.getUTCDate()))));
}

const ics = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
/** Lignes de 75 octets au plus, comme le demande la norme : l'arabe en compte deux par lettre. */
const plier = (l: string) => {
  const enc = new TextEncoder(), sorties: string[] = [];
  let ligne = "", poids = 0;
  for (const c of l) { const p = enc.encode(c).length; if (poids + p > 73) { sorties.push(ligne); ligne = " "; poids = 1; } ligne += c; poids += p; }
  return [...sorties, ligne].join("\r\n");
};
/** Fichier d'agenda : un jour entier par échéance, avec un rappel la veille. */
export function agenda(xs: { date: string; titre: string; detail: string }[], maintenant: Date): string {
  const plat = (d: string) => d.replace(/-/g, ""), fait = `${plat(ecrire(maintenant))}T000000Z`;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Observatoire Assurance Tunisie//Delais//FR", ...xs.flatMap((x, i) => [
    "BEGIN:VEVENT", `UID:${plat(x.date)}-${i}-${maintenant.getTime()}@observatoire-assurance-tunisie`, `DTSTAMP:${fait}`, `DTSTART;VALUE=DATE:${plat(x.date)}`, `SUMMARY:${ics(x.titre)}`, `DESCRIPTION:${ics(x.detail)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P1D", `DESCRIPTION:${ics(x.titre)}`, "END:VALARM", "END:VEVENT"]), "END:VCALENDAR", ""].map(plier).join("\r\n");
}
