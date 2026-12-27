/** Chapitre 14 : la distribution. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { COMPTE25 } from "@/lib/cours/secteur2025";
import { avenant, reverser } from "@/lib/cours/agence";
import { versTtc } from "@/lib/cours/prime";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const LIGNES = [
  { nom: "Automobile", prime: 600_000, taux: 0.12 }, { nom: "Santé", prime: 200_000, taux: 0.08 }, { nom: "Incendie et divers", prime: 150_000, taux: 0.2 }, { nom: "Vie", prime: 50_000, taux: 0.1 },
];
/** Commissions de l'agence par branche, et indemnité du traité type (article 22) : 125 % auto et groupe, 235 % autres risques, épargne vie exclue. */
const [cAuto, cSante, cDivers, cVie] = LIGNES.map((x) => x.prime * x.taux) as [number, number, number, number];
const C = { auto: cAuto, sante: cSante, divers: cDivers, vie: cVie }, INDEMNITE = 1.25 * (cAuto + cSante) + 2.35 * cDivers;
/** Feuille de caisse d'une semaine et mois d'octobre (exemples fictifs, taux de taxe réels). */
const FEUILLE = [{ nom: "Incendie, dépôt", nette: 1_000, ttc: versTtc(1_000, { taux: 0.12 }), taux: 0.2 }, { nom: "Santé, une entreprise", nette: 5_000, ttc: versTtc(5_000, { taux: 0.12 }), taux: 0.08 }, { nom: "Automobile, un transporteur", nette: 1_000, ttc: versTtc(1_000, { taux: 0.12, victimes: 0.02, fixes: 0.8 }), taux: 0.12 }];
const FN = FEUILLE.reduce((s, x) => s + x.nette, 0), FT = FEUILLE.reduce((s, x) => s + x.ttc, 0), FC = FEUILLE.reduce((s, x) => s + x.nette * x.taux, 0), FR = reverser(FT, FC);
const MOIS = (() => {
  const vente = { nette: 2_000, ttc: versTtc(2_000, { taux: 0.12, accessoires: 20 }), com: 400 }, plus = avenant(1_200, 1_565, 100, 0.2), moins = avenant(730, 0, 150, 0.2);
  const ttc = vente.ttc + plus.ttc + moins.ttc, com = vente.com + plus.commission + moins.commission;
  return { vente, plus, moins, ttc, com, r: reverser(ttc, com) };
})();
if (Math.abs(FR.versement - 7212.8) > 1e-6 || Math.abs(MOIS.r.versement - 1714.4) > 1e-6) throw new Error("Chapitre 14 : les feuilles de caisse ne correspondent plus au texte.");
const PRIMES = LIGNES.reduce((s, x) => s + x.prime, 0), COM = LIGNES.reduce((s, x) => s + x.prime * x.taux, 0), CHARGES = 78_000;

export function distribution(m: Marche) {
  const a = (m.lire("agents") as { intermediaires: { annees: { annee: number; agents: number | null; courtiers: number | null; producteurs_vie: number | null }[] } }).intermediaires.annees.filter((x) => x.annee >= 2012);
  const d = a.at(-1)!, d0 = a[0]!;
  if (d.annee !== 2025 || d.agents !== 1171) throw new Error("distribution : le texte cite les chiffres 2025, à relire");
  const acq = COMPTE25.map((b) => ({ nom: b.nom, v: (b.acquisition / b.emises) * 100 })).sort((x, y) => y.v - x.v);
  return chapitre("distribution", {
    chapeau: "Personne ne se réveille avec l'envie d'acheter une assurance. Quelqu'un doit expliquer, comparer, rassurer, puis répondre au téléphone le jour de l'accident.",
    objectifs: ["distinguer agent, courtier, producteur et banque ;", "savoir pour qui chacun travaille ;", "calculer une commission et le résultat d'une agence ;", "lire un traité de nomination et une convention de courtage ;", "remplir une feuille de caisse et suivre un impayé ;", "conduire un entretien de vente honnête ;", "mesurer la fidélité d'un portefeuille."],
    ouverture: {
      titre: "La vitrine de Nour",
      blocs: [
        p("Nour a 29 ans, une maîtrise de gestion et une vitrine toute neuve à Msaken. Au-dessus de la porte, le nom d'une compagnie. Dedans, deux bureaux, une employée et un téléphone qui ne sonne pas encore."),
        p("Le premier client pousse la porte. Il veut « l'assurance la moins chère ». Nour pourrait taper trois chiffres et imprimer un contrat en quatre minutes. À la place, une question : « Vous vous servez de la voiture pour travailler ? » Il livre du pain, tous les matins."),
        p("Un contrat de promenade n'aurait pas convenu. Il coûte moins cher, jusqu'au jour de l'accident. Ce jour-là, le client ne se souviendra pas de la compagnie. Il se souviendra de Nour."),
      ],
      note: FICTIF,
    },
    sections: [
      section("canaux", "Qui vend, et pour qui ?",
        p("Tous les vendeurs ne sont pas du même côté de la table. La question à poser est simple : **qui l'a mandaté ?**"),
        tableau("Les canaux de distribution", ["Canal", "Il représente", "Ce qu'il peut faire", "Point à surveiller"], [
          ["**[[agent|Agent]]**", "Une ou plusieurs compagnies", "Conclure des contrats en leur nom", "Son offre est celle de ses mandants"],
          ["**[[courtier|Courtier]]**", "Le client", "Chercher chez toutes les compagnies", "Il répond de ses erreurs envers le client"],
          ["**[[producteur-vie|Producteur vie]]**", "Une compagnie", "Présenter vie et capitalisation", "Il ne vend pas d'automobile"],
          ["**[[bancassurance|Banque, Poste, microfinance]]**", "Une compagnie, par convention", "Présenter les branches permises", "Le crédit ne doit pas étouffer le conseil"],
          ["**Compagnie**", "Elle-même", "Vendre au siège, en agence directe, en ligne", "Le service après-vente"],
        ], { largeurs: [22, 23, 28, 27] }),
        loi("Carte obligatoire", "Code des assurances, articles 69 à 76", "code-assurances", undefined, ["Agents, courtiers et producteurs doivent détenir une **carte professionnelle** et figurer sur un registre du CGA.", "Une personne ne peut avoir qu'une seule carte.", "Le nom de l'intermédiaire doit apparaître sur le contrat.", "La carte est retirée à celui qui utilise les primes encaissées à des fins personnelles."]),
        p("Pour obtenir la carte, il faut notamment un casier vierge, un mandat écrit et une capacité professionnelle : diplôme et formation dans un organisme agréé. Le chapitre " + numero("metiers") + " décrit ces parcours."),
      ),
      section("reseau", "Un réseau dense, inégalement réparti",
        p(`En ${d.annee}, le CGA recense **${nb(d.agents!)} agents, ${d.courtiers} bureaux de courtage et ${d.producteurs_vie} producteurs vie**. L'agent reste le visage de l'assurance tunisienne.`),
        lignes(`Le nombre d'agents est passé de ${d0.agents} à ${nb(d.agents!)} depuis ${d0.annee}`, { alt: "Nombre d'agents d'assurance.", unite: "", dec: 0, min: 0, x: a.map((x) => x.annee), series: [{ nom: "Agents", c: "cie", v: a.map((x) => x.agents) }] }, { source: "Données réelles. CGA, rapports annuels." }),
        p("Mais la carte n'est pas uniforme. Le Grand Tunis réunit 507 agents, soit 43 % du total. Les trois gouvernorats les moins équipés en comptent 7 chacun. Pour un jeune agent, une ville moins équipée peut être une chance ; pour l'habitant, c'est parfois une heure de route."),
        barres("Quatre réseaux dépassent 120 agents", { alt: "Agents par compagnie.", unite: "", dec: 0, items: [["STAR", 170], ["COMAR", 129], ["GAT", 122], ["BNA Assurances", 121], ["Assurances Maghrebia", 100]].map(([n, v]) => ({ nom: String(n), v: Number(v), c: "cie" as const })) }, { source: "Données réelles, 2025 : les cinq premiers réseaux. CGA, rapport annuel, annexe 2." }),
      ),
      section("commission", "Comment se gagne la vie d'un intermédiaire",
        p("L'intermédiaire ne facture pas son conseil. Il reçoit une [[commission]], comprise dans la prime commerciale : le client la paie sans la voir."),
        formule("Commission", "×", "prime nette", "taux"),
        tableau("Une année dans l'agence de Nour", ["Branche", "Primes nettes", "Taux", "Commission"], [...LIGNES.map((x) => [x.nom, nb(x.prime), pct(x.taux, 0), nb(x.prime * x.taux)]), ["Total", nb(PRIMES), pct(COM / PRIMES, 1), nb(COM)]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars. Les taux réels dépendent du traité de nomination signé avec la compagnie." }),
        calcul("De la commission au revenu", "Troisième année d'activité.", [["Commissions", "tableau précédent", dt(COM)], ["Loyer, salaires, informatique", "charges de l'année", `− ${dt(CHARGES)}`], ["Résultat avant impôt", `${nb(COM)} − ${nb(CHARGES)}`, dt(COM - CHARGES), true]], "Un million de dinars de primes, et 45 000 DT pour Nour, avant l'impôt. L'argent des primes appartient à la compagnie, jamais à l'agence."),
        p("Combien de primes faut-il pour seulement payer les charges ? On divise les charges par le taux moyen : 78 000 ÷ 12,3 % ≈ 634 000 DT. En dessous, l'agence perd de l'argent."),
        barres("Vendre coûte plus cher dans les risques divers", { alt: "Frais d'acquisition rapportés aux primes émises, par branche.", unite: "%", dec: 1, items: acq.map((x) => ({ nom: x.nom, v: x.v, c: "taxe" as const })) }, { source: "Données réelles, 2025 : frais d'acquisition ÷ primes émises, affaires directes. Calcul d'après la FTUSA, rapport annuel, p. 85." }),
        p("Ces frais comprennent les commissions et les autres coûts pour obtenir le contrat. Une petite prime demande autant de travail qu'une grande : son taux est donc plus élevé."),
        atelier("agence", "Ouvrez votre agence", "Trouvez le volume de primes qui fait vivre une équipe de trois personnes."),
      ),
      section("traites", "Deux signatures : le traité de nomination et la convention",
        p("Avant de vendre son premier contrat, un intermédiaire en signe un autre : le sien. L'agent signe un [[traite-nomination]], le courtier une [[convention-courtage]]. Ces pages décident de tout : qui garde l'argent, combien de jours, et ce qui se passe à la fin."),
        h3("Le traité de nomination de l'agent"),
        p("La loi impose un modèle commun. La FTUSA et le syndicat des agents, le SNAGAT, l'ont négocié ; le ministre des Finances l'a approuvé le 31 décembre 2015. Chaque compagnie ajoute ses dispositions particulières, comme les taux de commission. Elles ne peuvent pas réduire les droits du modèle."),
        loi("Ce que Nour a signé", "Traité de nomination type des agents d'assurances, 1er octobre 2015", "traite-de-nomination-type-fdba74", undefined, [
          "**Fidélité** : toute la production va à la compagnie. Pour en représenter une autre, il faut son accord ; elle répond dans le mois (article 3).",
          "**Prime d'abord** : pas de premier contrat remis sans paiement comptant, sauf autorisation (article 8).",
          "**Quittances impayées** : à rendre sous un mois pour l'automobile des particuliers, trois mois pour le reste. Après, l'agent peut les devoir lui-même (article 8).",
          "**Compte à part** : les primes passent par un compte bancaire professionnel, que la compagnie peut consulter (articles 9 et 10).",
          "**Départ** : chacun peut rompre avec un préavis de six mois (article 21).",
        ]),
        h3("Le cautionnement : une garantie, pas un droit d'entrée"),
        p("L'agent encaisse l'argent d'un autre. La compagnie demande donc un [[cautionnement]] : espèces, titres, hypothèque, caution bancaire ou assurance caution. Le minimum est de 3 000 DT pour un débutant et de 5 000 DT pour un agent en exercice. Ensuite, un dixième des commissions s'y ajoute, jusqu'à un plafond calculé sur les primes encaissées l'année précédente."),
        formule("Plafond mensuel", "÷", "primes encaissées", "12"),
        p("Le plafond baisse quand l'argent circule vite : moitié moins si l'agent rend ses comptes tous les quinze jours, trois quarts de moins s'il les rend chaque semaine."),
        calcul("Le cautionnement de Nour", `${dt(PRIMES)} de primes encaissées l'an dernier.`, [["Comptes rendus chaque mois", `${nb(PRIMES)} ÷ 12`, dt(Math.round(PRIMES / 12))], ["Tous les quinze jours", "moitié", dt(Math.round(PRIMES / 24))], ["Chaque semaine", "un quart", dt(Math.round(PRIMES / 48)), true]], "Rendre ses comptes chaque semaine libère plus de 62 000 DT. La discipline a un prix, et il est en faveur de l'agence."),
        h3("Partir sans tout perdre"),
        p("Le [[portefeuille]] appartient à la compagnie (article 78 du code). Un agent qui s'en va ne vend donc pas ses clients comme on vend un stock. Il a deux voies : présenter un successeur que la compagnie accepte, ou recevoir une [[indemnite-compensatrice]]."),
        tableau("L'indemnité de Nour, au jour du départ", ["Branche", "Commission moyenne", "Coefficient", "Indemnité"], [["Automobile", nb(C.auto), "125 %", nb(C.auto * 1.25)], ["Santé de groupe", nb(C.sante), "125 %", nb(C.sante * 1.25)], ["Incendie et divers", nb(C.divers), "235 %", nb(C.divers * 2.35)], ["Épargne vie", nb(C.vie), "exclue", "0"], ["Total", "", "", nb(INDEMNITE)]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars. Commission moyenne des deux derniers exercices, supposés identiques ; tous les contrats sont à tacite reconduction. Coefficients réels : traité type, article 22." }),
        p(`La compagnie verse la moitié à la signature de l'accord, soit ${dt(INDEMNITE / 2)}, puis un quart à six mois et un quart à un an. En échange, l'agent ne présente plus d'assurances pendant trois ans. S'il décède, ses héritiers touchent l'indemnité ; ses proches sont prioritaires pour lui succéder, s'ils remplissent les conditions de la carte.`),
        p("Un agent révoqué pour faute grave n'est pas dans ce cas. S'il juge la décision abusive, une commission de conciliation, où siègent des agents, examine d'abord le dossier."),
        h3("La convention de courtage"),
        p("Le courtier travaille pour son client. Pourquoi signer avec la compagnie ? Parce qu'elle lui confie souvent deux choses : encaisser les primes et payer des sinistres en son nom. Depuis 2022, un règlement du CGA encadre ce moment où l'argent change de mains."),
        loi("Pas de courtier sans convention signée", "Règlement du CGA n° 2 du 24 juin 2022, articles 2 à 7", "reglement-2022-2", undefined, [
          "La convention fixe les délais d'encaissement et de versement, la commission, la gestion des sinistres, **la fréquence des inspections** et la fin de la relation.",
          "Les primes vont sur un compte professionnel dès leur encaissement, puis à la compagnie **sous 15 jours**, sauf autre accord.",
          "Au-delà de **500 000 DT de primes** avec une compagnie, un compte lui est réservé.",
          "Chaque trimestre, la compagnie envoie la liste des primes en retard ; le courtier répond **sous 10 jours**.",
          "Conventions et pièces se gardent **au moins 10 ans**.",
        ]),
        tableau("Le traité et la convention, côte à côte", ["", "Traité de nomination", "Convention de courtage"], [
          ["**Qui signe ?**", "L'agent et sa compagnie", "Le courtier et chaque compagnie"],
          ["**Qui est représenté ?**", "La compagnie", "Le client ; la compagnie seulement pour l'argent qu'elle confie"],
          ["**Modèle**", "Traité type obligatoire", "Texte libre, avec des clauses obligatoires"],
          ["**Exclusivité**", "Oui, sauf accord", "Non"],
          ["**Garantie**", "Cautionnement", "Non prévue par le règlement de 2022"],
          ["**À la fin**", "Indemnité compensatrice possible", "Ce que la convention prévoit"],
        ], { largeurs: [24, 36, 40] }),
        erreur("Garder la prime « jusqu'à la fin du mois »", "« Le client m'a payé le 3. Je verserai avec le reste. »",
          ["Un simple retard", "Passé le délai, la somme devient une dette de l'intermédiaire. La compagnie doit la provisionner à 100 %."],
          ["Encaisser, inscrire, verser", "Le même jour sur le compte professionnel, puis à la compagnie dans le délai signé."]),
        p(`Comment la compagnie vérifie-t-elle tout cela ? Elle envoie quelqu'un compter. C'est l'inspection, au chapitre ${numero("conformite")}.`),
      ),
      section("feuille", "La feuille de caisse et la commission nette",
        p("Nour a encaissé des primes toute la semaine. Combien garder, combien verser ? La réponse tient sur un document : la [[feuille-caisse|feuille de caisse]], que beaucoup appellent bordereau."),
        loi("Les règles du calcul", "Traité de nomination type, article 15", "traite-de-nomination-type-fdba74", undefined, [
          "La commission se calcule sur la prime **nette de tous impôts et taxes**.",
          "Les accessoires n'en donnent que si un accord particulier le prévoit.",
          "L'agent peut retenir sa commission, **et rien d'autre**, sur ce qu'il a encaissé.",
          "Un acompte ne donne pas droit à commission, sauf accord.",
        ]),
        p("Un détail surprend toujours les débutants : la [[retenue-source]]. La compagnie paie une commission, elle doit donc en prélever **10 %** pour l'État. Ce n'est pas un impôt en plus. C'est une avance sur l'impôt annuel de l'agent, prouvée par un certificat de retenue."),
        tableau("La feuille de caisse d'une semaine", ["Quittance encaissée", "Prime nette", "Payé par le client", "Taux", "Commission"], [
          ...FEUILLE.map((x) => [x.nom, nb(x.nette), nb(x.ttc), pct(x.taux, 0), nb(x.nette * x.taux)]), ["Total", nb(FN), nb(FT), "", nb(FC)],
        ], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, en dinars. La quittance automobile est une responsabilité civile : 14 % de prélèvements et 0,800 DT (chapitre " + numero("prime") + ")." }),
        calcul("Que verse Nour à la compagnie ?", "", [["Encaissé", "somme des quittances", dt(FT)], ["Commission brute", "sur les primes nettes", `− ${dt(FC)}`], ["Retenue à la source", "720 × 10 %", `+ ${dt(FR.retenue)}`], ["À verser", "7 860,800 − 720 + 72", dt(FR.versement), true], ["Commission nette de Nour", "720 − 72", dt(FR.net)]], "La compagnie verse les 72 DT au Trésor et remet le certificat à Nour. Tant que son cautionnement n'est pas complet, un dixième des commissions est prélevé en plus."),
        erreur("Calculer la commission sur le TTC", "« Le client a payé 5 600 DT pour la santé, à 8 % cela fait 448 DT. »",
          ["5 600 × 8 % = 448 DT", "On touche une commission sur l'argent de l'État."],
          ["5 000 × 8 % = 400 DT", "La base est la prime nette. L'inspection repère cette erreur en premier."]),
        atelier("feuille", "Remplissez la feuille de caisse", "Changez l'encaissement et le taux. Le montant à verser se met à jour."),
      ),
      section("recouvrement", "Une prime impayée, pas à pas",
        p("Le [[recouvrement]] fait peur aux débutants. Pourtant, chaque étape a une date et un responsable. Le premier geste n'est pas une menace, c'est un appel."),
        tableau("Qui fait quoi, et quand ?", ["Quand ?", "Qui ?", "Quoi ?"], [
          ["15 jours avant", "L'agence", "Appel ou message : montant, date, moyens de paiement"],
          ["Échéance", "L'agence", "Encaisser, remettre la quittance"],
          ["+ 7 jours", "L'agence", "Relance écrite, ton cordial"],
          ["+ 1 ou 3 mois", "L'agence", "Rendre la quittance impayée : 1 mois en auto des particuliers, 3 mois ailleurs"],
          ["Jour J", "La compagnie", "**Mise en demeure** par lettre recommandée avec accusé de réception"],
          ["J + 20", "", "La garantie est **suspendue**"],
          ["J + 30", "La compagnie", "Elle peut **résilier**, ou agir en justice"],
          ["Avant 2 ans", "La compagnie", "Agir ou écrire : ensuite, la dette est prescrite"],
        ], { largeurs: [20, 20, 60], note: "Les relances avant et après l'échéance sont des conseils du cours. Les autres délais viennent du code des assurances, articles 11, 14 et 15, et du traité type, article 8." }),
        h3("Une lettre qui tient devant le juge"),
        loi("Trois mentions obligatoires", "Code des assurances, article 11", "code-assurances", undefined, ["Dire clairement qu'il s'agit d'une **mise en demeure**.", "Rappeler la **date d'échéance** de la prime.", "**Recopier le texte de l'article 11**."]),
        p("Voici un modèle court, à faire valider par le service juridique de la compagnie."),
        p("_« Objet : mise en demeure de payer. Madame, Monsieur, votre prime de 817,600 DT, contrat n° 000, est arrivée à échéance le 1er mars 2027 et reste impayée. La présente lettre vaut mise en demeure. Sans paiement, la garantie sera suspendue vingt jours après l'envoi de cette lettre. Dix jours plus tard, nous pourrons résilier le contrat ou agir en justice. Si vous avez déjà payé, contactez-nous avec votre reçu. Texte de l'article 11 du code des assurances : (à recopier en entier). »_"),
        p("Envoyez-la au **dernier domicile connu**, et gardez l'accusé de réception. Sans preuve d'envoi, la garantie n'est pas suspendue : un sinistre resterait à payer."),
        calcul("Les dates d'un impayé", "Prime nette de 730 DT, contrat du 1er mars 2027. Lettre envoyée le 1er avril.", [["Suspension", "1er avril + 20 jours", "21 avril"], ["Résiliation possible", "21 avril + 10 jours", "1er mai"], ["Jours écoulés", "31 en mars, 30 en avril", "61 jours"], ["Prime réclamée, au plus", "730 × 61 ÷ 365", dt(122), true]], "Après la résiliation, l'assureur ne peut plus réclamer la prime des jours qui ne sont pas couverts. À la prime nette s'ajoute la taxe."),
        p("Le client paie enfin ? La garantie reprend **le lendemain** du paiement. Le sinistre survenu pendant la suspension, lui, n'est pas couvert."),
        erreur("Poursuivre un client en assurance vie", "« Il n'a pas payé sa prime d'épargne : envoyons le dossier à l'avocat. »",
          ["Agir comme en automobile", "L'article 41 l'interdit : en assurance vie, la compagnie ne peut pas exiger la prime."],
          ["Résilier ou réduire le contrat", `Le chapitre ${numero("vie")} explique la réduction et le rachat.`]),
      ),
      section("mois", "Un mois complet dans l'agence de Nour",
        p("Rassemblons tout. Octobre 2026, quatre semaines, quatre dossiers en assurance incendie. Prenez un crayon : chaque ligne utilise une règle du cours."),
        h3("Semaine 1 : une vente"),
        p("Une boutique signe. Prime nette de 2 000 DT, accessoires de 20 DT, TUA de 12 %. Nour gagne 20 % de la prime nette et rien sur les accessoires."),
        h3("Semaine 2 : un avenant"),
        p("Un menuisier ajoute une machine. L'avenant vaut 100 DT nets pour les 100 jours qui restent."),
        h3("Semaine 3 : une ristourne"),
        p("Une boutique ferme. La compagnie rend 300 DT nets, avec la taxe. Nour restitue sa commission."),
        h3("Semaine 4 : un silence"),
        p("Un renouvellement de 1 000 DT nets, soit 1 120 DT TTC, n'est pas payé. Nour appelle, puis écrit. Rien n'est encaissé : pas de commission."),
        tableau("Octobre, ligne par ligne", ["Opération", "Prime nette", "Encaissé TTC", "Commission"], [
          ["Vente", nb(MOIS.vente.nette), nb(MOIS.vente.ttc, 3), nb(MOIS.vente.com)], ["Avenant", nb(MOIS.plus.nette), nb(MOIS.plus.ttc, 3), nb(MOIS.plus.commission)], ["Ristourne", nb(MOIS.moins.nette), nb(MOIS.moins.ttc, 3), nb(MOIS.moins.commission)], ["Impayé", "1 000", "0", "0"], ["Total encaissé", "", nb(MOIS.ttc, 3), nb(MOIS.com)],
        ], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars." }),
        calcul("La clôture du mois", "Nour prépare son versement.", [["Encaissé", "2 262,400 + 112 − 336", dt(MOIS.ttc)], ["Commission brute", "400 + 20 − 60", `− ${dt(MOIS.com)}`], ["Retenue à la source", "360 × 10 %", `+ ${dt(MOIS.r.retenue)}`], ["À verser", "2 038,400 − 360 + 36", dt(MOIS.r.versement), true]]),
        h3("Et l'impayé, dans les comptes ?"),
        p(`Il devient un arriéré. Le chapitre ${numero("comptabilite")} donne la règle ; la voici appliquée aux 1 120 DT du client.`),
        tableau("Que devient cette créance ?", ["Situation", "Comptes de", "Taux", "Provision"], [
          ["Le client n'a pas payé", "2026", "0 %", "0"], ["Toujours rien un an plus tard", "2027", "20 %", nb(224)], ["Toujours rien deux ans plus tard", "2028", "100 %", nb(1_120)], ["Nour a gardé la quittance plus de trois mois, sans accord", "2026 ou 2027", "100 %", nb(1_120)],
        ], { droite: [2, 3], largeurs: [48, 18, 14, 20], note: "En dinars. Dans le dernier cas, la dette passe au nom de l'agent : elle est provisionnée en entier dès les premiers comptes qui la constatent." }),
        etapes("La clôture en cinq vérifications", { etapes: [
          { t: "La caisse", x: "Le solde du compte professionnel égale les encaissements.", c: "prix" }, { t: "Les quittances", x: "Chacune est payée, rendue, ou encore dans son délai.", c: "taxe" },
          { t: "Les commissions", x: "Calculées sur le net, ristournes déduites.", c: "cie" }, { t: "Le versement", x: "Envoyé à la date prévue, avec la feuille de caisse.", c: "prix" }, { t: "Les relances", x: "Une date et un nom pour chaque impayé.", c: "cout" },
        ] }),
      ),
      section("vendre", "Conduire une vente honnête",
        p("Une bonne vente ne commence pas par un tarif. Elle commence par des questions."),
        p(`Avant même de proposer, il faut savoir à qui l'on vend. La loi contre le blanchiment et le financement du terrorisme oblige à identifier le client et le bénéficiaire réel, à se méfier des versements inhabituels et à garder les documents. L'assurance vie est la plus exposée, parce qu'elle permet de faire entrer puis sortir de grosses sommes. Le chapitre ${numero("conformite")} donne les seuils et la marche à suivre.`),
        etapes("Un entretien en cinq temps", { etapes: [
          { t: "Écouter", x: "« Racontez-moi : qui conduit, où dort la voiture, que transportez-vous ? »", c: "prix" },
          { t: "Reformuler", x: "« Si je comprends bien, une semaine sans camionnette vous coûterait cher. »", c: "prix" },
          { t: "Proposer", x: "Deux solutions, pas huit. Dire ce que chacune ne couvre pas.", c: "cie" },
          { t: "Vérifier", x: "Relire ensemble les réponses, la franchise et les exclusions.", c: "cie" },
          { t: "Suivre", x: "Rappeler avant l'échéance, et le jour du sinistre.", c: "taxe" },
        ] }, { note: "Méthode proposée par le cours." }),
        erreur("Remplir le questionnaire à la place du client", "« Je coche non partout, ça ira plus vite. »",
          ["Gagner cinq minutes", "Une réponse fausse peut réduire ou annuler la garantie, et engager la responsabilité du vendeur."],
          ["Poser chaque question à voix haute", "Écrire la réponse du client, lui faire relire, lui faire signer."]),
        h3("Le cas de la banque"),
        p("La banque connaît les revenus, les projets et les crédits de son client. C'est un avantage puissant, et un risque : vendre une assurance que personne n'a comprise. Depuis 2022, un règlement du CGA impose de remettre une notice à chaque adhérent d'un contrat collectif, et la preuve de cette remise incombe au souscripteur."),
      ),
      section("portefeuille", "Garder ses clients",
        p("Trouver un client coûte plus de temps que le garder. Deux chiffres suffisent pour suivre la santé d'une agence."),
        calcul("Le tableau de bord de Nour", "500 clients en janvier ; 440 d'entre eux ont renouvelé ; 680 contrats en tout.", [["Taux de fidélité", "440 ÷ 500", pct(0.88)], ["Contrats par client", "680 ÷ 500", nb(1.36, 2), true]], "Un client qui possède trois contrats part moins facilement qu'un client qui n'en a qu'un."),
        lignes("Dix points de fidélité changent tout en cinq ans", { alt: "Clients restants selon le taux de fidélité.", unite: "", dec: 0, axe: "Années", x: [0, 1, 2, 3, 4, 5], series: [{ nom: "Fidélité 90 %", c: "prix", v: [0, 1, 2, 3, 4, 5].map((k) => Math.round(500 * 0.9 ** k)) }, { nom: "Fidélité 80 %", c: "cout", v: [0, 1, 2, 3, 4, 5].map((k) => Math.round(500 * 0.8 ** k)) }] }, { source: "Calcul du cours : 500 clients au départ, aucun nouveau client." }),
        p("Cette fidélité compte jusqu'au dernier jour : l'indemnité de départ se calcule sur les commissions des contrats qui se renouvellent."),
      ),
    ],
    essentiel: [
      "L'agent est mandaté par une ou plusieurs compagnies ; le courtier par son client.",
      "La carte professionnelle et l'inscription au registre du CGA sont obligatoires.",
      "Commission = prime nette × taux ; elle est déjà comprise dans la prime.",
      "Les primes encaissées appartiennent à la compagnie : y toucher coûte la carte.",
      "L'agent signe un traité de nomination type, le courtier une convention avec chaque compagnie.",
      "À verser = encaissé − commission + retenue à la source de 10 %.",
      "Impayé : relancer, mettre en demeure, suspendre à 20 jours, résilier à 30.",
      "Écouter, reformuler, proposer, vérifier, suivre.",
      "La fidélité d'un portefeuille vaut plus qu'une campagne de publicité.",
    ],
    exercices: [
      exo("La commission", "Un agent place un contrat incendie de 8 500 DT de prime nette. Son taux est de 18 %. Quelle est sa commission ?", [["Commission", 1_530, "DT"]], `8 500 × 18 % = **${dt(1_530)}**.`),
      exo("Le point mort", "Une agence dépense 60 000 DT par an. Son taux moyen de commission est de 12 %. Quel volume de primes nettes doit-elle réaliser pour ne rien perdre ?", [["Primes nettes", 500_000, "DT"]], `60 000 ÷ 12 % = **${dt(500_000)}**.`),
      exo("La fidélité", "Une agence avait 800 clients. Un an après, 680 sont toujours là. Quel est le taux de fidélité ? Avec le même taux, combien en restera-t-il un an plus tard ?", [["Fidélité", 85, "%"], ["Clients restants", 578, ""]], `680 ÷ 800 = **${pct(0.85)}**.`, "680 × 85 % = **578**."),
      exo("Le bon canal", "Un hôtel veut comparer les offres de six compagnies. Un agent représente deux compagnies. Combien d'offres l'agent ne pourra-t-il pas présenter ? Quel intermédiaire convient mieux ?", [["Offres manquantes", 4, ""]], "6 − 2 = **4**. Le courtier convient mieux : il est mandaté par le client et n'est pas tenu dans le choix des compagnies."),
      exo("Vendre deux fois mieux", "Une agence a 1 000 clients et 1 200 contrats. La commission moyenne est de 90 DT par contrat. Combien gagne-t-elle de plus si elle passe à 1,5 contrat par client ?", [["Commission supplémentaire", 27_000, "DT"]], `1 000 × 1,5 = 1 500 contrats, soit 300 de plus. 300 × 90 = **${dt(27_000)}**.`),
      exo("Le cautionnement", "Un agent a encaissé 720 000 DT de primes l'an dernier. Il rend ses comptes toutes les semaines. Quel est le plafond de son cautionnement ?", [["Plafond", 15_000, "DT"]], "Plafond mensuel : 720 000 ÷ 12 = 60 000 DT.", `Chaque semaine, il baisse des trois quarts : 60 000 × 25 % = **${dt(15_000)}**.`),
      exo("Le versement de la semaine", "Un agent a encaissé 11 200 DT TTC pour des contrats incendie, taxés à 12 % et sans accessoires. Sa commission est de 15 %. Combien verse-t-il à la compagnie ?", [["À verser", 9_850, "DT"]], "Primes nettes : 11 200 ÷ 1,12 = 10 000 DT. Commission : 10 000 × 15 % = 1 500 DT. Retenue : 1 500 × 10 % = 150 DT.", `11 200 − 1 500 + 150 = **${dt(9_850)}**.`),
      exo("Trop tôt pour suspendre ?", "Une mise en demeure part le 5 juin. Un incendie détruit le magasin le 20 juin. La prime n'est toujours pas payée. Combien de jours se sont écoulés ? À partir de combien de jours la garantie aurait-elle été suspendue ?", [["Jours écoulés", 15, "jours"], ["Suspension après", 20, "jours"]], "Du 5 au 20 juin : **15** jours. La suspension commence **20** jours après l'envoi.", "La garantie joue donc encore : le sinistre est couvert, même si la prime reste due."),
      exo("L'indemnité de départ", "Un agent part à la retraite. Ses commissions annuelles moyennes sont de 40 000 DT en automobile et de 20 000 DT en incendie, sur des contrats à tacite reconduction. Quelle indemnité reçoit-il ? Combien le jour de la signature ?", [["Indemnité", 97_000, "DT"], ["À la signature", 48_500, "DT"]], "40 000 × 125 % = 50 000 DT ; 20 000 × 235 % = 47 000 DT.", `Total : **${dt(97_000)}**, dont la moitié à la signature : **${dt(48_500)}**.`),
    ],
    sources: [
      CODE("articles 69 à 78"),
      source("Traité de nomination type", "FTUSA et SNAGAT, 1er octobre 2015, articles 3, 8 à 11 et 15 à 23", "reglementation/traite-de-nomination-type-fdba74"),
      source("Impayé et prescription", "code des assurances, articles 11, 14, 15 et 41", "reglementation/code-assurances"),
      source("Retenue à la source sur les commissions", "code de l'IRPP et de l'IS, édition 2026, articles 52 et 55", "reglementation/code-irpp-is"),
      source("Approbation du traité type", "décision du ministre des Finances du 31 décembre 2015", "reglementation/arrete-1992-9-art1"),
      source("Relation entre courtiers et sociétés", "règlement du CGA n° 2 du 24 juin 2022", "reglementation/reglement-2022-2"),
      source("Créances sur les intermédiaires", "décision du CGA n° 1 du 1er décembre 2021, articles 3, 4 et 8", "reglementation/decision-2021-1"),
      source("Contrats collectifs et conventions bancaires", "règlement du CGA n° 3-2022", "reglementation/reglement-2022-3"),
      source("Lutte contre le blanchiment", "loi organique n° 2015-26 du 7 août 2015", "reglementation/loi-2015-26"),
      source("Réseau et répartition géographique", "CGA, rapports annuels, structure du marché et annexe 2", "agents"),
      source("Frais d'acquisition par branche", "FTUSA, rapport annuel 2025, p. 85", "marche"),
    ],
  });
}
