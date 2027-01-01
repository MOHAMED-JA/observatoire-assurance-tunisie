/** Questions du jour : l'examen, les définitions et les erreurs fréquentes du livre, chacune avec la section qui l'explique. Rien n'est inventé ici,
 *  sauf l'énoncé des erreurs, récrit pour se comprendre seul : « chapitre | rang de l'erreur dans le chapitre | question ». */
import { lireChapitre } from "./edition";
import { IDS, numero } from "./plan";
import { cleDe } from "@/lib/cours/revision";
import { TERMES } from "@/lib/cours/termes";
import type { QuestionJour } from "@/lib/cours/jour";
import { typo } from "@/lib/cours/typo";

const SITUATIONS = `
utilite | 0 | Une cliente n'a eu aucun sinistre en dix ans et regrette ses 10 primes de 900 DT. Qu'a-t-elle reçu en échange ?
risque | 0 | Un pêcheur vient de passer trois hivers calmes. Que dire du prochain ?
acteurs | 0 | Une entreprise veut connaître la meilleure offre du marché. Elle consulte un seul agent. Que penser ?
contrat | 0 | Après un dégât des eaux, un assuré relance sa compagnie par téléphone pendant plus de deux ans. Qu'est-ce qui aurait gardé son droit ?
prime | 1 | Une prime de risque vaut 252 DT. Les frais et le bénéfice prennent 30 % du prix de vente. Quel est ce prix ?
prime | 2 | Une prime toutes taxes comprises vaut 291,200 DT, avec une taxe de 12 %. Comment retrouver la prime hors taxe ?
prime | 3 | Un contrat s'arrête en cours d'année. L'assureur doit rendre 300 DT de prime nette, et la taxe est de 12 %. Combien rend-il au client ?
prime | 4 | Un client veut payer la moitié aujourd'hui et le reste à la fin du mois. Que fait l'agent ?
sinistre | 1 | Un client mécontent envoie un courrier désagréable. Que lui répondre ?
droit | 0 | Un conducteur ne renouvelle pas sa garantie vol. Est-il en infraction ?
auto | 1 | Le responsable d'un accident n'avait pas d'assurance. Que fait la victime blessée ?
sante | 0 | Une entreprise de 30 salariés affiche un S/P de 160 % cette année. Que conclure ?
incendie | 0 | Comment choisir la durée d'une garantie des pertes d'exploitation ?
incendie | 1 | Une fissure apparaît la huitième année après la réception d'un immeuble. Que fait le propriétaire ?
transport | 0 | La marchandise d'un importateur assuré arrive abîmée. Comment cela se passe-t-il ?
vie | 0 | Un épargnant a besoin d'argent et pense arrêter son contrat d'assurance vie. Par quoi commencer ?
emprunteur | 0 | Pour un prêt, un couple s'assure à 50 % sur chaque tête. Que faut-il vérifier ?
takaful | 0 | Le fonds des adhérents d'une compagnie takaful n'a plus assez d'argent pour payer. Que se passe-t-il ?
voyage | 0 | Un malade doit rentrer d'urgence de l'étranger. Son fils trouve trois billets à 2 900 €. Que fait-il ?
accidentsvie | 0 | Une cycliste renversée reçoit 11 000 DT de l'assureur de la voiture. Elle a aussi un contrat individuel accident. Que fait-elle ?
protectionjuridique | 0 | Un désaccord commence le 3 mars. Le contrat de protection juridique est signé le 10 mars. Que retenir ?
handicap | 0 | La carte de handicap suffit-elle pour obtenir le capital d'invalidité d'un contrat ?
frontieres | 0 | Un visiteur veut prêter sa voiture à son cousin, qui n'a pas de permis valable en Tunisie. Que retenir ?
accidentstravail | 0 | Une ouvrière se coupe la main, met un pansement et continue. Que fait l'employeur ?
dirigeants | 0 | Un commercial apporte 1 000 000 DT de ventes, avec une marge de 25 %. Quel montant l'entreprise assure-t-elle sur sa tête ?
navires | 0 | Un bateau assuré pour la pêche va transporter des touristes cet été. Que fait le propriétaire ?
caution | 0 | Un oncle va signer « caution solidaire et indivisible » pour le crédit de son neveu. Quelle est la bonne attitude ?
pme | 0 | Un voisin paie son assurance moitié moins cher pour une usine « pareille ». Que fait la cheffe d'entreprise ?
corporel | 0 | Un maçon gagne 1 800 DT par mois en espèces et ne déclare rien. Comment protéger son indemnité s'il est blessé un jour ?
jurisprudence | 0 | Comment un gestionnaire justifie-t-il le refus d'un dossier déclaré trop tard ?
sinistregeant | 0 | Après l'incendie de son usine, un propriétaire demande 3 millions tout de suite. Que fait la compagnie ?
negocier | 0 | Un client dit : « C'est cher. » Que lui répondre ?
negocier | 1 | Un agent veut accorder 8 % de remise à un bon client. Comment s'y prend-il ?
ouvriragence | 0 | La caisse est vide, mais le compte de l'agence contient 9 000 DT de primes à reverser. Comment ne jamais confondre les deux ?
marketing | 0 | Une affiche veut promettre « Remboursé en 48 heures ». Quelle est la bonne méthode ?
banqueassurance | 0 | Un client de la banque doit remplir un questionnaire de santé. Comment le conseiller s'y prend-il ?
accueil | 0 | Un client se fâche, alors qu'il n'a jamais envoyé sa facture. Que lui dire ?
distribution | 1 | Un client a payé 5 600 DT pour un contrat santé, taxe de 12 % comprise. Combien vaut une commission de 8 % ?
distribution | 2 | Un client ne paie plus la prime de son contrat d'épargne. Que fait la compagnie ?
produit | 0 | Un nouveau contrat ne couvre pas le vol sans violence. Où et quand le dire ?
produit | 1 | 4 000 contrats vendus, l'objectif est dépassé, mais chaque contrat coûte plus qu'il ne rapporte. Faut-il doubler la publicité ?
reassurance | 0 | Une compagnie a cédé 80 % d'un gros contrat. Peut-elle cesser d'y penser ?
placements | 0 | Une compagnie a 105 millions de placements pour 100 millions de provisions. Que conclure ?
comptabilite | 2 | Une compagnie double ses ventes en novembre et en décembre. A-t-elle fait une belle année ?
comptes | 0 | La compagnie Un gagne 20 millions, la compagnie Deux en gagne 12. Laquelle est la plus rentable ?
ratios | 0 | Un bon ratio combiné, c'est combien ?
solvabilite | 0 | « Nous avons 200 millions de provisions, nous sommes solides. » Que répondre ?
valorisation | 0 | Une compagnie à vendre a 60 millions de capitaux propres. Le vendeur propose « le prix du bilan ». Que fait l'acheteur ?
conformite | 1 | Un dossier a été signalé pour soupçon de blanchiment. Le client demande pourquoi il attend. Quelle attitude adopter ?
conformite | 2 | Un employeur demande pourquoi les dépenses de santé de ses salariés augmentent. Que lui envoyer ?
fraude | 0 | Un gestionnaire soupçonne une fraude. Qu'écrit-il au client ?
numerique | 0 | Un client a accepté son contrat en ligne. La compagnie a gardé une capture d'écran. Est-ce suffisant ?
systemes | 0 | Un agent s'est trompé de montant dans le logiciel. Comment corriger ?
equipes | 0 | Comment récompenser une équipe qui traite des sinistres ?
probabilites | 0 | Deux boutiques ont chacune une chance sur cent de brûler dans l'année. Comment calculer la chance qu'elles brûlent toutes les deux ?
probabilites | 3 | On forme les 50 conducteurs qui ont eu le plus d'accidents. L'année suivante, leurs accidents baissent de 40 %. Comment savoir si la formation a servi ?
tableur | 1 | Pour calculer un S/P, par quelle prime faut-il diviser les sinistres ?
marche | 0 | Une part de marché passe de 30,1 % à 31,5 %. Comment le dire ?
maghreb | 0 | « En dollars, le marché de ce pays a chuté de 20 %. » Que faire de cette phrase ?
climat | 0 | Un hôtelier trouve l'extension inondation trop chère. Quel est le bon réflexe ?
micro | 0 | « Personne ne réclame jamais sur notre petit contrat ! » Que fait un bon responsable ?
metiers | 0 | Vous avez payé 3 000 DT au lieu de 300. Que faites-vous ?
`;

const net = (x: string) => typo(x.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, (_, id: string) => nom(id)).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, ""));
const nom = (id: string) => (TERMES as Record<string, { fr: string }>)[id]?.fr ?? id;
const plat = (x: string) => x.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** Ordre fixe tiré du texte : le même pour tous les lecteurs. */
const melanger = (xs: string[], graine: string) => [...xs].sort((a, b) => (cleDe(graine + a) < cleDe(graine + b) ? -1 : 1));

export function questionsDuJour(): QuestionJour[] {
  const out: QuestionJour[] = [], definitions: { c: string; s: string; terme: string; x: string }[] = [], erreurs = new Map<string, { s: string; faux: [string, string]; juste: [string, string] }>();
  for (const c of IDS) {
    let n = 0;
    for (const s of lireChapitre(c).sections) for (const b of s.blocs) {
      if (b.t === "quiz") for (const q of b.questions) out.push({ q: net(q.q), choix: q.choix.map(net), bonne: q.bonne, pourquoi: net(q.pourquoi), c: q.revoir.c, s: q.revoir.s, n: numero(q.revoir.c) });
      if (b.t === "definition") definitions.push({ c, s: s.id, terme: nom(b.terme), x: net(b.x) });
      if (b.t === "erreur") erreurs.set(`${c} ${n++}`, { s: s.id, faux: [b.faux.calcul, b.faux.suite], juste: [b.juste.calcul, b.juste.suite] });
    }
  }
  const poser = (q: string, bonne: string, autres: string[], pourquoi: string, c: string, s: string) => {
    const choix = melanger([bonne, ...autres], q);
    out.push({ q, choix, bonne: choix.indexOf(bonne), pourquoi, c, s, n: numero(c) });
  };
  definitions.forEach((d, i) => {
    // un terme déjà écrit dans sa définition donnerait la réponse
    if (plat(d.x).includes(plat(d.terme))) return;
    const proches = [...definitions].map((x, k) => ({ x, e: Math.abs(k - i) + (x.c === d.c ? 0 : 3) })).filter(({ x }) => x !== d && x.terme !== d.terme && !plat(d.x).includes(plat(x.terme))).sort((a, b) => a.e - b.e);
    poser(`Quel mot correspond à cette définition ? « ${d.x.replace(/[.\s]+$/, "")}. »`, d.terme, proches.slice(0, 2).map((p) => p.x.terme), `C'est la définition du chapitre ${numero(d.c)}, avec des exemples.`, d.c, d.s);
  });
  for (const l of SITUATIONS.trim().split("\n")) {
    const [c, n, q] = l.split(" | ") as [string, string, string], e = erreurs.get(`${c} ${n}`);
    if (!e) throw new Error(`Question du jour sans erreur correspondante : ${l}`);
    poser(net(q), net(e.juste[0]), [net(e.faux[0])], `${net(e.juste[1])} L'autre réponse : ${net(e.faux[1])}`, c, e.s);
  }
  return out.sort((a, b) => (cleDe(a.q) < cleDe(b.q) ? -1 : 1));
}
