/** Chapitre sur les équipes. Chiffres réels : comptes publiés 2025 (benchmark du site) et rapport CGA 2025. Règles du travail : presse sur la loi n° 2025-9 et décret n° 68 de 2026. Le reste est fictif. */
import { atelier, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { equiper } from "@/lib/cours/diriger";
import { numero } from "./plan";

const CDI = "https://www.webmanagercenter.com/2025/05/24/546668/tunisie-publication-au-jort-de-la-loi-interdisant-la-sous-traitance-et-renforcant-les-cdi/";
const HAUSSE = "https://www.leconomistemaghrebin.com/2026/04/30/augmentations-salariales-les-decrets-publies-au-jort/";
const IMPOTS = "https://taxsummaries.pwc.com/tunisia/corporate/other-taxes";
/** Dix sociétés dont l'effectif et les charges de personnel 2025 sont publiés : effectif, charges et primes émises en dinars. */
const DIX = { effectif: 2_452, personnel: 251_085_733, primes: 2_459_850_762 };
const E = equiper(12_000, 55, 220, 6, 0);
if (Math.round(DIX.personnel / DIX.effectif) !== 102_400 || Math.round((DIX.personnel / DIX.primes) * 1000) !== 102 || E.travail !== 11_000 || E.personne !== 1_320 || E.equipe !== 9) throw new Error("equipes : les calculs ne correspondent plus au texte.");

export function equipes() {
  return chapitre("equipes", {
    chapeau: "Une compagnie d'assurance n'a ni machine ni entrepôt. Le soir, tout ce qu'elle possède de précieux met son manteau et prend le bus. Ce chapitre explique comment le faire revenir demain, avec envie.",
    objectifs: ["calculer combien de personnes il faut ;", "lire les vrais chiffres du marché ;", "recruter sans se fier au seul diplôme ;", "connaître les règles récentes du contrat de travail ;", "calculer ce que coûte un salaire, et un départ ;", "mesurer le travail sans l'abîmer."],
    ouverture: {
      titre: "Le tiroir de monsieur Tahar",
      blocs: [
        p("Monsieur Tahar part à la retraite. Trente et un ans au service des sinistres. Il y a eu un gâteau, un discours et une montre. Le lundi suivant, un expert appelle : « Le dossier du port, on fait comme d'habitude ? »"),
        p("Personne ne sait ce que veut dire « comme d'habitude ». Mouna, sa jeune cheffe, ouvre le tiroir de monsieur Tahar. Elle y trouve un cahier vert. Vingt ans de solutions, en petite écriture. Et une page arrachée."),
        p("Elle l'a appelé. Il a répondu à la deuxième sonnerie. « La page du port ? Elle est sur mon frigo. » Il est venu l'apporter. Il est resté trois mois, deux matins par semaine, pour remplir un cahier neuf **avec** quelqu'un."),
      ],
      note: "Personnages et exemples fictifs. Les chiffres du marché et les règles citées sont réels, avec leur source.",
    },
    sections: [
      section("combien", "Combien de personnes faut-il ?",
        p("« Nous sommes débordés » n'est pas un chiffre. « Il ne se passe rien ici » non plus. Mouna commence donc par compter le travail, et pas les chaises."),
        formule("Personnes nécessaires", "÷", "heures de travail à faire", "heures utiles d'une personne"),
        p("Une journée compte huit heures de présence. Mais il y a les réunions, les questions, le café et l'ascenseur. Mouna retient **six** heures utiles, sur 220 jours."),
        calcul("Le service des sinistres automobiles", "12 000 dossiers par an. Un dossier demande 55 minutes en moyenne.", [
          ["Travail à faire", "12 000 × 55 ÷ 60", "11 000 heures"], ["Une personne", "220 × 6", "1 320 heures"], ["Équipe exacte", "11 000 ÷ 1 320", "8,3 personnes"], ["Équipe réelle", "arrondi vers le haut", "9 personnes", true],
        ], "Avec 8 personnes, il manque 440 heures. Elles deviennent 480 dossiers en retard à la fin de l'année."),
        p("Avant de recruter une dixième personne, Mouna regarde l'autre moitié du calcul. Pourquoi 55 minutes ? Douze se passent à chercher un papier manquant. Une liste claire, envoyée dès la déclaration, en économise dix. Il reste 45 minutes par dossier, soit 9 000 heures : **sept** personnes suffisent."),
        p("Elle ne renvoie personne. Elle confie les heures gagnées aux dossiers qui attendaient depuis un an."),
        atelier("equipe", "Combien serons-nous ?", "Changez le nombre de dossiers, le temps passé et les absences. Regardez ce que vaut une minute."),
      ),
      section("chiffres", "Les vrais chiffres du marché",
        p("Dans leurs comptes de 2025, dix sociétés tunisiennes publient à la fois leur effectif et leurs charges de personnel. Additionnons-les."),
        reel("Dix sociétés, additionnées", "Exercice 2025. Effectifs, charges de personnel et primes émises publiés.", [
          ["Personnes", "somme des dix effectifs", "2 452"], ["Charges de personnel", "somme des dix comptes", "251,1 MD"], ["Coût moyen d'une personne", "251 085 733 ÷ 2 452", "102 400 DT", true], ["Pour 100 DT de primes", "251,1 ÷ 2 459,9", "10,2 DT"],
        ], "Attention : 102 400 DT n'est **pas** un salaire. Ce coût contient aussi les cotisations de l'employeur, les primes et les avantages."),
        colonnes("Salariés des compagnies d'assurance", { alt: "Effectif des compagnies d'assurance en Tunisie de 2022 à 2025.", unite: "", dec: 0, items: [{ nom: "2022", v: 3960, c: "cie" }, { nom: "2023", v: 3976, c: "cie" }, { nom: "2024", v: 4101, c: "cie" }, { nom: "2025", v: 4553, c: "prix" }] }, { source: "Rapports annuels du CGA." }),
        p(`Le chapitre ${numero("metiers")} raconte ces métiers un par un. Ici, retenez une prudence : comparer deux compagnies par « primes par salarié » trompe souvent. Une compagnie qui vend par sa banque a peu de vendeurs. Une autre a son propre réseau. Elles ne font pas le même travail avec les mêmes mains.`),
      ),
      section("recruter", "Recruter : montrez-moi, ne me dites pas",
        p("Un CV raconte le passé. Un entretien montre surtout qui sait parler. Mouna ajoute donc **trente minutes de vrai travail** : un dossier simple, un client fâché, un calcul."),
        tableau("Le même entretien pour tous", ["Étape", "Durée", "Ce que l'on cherche"], [
          ["Lire un constat et poser trois questions", "10 min", "la curiosité"],
          ["Répondre par écrit à un client fâché", "10 min", "le calme et les mots simples"],
          ["Refaire un calcul qui contient une erreur", "10 min", "ose-t-on dire que le chef s'est trompé ?"],
          ["Raconter un échec", "10 min", "ce que l'on en a appris"],
          ["Poser ses propres questions", "10 min", "le candidat choisit aussi"],
        ], { droite: [1], largeurs: [42, 14, 44], note: "Exemple proposé par le livre." }),
        p("Tous les candidats reçoivent les **mêmes** exercices et la même grille de notes. Sinon, on choisit celui qui nous ressemble. L'erreur cachée dans le calcul est le moment préféré de Mouna. Un jour, une candidate a rougi, puis a dit : « Je crois que votre total est faux. » Elle a été embauchée avant d'avoir fini sa phrase."),
        h3("Ce qui n'a rien à faire dans un entretien"),
        p("Les projets d'enfant, la santé, la religion, les opinions. Une question qui ne concerne pas le travail n'aide pas à choisir. Elle aide seulement à être injuste."),
      ),
      section("contrat", "Le contrat de travail a changé",
        p("Depuis mai 2025, la règle est simple à dire : le contrat **sans date de fin** est la norme. Le contrat avec une date de fin devient l'exception."),
        def("cdi", "Contrat de travail qui commence un jour, sans aucune date de fin écrite. On dit « CDI »."),
        loi("La loi du 21 mai 2025", "Loi n° 2025-9, JORT n° 61 du 23 mai 2025", CDI, undefined, ["Le contrat à durée déterminée est réservé à des cas précis, comme remplacer quelqu'un.", "La période d'essai dure six mois, renouvelable une fois.", "On ne peut plus sous-traiter la main-d'œuvre d'une tâche **permanente et essentielle**.", "Une intervention ponctuelle ou technique reste possible."]),
        p("Nous résumons ici la presse, qui a commenté le texte au moment de sa parution. Avant d'agir, lisez la loi elle-même ou demandez à un juriste : les cas particuliers comptent."),
        tableau("Et dans une compagnie ?", ["La situation", "La question à poser au juriste"], [
          ["Remplacer une collègue en congé de maternité", "Est-ce bien un cas permis pour une durée limitée ?"],
          ["Un pic de déclarations après une tempête", "Le surcroît est-il exceptionnel, et écrit ?"],
          ["L'accueil tenu par une société extérieure", "Est-ce une tâche permanente et essentielle ?"],
          ["Un consultant pour changer de logiciel", "La mission est-elle technique, et limitée dans le temps ?"],
        ], { largeurs: [46, 54] }),
        h3("Des salaires qui montent par décret"),
        p("Le décret n° 68 du 30 avril 2026 prévoit **5 % par an**, en 2026, 2027 et 2028, pour les secteurs privés non agricoles couverts par une convention. La hausse porte sur le salaire de base et sur deux indemnités : transport et présence. Votre service du personnel vérifie si votre convention est concernée."),
        calcul("Trois hausses de suite", "Une base de 1 000 DT par mois, hausse appliquée chaque année sur le nouveau montant.", [["2026", "1 000 × 1,05", "1 050 DT"], ["2027", "1 050 × 1,05", "1 102,500 DT"], ["2028", "1 102,500 × 1,05", "1 157,625 DT", true]], "La troisième année, la base a gagné 15,8 %, et non 15 %. Un budget sur trois ans doit le savoir."),
      ),
      section("cout", "Ce que coûte un salaire, ce que coûte un départ",
        p("Le salaire écrit sur la fiche n'est que le début. L'employeur paie aussi des cotisations sociales et deux taxes sur les salaires : la formation professionnelle, 2 %, et le logement social, 1 %."),
        calcul("Une gestionnaire à 2 000 DT bruts", "Douze mois. Le taux de cotisations de l'employeur est supposé de 17 %, pour l'exemple.", [
          ["Salaires de l'année", "2 000 × 12", "24 000 DT"], ["Cotisations de l'employeur", "24 000 × 17 %", "4 080 DT"], ["Formation et logement", "24 000 × 3 %", "720 DT"], ["Coût de l'année", "24 000 + 4 080 + 720", "28 800 DT", true],
        ], "Ajoutez la mutuelle, les primes, l'ordinateur et la chaise. Le taux exact dépend de votre activité : la CNSS le confirme."),
        h3("La facture invisible d'un départ"),
        def("rotation", "Part des salariés qui quittent l'entreprise dans l'année. On dit aussi « turnover »."),
        calcul("Quelqu'un s'en va", "Le poste reste vide trois mois. Puis il faut quatre mois pour que la nouvelle personne travaille à pleine vitesse. Elle en fait la moitié en attendant.", [
          ["Poste vide, payé en heures supplémentaires", "3 × 2 400 × 150 %", "10 800 DT"], ["Apprentissage", "4 × 2 400 × 50 %", "4 800 DT"], ["Annonce et entretiens", "", "1 400 DT"], ["Coût d'un départ", "10 800 + 4 800 + 1 400", "17 000 DT", true],
        ], "Pour ce prix, on aurait pu offrir 140 DT de plus par mois pendant dix ans. L'argent ne règle pas tout, mais il mérite le calcul."),
        p("Pourquoi les gens partent-ils ? On leur demande rarement **avant**. Mouna le fait chaque printemps, avec une seule question : « Qu'est-ce qui te ferait chercher ailleurs ? » Les réponses parlent peu d'argent. Elles parlent de chefs qui n'écoutent pas, et de logiciels qui se bloquent."),
      ),
      section("transmettre", "Former, et transmettre",
        p("Un savoir qui n'existe que dans une seule tête est un risque, comme un incendie. On le cherche, et on le réduit."),
        def("polyvalence", "Capacité d'une équipe à continuer quand une personne manque, parce qu'au moins une autre sait faire son travail."),
        tableau("La grille du vendredi", ["La tâche", "Tahar", "Mouna", "Sami", "Leïla"], [
          ["Dossiers du port", "●", "", "", ""],
          ["Blessés de la route", "●", "●", "", ""],
          ["Recours", "", "●", "●", "●"],
          ["Petits dégâts des eaux", "●", "", "●", "●"],
        ], { largeurs: [36, 16, 16, 16, 16], note: "Exemple fictif. Une ligne avec un seul point est une alerte. Zéro point, c'est un lundi matin." }),
        etapes("Transmettre un savoir en cinq pas", { etapes: [
          { t: "Je fais, tu regardes", x: "Une semaine.", c: "cie" },
          { t: "Je fais, tu écris", x: "Le cahier est écrit par celui qui apprend, pas par celui qui sait.", c: "cie" },
          { t: "Tu fais, je regarde", x: "Les questions naissent ici.", c: "prix" },
          { t: "Tu fais seul", x: "Je relis un dossier sur trois.", c: "prix" },
          { t: "Tu apprends à quelqu'un", x: "C'est la preuve que l'on a compris.", c: "taxe" },
        ] }),
        p("Pour les diplômes du métier, le rapport 2025 du CGA cite l'**IFID**, né d'un accord entre la Tunisie et l'Algérie en 1981, et le **CTFA**, créé en 1999 par la fédération des assureurs. Un bon plan de formation mélange les deux : un cours dehors, puis un collègue dedans."),
      ),
      section("mesurer", "Mesurer sans abîmer",
        p("Mouna a d'abord compté les dossiers fermés par jour. En un mois, le chiffre a monté de 30 %. Les réclamations aussi. Les gens fermaient les dossiers **faciles** et cachaient les autres sous la pile."),
        erreur("Un seul chiffre", "« Celui qui ferme le plus de dossiers aura une prime. »",
          ["Récompenser la vitesse", "On ferme vite, on rouvre souvent, et les clients difficiles attendent."],
          ["Suivre trois chiffres ensemble", "Dossiers fermés, dossiers rouverts, et âge du plus vieux dossier. On ne peut pas tricher sur les trois à la fois."]),
        h3("La réunion de dix minutes"),
        p("Chaque matin, debout. Trois questions seulement. Qu'est-ce qui est bloqué ? Qui a besoin d'aide ? Qui a une bonne nouvelle ? Les longues discussions se font après, à deux."),
        h3("Dire ce qui ne va pas"),
        liste("**Vite** : dans la semaine, et pas à l'entretien annuel.", "**Seul à seul** : les compliments peuvent être publics, pas les reproches.", "**Un fait** : « Trois clients ont attendu dix jours », et non « Tu es lent ».", "**Une question** : « Que s'est-il passé ? » La réponse surprend souvent."),
        p("Le cahier neuf de monsieur Tahar compte aujourd'hui quatre écritures différentes. La page du port est à sa place. Au dos, Mouna a recopié le numéro de téléphone du vieux gestionnaire, avec une note : « Répond toujours. Aime qu'on l'appelle. »"),
      ),
    ],
    essentiel: [
      "On compte le travail avant de compter les chaises.",
      "Gagner dix minutes par dossier vaut parfois deux embauches.",
      "En 2025, dix sociétés dépensent 10,2 DT de personnel pour 100 DT de primes.",
      "Depuis mai 2025, le contrat sans date de fin est la règle.",
      "Un départ coûte des mois de salaire. On demande pourquoi avant, pas après.",
      "Un savoir dans une seule tête est un risque à réduire.",
    ],
    exercices: [
      exo("La taille de l'équipe", "9 000 dossiers par an, 40 minutes chacun. Une personne travaille 1 200 heures utiles. Combien de personnes faut-il ?", [["Personnes", 5, ""]], "9 000 × 40 ÷ 60 = 6 000 heures. 6 000 ÷ 1 200 = **5**."),
      exo("Dix minutes de moins", "Même service, mais 30 minutes par dossier. Combien d'heures gagne-t-on par an ?", [["Heures gagnées", 1_500, ""]], "9 000 × 10 ÷ 60 = **1 500** heures, plus d'une personne à plein temps."),
      exo("Deux hausses", "Une base de 1 600 DT augmente de 5 % deux années de suite. Quelle est-elle à la fin ?", [["Nouvelle base", 1_764, "DT"]], "1 600 × 1,05 = 1 680. 1 680 × 1,05 = **1 764 DT**."),
      exo("La rotation", "Une équipe compte 80 personnes en moyenne. Dans l'année, 6 sont parties. Quel est le taux de rotation ?", [["Rotation", 7.5, "%"]], "6 ÷ 80 = **7,5 %**."),
      exo("Le poids du personnel", "Une compagnie émet 120 MD de primes et dépense 13,2 MD pour son personnel. Combien cela fait-il pour 100 DT de primes ?", [["Pour 100 DT", 11, "DT"]], "13,2 ÷ 120 = 11 %, soit **11 DT** pour 100 DT."),
    ],
    sources: [
      source("Effectifs et charges de personnel 2025", "états financiers publiés de dix sociétés, repris dans la page Benchmark du site : ASTREE, Assurances Maghrebia, Maghrebia Vie, BH Assurance, STAR, BNA Assurances, GAT, COMAR, Hayett, Zitouna Takaful", "benchmark"),
      source("Effectif du marché et formation", "rapports annuels du CGA, 2022 à 2025"),
      source("Contrat de travail", "Webmanagercenter, 24 mai 2025, sur la loi n° 2025-9 ; article de presse, pas le texte officiel", CDI),
      source("Hausses de salaire", "L'Économiste maghrébin, 30 avril 2026, sur les décrets parus au Journal officiel", HAUSSE),
      source("Taxes sur les salaires", "PwC, résumé fiscal de la Tunisie", IMPOTS),
      source("Service de Mouna", "dossiers, salaires et durées fictifs"),
    ],
  });
}
