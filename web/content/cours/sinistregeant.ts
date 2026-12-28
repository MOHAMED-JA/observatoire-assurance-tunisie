/** Chapitre sur les sinistres géants. Orage et usine fictifs ; chiffres de 2010 à 2012 : rapport du CGA. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const HEURES = 336 * 5;
if (HEURES / (6 * 7) !== 40 || HEURES / (12 * 7) !== 20) throw new Error("sinistregeant : l'exemple ne correspond plus au texte.");

export function sinistregeant() {
  return chapitre("sinistregeant", {
    chapeau: "Un sinistre ordinaire occupe un bureau. Un sinistre géant occupe toute la compagnie. On le gagne ou on le perd dans les trois premiers jours, avec des décisions prises bien avant.",
    objectifs: ["reconnaître les deux formes d'un sinistre géant ;", "organiser les premières soixante-douze heures ;", "trier des centaines de dossiers sans en oublier ;", "payer vite sans vider la caisse ;", "réviser une estimation sans affoler personne ;", "tirer les leçons de 2011."],
    ouverture: {
      titre: "Dimanche, 2 h 14",
      blocs: [
        p("Le téléphone de Ramzi sonne dans le noir. Il dirige les sinistres d'une compagnie. « L'usine de peinture brûle à Ben Arous. Et il y a des maisons derrière. »"),
        p("À quatre heures, il est devant la grille. À six heures, il a trois nombres sur sa main, au stylo : 1 usine, 336 voisins, 0 blessé. À sept heures, un journaliste lui demande combien cela va coûter."),
        p("« Je ne sais pas, répond Ramzi. Mais je sais qui sera payé en premier. »"),
      ],
      note: `Personnages, usine et montants fictifs. L'évaluation d'un grand risque avant le contrat est au chapitre ${numero("grandrisque")} ; les catastrophes du climat, au chapitre ${numero("climat")}.`,
    },
    sections: [
      section("formes", "Deux géants qui ne se ressemblent pas",
        def("cumul-evenement", "Situation où un seul événement touche beaucoup de contrats à la fois."),
        tableau("Un gros, ou beaucoup de petits", ["", "Un seul énorme dossier", "Des centaines de petits"], [
          ["Exemple", "une usine, un navire", "un orage, une émeute"], ["Ce qui manque", "un expert très spécialisé", "des bras"], ["Le danger", "se tromper de plusieurs millions", "oublier des gens"], ["Le bon chef", "un spécialiste patient", "un organisateur"],
        ], { largeurs: [20, 40, 40] }),
        p("La nuit de Ramzi mélange les deux. L'usine est un gros dossier. Les 336 voisins sont des petits. Sa première décision : **deux équipes, deux salles, deux chefs**. Sinon l'usine mange tout le temps, et les voisins attendent."),
      ),
      section("trois-jours", "Les soixante-douze premières heures",
        etapes("Trois jours, neuf gestes", { etapes: [
          { t: "Ouvrir la cellule", x: "Une salle, un tableau, un chef. Une réunion courte, matin et soir.", c: "cie", quand: "heure 2" },
          { t: "Protéger", x: "Faire couvrir, sécher, garder les lieux. Reloger ceux qui n'ont plus de toit, si leur contrat le prévoit.", c: "prix", quand: "heure 6" },
          { t: "Prévenir le réassureur", x: "Un courriel suffit : quoi, où, quand, ordre de grandeur. Le traité fixe souvent un délai.", c: "cie", quand: "heure 12" },
          { t: "Appeler les experts", x: "Réserver des ingénieurs avant les autres compagnies. Ils seront vite tous pris.", c: "cout", quand: "heure 12" },
          { t: "Ouvrir un numéro unique", x: "Une seule porte d'entrée. Un numéro de dossier donné pendant l'appel.", c: "prix", quand: "jour 1" },
          { t: "Trier", x: "Urgent, simple, complexe. Tout le monde est classé avant ce soir.", c: "cie", quand: "jour 1" },
          { t: "Payer les premières avances", x: "Petites, rapides, notées.", c: "prix", quand: "jour 2" },
          { t: "Chercher les responsables", x: "Garder les preuves. Le recours se prépare avant le nettoyage.", c: "cout", quand: "jour 2" },
          { t: "Donner un premier chiffre interne", x: "Une fourchette, avec ses inconnues. Il sera faux. C'est normal.", c: "cie", quand: "jour 3" },
        ] }, { note: "Ordre d'usage. Chaque compagnie écrit le sien, un jour calme." }),
        p("Le mot important est **un jour calme**. Le plan, les numéros, les accords avec les experts se préparent quand rien ne brûle. Une fois par an, on fait une répétition d'une heure."),
      ),
      section("tri", "Trier sans oublier personne",
        p("Ramzi connaît une règle d'hôpital. On ne soigne pas dans l'ordre d'arrivée. On soigne selon l'urgence."),
        tableau("Trois piles, trois vitesses", ["La pile", "Qui y va", "Réponse"], [
          ["Rouge", "plus de toit, commerce arrêté, personne âgée seule", "visite et avance en 48 heures"], ["Verte", "petit dommage clair, photos suffisantes", "règlement à distance en une semaine"], ["Bleue", "gros montant, cause discutée, plusieurs contrats", "expert dédié, calendrier écrit"],
        ], { largeurs: [14, 50, 36] }),
        empile("Les 336 voisins de Ramzi", { alt: "Répartition des dossiers et du temps de travail entre les trois piles.", unite: "%", parts: [{ nom: "Rouge", c: "cout" }, { nom: "Verte", c: "prix" }, { nom: "Bleue", c: "cie" }], rows: [{ nom: "Les dossiers", v: [15, 70, 15] }, { nom: "Le temps de travail", v: [30, 25, 45] }] }, { note: "Parts fictives. Sept dossiers sur dix ne prennent qu'un quart du temps : commencez par les vider." }),
        h3("Combien de bras ?"),
        formule("Jours nécessaires", "÷", "dossiers × heures par dossier", "personnes × heures par jour"),
        calcul("Six personnes, ou douze ?", "336 dossiers. Cinq heures chacun, en moyenne. Une personne travaille sept heures utiles par jour.", [
          ["Travail total", "336 × 5", "1 680 heures"], ["À six personnes", "1 680 ÷ 42", "40 jours ouvrés"], ["À douze personnes", "1 680 ÷ 84", "20 jours ouvrés", true],
        ], "Six collègues prêtés pendant un mois évitent un mois d'attente aux familles."),
        atelier("crise", "Organiser la cellule de crise", "Changez le nombre de dossiers, le temps par dossier et l'équipe. Voyez quand le dernier client sera servi."),
      ),
      section("argent", "Payer vite sans vider la caisse",
        p("L'argent doit sortir avant de rentrer. Le client a besoin d'une avance cette semaine. Le réassureur, lui, paie sur pièces, parfois des mois après. Entre les deux, il y a un trou."),
        def("sinistre-comptant", "Clause d'un traité de réassurance. Quand un sinistre dépasse un certain montant, la compagnie peut demander tout de suite la part du réassureur, sans attendre le compte habituel."),
        calcul("Le trou de Ramzi", "Avances à verser : 5 millions de dinars. Le réassureur prend 90 % de ce sinistre. L'argent coûte 8 % par an.", [
          ["Part du réassureur", "5 000 000 × 90 %", "4 500 000 DT"], ["Reste à la compagnie", "5 000 000 − 4 500 000", "500 000 DT"], ["Coût d'attendre trois mois", "4 500 000 × 8 % × 90 ÷ 360", "90 000 DT", true],
        ], "Une clause, une lettre envoyée à temps : 90 000 DT d'économie."),
        p(`Les formes de la réassurance sont au chapitre ${numero("reassurance")}. Ici, retenez un réflexe : relisez vos traités **avant** le feu. Le délai d'information, le seuil du paiement au comptant, la définition d'un événement.`),
        h3("Un événement, ou deux ?"),
        p("L'orage tombe vendredi à Nabeul et dimanche à Sousse. Un seul événement, ou deux ? La question vaut des millions, car le réassureur paie au-dessus d'un seuil **par événement**. Beaucoup de traités comptent en heures, souvent 72 pour une tempête. Notez donc l'heure de chaque sinistre, pas seulement la date."),
        calcul("Pourquoi l'heure compte", "La compagnie garde 2 millions par événement. Vendredi coûte 1,5 million. Dimanche coûte 1,8 million.", [
          ["Un seul événement", "1,5 + 1,8 = 3,3 ; on garde 2", "2 millions"], ["Deux événements", "1,5 + 1,8, chacun sous le seuil", "3,3 millions"], ["Écart pour la compagnie", "3,3 − 2", "1,3 million", true],
        ]),
        erreur("Le contrat signé trop vite", "Le propriétaire de l'usine demande 3 millions tout de suite. On lui fait signer « pour solde de tout compte ».",
          ["On paie et l'on ferme", "Un mois après, les cuves fuient. Le client se sent piégé, et le procès commence."],
          ["On paie une avance écrite", "« Avance à valoir sur l'indemnité définitive. » Rien n'est fermé, et l'usine peut respirer."]),
      ),
      section("chiffre", "Le chiffre qui bouge",
        p("La première estimation est presque toujours trop basse. On compte ce que l'on voit. On ne voit pas encore la dépollution, l'arrêt de l'usine, la hausse des prix quand tout le quartier cherche un maçon."),
        lignes("Une estimation vit pendant deux ans", { alt: "Estimation du sinistre en millions de dinars, du jour 3 à la clôture.", unite: "MD", dec: 0, axe: "millions de dinars", min: 0, x: ["Jour 3", "Mois 1", "Mois 3", "Mois 6", "An 1", "Clôture"], series: [{ nom: "Estimation", c: "cout", v: [8, 14, 19, 23, 24, 22] }, { nom: "Déjà payé", c: "prix", v: [0, 5, 9, 13, 18, 22], tirets: true }] }, { note: "Usine fictive." }),
        p("Le danger n'est pas de changer de chiffre. Le danger est de le changer en silence. Ramzi publie chaque semaine une page, toujours la même : ancien chiffre, nouveau chiffre, raison de l'écart."),
        tableau("Trois phrases pour trois lecteurs", ["À qui", "Ce qu'il veut savoir", "Une phrase honnête"], [
          ["La direction", "l'effet sur le résultat", "« Entre 18 et 26 millions, dont 2 pour nous. »"], ["Le réassureur", "la méthode", "« Voici ce qui est mesuré, et ce qui est supposé. »"], ["La presse", "les victimes", "« Tous les voisins seront appelés avant mardi. »"],
        ], { largeurs: [18, 28, 54] }),
        h3("La fraude aime la foule"),
        p(`Dans la foule, des dossiers faux se glissent. On les cherche, mais plus tard et calmement. On ne ralentit pas trois cents familles pour cinq tricheurs. Le chapitre ${numero("fraude")} donne la méthode.`),
      ),
      section("histoire", "2011 : quand tout un marché a vécu la crise",
        p("Du 17 décembre 2010 au 28 février 2011, des commerces, des usines et des agences brûlent ou sont pillés. Les compagnies reçoivent soudain des dossiers dans tout le pays. Leurs comptes gardent la trace de cet hiver."),
        barres("Les indemnités incendie, avant, pendant et après", { alt: "Indemnités incendie réglées : 28,6 millions en 2010, 105,3 en 2011 et 69,7 en 2012.", unite: "MD", dec: 1, items: [{ nom: "2010", v: 28.6, c: "prix" }, { nom: "2011", v: 105.3, c: "cout", fort: true }, { nom: "2012", v: 69.7, c: "cout" }] }, { source: "Données réelles, en millions de dinars. CGA, rapport annuel 2012." }),
        reel("Une branche multipliée", "Données du rapport 2012 du CGA, en millions de dinars.", [["Hausse des indemnités incendie", "105,3 ÷ 28,6", "3,7 fois"], ["Toutes branches, 2010", "publié", "599,7"], ["Toutes branches, 2011", "publié", "709,8"], ["Part de l'incendie dans la hausse", "76,7 ÷ 110,1", "70 %", true]], "Une seule branche explique plus des deux tiers de la hausse."),
        loi("La réponse de l'État", "Décret-loi n° 2011-40 du 19 mai 2011", "code-assurances", "Un texte spécial organise la réparation des dommages causés par les émeutes et mouvements populaires. Le fonds de garantie des assurés est chargé de payer les dégâts matériels directs de cette période."),
        p("Pourquoi un texte ? Parce que l'émeute est une exclusion fréquente des contrats. Le client se croit assuré contre le feu. Il l'est, mais pas contre **ce** feu."),
        liste("**Première leçon** : une exclusion rare devient un jour un problème de masse. Relisez les exclusions avec vos clients.", "**Deuxième leçon** : un choc dure. En 2012, les paiements restaient plus de deux fois plus élevés qu'en 2010.", "**Troisième leçon** : sans réassurance solide, une année pareille peut emporter une compagnie."),
        h3("Le jour d'après"),
        p("Six mois plus tard, Ramzi réunit tout le monde. Trois questions, sans chercher de coupable : qu'est-ce qui a marché ? Qu'est-ce qui a manqué ? Que change-t-on lundi ? On écrit les réponses. Puis on ajoute une page au plan, un jour calme."),
      ),
    ],
    essentiel: [
      "Un géant est soit un seul énorme dossier, soit une foule de petits.",
      "Le plan de crise s'écrit et se répète un jour calme.",
      "On trie par urgence, jamais par ordre d'arrivée.",
      "Une avance écrite aide le client sans fermer le dossier.",
      "Relisez le traité : délai, paiement au comptant, définition d'un événement.",
      "Un chiffre peut bouger ; il ne doit jamais bouger en silence.",
    ],
    exercices: [
      exo("L'orage", "240 dossiers, quatre heures chacun. Huit personnes, six heures utiles par jour. Combien de jours ouvrés faut-il ?", [["Durée", 20, "jours"]], "240 × 4 = 960 heures. Par jour : 8 × 6 = 48 heures. 960 ÷ 48 = **20 jours**."),
      exo("Le renfort", "Même orage. On veut finir en dix jours. Combien de personnes faut-il ?", [["Équipe", 16, ""]], "960 heures ÷ 10 jours ÷ 6 heures = **16** personnes."),
      exo("Un événement ou deux", "La compagnie garde 3 millions de dinars par événement. Deux chocs coûtent 2 millions et 2,5 millions. Que garde-t-elle si c'est un seul événement ? Et si ce sont deux événements ?", [["Un seul", 3_000_000, "DT"], ["Deux", 4_500_000, "DT"]], "Un seul : 4,5 millions, dont elle garde **3 000 000 DT**.", "Deux : chacun est sous le seuil. Elle garde tout : **4 500 000 DT**."),
      exo("L'avance", "Avances : 2 000 000 DT. Part du réassureur : 80 %. L'argent coûte 9 % par an. Combien coûte une attente de 90 jours, sur une année de 360 jours ?", [["Coût", 36_000, "DT"]], "2 000 000 × 80 % = 1 600 000 DT. × 9 % × 90 ÷ 360 = **36 000 DT**."),
    ],
    sources: [
      source("Indemnités de 2010 à 2012", "Comité général des assurances, rapport annuel 2012", "https://www.cga.gov.tn/fileadmin/contenus/pdf/Rapport_FR_2012.pdf"),
      source("Décret-loi n° 2011-40 du 19 mai 2011", "cité dans le code des assurances, partie sur le fonds de garantie des assurés"),
      source("Gestion de crise, clauses de réassurance", "usages internationaux du métier ; chaque traité fixe ses propres délais et seuils"),
      source("Usine de Ben Arous, orage, montants", "exemples fictifs"),
    ],
  });
}
