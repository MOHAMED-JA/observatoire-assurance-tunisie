/** Chapitre sur le handicap et la dépendance. Lois 2005-83 et 2016-41, décret 2006-1477, code des assurances, fiche CLEISS 2025. */
import { atelier, calcul, chapitre, colonnes, def, erreur, etapes, exo, h3, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { numero } from "./plan";

const PENSION = 850, VIE = 600, HEURE = 8;
const reste = (h: number) => h * HEURE * 30 + VIE - PENSION;
if (reste(4) !== 710) throw new Error("Dépendance : l'exemple ne correspond plus au texte.");

export function handicap() {
  return chapitre("handicap", {
    chapeau: "Le handicap et le grand âge ne sont pas des sinistres comme les autres : ils durent. La question n'est plus « combien coûte l'accident ? », mais « combien coûte chaque mois, et pendant combien d'années ? ».",
    objectifs: ["employer les mots justes : handicap, invalidité, dépendance ;", "connaître les droits ouverts par la carte de handicap ;", "calculer une pension d'invalidité majorée ;", "estimer le coût mensuel d'une aide à domicile ;", "protéger un enfant qui aura toujours besoin d'aide ;", "remplir un questionnaire de santé sans mentir ni s'exclure."],
    ouverture: {
      titre: "Qui s'occupera de Selim ?",
      blocs: [
        p("Selim a 19 ans. Il vit avec une trisomie 21. Il prépare le meilleur café de la rue, à Monastir, et ne sait pas gérer un compte en banque. Sa mère, Latifa, en a 58."),
        p("« Tant que je suis là, tout va bien », dit-elle à l'agent venu renouveler l'assurance de la voiture. Elle marque un temps. « Le problème, c'est la phrase. »"),
        p("Au même moment, à l'étage, le père de Latifa a 84 ans. Il ne monte plus l'escalier seul. Une famille, deux questions très différentes. Ce chapitre les prend l'une après l'autre."),
      ],
      note: "Personnages et montants fictifs. Les lois et les prestations citées sont réelles.",
    },
    sections: [
      section("mots", "Trois mots, trois réalités",
        def("dependance", "Situation d'une personne qui a besoin d'une aide régulière pour les gestes de tous les jours : se lever, se laver, s'habiller, manger, se déplacer."),
        tableau("Ne pas confondre", ["Mot", "La question posée", "Qui la tranche"], [
          ["Handicap", "la personne est-elle limitée dans sa vie sociale ?", "une commission régionale, qui propose la carte"], ["Invalidité", "peut-elle encore travailler ou gagner sa vie ?", "la caisse, ou le contrat d'assurance"], ["Incapacité permanente", "quelle fonction du corps est perdue ?", "un médecin expert, avec un taux"], ["Dépendance", "de quelle aide a-t-elle besoin chaque jour ?", "le contrat, avec une liste de gestes"],
        ], { largeurs: [24, 42, 34] }),
        p("Une même personne peut répondre oui à une question et non à l'autre. Une avocate en fauteuil roulant a un handicap. Elle n'est pas invalide pour son métier. Elle n'est pas dépendante non plus, si son logement est adapté."),
        erreur("« Il a une carte de handicap, donc l'assurance paie »", "Un client présente sa carte pour obtenir son capital d'invalidité.",
          ["La carte vaut preuve partout", "La carte ouvre des droits sociaux. Elle ne lie pas l'assureur."],
          ["Le contrat a sa propre définition", "On compare le certificat médical avec les mots de la garantie."]),
      ),
      section("droits", "Ce que la loi tunisienne reconnaît",
        p("La loi d'orientation n° 2005-83 du 15 août 2005 organise la protection des personnes handicapées. Elle a été modifiée en 2016. Voici les droits que nous avons pu vérifier dans un texte publié."),
        loi("Se déplacer", "Décret n° 2006-1477 du 30 mai 2006, articles 6 à 9", "https://inkyfada.com/wp-content/uploads/2017/12/decret20061477.pdf", undefined, [
          "**Priorité** d'accès par la porte avant, avec des places réservées.", "**Gratuité** sur les lignes publiques du district de Tunis, le métro du Sahel et les lignes urbaines des entreprises publiques.", "**Tarif réduit** : « 25 % du tarif ordinaire » entre les villes, « 50 % » en bateau et en avion, avec les entreprises publiques.", "**L'accompagnateur** a les mêmes avantages si la carte porte trois traits."]),
        p("La formule du décret prête à discussion : « tarif réduit égal à 25 % du tarif ordinaire » peut se lire comme un prix de 25 % ou comme une remise de 25 %. Demandez le tarif appliqué au guichet."),
        tableau("Travail et famille", ["Domaine", "La règle", "Texte ou source"], [
          ["Emploi, 100 salariés et plus", "au moins 2 % des postes réservés", "loi n° 2016-41"], ["Emploi, de 50 à 99 salariés", "au moins un poste", "loi n° 2016-41"], ["Allocations familiales", "sans limite d'âge pour l'enfant handicapé", "CNSS, fiche CLEISS 2025"], ["Soins de l'enfant", "reste ayant droit sans limite d'âge", "CNAM, fiche CLEISS 2025"], ["Pension d'orphelin", "sans limite d'âge en cas d'invalidité permanente", "CNSS, fiche CLEISS 2025"],
        ], { largeurs: [28, 42, 30] }),
        p("La carte de handicap se demande auprès des services des affaires sociales. Gardez-en une copie et notez sa date de fin : une carte périmée n'ouvre plus de droits."),
      ),
      section("invalidite", "Quand l'invalidité arrive en cours de route",
        p("Un salarié qui perd les deux tiers de sa capacité de travail peut recevoir une pension de la CNSS. S'il lui faut l'aide d'une autre personne, elle augmente."),
        def("tierce-personne", "Personne qui aide chaque jour un invalide à accomplir les gestes essentiels, qu'elle soit payée ou de la famille."),
        calcul("La pension de Hatem", "Salaire moyen de référence : 1 200 DT par mois. Il a cotisé douze ans.", [
          ["Pension d'invalidité", "1 200 × 50 %", "600 DT"], ["Majoration pour l'aide d'un tiers", "600 × 20 %", "120 DT"], ["Pension mensuelle", "600 + 120", "720 DT", true], ["Perte par rapport au salaire", "1 200 − 720", "480 DT"],
        ], "Règles de la fiche CLEISS 2025 : 50 % du salaire de référence entre 60 et 180 mois de cotisation, puis 20 % de majoration."),
        p(`Après un accident de la route, le code prévoit aussi cette aide. L'indemnité est égale à 20 % du préjudice corporel, si le taux d'incapacité atteint 80 % et si le médecin expert l'écrit dans son rapport (article 137). Un oubli dans le rapport coûte donc très cher à la famille. Le chapitre ${numero("auto")} présente le calcul complet.`),
        p("Les contrats privés ajoutent un capital ou une rente. Relisez surtout la définition : « aucun travail » n'est pas « votre travail »."),
      ),
      section("age", "Le grand âge : un coût mensuel",
        p("Le père de Latifa touche 850 DT de pension. Il dépense 600 DT pour vivre. Une aide vient à la maison, payée 8 DT de l'heure."),
        calcul("Le budget du père de Latifa", "Quatre heures d'aide par jour.", [
          ["Aide à domicile", "4 × 8 × 30", "960 DT"], ["Autres dépenses", "repas, loyer, pharmacie", "600 DT"], ["Pension reçue", "chaque mois", "− 850 DT"], ["Manque chaque mois", "960 + 600 − 850", "710 DT", true],
        ], "Avec 40 000 DT d'épargne : 40 000 ÷ 710, soit un peu plus de 56 mois. Moins de cinq ans."),
        colonnes("Deux heures d'aide passent ; huit heures vident l'épargne", { alt: "Manque mensuel selon le nombre d'heures d'aide par jour.", unite: "DT", dec: 0, axe: "Heures d'aide par jour", items: [2, 4, 6, 8].map((h) => ({ nom: `${h} h`, v: reste(h), c: h === 4 ? "cout" as const : "prix" as const })) }, { note: "Pension de 850 DT, dépenses de 600 DT, 8 DT de l'heure. Exemple fictif." }),
        p("Dans plusieurs pays, une assurance dépendance verse une rente quand la personne ne peut plus accomplir seule un certain nombre de gestes. Nous n'avons pas trouvé d'offre publique de ce type en Tunisie. Il reste d'autres outils :"),
        liste("une **rente viagère**, achetée au moment de la retraite ;", "une **épargne** réservée, à laquelle on ne touche pas ;", "un **logement adapté tôt** : une barre dans la douche évite parfois une chute à 20 000 DT ;", "un **partage écrit** entre frères et sœurs, avant l'urgence."),
        atelier("dependance", "Combien de temps l'épargne tiendra-t-elle ?", "Changez les heures d'aide, leur prix, la pension et l'épargne."),
        p("N'oubliez pas l'aidant. C'est souvent une fille ou une belle-fille, qui a cessé de travailler. Son revenu perdu et ses cotisations perdues font partie du coût, même si aucune facture ne le montre."),
      ),
      section("proteger", "Protéger Selim après Latifa",
        p("Un capital versé directement à Selim ne l'aiderait pas : il ne pourrait pas le gérer, et d'autres pourraient en profiter. Il faut penser à trois choses à la fois."),
        etapes("Une protection qui tient sans les parents", { etapes: [
          { t: "Le revenu", x: "Une assurance décès dont le capital devient une rente régulière. Vérifier la pension d'orphelin.", c: "prix" }, { t: "La personne", x: "Qui prendra les décisions ? Un juge peut désigner un représentant. Un notaire ou un avocat explique la démarche.", c: "cie" }, { t: "Le lieu", x: "Vivre avec un proche, dans un centre, ou seul avec une aide.", c: "cie" }, { t: "Le carnet", x: "Traitements, habitudes, peurs, plats préférés, numéros utiles. Aucun contrat ne remplace ces dix pages.", c: "cout" },
        ] }),
        calcul("Quel capital pour une rente ?", "Selim aurait besoin de 500 DT par mois en plus de ses droits. Pour simplifier, on ignore les intérêts et la hausse des prix.", [
          ["Besoin par an", "12 × 500", "6 000 DT"], ["Durée prévue", "de 25 à 65 ans", "40 ans"], ["Capital nécessaire", "6 000 × 40", "240 000 DT", true],
        ], `Avec des intérêts, le capital serait plus bas : le chapitre ${numero("vie")} montre comment calculer une rente. Avec la hausse des prix, il serait plus haut.`),
        p(`La clause bénéficiaire mérite un soin extrême. « Mes enfants, à parts égales » partage l'argent sans tenir compte des besoins. Le chapitre ${numero("etapesvie")} explique comment l'écrire et la relire.`),
      ),
      section("declarer", "S'assurer avec un handicap ou une maladie",
        p("La peur du refus pousse à cacher. C'est le pire choix. L'assureur qui découvre un mensonge prouvé peut faire annuler le contrat, et la famille perd tout au moment où elle en a besoin."),
        loi("Répondre loyalement", "Code des assurances, articles 7 et 8", "code-assurances", undefined, ["L'assuré répond avec loyauté et précision aux questions du formulaire.", "Une fausse déclaration intentionnelle rend le contrat nul. Mais c'est à l'assureur de prouver la mauvaise foi."]),
        tableau("Quatre réponses possibles de l'assureur", ["Réponse", "Ce qu'elle signifie", "Que faire"], [
          ["Accord au tarif normal", "l'état de santé ne change pas le risque", "garder une copie du questionnaire"], ["Surprime", "accord, mais plus cher", "comparer avec une autre compagnie"], ["Exclusion", "accord, sauf pour une maladie précise", "vérifier qu'elle est écrite clairement"], ["Refus", "pas de contrat", "demander la raison au médecin-conseil, essayer un contrat de groupe"],
        ], { largeurs: [24, 40, 36] }),
        h3("Les bons mots au guichet"),
        p("Parlez à la personne, pas à son accompagnateur. Proposez de l'aide, n'imposez pas. Lisez le contrat à voix haute à un client aveugle et notez-le au dossier. Un accueil correct ne coûte rien, et la famille s'en souviendra."),
      ),
    ],
    essentiel: [
      "Handicap, invalidité et dépendance répondent à trois questions différentes.",
      "La carte de handicap ouvre des droits sociaux ; elle ne lie pas l'assureur.",
      "Pension d'invalidité : 50 % du salaire de référence, plus 20 % s'il faut l'aide d'un tiers.",
      "La dépendance se calcule par mois, puis en années.",
      "Pour un enfant handicapé : un revenu, une personne, un lieu, un carnet.",
      "Déclarer sa santé : une surprime connue vaut mieux qu'un contrat annulé.",
    ],
    exercices: [
      exo("Une pension majorée", "Le salaire de référence d'une assurée est de 1 000 DT. Elle a droit à 50 % de ce salaire, puis à 20 % de majoration pour l'aide d'un tiers. Quelle est sa pension mensuelle ?", [["Pension de base", 500, "DT"], ["Pension majorée", 600, "DT"]], "Base : 1 000 × 50 % = **500 DT**.", "Majoration : 500 × 20 % = 100 DT, soit **600 DT**."),
      exo("L'aide de nuit", "Une garde de nuit coûte 45 DT, vingt nuits par mois. La pension laisse 300 DT après les autres dépenses. Quel est le manque mensuel ?", [["Manque", 600, "DT"]], "Garde : 20 × 45 = 900 DT.", "Manque : 900 − 300 = **600 DT**."),
      exo("La durée de l'épargne", "Une famille doit ajouter 800 DT par mois. Elle a 48 000 DT d'épargne, sans intérêts. Pendant combien d'années peut-elle tenir ?", [["Durée", 5, "ans"]], "48 000 ÷ 800 = 60 mois.", "60 ÷ 12 = **5 ans**."),
      exo("Les postes réservés", "Une usine compte 350 salariés. La loi réserve au moins 2 % des postes. Combien de postes cela fait-il ?", [["Postes", 7, ""]], "350 × 2 % = **7** postes."),
      exo("Le capital de l'enfant", "On veut verser 400 DT par mois pendant 30 ans, sans tenir compte des intérêts. Quel capital faut-il ?", [["Capital", 144_000, "DT"]], "Par an : 12 × 400 = 4 800 DT.", "Sur 30 ans : 4 800 × 30 = **144 000 DT**."),
    ],
    sources: [
      CODE("articles 7, 8 et 137"),
      source("Loi n° 2005-83 du 15 août 2005, modifiée par la loi n° 2016-41 du 16 mai 2016", "emploi des personnes handicapées, d'après l'agence TAP", "https://www.tap.info.tn/en/Portal-Society/16582792-public-and-private"),
      source("Décret n° 2006-1477 du 30 mai 2006", "transport des personnes handicapées, Journal officiel du 6 juin 2006", "https://inkyfada.com/wp-content/uploads/2017/12/decret20061477.pdf"),
      source("CLEISS, régime tunisien de sécurité sociale (salariés)", "fiche 2025 : invalidité, allocations et pensions d'orphelin", "https://www.cleiss.fr/docs/regimes/regime_tunisie_salaries.html"),
      source("Exemples", "familles, prix de l'heure et budgets fictifs"),
    ],
  });
}
