/** Chapitre sur la médiation, l'arbitrage et le procès. Personnages et montants fictifs ; codes tunisiens cités dans les versions indiquées en sources. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { valeurAujourdhui } from "@/lib/cours/sinistres";
import { dt } from "@/lib/cours/typo";
import { numero } from "./plan";

const CPCC = "https://chaexpert.com/documents/CODE%20DES%20PROCDURES%20CIV%20ET%20COMMERCIALES.pdf";
const ARB = "https://www.jurisitetunisie.com/tunisie/codes/ca/ca1005.htm", ARB2 = "https://www.jurisitetunisie.com/tunisie/codes/ca/ca1010.htm";
const attendu = 90_000 * 0.8, jour = Math.round(valeurAujourdhui(attendu, 4, 0.08));
if (jour !== 52_922) throw new Error("proces : l'exemple ne correspond plus au texte.");

export function proces() {
  return chapitre("proces", {
    chapeau: "Deux personnes de bonne foi peuvent lire la même clause et comprendre le contraire. Il faut alors une porte de sortie. Ce chapitre en ouvre quatre et donne pour chacune le prix, la durée et le risque.",
    objectifs: ["comparer quatre façons de finir un litige ;", "écrire une transaction solide ;", "expliquer ce qu'est un arbitre, et ce qu'il n'est pas ;", "trouver le bon tribunal ;", "suivre un procès jusqu'au paiement ;", "calculer s'il vaut mieux signer ou plaider."],
    ouverture: {
      titre: "Le mot « contigu »",
      blocs: [
        p("L'entrepôt de Nizar a brûlé à Sfax. Il demande 90 000 DT. La compagnie en propose 60 000. Tout se joue sur un mot du contrat : « bâtiments contigus ». Trente mètres séparent les deux hangars."),
        p("« Contigu, ça veut dire qui se touche », dit la compagnie. « Contigu, ça veut dire voisin », répond Nizar. Personne ne ment. Personne ne cède."),
        p("Son avocate pose quatre feuilles sur la table. « Voici quatre portes. Derrière chacune, il y a une fin. Choisissons avant d'être fatigués. »"),
      ],
      note: `Personnages et montants fictifs. Ce chapitre commence après la réclamation, la contre-expertise et le recours au CGA, expliqués au chapitre ${numero("sinistre")}. Il ne remplace pas un avocat.`,
    },
    sections: [
      section("portes", "Quatre portes",
        tableau("Qui décide, et que reste-t-il ensuite ?", ["La porte", "Qui décide", "Résultat", "Après"], [
          ["Négocier", "les deux parties", "une transaction", "fini, si elle est bien écrite"],
          ["Médiation", "les deux parties, aidées par un tiers", "un accord, ou rien", "fini, ou l'on choisit une autre porte"],
          ["Arbitrage", "un arbitre choisi", "une sentence", "en principe, pas d'appel"],
          ["Tribunal", "un juge", "un jugement", "appel, puis cassation"],
        ], { largeurs: [18, 30, 24, 28] }),
        p("Plus on descend dans le tableau, moins on décide soi-même. En haut, on garde la main. En bas, on la donne."),
        def("transaction", "Contrat qui termine ou évite un procès. Chacun abandonne une partie de ce qu'il demandait."),
        loi("Chacun cède un peu", "Code des obligations et des contrats, article 1458", "code-obligations-contrats", "Dans une transaction, les parties finissent ou évitent un litige. Chacune renonce à une partie de ses demandes, ou cède quelque chose à l'autre."),
        h3("Cinq lignes qui évitent un deuxième procès"),
        liste("**Le litige** : quel sinistre, quelle date, quel contrat.", "**Ce que chacun abandonne** : un accord où un seul cède n'est pas une transaction.", "**La somme**, en chiffres et en lettres.", "**La date et le mode de paiement.**", "**Ce qui reste ouvert** : par exemple un dommage caché découvert plus tard."),
      ),
      section("mediation", "La médiation : quelqu'un qui aide à se parler",
        def("mediation", "Un tiers sans pouvoir de décision aide deux personnes à trouver leur propre accord."),
        p("Le médiateur ne dit pas qui a raison. Il reçoit chacun, seul, puis ensemble. Il cherche ce que chacun veut **vraiment**."),
        p("La compagnie dit « 60 000 ». Derrière ce chiffre, elle a peur de créer un exemple pour cent autres contrats. Nizar dit « 90 000 ». Derrière, il a une échéance de banque dans trois semaines. Une avance rapide et un accord discret valent alors plus que 10 000 DT de différence."),
        p("En Tunisie, nous n'avons trouvé ni loi générale sur la médiation en matière d'assurance, ni médiateur propre aux assurances. Les parties peuvent toujours en choisir un par contrat. Le règlement des réclamations du CGA reste la voie gratuite organisée."),
        tableau("Quand cette porte est la bonne", ["Bon signe", "Mauvais signe"], [["les deux devront encore travailler ensemble", "une fraude est soupçonnée"], ["le litige porte sur un montant", "il faut une règle claire pour tous les contrats"], ["chacun craint la publicité", "l'un des deux veut seulement gagner du temps"]], { largeurs: [50, 50] }),
      ),
      section("arbitrage", "L'arbitrage : un juge que l'on choisit",
        def("arbitrage", "Jugement privé. Les parties confient leur litige à un ou plusieurs arbitres, et acceptent d'avance leur décision."),
        loi("Les règles de base", "Code de l'arbitrage (loi n° 93-42 du 26 avril 1993), articles 2 à 10 et 16 à 18", ARB, undefined, ["Il faut un accord **écrit**.", "Il peut être signé d'avance, dans le contrat : c'est la **clause compromissoire**.", "Il peut aussi être signé une fois la dispute née : c'est le **compromis**.", "L'arbitre est une personne, indépendante et impartiale. Leur nombre est **impair**.", "On ne peut pas arbitrer ce qui touche à l'ordre public."]),
        p("L'arbitre applique le droit, sauf si les parties lui demandent de juger en équité. On l'appelle alors **amiable compositeur**. Il cherche la solution juste, même si la règle dit un peu autre chose."),
        loi("Le temps et la fin", "Code de l'arbitrage, articles 24, 39, 42 et 43", ARB2, undefined, ["Sans délai convenu, la sentence arrive dans les **six mois** au plus. Les arbitres peuvent prolonger ce délai une ou deux fois.", "Pas d'appel, sauf si le contrat l'a prévu.", "On peut demander l'**annulation** dans les trente jours, pour quelques raisons graves : pas d'accord d'arbitrage, délai dépassé, droits de la défense oubliés.", "Cette demande n'arrête pas l'exécution."]),
        p("Avantages : c'est rapide, discret, et l'arbitre peut connaître la réassurance ou le bâtiment. Inconvénient : on le paie. Pour 5 000 DT, c'est absurde. Pour une usine, c'est courant. Entre assureurs et réassureurs, c'est l'usage."),
        erreur("La clause que l'on signe sans la lire", "Page 34, un contrat prévoit : « Tout litige sera tranché par trois arbitres. »",
          ["Un petit commerçant signe", "Pour contester 4 000 DT, il devra avancer la rémunération de trois arbitres."],
          ["Il demande un seuil", "« Arbitrage au-dessus de 100 000 DT seulement. » Une ligne change tout."]),
      ),
      section("tribunal", "Le tribunal : trouver la bonne salle",
        loi("Où aller ?", "Code des assurances, article 13", "code-assurances", undefined, ["L'assureur attaque l'assuré : au tribunal du **domicile de l'assuré**.", "L'assuré attaque l'assureur : à son propre domicile, au siège de l'assureur, ou là où se trouvent les biens ou le dommage.", "Pour un immeuble : là où il se trouve."]),
        tableau("Quel juge ?", ["Le montant ou l'urgence", "Le juge", "Avocat ?"], [["7 000 DT ou moins", "juge cantonal", "pas toujours obligatoire"], ["Plus de 7 000 DT", "tribunal de première instance", "obligatoire"], ["Un besoin urgent", "juge des référés", "conseillé"]], { largeurs: [34, 40, 26], note: "Code de procédure civile et commerciale, articles 39, 40, 68 et 201, version consolidée jusqu'en 2010. Vérifiez le seuil en vigueur." }),
        def("refere", "Procédure rapide devant un juge seul. Il ne tranche pas tout le procès. Il prend une mesure urgente."),
        etapes("Le long couloir", { etapes: [
          { t: "La demande", x: "L'avocat écrit une requête et joint les preuves. Un huissier la remet à l'adversaire.", c: "cie" },
          { t: "L'instruction", x: "Chacun répond par écrit. Le juge peut nommer un expert.", c: "cie" },
          { t: "Le jugement", x: "Il dit qui doit quoi, et pourquoi. Le perdant supporte en principe les frais de procédure.", c: "prix" },
          { t: "L'appel", x: "L'affaire est rejugée. En principe, on ne paie pas encore.", c: "cout", quand: "20 jours pour agir" },
          { t: "La cassation", x: "On ne rejuge plus les faits. On vérifie que le droit a été bien appliqué. En principe, elle n'arrête pas le paiement.", c: "cout", quand: "20 jours pour agir" },
          { t: "L'exécution", x: "L'huissier laisse un délai pour payer. Ensuite, il peut saisir.", c: "prix", quand: "20 jours" },
        ] }, { source: "Code de procédure civile et commerciale, articles 69, 128, 141, 146, 194, 195 et 287. Les délais partent de la signification." }),
        h3("Demander une avance au juge"),
        p("Attendre quatre ans peut tuer une entreprise. Si une partie de la dette n'est pas sérieusement contestée, le juge peut accorder une avance, une fois le procès principal lancé (article 201). La compagnie reconnaît devoir 60 000 DT. Nizar peut donc les demander tout de suite, et ne plaider que pour le reste."),
      ),
      section("preuve", "Celui qui affirme doit prouver",
        tableau("Qui doit prouver quoi ?", ["L'affirmation", "Celui qui doit la prouver"], [["« Un sinistre a eu lieu »", "l'assuré"], ["« Il est couvert par ce contrat »", "l'assuré"], ["« Il y a une exclusion »", "l'assureur, en pratique"], ["« L'assuré a menti exprès »", "l'assureur (article 8 du code des assurances)"], ["« J'ai déjà payé »", "celui qui a payé"]], { largeurs: [50, 50] }),
        p("Un dossier se gagne donc longtemps avant le procès. Un courriel daté bat un souvenir. Une photo bat un adjectif. Un accusé de réception bat une promesse."),
        liste("Rangez les pièces par date et numérotez-les.", "Écrivez l'histoire sur une page, sans colère.", "Donnez à votre avocat aussi les pièces qui vous gênent. L'adversaire les a déjà.", "Notez la date limite : deux ans pour un litige avec son assureur."),
      ),
      section("compte", "Signer ou plaider ? Le calcul",
        p(`Le chapitre ${numero("protectionjuridique")} a montré le gain espéré. Il manquait un personnage : **le temps**. Un dinar dans quatre ans vaut moins qu'un dinar ce matin.`),
        formule("Valeur d'un procès", "−", "gain × chance, ramené à aujourd'hui", "frais"),
        calcul("Les deux feuilles de Nizar", "Il demande 90 000 DT, avec 80 chances sur 100 de gagner. Durée : quatre ans. Frais : 9 000 DT. L'argent lui coûte 8 % par an.", [
          ["Gain espéré", "90 000 × 80 %", "72 000 DT"], ["Ramené à aujourd'hui", "72 000 ÷ 1,08⁴", dt(jour)], ["Moins les frais", `${dt(jour)} − 9 000`, dt(jour - 9_000)], ["Offre de la compagnie", "payée ce mois-ci", "60 000 DT", true],
        ], "Il a sans doute raison. Et pourtant, signer rapporte plus que gagner."),
        barres("Le temps mange la victoire", { alt: "Valeur du procès selon sa durée, après frais.", unite: "DT", dec: 0, items: [{ nom: "Offre, aujourd'hui", v: 60_000, c: "prix" as const, fort: true }, ...[1, 2, 3, 4, 6].map((n) => ({ nom: n === 1 ? "Procès d'un an" : `Procès de ${n} ans`, v: Math.round(valeurAujourdhui(attendu, n, 0.08) - 9_000), c: "cout" as const }))] }, { note: "Exemple de Nizar. Les intérêts que le juge pourrait ajouter ne sont pas comptés." }),
        atelier("porte", "Signer ou plaider ?", "Changez l'offre, vos chances et la durée. Cherchez le point où le procès redevient intéressant."),
        p("Et la compagnie ? Elle fait le même calcul, avec une ligne de plus : son nom. Un procès gagné contre un client honnête reste une mauvaise publicité. Finalement, les deux signent à 72 000 DT, avec 60 000 versés dans la semaine."),
        erreur("Plaider pour l'honneur", "Un assuré refuse 9 500 DT sur 10 000 demandés. « C'est une question de principe. »",
          ["Il compte en fierté", "Deux ans de procès et 3 000 DT de frais pour 500 DT de différence."],
          ["Il compte d'abord en dinars", "Ensuite, il décide si le principe vaut ce prix. Parfois, oui. Mais il le sait."]),
      ),
    ],
    essentiel: [
      "Quatre portes : négocier, médiation, arbitrage, tribunal.",
      "Une transaction demande un effort des deux côtés.",
      "L'arbitre est un juge privé : rapide, discret, payant.",
      "L'assuré peut agir devant le tribunal de son domicile.",
      "Pour la part non contestée, on peut demander une avance.",
      "Le temps a un prix : comptez-le avant de refuser une offre.",
    ],
    exercices: [
      exo("Signer ou plaider", "Demande : 50 000 DT, 60 chances sur 100. Jugement dans un an. Frais : 4 000 DT. L'argent coûte 0 % pour simplifier. Que vaut le procès ?", [["Valeur du procès", 26_000, "DT"]], "50 000 × 60 % − 4 000 = **26 000 DT**. Une offre de 28 000 DT est donc meilleure."),
      exo("La valeur du temps", "On attend 12 100 DT dans deux ans. L'argent coûte 10 % par an. Combien cela vaut-il aujourd'hui ?", [["Valeur aujourd'hui", 10_000, "DT"]], "12 100 ÷ 1,10 ÷ 1,10 = **10 000 DT**."),
      exo("L'avance", "Un assuré demande 40 000 DT. L'assureur reconnaît 25 000 DT. Quelle somme peut-on demander tout de suite ? Sur combien portera le vrai débat ?", [["Avance", 25_000, "DT"], ["Débat", 15_000, "DT"]], "La part reconnue : **25 000 DT**.", "Le reste : 40 000 − 25 000 = **15 000 DT**."),
      exo("Le prix des arbitres", "Trois arbitres demandent 6 000 DT chacun. Les frais sont partagés par moitié. Combien paie chaque partie ?", [["Par partie", 9_000, "DT"]], "3 × 6 000 = 18 000, puis ÷ 2 = **9 000 DT**."),
    ],
    sources: [
      CODE("articles 8, 13 et 14"),
      source("Arbitrage", "code de l'arbitrage, loi n° 93-42 du 26 avril 1993, texte lu sur Jurisite Tunisie", ARB),
      source("Procès", "code de procédure civile et commerciale, version consolidée jusqu'en 2010 ; des articles ont pu changer depuis", CPCC),
      source("Médiation", "point sur la médiation commerciale en Tunisie, L'Économiste maghrébin, 13 février 2026", "https://www.leconomistemaghrebin.com/2026/02/13/mediation-commerciale-larme-secrete-des-entreprises-tunisiennes/"),
      source("Affaire de Nizar", "montants, chances, durées et frais fictifs"),
    ],
  });
}
