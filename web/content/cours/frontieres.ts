/** Chapitre sur les Tunisiens de l'étranger et les étrangers en Tunisie. Code des assurances, décret 2006-873, convention franco-tunisienne. */
import { atelier, calcul, chapitre, def, empile, erreur, etapes, exo, h3, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { numero } from "./plan";

export function frontieres() {
  return chapitre("frontieres", {
    chapeau: "Vivre dans un pays et garder son cœur, sa maison ou sa voiture dans un autre : c'est la vie de plus de 1,8 million de Tunisiens. C'est aussi celle des étrangers installés en Tunisie. Pour l'assurance, la frontière coupe tout en deux.",
    objectifs: ["savoir quel pays assure quoi ;", "préparer un retour d'été en voiture ;", "assurer une maison vide une partie de l'année ;", "comprendre l'addition des périodes de cotisation ;", "connaître les règles pour un étranger installé en Tunisie ;", "organiser à l'avance ce qui se passe en cas de décès."],
    ouverture: {
      titre: "Le retour de l'été",
      blocs: [
        p("Moncef travaille à Gênes depuis vingt-deux ans. Chaque mois de juillet, il embarque avec sa femme, trois enfants, onze valises et un vélo sur le toit. Direction La Goulette, puis Médenine."),
        p("Cette année, il trouve la porte de sa maison forcée. L'eau coule dans la cuisine depuis on ne sait quand. « J'ai une assurance ! » dit-il. Laquelle ? Celle de Gênes couvre l'appartement de Gênes."),
        p("Le soir, il étale ses papiers sur la table de sa mère. Deux pays, deux caisses de retraite, une voiture étrangère, une maison sans contrat. Il décide de tout remettre à plat."),
      ],
      note: "Personnages et montants fictifs. Les règles citées sont réelles.",
    },
    sections: [
      section("ou", "Première règle : l'assurance habite quelque part",
        p("Avant tout contrat, posez deux questions : **où se trouve le risque ?** et **où habite la personne ?**"),
        loi("Ce qui est en Tunisie s'assure en Tunisie", "Code des assurances, article 44", "code-assurances", "Les risques situés en Tunisie et les personnes qui y sont domiciliées ne peuvent être assurés qu'auprès d'entreprises d'assurance résidentes. Une dérogation exceptionnelle existe, notamment pour le transport maritime."),
        tableau("Le partage, pour la famille de Moncef", ["Ce qu'il faut protéger", "Où l'assurer", "Pourquoi"], [
          ["La maison de Médenine", "en Tunisie", "le risque est en Tunisie"], ["L'appartement de Gênes", "en Italie", "le risque est en Italie"], ["La voiture immatriculée en Italie", "en Italie, avec une carte internationale", "elle roule dans deux pays"], ["La santé de la famille", "selon le pays de travail, puis la convention", "chaque caisse a ses règles"], ["Le bateau de pêche du frère", "en Tunisie", "le risque est en Tunisie"],
        ], { largeurs: [34, 34, 32] }),
        p("Cette règle surprend souvent les étrangers. Un contrat acheté en ligne à Paris pour une villa de Djerba ne remplace pas un contrat tunisien. Le jour du sinistre, il peut manquer un payeur, ou un droit."),
      ),
      section("voiture", "Rentrer en voiture",
        def("assurance-frontiere", "Assurance de responsabilité civile achetée à l'entrée d'un pays par le conducteur d'un véhicule étranger qui n'a pas de carte internationale valable."),
        loi("À l'arrivée au port", "Décret n° 2006-873 du 27 mars 2006, modifié par le décret n° 2015-880", "decret-2006-873-art1", undefined, [
          "Une personne résidant à l'étranger est en règle si elle présente une **carte internationale d'assurance valable**.", "Sans carte, elle doit acheter une **assurance frontière** pour pouvoir rouler.", "Depuis 2015, la durée de cette assurance ne peut pas dépasser celle du **certificat de circulation** délivré par la douane."]),
        p(`Le chapitre ${numero("voyage")} décrit la carte orange et la carte verte. Deux vérifications suffisent avant d'embarquer : le pays est-il bien couvert, et la date va-t-elle jusqu'au jour du **retour** ? Une carte qui expire le 15 août ne sert plus à rien le 20.`),
        erreur("« Mon cousin conduira la voiture, il a l'habitude »", "Le cousin, sans permis valable en Tunisie, prend le volant pour aller au marché.",
          ["La voiture est assurée, donc tout le monde peut la conduire", "Le permis non valable est l'une des exclusions que la loi permet au contrat."],
          ["On vérifie d'abord qui a le droit de conduire", "Permis valable, règles de la douane et conditions du contrat : trois réponses, avant le premier virage."]),
        p("En cas d'accident en Tunisie, remplissez un constat et photographiez la carte internationale de l'autre conducteur. Le Bureau unifié automobile tunisien s'occupe des victimes de voitures étrangères. Selon lui, plus de mille nouveaux dossiers s'ouvrent chaque année."),
      ),
      section("maison", "La maison vide onze mois sur douze",
        p("Une maison habitée se défend : une lumière, un voisin, un robinet que l'on referme. Une maison vide, non. L'assureur le sait. Il pose donc des conditions."),
        tableau("Ce qu'il faut déclarer et négocier", ["Question", "Pourquoi elle compte", "Une réponse possible"], [
          ["Combien de mois la maison est-elle vide ?", "le vol peut être suspendu après une durée d'absence", "faire écrire « résidence secondaire »"], ["Qui passe la voir ?", "un dégât découvert tôt coûte moins", "un proche, deux fois par mois, avec un carnet daté"], ["L'eau est-elle coupée ?", "c'est la première cause de gros dégâts", "vanne fermée à chaque départ"], ["Est-elle louée l'été ?", "les locataires changent le risque", "déclarer la location"], ["Y a-t-il un chantier ?", "un mur en construction n'est pas une maison", "un contrat de chantier"],
        ], { largeurs: [32, 36, 32] }),
        calcul("Quatre mois d'eau qui coule", "La cuisine de Moncef, sans contrat.", [
          ["Meubles de cuisine", "à remplacer", "6 500 DT"], ["Carrelage et peinture", "devis du maçon", "4 200 DT"], ["Porte et serrure", "après le vol", "900 DT"], ["Facture d'eau", "quatre mois", "700 DT"], ["Total", "tout à sa charge", "12 300 DT", true],
        ], "La vanne d'arrêt coûtait quelques dinars. Personne n'avait pensé à la fermer."),
      ),
      section("cotiser", "Cotiser dans deux pays",
        p("Moncef a travaillé six ans à Sfax, puis vingt-deux ans en Italie. A-t-il perdu ses six premières années ? Pas forcément."),
        p("La Tunisie a signé des conventions de sécurité sociale avec plusieurs pays. Chacune a ses propres règles. Beaucoup reposent sur la même idée : on **additionne** les périodes pour ouvrir le droit, puis chaque pays paie **sa part**."),
        loi("L'exemple de la convention avec la France", "Convention générale du 26 juin 2003, en vigueur depuis le 1er avril 2007", "https://www.cleiss.fr/docs/textes/conv_tunisie.html", undefined, [
          "Les périodes d'assurance des deux pays s'additionnent pour ouvrir le droit à pension.", "On compare la pension calculée avec les seules règles nationales et la pension calculée au prorata.", "Résider dans l'autre pays n'empêche pas, en principe, de recevoir sa pension.", "Le chômage n'est pas couvert par cette convention."]),
        calcul("Six ans en Tunisie, huit ans à l'étranger", "Modèle simplifié, avec la règle CNSS : 120 mois au moins pour une pension complète. Salaire moyen en Tunisie : 1 000 DT.", [
          ["Mois en Tunisie", "6 × 12", "72"], ["Mois à l'étranger", "8 × 12", "96"], ["Total pour ouvrir le droit", "72 + 96", "168"], ["Taux théorique", "40 % + 16 × 0,5 %", "48 %"], ["Pension théorique", "1 000 × 48 %", "480 DT"], ["Part tunisienne", "480 × 72 ÷ 168", "205,714 DT", true],
        ], "L'autre pays calcule ensuite sa propre part, avec ses règles et ses salaires. Chaque convention a sa méthode : seules les caisses donnent le vrai chiffre."),
        empile("Chaque pays paie la part de carrière faite chez lui", { alt: "Part de la carrière accomplie dans chaque pays, en mois.", unite: "", parts: [{ nom: "En Tunisie", c: "prix" }, { nom: "À l'étranger", c: "cie" }], rows: [{ nom: "Mois cotisés", v: [72, 96] }] }, { note: "Exemple fictif : 168 mois au total." }),
        atelier("deuxpays", "Additionner deux carrières", "Choisissez les années dans chaque pays et le salaire moyen en Tunisie."),
        h3("Et sans convention ?"),
        p("La CNSS propose un régime **volontaire** aux Tunisiens qui travaillent dans un pays sans convention. Il a été créé par le décret n° 89-107 du 10 janvier 1989. Le travailleur choisit une classe de revenu et paie lui-même toute la cotisation. Les taux que nous avons trouvés ne concordent pas d'une source à l'autre : demandez le taux en vigueur à la CNSS avant de vous engager."),
        p("Gardez toute votre vie les fiches de paie de chaque pays. Une entreprise ferme, un registre se perd. Votre dossier, lui, peut rester complet."),
      ),
      section("etrangers", "S'installer en Tunisie quand on vient d'ailleurs",
        p("Une ingénieure ivoirienne à Tunis, un retraité italien à Hammamet, une étudiante camerounaise à Sfax : trois vies, trois besoins."),
        tableau("Les premières semaines", ["Profil", "À vérifier d'abord", "Ensuite"], [
          ["Salariée", "la déclaration à la CNSS par l'employeur", "la santé de groupe de l'entreprise"], ["Étudiante", "la couverture demandée par l'établissement", "responsabilité civile, contenu du logement"], ["Retraité", "les soins payés, ou non, par son pays d'origine", "habitation, automobile, aide à domicile"], ["Propriétaire non résident", "l'assurance de la maison en Tunisie", "un contact sur place, écrit au contrat"],
        ], { largeurs: [24, 42, 34] }),
        liste("**La langue.** Demandez les conditions dans une langue que vous lisez. Signez seulement ce que vous comprenez.", "**La voiture.** Une voiture immatriculée en Tunisie a besoin d'un contrat tunisien, comme pour tout le monde.", "**La monnaie.** Le contrat paie en dinars. Un bien acheté en euros peut coûter plus cher à remplacer trois ans plus tard.", "**La personne à prévenir.** Notez au contrat un proche joignable et la langue qu'il parle."),
        p("Pour l'agent, un client étranger demande un peu plus de temps le premier jour, et beaucoup moins ensuite. Un résumé d'une page, dans sa langue, évite dix appels."),
      ),
      section("deces", "Prévoir ce dont on ne parle pas",
        p("Un décès loin du pays pose des questions urgentes : quels papiers, quel transport, qui paie, qui décide ? La famille a deux jours et aucune expérience."),
        etapes("À préparer de son vivant, une fois", { etapes: [
          { t: "Dire son souhait", x: "Être enterré ici ou là-bas. L'écrire et le dire à deux personnes.", c: "cie" }, { t: "Vérifier l'aide publique", x: "Le consulat indique ce que l'État prend en charge aujourd'hui, et les cas exclus.", c: "taxe" }, { t: "Choisir une garantie", x: "Un contrat de rapatriement paie le transport et les démarches. Lire l'âge limite et les pays couverts.", c: "prix" }, { t: "Lister les contrats", x: "Vie, prêt, retraite, dans les deux pays, avec les numéros.", c: "cie" }, { t: "Désigner une personne", x: "Un proche qui sait où se trouve la liste.", c: "cout" },
        ] }),
        calcul("Le prix d'une garantie pour cinq personnes", "Contrat familial fictif.", [
          ["Prime annuelle", "pour toute la famille", "150 €"], ["Sur vingt ans", "20 × 150", "3 000 €"], ["Un seul retour organisé", "transport et démarches", "4 000 €", true],
        ], "Si l'aide publique paie déjà tout, le contrat sert surtout aux démarches, au billet du proche et aux cas exclus. On vérifie donc l'aide avant d'acheter."),
        p(`Relisez enfin les bénéficiaires des contrats signés dans l'autre pays. Le chapitre ${numero("etapesvie")} explique comment écrire cette ligne. Deux pays, c'est deux fois plus de lignes à tenir à jour.`),
      ),
    ],
    essentiel: [
      "Un risque situé en Tunisie s'assure auprès d'une entreprise résidente en Tunisie.",
      "Voiture étrangère : carte internationale valable jusqu'au retour, sinon assurance frontière.",
      "Une maison vide se déclare comme telle, et l'eau se coupe.",
      "Avec une convention, les années de travail des deux pays peuvent s'additionner.",
      "Sans convention, la CNSS propose un régime volontaire.",
      "Vérifier l'aide publique avant d'acheter une garantie de rapatriement.",
    ],
    exercices: [
      exo("Ouvrir le droit", "Une infirmière a cotisé 5 ans en Tunisie et 9 ans dans un pays lié par une convention qui additionne les périodes. Combien de mois compte-t-elle au total ? Quelle est la part tunisienne de sa carrière, arrondie à l'unité ?", [["Total", 168, ""], ["Part tunisienne", 36, "%"]], "Total : (5 + 9) × 12 = **168** mois.", "Part tunisienne : 60 ÷ 168, soit environ **36 %**."),
      exo("Une pension au prorata", "La pension théorique d'un travailleur est de 600 DT. Il a cotisé 80 mois en Tunisie sur 200 mois en tout. Quelle part paie la caisse tunisienne ?", [["Part tunisienne", 240, "DT"]], "600 × 80 ÷ 200 = **240 DT**."),
      exo("La carte trop courte", "Une carte internationale est valable jusqu'au 10 août inclus. La famille reste en Tunisie jusqu'au 28 août inclus. Pendant combien de jours la voiture roule-t-elle sans carte valable ?", [["Jours sans carte", 18, "jours"]], "Du 11 au 28 août inclus : 28 − 10 = **18** jours.", "Il faut prolonger la carte avant le départ, ou acheter une assurance frontière."),
      exo("La maison de vacances", "Une assurance de résidence secondaire coûte 260 DT par an. Un dégât des eaux de 9 000 DT survient une fois en vingt ans, avec une franchise de 400 DT. Que coûte l'assurance sur vingt ans, et que rapporte-t-elle ce jour-là ?", [["Primes sur vingt ans", 5_200, "DT"], ["Indemnité", 8_600, "DT"]], "Primes : 20 × 260 = **5 200 DT**.", "Indemnité : 9 000 − 400 = **8 600 DT**.", "Personne ne connaît la date à l'avance : c'est cela que l'on paie."),
    ],
    sources: [
      CODE("articles 44, 110, 114 et 118"),
      source("Décret n° 2006-873 du 27 mars 2006", "véhicules non immatriculés en Tunisie et assurance frontière, modifié par le décret n° 2015-880 du 23 juillet 2015", "reglementation/decret-2006-873-art1"),
      source("Convention de sécurité sociale entre la France et la Tunisie", "convention du 26 juin 2003, présentée par le CLEISS", "https://www.cleiss.fr/docs/textes/conv_tunisie.html"),
      source("Décret n° 89-107 du 10 janvier 1989", "régime de sécurité sociale des travailleurs tunisiens à l'étranger", "https://www.jurisitetunisie.com/tunisie/codes/social-etranger/1989-0107_1015.htm"),
      source("Office des Tunisiens à l'étranger", "nombre de Tunisiens à l'étranger, site officiel lu en décembre 2026", "https://ote.nat.tn/"),
      source("Bureau unifié automobile tunisien", "dossiers d'accidents avec des voitures étrangères, d'après Webmanagercenter, 22 avril 2025", "https://www.webmanagercenter.com/2025/04/22/544869/assurance-automobile-le-buat-appelle-a-adopter-la-carte-orange-pour-faciliter-les-deplacements-arabes/"),
      source("Exemples", "familles, carrières et devis fictifs"),
    ],
  });
}
