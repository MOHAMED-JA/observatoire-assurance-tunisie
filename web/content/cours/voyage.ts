/** Chapitre sur le voyage et l'assistance. Règlement européen 810/2009, code des assurances, BUAT (carte orange). */
import { atelier, calcul, chapitre, def, empile, erreur, etapes, exo, h3, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { numero } from "./plan";

export function voyage() {
  return chapitre("voyage", {
    chapeau: "À l'étranger, on ne connaît ni l'hôpital, ni la langue, ni le prix d'une nuit de soins. L'assurance voyage sert à deux choses : payer, et surtout organiser.",
    objectifs: ["distinguer remboursement et assistance ;", "vérifier une attestation pour un visa Schengen ;", "calculer un reste à charge à l'hôpital ;", "comprendre le rapatriement ;", "choisir entre carte orange, carte verte et assurance frontière ;", "savoir quoi faire dans la première heure."],
    ouverture: {
      titre: "L'appendicite de Lyon",
      blocs: [
        p("Hajer, 22 ans, passe deux semaines chez son oncle, à Lyon. Au cinquième jour, une douleur au ventre l'empêche de dormir. À trois heures du matin, les urgences décident d'opérer."),
        p("L'oncle appelle le numéro écrit sur l'attestation. Une voix répond en arabe. Elle parle au médecin, donne un accord écrit à l'hôpital, puis prévient les parents à Kairouan."),
        p("Facture : 8 600 euros. La famille n'a rien avancé. Pour obtenir son visa, Hajer avait acheté cette assurance « parce que c'était obligatoire ». Elle ne l'avait jamais lue."),
      ],
      note: "Personnages et montants fictifs. Les règles du visa et des cartes internationales sont réelles.",
    },
    sections: [
      section("assistance", "Assister n'est pas rembourser",
        p("Une assurance classique attend une facture, puis verse une somme. L'assistance agit avant la facture. Quelqu'un décroche, cherche un médecin, réserve une ambulance."),
        def("assistance", "Engagement d'aider tout de suite une personne en difficulté, contre une prime payée d'avance. L'aide peut être un service : un médecin, un billet, une dépanneuse."),
        loi("La loi donne sa propre définition", "Code des assurances, article 33", "code-assurances", "L'assurance-assistance consiste à mettre immédiatement une aide à la disposition d'une personne en difficulté à la suite d'un événement fortuit, dans les cas prévus au contrat. L'aide peut être fournie en nature."),
        tableau("Le même problème, deux réponses", ["Situation", "Assurance qui rembourse", "Assistance"], [
          ["Une fièvre à Istanbul", "rend l'argent au retour, sur factures", "envoie un médecin à l'hôtel"], ["Une jambe cassée", "paie l'hôpital, jusqu'au plafond", "organise le retour allongé"], ["Une panne à Sousse", "ne joue pas : ce n'est pas un accident", "envoie une dépanneuse"], ["Un décès", "verse un capital, si prévu", "s'occupe des papiers et du retour"],
        ], { largeurs: [24, 38, 38] }),
        p("Derrière la compagnie, il y a souvent une société spécialisée, avec une centrale ouverte jour et nuit. C'est elle que l'on appelle, et non l'agence où l'on a acheté le contrat."),
      ),
      section("schengen", "Le visa Schengen et ses 30 000 euros",
        p("Pour demander un visa de court séjour en Europe, il faut prouver que l'on est assuré. Le texte est précis."),
        loi("L'assurance médicale de voyage", "Règlement (CE) n° 810/2009, article 15", "https://www.legislation.gov.uk/eur/2009/810/article/15", undefined, [
          "**Montant** : au moins 30 000 euros.", "**Risques** : retour pour raison médicale, soins urgents, hospitalisation d'urgence, décès pendant le séjour.", "**Territoire** : tous les États membres concernés.", "**Durée** : tout le séjour prévu. Pour un visa à entrées multiples, la preuve porte sur la première visite.", "**Dispense** : les titulaires d'un passeport diplomatique."]),
        p("Le visa à entrées multiples cache un piège. À la demande, le voyageur signe une déclaration : il s'engage à s'assurer aussi pour les séjours suivants. Personne ne lui rappellera cette promesse au deuxième voyage."),
        etapes("Vérifier une attestation en une minute", { etapes: [
          { t: "Le nom", x: "Identique au passeport, lettre par lettre.", c: "cie" }, { t: "Les dates", x: "Du jour de l'entrée au jour de la sortie. Prenez quelques jours de plus : un vol peut être annulé.", c: "cie" }, { t: "La zone", x: "Tous les pays Schengen, et pas seulement le pays de destination.", c: "prix" }, { t: "Le montant", x: "30 000 euros au moins, écrit en euros.", c: "prix" }, { t: "Le numéro d'urgence", x: "À enregistrer dans deux téléphones avant le départ.", c: "cout" },
        ] }),
      ),
      section("hopital", "Combien coûte vraiment un séjour à l'hôpital ?",
        p("Trente mille euros semblent énormes. Pour une appendicite, c'est assez. Pour une longue réanimation, non."),
        calcul("Deux hospitalisations", "Plafond du contrat : 30 000 €. Prix fictifs.", [
          ["Opération simple, 4 nuits", "4 × 900 + 5 000", "8 600 €"], ["Reste à payer", "sous le plafond", "0 €"], ["Accident grave, 12 nuits", "12 × 2 500 + 14 000", "44 000 €"], ["Reste à payer", "44 000 − 30 000", "14 000 €", true],
        ]),
        empile("Au-delà du plafond, la famille paie seule", { alt: "Part payée par le contrat et reste à charge, pour deux hospitalisations.", unite: "", parts: [{ nom: "Payé par le contrat", c: "prix" }, { nom: "Reste à payer", c: "cout" }], rows: [{ nom: "Opération simple", v: [8_600, 0] }, { nom: "Accident grave", v: [30_000, 14_000] }] }, { note: "Montants en euros, exemple fictif." }),
        p("Voilà pourquoi les assureurs proposent plusieurs formules. En Tunisie, les offres publiques vont par exemple de 30 000 à 50 000 euros de frais médicaux hors Amérique du Nord. Elles montent plus haut pour les États-Unis et le Canada, où les soins coûtent très cher : ces pays forment presque toujours une zone à part."),
        h3("Les refus les plus fréquents"),
        liste("**La maladie déjà connue.** Un traitement suivi avant le départ est souvent exclu, sauf crise imprévisible.", "**Le voyage pour se faire soigner.** Ce n'est pas un événement fortuit.", "**La grossesse avancée.** Vérifiez le mois limite.", "**Les sports à risque.** Ski, plongée, moto : une option existe parfois.", "**Le séjour trop long.** Beaucoup de contrats s'arrêtent à 90 jours."),
        atelier("voyage", "Votre plafond suffit-il ?", "Choisissez le nombre de nuits, le prix d'une nuit et l'opération. Comparez avec le plafond du contrat."),
      ),
      section("retour", "Le rapatriement : une décision de médecins",
        def("rapatriement", "Retour organisé d'une personne malade, blessée ou décédée vers son pays, avec les moyens que demande son état."),
        p("On imagine un avion spécial. Le plus souvent, c'est un siège sur un vol normal, avec un infirmier. Le choix ne revient pas à la famille. Le médecin de l'assistance décide avec celui de l'hôpital : peut-il voyager, quand et comment ?"),
        erreur("« Nous avons acheté les billets nous-mêmes »", "Le fils d'un malade réserve trois places le soir même, pour 2 900 €.",
          ["Je paie, et l'assurance me remboursera", "La plupart des contrats refusent les frais engagés sans leur accord."],
          ["J'appelle d'abord la centrale et je note le numéro de dossier", "Le transport est organisé et payé directement."]),
        p(`En cas de décès à l'étranger, l'État tunisien a longtemps pris en charge le retour des dépouilles des Tunisiens, sous conditions. Les textes que nous avons lus sont anciens : demandez au consulat la règle en vigueur. Le chapitre ${numero("frontieres")} y revient pour ceux qui vivent à l'étranger.`),
      ),
      section("voiture", "Passer la frontière en voiture",
        p("Votre contrat automobile protège les victimes en Tunisie. En Algérie ou en Libye, il ne suffit plus. Il faut une preuve que l'autre pays reconnaît."),
        def("carte-internationale", "Document qui prouve, dans un autre pays, que la responsabilité civile d'un véhicule est assurée selon les règles de ce pays. La carte orange sert entre pays arabes, la carte verte surtout en Europe."),
        tableau("Trois documents pour trois routes", ["Document", "Où il sert", "Ce qu'il faut savoir"], [
          ["Carte orange", "17 pays arabes, dont l'Algérie et la Libye", "créée à Tunis le 26 avril 1975 ; environ 100 à 150 DT par an en 2025, auprès de son assureur"],
          ["Carte verte", "pays du système, surtout européens", "vérifier que le pays visité n'est pas barré sur la carte"],
          ["[[assurance-frontiere|Assurance frontière]]", "le pays où l'on entre", "achetée au poste frontière, pour une durée courte"],
        ], { largeurs: [22, 34, 44], note: "Carte orange : déclarations du Bureau unifié automobile tunisien, avril 2025." }),
        p("Le Bureau unifié automobile tunisien (BUAT) gère ces cartes. Il paie aussi les victimes d'accidents causés en Tunisie par des voitures étrangères : 7 à 8 millions de dinars par an en moyenne, selon son directeur général."),
        p("Un détail décisif : la carte protège **les autres**. Elle ne paie ni votre voiture, ni vos propres blessures. En 2025, la fédération des assureurs demandait justement d'étendre la carte orange au conducteur, aux passagers et au véhicule. Pour votre voiture, demandez si vos garanties dommages suivent hors de Tunisie."),
      ),
      section("heure", "La première heure",
        etapes("Un accident ou une maladie loin de chez soi", { etapes: [
          { t: "Les secours du pays", x: "En danger, on appelle d'abord les urgences locales, jamais l'assureur.", c: "cout", quand: "Tout de suite" }, { t: "La centrale d'assistance", x: "Nom, numéro du contrat, lieu, téléphone de l'hôpital.", c: "prix", quand: "Dans l'heure" }, { t: "Un numéro de dossier", x: "Sans lui, l'hôpital ne reçoit pas l'accord de paiement.", c: "prix", quand: "Dans l'heure" }, { t: "Les papiers", x: "Compte rendu médical, factures, ordonnances, cartes d'embarquement.", c: "cie", quand: "Avant le départ" }, { t: "La déclaration", x: "Au retour, dans le délai du contrat, avec les originaux.", c: "cie", quand: "Au retour" },
        ] }),
        h3("Bagages, retards, papiers perdus"),
        p("Ces garanties rassurent, mais leurs montants sont modestes : souvent quelques centaines d'euros. Faites établir un constat au comptoir de la compagnie aérienne **avant** de quitter l'aéroport. Sans ce papier, la demande échoue presque toujours. Gardez l'argent, les bijoux et les médicaments avec vous."),
        p("Dernière vérification avant d'acheter : votre carte bancaire, votre contrat automobile ou votre mutuelle donnent peut-être déjà une assistance. Lisez-la. Elle peut suffire pour une panne à Hammamet, et rester très insuffisante pour un hôpital à New York."),
      ),
    ],
    essentiel: [
      "L'assistance agit tout de suite ; l'assurance rembourse ensuite.",
      "Visa Schengen : au moins 30 000 euros, tout le séjour, tous les pays concernés.",
      "Au-delà du plafond, le voyageur paie lui-même.",
      "On appelle la centrale avant d'engager des frais.",
      "Carte orange entre pays arabes, carte verte surtout en Europe, sinon assurance frontière.",
      "Ces cartes protègent les victimes, pas votre voiture.",
    ],
    exercices: [
      exo("Une nuit de trop", "Une hospitalisation dure 6 nuits à 1 200 euros, plus une opération de 9 000 euros. Le plafond est de 15 000 euros. Quel est le total, et quel est le reste à payer, en euros ?", [["Total", 16_200, ""], ["Reste à payer", 1_200, ""]], "Total : 6 × 1 200 + 9 000 = **16 200** euros.", "Reste : 16 200 − 15 000 = **1 200** euros."),
      exo("L'attestation refusée", "Un voyageur part le 3 juin et revient le 24 juin. Son attestation couvre 15 jours à partir du 3 juin. Combien de jours du séjour ne sont pas couverts, en comptant le jour du départ et celui du retour ?", [["Durée du séjour", 22, "jours"], ["Jours non couverts", 7, "jours"]], "Du 3 au 24 juin inclus : **22** jours.", "Non couverts : 22 − 15 = **7** jours. Le dossier de visa sera refusé ou à compléter."),
      exo("La franchise en voyage", "Un contrat rembourse les soins dentaires urgents jusqu'à 500 euros, avec une franchise de 50 euros. Le dentiste demande 420 euros. Combien le voyageur reçoit-il, en euros ?", [["Remboursement", 370, ""]], "420 − 50 = **370** euros, sous le plafond de 500."),
      exo("Carte orange ou frontière ?", "Une commerçante va six fois par an en Algérie. Une carte orange coûte 130 DT par an. Supposons qu'une assurance frontière coûte 45 DT par passage. Quelle est l'économie annuelle avec la carte ?", [["Assurances frontière", 270, "DT"], ["Économie", 140, "DT"]], "Frontière : 6 × 45 = **270 DT**.", "Économie : 270 − 130 = **140 DT**.", "Le prix de 45 DT est une hypothèse d'exercice."),
    ],
    sources: [
      CODE("articles 33, 110 et 114"),
      source("Règlement (CE) n° 810/2009, article 15", "code des visas, assurance médicale de voyage", "https://www.legislation.gov.uk/eur/2009/810/article/15"),
      source("Bureau unifié automobile tunisien", "carte orange : histoire, pays, prix et indemnités, d'après Webmanagercenter, 22 avril 2025", "https://www.webmanagercenter.com/2025/04/22/544869/assurance-automobile-le-buat-appelle-a-adopter-la-carte-orange-pour-faciliter-les-deplacements-arabes/"),
      source("Offres publiques d'assurance voyage", "MAE (Safertek) et BH Assurance (plans voyage), zones et plafonds, pages lues en décembre 2026", "https://www.mae.tn/fr/particuliers/safertek"),
      source("Exemples", "séjours, factures et prix fictifs, sauf mention d'une source"),
    ],
  });
}
