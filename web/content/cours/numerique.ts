/** Chapitre sur le numérique et l'intelligence artificielle. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { entonnoir } from "@/lib/cours/suite";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const V = entonnoir(20_000, 0.15, 0.08, 9_600);
if (Math.round(V.contrats) !== 240 || Math.round(V.cout) !== 40) throw new Error("Numérique : la vente en ligne ne correspond plus au texte.");

export function numerique() {
  return chapitre("numerique", {
    chapeau: "Le téléphone est devenu une agence, un expert et parfois un vendeur. Il va vite. La question de ce chapitre est simple : que peut-on lui confier, et que doit-on garder pour soi ?",
    objectifs: ["suivre un client de la première visite au contrat signé en ligne ;", "savoir ce que vaut une signature électronique en Tunisie ;", "organiser une déclaration par photo ;", "comprendre comment un modèle apprend, et pourquoi il se trompe ;", "assurer une entreprise contre une attaque informatique ;", "fixer cinq limites à tout outil automatique."],
    ouverture: {
      titre: "Dimanche, 23 h 12",
      blocs: [
        p("Eya vient d'acheter sa première voiture. Demain, elle doit rouler. Il est tard, l'agence est fermée. Sur son téléphone, cinq questions, deux photos, un prix. Elle hésite à la quatrième : « Utilisez-vous le véhicule pour votre travail ? »"),
        p("Dans une agence, elle aurait demandé ce que cela veut dire. Ici, personne. Elle visite des clients deux jours par semaine, mais ce n'est « pas vraiment du transport ». Elle coche non."),
        p("Le formulaire a gagné vingt minutes. Il vient peut-être de fabriquer un litige. **Le numérique ne supprime pas le conseil : il le déplace dans la question, l'exemple et le bouton d'aide.**"),
      ],
      note: FICTIF,
    },
    sections: [
      section("vente", "Vendre en ligne, sans perdre le conseil",
        p("Une vente en ligne ressemble à un entonnoir. Beaucoup de visiteurs entrent, peu signent. À chaque étape, on peut compter ceux qui partent, et surtout se demander pourquoi."),
        calcul("L'entonnoir d'un produit habitation", "20 000 personnes visitent la page en un mois. 15 % demandent un prix. 8 % de ceux-là signent. La campagne a coûté 9 600 DT.", [
          ["Demandes de prix", "20 000 × 15 %", "3 000"], ["Contrats", "3 000 × 8 %", "240"], ["Coût d'un contrat gagné", "9 600 ÷ 240", "40 DT", true],
        ], "Quarante dinars par contrat, à comparer à la commission d'un agent. Attention : un client venu pour le prix repart souvent pour le prix."),
        barres("Sur 20 000 visiteurs, 240 signent", { alt: "Visiteurs, demandes de prix et contrats.", unite: "", dec: 0, items: [{ nom: "Visiteurs", v: 20_000, c: "prix" }, { nom: "Demandes de prix", v: 3_000, c: "cie" }, { nom: "Contrats", v: 240, c: "cout", fort: true }] }, { note: "Exemple fictif." }),
        atelier("entonnoir", "Où perd-on les clients ?", "Modifiez chaque étape. Cherchez laquelle fait le plus baisser le coût d'un contrat."),
        h3("Cinq règles pour un bon formulaire"),
        liste("**Une question, une idée.** « Usage professionnel ou transport de marchandises ? » en contient deux.", "**Un exemple sous chaque mot difficile.** « Visiter des clients compte comme un usage professionnel. »", "**Les exclusions avant le paiement**, en caractères très apparents, comme le demande l'article 12 du code.", "**Un humain joignable**, sans quitter la page.", "**Une copie complète** envoyée au client : ses réponses, le contrat, la quittance."),
        p(`La règle du chapitre ${numero("contrat")} ne change pas : une mauvaise réponse sincère n'est pas un mensonge. Une question mal écrite se retourne donc contre celui qui l'a écrite.`),
      ),
      section("signature", "Signer sans stylo",
        def("signature-electronique", "Un procédé fiable qui identifie le signataire et relie sa signature à un document précis. Une photo de signature collée sur une page ne remplit pas cette condition."),
        loi("Le document électronique est une preuve", "Code des obligations et des contrats, articles 453 et 453 bis", "code-obligations-contrats", undefined, ["La signature électronique doit utiliser un procédé d'identification **fiable**, qui garantit son lien avec le document.", "Le document électronique vaut acte sous seing privé s'il est **conservé dans sa forme définitive** par un procédé fiable, et **renforcé par une signature électronique**."]),
        p("Et le code des assurances ? Dans la version que nous publions, il ne parle ni de vente à distance, ni de signature électronique. Il ne les interdit pas non plus. On applique donc les règles générales ci-dessus, avec celles du contrat d'assurance. Avant de lancer un parcours entièrement en ligne, une compagnie a intérêt à interroger le CGA."),
        loi("À distance, on regarde deux fois", "Décision de la CTAF n° 2017-02, article 10", "decision-2017-2", "Les institutions financières appliquent une **vigilance renforcée** aux clients qu'elles ne connaissent qu'à distance. Elles doivent aussi empêcher que les nouvelles technologies servent au blanchiment."),
        p("Le CGA, de son côté, a franchi le pas pour ses propres échanges. Depuis le règlement n° 2025-02, les compagnies lui transmettent leurs données par une plateforme. Le courriel qui en accuse réception a la même valeur que le cachet du bureau d'ordre."),
        erreur("La capture d'écran", "Un client dit avoir accepté en ligne. La compagnie n'a gardé qu'une capture d'écran.",
          ["C'est bien assez", "Une image se modifie, et ne prouve pas qui a cliqué."],
          ["Garder le document final et sa signature", "Avec la date, l'identité vérifiée et un archivage qui empêche toute retouche."]),
      ),
      section("photo", "Déclarer avec une photo",
        p("Une déclaration par téléphone évite un trajet, un formulaire et souvent trois appels. Elle demande en échange de bien guider la main qui tient l'appareil."),
        etapes("Une bonne déclaration en photos", { etapes: [
          { t: "Le large", x: "Le lieu entier : la rue, les deux voitures, les panneaux.", c: "prix" },
          { t: "Le moyen", x: "Chaque véhicule, avec sa plaque.", c: "prix" },
          { t: "Le détail", x: "Le dégât, avec un objet connu à côté pour donner l'échelle.", c: "cie" },
          { t: "Les papiers", x: "Constat signé, attestation, permis.", c: "cie" },
          { t: "La réponse", x: "Un numéro de dossier et une date, dans l'heure.", c: "cout" },
        ] }),
        tableau("Photo ou expert ?", ["Situation", "Une photo suffit", "Un expert se déplace"], [
          ["Pare-brise, feu, rétroviseur", "souvent", "si le montant étonne"], ["Aile, porte, pare-chocs", "parfois", "si le choc a pu tordre la structure"], ["Dégât des eaux", "pour ouvrir le dossier", "pour trouver l'origine"], ["Incendie, blessés, gros dommages", "jamais", "toujours"],
        ], { largeurs: [36, 28, 36], note: "Repères de pratique générale. Chaque compagnie fixe ses propres seuils." }),
        calcul("Le temps rendu", "Un service traite 600 bris de glace par an. En photo, le dossier demande 15 minutes au lieu de 55.", [
          ["Gain par dossier", "55 − 15", "40 minutes"], ["Gain sur l'année", "600 × 40 ÷ 60", "400 heures", true],
        ], "Ces 400 heures peuvent aller aux dossiers corporels, ceux où une voix humaine compte vraiment."),
        p("Gardez toujours une autre porte. Une personne âgée, un téléphone cassé dans l'accident, un village sans réseau : la déclaration par écrit ou en agence reste un droit."),
      ),
      section("donnees", "Un prix plus fin, jusqu'où ?",
        p(`Au chapitre ${numero("prime")}, le prix partait d'une fréquence et d'un coût moyen. Avec plus de données, on corrige la fréquence de chaque personne par des **coefficients** : l'âge, la zone, les kilomètres.`),
        formule("Fréquence estimée", "×", "fréquence de base", "coefficient d'âge", "coefficient de zone", "coefficient d'usage"),
        calcul("Deux conducteurs, une seule base", "Fréquence de base : 10 %. Coût moyen d'un sinistre : 2 000 DT.", [
          ["Conducteur A", "10 % × 0,8 × 0,9 × 1", "7,2 %"], ["Prime pure de A", "2 000 × 7,2 %", "144 DT", true],
          ["Conducteur B", "10 % × 1,5 × 1,2 × 1,1", "19,8 %"], ["Prime pure de B", "2 000 × 19,8 %", "396 DT", true],
        ], "B paie presque trois fois plus que A. Aucun des coefficients, pris seul, ne dépasse pourtant 1,5."),
        atelier("coefficients", "Construire un prix par coefficients", "Réglez les trois coefficients et observez comment ils se multiplient."),
        h3("La voiture qui parle"),
        p("Un boîtier, ou une simple application, peut mesurer les kilomètres, les freinages et les heures de conduite. C'est la [[telematique]]. L'assuré prudent y gagne. Mais elle dit aussi où l'on dort et quel médecin l'on visite. On demande donc un accord écrit, on garde le strict nécessaire, et l'on explique ce qui est mesuré."),
        p("En Tunisie, la responsabilité civile automobile suit un tarif fixé par l'administration. Ces prix personnalisés ne concernent donc que les garanties libres."),
        h3("Trop de finesse tue la mutualisation"),
        p(`Poussons l'idée au bout. Si l'on savait exactement qui aura un accident, chacun paierait le prix de son propre accident. Il n'y aurait plus d'assurance. Mieux connaître le risque aide ; tout savoir détruit le partage dont parle le chapitre ${numero("risque")}. Où s'arrêter ? Cette question n'est pas technique : elle se décide.`),
      ),
      section("ia", "Comment une machine apprend",
        def("apprentissage", "Une méthode où l'on montre à un programme des milliers de cas déjà résolus, pour qu'il en tire lui-même une règle."),
        etapes("De l'exemple à la réponse", { etapes: [
          { t: "Montrer", x: "10 000 anciens dossiers, avec leur résultat.", c: "prix" }, { t: "Apprendre", x: "Le programme cherche ce qui distingue les cas.", c: "cie" },
          { t: "Vérifier", x: "On l'essaie sur 2 000 dossiers qu'il n'a jamais vus.", c: "cie" }, { t: "Surveiller", x: "Le monde change. La règle vieillit.", c: "cout" },
        ] }),
        p("La troisième étape est la plus oubliée. Un programme peut réussir parfaitement sur les dossiers qu'il connaît, parce qu'il les a appris par cœur. C'est l'élève qui retient les réponses sans comprendre la leçon. Devant une question nouvelle, il échoue."),
        lignes("Apprendre trop longtemps, c'est apprendre par cœur", { alt: "Erreur sur les dossiers connus et sur les dossiers nouveaux selon la complexité du modèle.", unite: "%", dec: 0, min: 0, axe: "Complexité du modèle", x: [1, 2, 3, 4, 5, 6, 7], series: [{ nom: "Dossiers déjà vus", c: "prix", v: [30, 22, 16, 11, 7, 4, 2] }, { nom: "Dossiers nouveaux", c: "cout", v: [31, 24, 19, 17, 19, 23, 28] }] }, { note: "Courbes fictives. Le bon réglage est le quatrième : l'erreur sur les dossiers nouveaux y est la plus faible." }),
        tableau("Ce que l'on peut lui confier", ["Tâche", "La machine", "L'humain"], [
          ["Lire une facture, classer un courrier", "fait le travail", "vérifie un échantillon"], ["Estimer un pare-chocs sur photo", "propose un montant", "valide, ou envoie un expert"], ["Signaler un dossier inhabituel", "donne une alerte", "enquête et décide"], ["Répondre à une question simple", "répond, jour et nuit", "reprend dès que l'on demande"], ["Refuser une indemnité", "ne décide pas", "décide, signe et explique"],
        ], { largeurs: [38, 28, 34] }),
        h3("La machine hérite de nos habitudes"),
        p("Supposons qu'une compagnie ait longtemps envoyé ses experts surtout dans un quartier. Elle y a donc trouvé plus d'anomalies. Le programme en conclut que ce quartier est suspect. Il n'a rien découvert : il a recopié une habitude. C'est un **biais**. On le cherche en comparant les résultats par région, par âge, par sexe, et en se demandant si l'écart a une explication."),
        p("Les programmes qui écrivent ont un autre défaut : ils inventent parfois un article de loi, avec un numéro et une date, sur un ton très sûr. Avant de citer un texte, on l'ouvre."),
      ),
      section("cyber", "Quand l'informatique s'arrête",
        p("Lundi, 8 h. Tous les écrans d'un grossiste affichent le même message : ses fichiers sont bloqués, contre une rançon. Plus de commandes, plus de factures, plus de stock. Rien n'a brûlé. Pourtant, l'entreprise est à l'arrêt."),
        def("cyber", "Un contrat qui couvre les conséquences d'une attaque ou d'une panne informatique : remise en état, pertes d'activité, dommages causés aux tiers."),
        calcul("Six jours d'arrêt", "Le grossiste réalise 15 000 DT de marge brute par jour. L'arrêt dure 6 jours. Un tiers des ventes est rattrapé ensuite.", [
          ["Marge perdue", "15 000 × 6", dt(90_000)], ["Rattrapage", "90 000 ÷ 3", `− ${dt(30_000)}`], ["Informaticiens et remise en état", "devis", dt(38_000)], ["Avertir et aider les clients", "frais engagés", dt(7_000)],
          ["Coût total", "90 000 − 30 000 + 38 000 + 7 000", dt(105_000), true],
        ], "L'informatique elle-même ne compte que pour un tiers. Le reste, c'est l'activité perdue et la confiance à réparer."),
        tableau("Quel contrat répond ?", ["Le dommage", "Contrat classique", "Contrat cyber"], [
          ["Ordinateur brûlé", "incendie ou bris de machine", "non"], ["Fichiers chiffrés", "souvent exclu", "oui, selon les limites"], ["Ventes perdues", "seulement après un dommage matériel", "oui, après un délai en heures"], ["Données de clients divulguées", "à vérifier", "oui, responsabilité et assistance"], ["Mise à jour et protection", "non", "non : c'est l'entretien normal"],
        ], { largeurs: [32, 36, 32], note: "Schéma général. Seul le contrat signé fait foi." }),
        h3("Avant de donner un prix"),
        liste("Des **sauvegardes** hors ligne, et essayées ? Une sauvegarde jamais testée est un espoir.", "Un **second code** pour se connecter à distance ?", "Des **mises à jour** faites dans le mois ?", "Des employés **entraînés** à reconnaître un faux courriel ?", "Une **feuille imprimée** avec les numéros à appeler ? Le jour de l'attaque, l'annuaire est bloqué aussi."),
        p(`Pour l'assureur, le danger porte un nom que vous connaissez déjà : le cumul. Un même virus peut frapper mille clients le même matin, dans tout le pays. Le cyber ressemble en cela à une crue (chapitre ${numero("climat")}), sans rivière et sans saison.`),
      ),
      section("limites", "Cinq limites à ne pas franchir",
        etapes("La règle des cinq", { etapes: [
          { t: "Un humain décide", x: "Aucun refus, aucune résiliation, aucun soupçon sans une personne qui signe.", c: "cout" },
          { t: "On sait expliquer", x: "Si personne ne peut dire pourquoi, on n'utilise pas le résultat.", c: "cout" },
          { t: "Le strict nécessaire", x: "Une donnée qui ne sert pas ne se demande pas.", c: "cie" },
          { t: "On mesure les erreurs", x: "Chaque trimestre, par groupe de clients, avec une date et un responsable.", c: "cie" },
          { t: "Une autre porte existe", x: "Le client peut toujours parler à quelqu'un.", c: "prix" },
        ] }),
        p(`Ces limites sont des règles de prudence, pas un texte de loi. Nous n'avons trouvé, dans les textes publiés sur ce site, aucune règle tunisienne propre à l'intelligence artificielle dans l'assurance. La loi sur les données personnelles, elle, s'applique déjà entièrement (chapitre ${numero("conformite")}).`),
        h3("Mesurer un projet numérique"),
        p(`Un projet réussi ne se juge pas au nombre de téléchargements. Regardez plutôt quatre chiffres, avant et après : le délai de règlement, le taux d'erreur, le nombre de réclamations et la part de clients qui renoncent en route. Si les trois premiers ne bougent pas, on a seulement déplacé le travail vers le client.`),
        calcul("Un outil est-il rentable ?", "Un outil de lecture des factures coûte 24 000 DT par an. Il fait gagner 5 minutes sur 18 000 factures. Une heure de travail revient à 20 DT.", [
          ["Temps gagné", "18 000 × 5 ÷ 60", `${nb(1_500)} heures`], ["Valeur", "1 500 × 20", dt(30_000)], ["Gain net", "30 000 − 24 000", dt(6_000), true],
        ], "Le gain est mince. Si l'outil se trompe sur 3 % des factures, la correction peut le faire disparaître. Mesurez avant de généraliser."),
      ),
    ],
    essentiel: [
      "Une question mal écrite se retourne contre celui qui l'a écrite.",
      "Un document électronique est une preuve s'il est signé et conservé de façon fiable.",
      "Une photo ouvre un dossier ; elle ne remplace pas toujours l'expert.",
      "Tout savoir sur chacun ferait disparaître l'assurance.",
      "Un modèle se juge sur des dossiers qu'il n'a jamais vus.",
      "Aucun refus sans une personne qui décide, signe et explique.",
    ],
    exercices: [
      exo("L'entonnoir du voyage", "12 000 visiteurs, 25 % demandent un prix, 10 % de ceux-là signent. Budget : 7 500 DT. Combien de contrats ? Quel coût par contrat ?", [["Contrats", 300, ""], ["Coût", 25, "DT"]], "12 000 × 25 % = 3 000 ; 3 000 × 10 % = **300**.", "7 500 ÷ 300 = **25 DT**."),
      exo("Le prix par coefficients", "Fréquence de base : 8 %. Coefficients : 1,25 pour l'âge, 1,1 pour la zone, 1 pour l'usage. Coût moyen : 2 500 DT. Quelle est la fréquence ? La prime pure ?", [["Fréquence", 11, "%"], ["Prime pure", 275, "DT"]], "8 % × 1,25 × 1,1 = **11 %**.", "2 500 × 11 % = **275 DT**."),
      exo("Quatre jours sans écrans", "Une clinique perd 12 000 DT de marge par jour pendant 4 jours et ne rattrape rien. La remise en état coûte 26 000 DT. Le contrat laisse la première journée à sa charge. Que reçoit-elle ?", [["Indemnité", 62_000, "DT"]], "Trois jours indemnisés : 12 000 × 3 = 36 000. 36 000 + 26 000 = **62 000 DT**."),
      exo("Le bon réglage", "Un modèle se trompe sur 2 % des dossiers connus et 28 % des nouveaux. Un autre se trompe sur 11 % et 17 %. Lequel choisir ? Donnez son taux d'erreur sur les dossiers nouveaux.", [["Erreur", 17, "%"]], "On juge sur les dossiers nouveaux : le second, avec **17 %**. Le premier a appris par cœur."),
      exo("L'outil et ses erreurs", "Un outil fait gagner 1 200 heures à 18 DT l'heure et coûte 15 000 DT. Corriger ses erreurs demande 200 heures. Quel est le gain net ?", [["Gain net", 3_000, "DT"]], "Heures vraiment gagnées : 1 200 − 200 = 1 000, soit 18 000 DT. 18 000 − 15 000 = **3 000 DT**."),
    ],
    sources: [
      CODE("article 12"),
      source("Signature et document électroniques", "code des obligations et des contrats, articles 453 et 453 bis", "reglementation/code-obligations-contrats"),
      source("Relations à distance", "CTAF, décision n° 2017-02, article 10", "reglementation/decision-2017-2"),
      source("Transmission des données au CGA", "règlement du CGA n° 2025-02, articles 2 et 5", "reglementation/reglement-2025-2"),
      source("Vente en ligne, photo, modèles et cyber", "pratique professionnelle générale ; exemples et courbes fictifs"),
    ],
  });
}
