/** Chapitre sur les recours entre compagnies. Convention hors IDA de 1993, code des assurances, code des obligations. Montants fictifs. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { partagerRecours } from "@/lib/cours/sinistres";
import { numero } from "./plan";

const R = partagerRecours(8_000, 500, 0.75, 2);
if (R.paye !== 7_500 || R.rendu !== 6_000 || R.compagnie !== 5_625 || R.interet !== 120) throw new Error("recours : l'exemple ne correspond plus au texte.");

export function recours() {
  return chapitre("recours", {
    chapeau: "Une compagnie a payé son client. Pour lui, l'histoire est finie. Pour elle, une deuxième histoire commence : récupérer l'argent auprès de celui qui a causé le dommage.",
    objectifs: ["expliquer d'où vient le droit de recours ;", "repérer ce qui le bloque ;", "choisir entre convention et droit commun ;", "suivre le calendrier d'un recours ;", "partager la somme récupérée ;", "mesurer ce que rapporte un service recours."],
    ouverture: {
      titre: "L'armoire du fond",
      blocs: [
        p("Premier jour de Sonia au service recours. On lui montre une armoire grise. « Ce sont les dossiers en attente. » Elle en ouvre un au hasard : 8 000 DT de dégâts, un responsable connu, assuré, solvable."),
        p("« Pourquoi ce n'est pas réclamé ? » Un collègue regarde la date. « Il manquait la quittance. Après, on a oublié. »"),
        p("Sonia compte les dossiers : 212. Elle calcule vite. L'armoire grise vaut plus d'un million de dinars. Personne ne l'avait jamais ouverte comme on ouvre un coffre."),
      ],
      note: "Personnages et montants fictifs. Les conventions citées sont celles que publie la FTUSA.",
    },
    sections: [
      section("droit", "Prendre la place de son client",
        p("Un voisin met le feu à votre atelier. Vous pouvez lui réclamer l'argent. Si votre assureur vous a payé, vous n'allez pas réclamer deux fois. C'est l'assureur qui prend votre place. Cela s'appelle la [[subrogation]]."),
        loi("L'assureur prend la place de l'assuré", "Code des assurances, article 21", "code-assurances", undefined, ["L'assureur qui a payé peut réclamer au responsable, dans la limite de ce qu'il a payé.", "Si l'assuré rend ce recours impossible, l'assureur peut réduire ou refuser sa garantie.", "Pas de recours contre la famille proche, les employés et les personnes du foyer, sauf malveillance."]),
        p("Prenez cette dernière règle au sérieux. Votre fils casse la télévision. L'assureur vous paie. Il ne va pas envoyer un huissier dans la chambre de votre fils."),
        def("quittance-indemnite", "Papier signé par lequel l'assuré reconnaît avoir reçu l'indemnité. Sans elle, l'assureur ne peut pas prouver qu'il a pris sa place."),
        h3("Trois façons de perdre un bon recours"),
        tableau("Ce qui vide l'armoire de sa valeur", ["Ce qui manque", "Conséquence", "Le bon réflexe"], [
          ["La preuve du paiement", "impossible de réclamer", "faire signer la quittance le jour du règlement"],
          ["La preuve de la faute", "l'adversaire refuse", "photos et témoins dès la première semaine"],
          ["Le temps", "le droit s'éteint", "une alerte à un an, une autre à deux ans"],
        ], { largeurs: [28, 28, 44] }),
        loi("Trois ans, pas plus", "Code des obligations et des contrats, article 115", "code-obligations-contrats", "L'action contre l'auteur d'un dommage s'éteint trois ans après le jour où la victime connaît le dommage et le responsable. Dans tous les cas, après quinze ans."),
        erreur("L'arrangement entre voisins", "Avant d'être payé, un assuré signe au responsable : « Je ne te réclame rien, c'est réglé entre nous. »",
          ["Il croit être gentil", "Il ferme aussi la porte à son assureur, qui peut alors lui refuser l'indemnité."],
          ["Il ne signe rien", "Il transmet le nom du responsable à sa compagnie et la laisse faire."]),
      ),
      section("chemins", "Trois chemins, selon le dossier",
        p("Deux grandes compagnies ont chaque jour des dizaines de dossiers l'une contre l'autre. Aller au tribunal pour chacun serait absurde. Elles ont donc signé des **conventions** : des règles du jeu écrites d'avance."),
        def("hors-ida", "Convention signée en 1993 entre les compagnies tunisiennes. Elle organise les recours pour les dégâts des voitures quand l'indemnisation directe ne s'applique pas."),
        tableau("Par où passer ?", ["Le dossier", "Le chemin", "Pourquoi"], [
          ["Deux voitures, constat signé, dégâts limités", "indemnisation directe (IDA)", "le plus rapide, presque automatique"],
          ["Trois voitures, ou dégâts plus lourds", "convention hors IDA", "un calendrier et une séance de travail"],
          ["Un feu, une fuite, un mur", "droit commun", "il faut prouver la faute et négocier"],
          ["Un blessé de la route", "règles propres au corporel", "un assureur paie pour le compte des autres"],
          ["Un responsable sans assurance", "lettre, puis tribunal", "la vraie question : peut-il payer ?"],
        ], { largeurs: [36, 28, 36], note: `L'IDA, ses conditions et son plafond sont au chapitre ${numero("auto")}.` }),
      ),
      section("calendrier", "Le calendrier de la convention hors IDA",
        p("Cette convention date du 17 décembre 1993. Elle s'applique aux accidents depuis le 1er janvier 1994. Son idée tient en une phrase : **chaque étape a un délai, chaque retard a un prix**."),
        etapes("Un recours, de la première lettre au virement", { etapes: [
          { t: "Ouvrir le dossier", x: "Dès que l'on connaît l'accident et l'adversaire.", c: "cie", quand: "30 jours" },
          { t: "Réunir une preuve", x: "Constat signé par les deux, aveu écrit, deux témoins, ou procès-verbal.", c: "prix", quand: "tout de suite" },
          { t: "Présenter le recours", x: "Pendant une séance entre compagnies, ou par lettre recommandée. Avec la facture et le rapport de l'expert.", c: "cie", quand: "séance" },
          { t: "Recevoir la réponse", x: "Oui, non, ou partage. Une réponse négative doit dire pourquoi.", c: "cout", quand: "30 jours" },
          { t: "Envoyer la quittance", x: "La compagnie qui a payé prouve son paiement.", c: "cie", quand: "15 jours" },
          { t: "Être remboursé", x: "Au-delà du délai, l'intérêt est de 1 % par mois.", c: "prix", quand: "30 jours" },
        ] }, { source: "FTUSA, convention hors IDA du 17 décembre 1993, articles 3 à 13." }),
        p("Si les deux compagnies ne sont pas d'accord, elles vont devant une **commission de conciliation**, avant tout juge. Et une plateforme numérique commune sert depuis 2023 à échanger ces recours. L'armoire grise de Sonia devrait disparaître."),
        h3("La règle du partage"),
        p("Qui a tort ? Un tableau des responsabilités répond : 100, 75, 50, 25 ou 0 %. Si l'accident n'y figure pas, on revient aux règles générales du droit. Le partage vaut dans les deux sens : si les deux voitures sont abîmées, il y a deux recours croisés."),
        calcul("Deux recours qui se croisent", "Voiture A : 6 000 DT de dégâts. Voiture B : 4 000 DT. A est responsable pour un quart, B pour trois quarts.", [
          ["L'assureur de B doit à celui de A", "6 000 × 75 %", "4 500 DT"], ["L'assureur de A doit à celui de B", "4 000 × 25 %", "1 000 DT"], ["Virement final vers l'assureur de A", "4 500 − 1 000", "3 500 DT", true],
        ], "Une seule somme circule. C'est l'intérêt d'une séance entre compagnies."),
      ),
      section("partage", "L'argent revient : à qui ?",
        p("Le client a gardé sa franchise. Il a aussi perdu de l'argent. Quand le recours réussit, il attend donc sa part. Beaucoup de compagnies l'oublient."),
        formule("Somme récupérée", "×", "dommage", "part de responsabilité de l'autre"),
        calcul("Le dossier de Sonia", "Dommage : 8 000 DT. Franchise : 500 DT. L'autre est responsable à 75 %. Ici, on partage au prorata de ce que chacun a payé.", [
          ["Payé par la compagnie", "8 000 − 500", "7 500 DT"], ["Récupéré", "8 000 × 75 %", "6 000 DT"], ["Pour la compagnie", "6 000 × 7 500 ÷ 8 000", "5 625 DT", true], ["Pour l'assuré", "6 000 − 5 625", "375 DT"], ["Intérêt de deux mois de retard", "6 000 × 1 % × 2", "120 DT"],
        ], "Certains contrats servent l'assuré en premier. Lisez la clause : elle décide."),
        atelier("recours", "Le partage d'un recours", "Changez le dommage, la franchise, la responsabilité et le retard. Regardez ce qui revient à chacun."),
      ),
      section("corporel", "Quand il y a un blessé",
        p("Une victime ne doit pas attendre que deux assureurs finissent leur dispute. La loi a donc inversé l'ordre : **on paie d'abord, on se dispute après**."),
        loi("Un seul assureur parle à la victime", "Code des assurances, articles 149 à 151", "code-assurances", undefined, ["Si plusieurs véhicules sont en cause, un seul assureur fait l'offre, pour le compte des autres.", "Une convention obligatoire désigne lequel.", "Il réclame ensuite leur part aux autres, selon le barème des responsabilités.", "Les disputes entre assureurs vont à l'**arbitrage**, pas au tribunal."]),
        calcul("Trois véhicules, une victime", "L'indemnité est de 60 000 DT. Le camion est responsable à 50 %, le bus à 25 %, la voiture à 25 %. L'assureur de la voiture paie tout.", [
          ["Il paie à la victime", "la totalité", "60 000 DT"], ["Il réclame à l'assureur du camion", "60 000 × 50 %", "30 000 DT"], ["Il réclame à l'assureur du bus", "60 000 × 25 %", "15 000 DT"], ["Il garde à sa charge", "60 000 − 45 000", "15 000 DT", true],
        ]),
        p("La caisse de sécurité sociale a aussi un recours. Elle a payé des soins ou une rente. L'assureur lui demande son relevé. Elle a **quarante-cinq jours** pour l'envoyer, tout comme l'employeur. Après, elle perd ce recours (article 170)."),
      ),
      section("service", "Un service qui rapporte",
        p("Un recours réussi ne coûte presque rien : un timbre, un appel, un peu de méthode. Il améliore pourtant directement le résultat."),
        calcul("L'effet sur la rentabilité", "Primes acquises : 20 millions de dinars. Sinistres : 15 millions. Recours encaissés : 1,2 million.", [
          ["Sinistres sur primes, avant recours", "15 ÷ 20", "75 %"], ["Sinistres nets", "15 − 1,2", "13,8 millions"], ["Sinistres sur primes, après recours", "13,8 ÷ 20", "69 %", true],
        ], "Six points gagnés sans vendre un seul contrat de plus."),
        barres("Ce que Sonia trouve dans l'armoire", { alt: "Classement de 212 dossiers en attente.", unite: "", dec: 0, items: [{ nom: "Complets, prêts à partir", v: 74, c: "prix", fort: true }, { nom: "Quittance à demander", v: 81, c: "cie" }, { nom: "Preuve trop faible", v: 38, c: "taxe" }, { nom: "Trop tard", v: 19, c: "cout" }] }, { note: "Exemple fictif : 212 dossiers." }),
        h3("La méthode de Sonia"),
        liste("Décider le premier jour : recours possible, oui ou non ?", "Classer par somme et par date limite, pas par ordre d'arrivée.", "Vérifier que le responsable est assuré avant d'écrire.", "Compter chaque mois trois chiffres : réclamé, accepté, encaissé.", "Reverser sa part à l'assuré, avec une lettre. Il s'en souviendra."),
        p(`Une prudence comptable, enfin. Un recours espéré n'est pas un recours encaissé. La règle tunisienne demande de calculer la provision d'un sinistre **sans** déduire les recours à venir. Le chapitre ${numero("provisions")} explique ces provisions.`),
      ),
    ],
    essentiel: [
      "L'assureur qui paie prend la place de son client contre le responsable.",
      "Pas de quittance, pas de recours.",
      "Trois ans pour agir contre le responsable.",
      "Hors IDA : 30 jours pour répondre, 30 jours pour rembourser, puis 1 % par mois.",
      "Pour un blessé, on paie d'abord et l'on se dispute après.",
      "L'assuré a droit à sa part quand l'argent revient.",
    ],
    exercices: [
      exo("Le partage", "Dommage : 10 000 DT. Franchise : 1 000 DT. L'autre est responsable à 50 %. Partage au prorata. Combien récupère-t-on ? Combien pour la compagnie ?", [["Récupéré", 5_000, "DT"], ["Pour la compagnie", 4_500, "DT"]], "10 000 × 50 % = **5 000 DT**.", "La compagnie a payé 9 000 DT sur 10 000 : 5 000 × 90 % = **4 500 DT**."),
      exo("Le retard", "Un remboursement de 12 000 DT arrive trois mois après la date limite. Quel est l'intérêt à 1 % par mois ?", [["Intérêt", 360, "DT"]], "12 000 × 1 % × 3 = **360 DT**."),
      exo("Les recours croisés", "Voiture A : 9 000 DT de dégâts. Voiture B : 3 000 DT. Chacun est responsable pour moitié. Quel virement final reçoit l'assureur de A ?", [["Virement", 3_000, "DT"]], "Il reçoit 4 500 DT et doit 1 500 DT : 4 500 − 1 500 = **3 000 DT**."),
      exo("L'effet sur le ratio", "Primes : 10 millions. Sinistres : 7 millions. Recours : 500 000 DT. Quel est le rapport sinistres sur primes après recours ?", [["Après recours", 65, "%"]], "(7 − 0,5) ÷ 10 = **65 %**."),
    ],
    sources: [
      CODE("articles 21, 149 à 151 et 170"),
      source("Convention hors IDA", "FTUSA, 17 décembre 1993, avec son avenant du 1er juin 1999", "https://www.ftusanet.org/userfiles/file/conventions/CONVENTION_HORS_IDA_.pdf"),
      source("Plateforme commune des recours", "présentation par la société ADDINN, 2023", "https://www.addinn-group.com/"),
      source("Partage au prorata", "hypothèse de ce livre ; nous n'avons pas trouvé de règle tunisienne publiée sur ce point"),
      source("Service de Sonia", "dossiers et montants fictifs"),
    ],
  });
}
