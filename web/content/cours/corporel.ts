/** Chapitre sur le dommage corporel. Personnages fictifs ; barèmes du code des assurances, articles 126 à 142, 161 à 165. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { AGES_METIER, AGES_POINT, corporelIpp, DEGRES, METIER, partMetier, POINT, SMIG40, valeurPoint } from "@/lib/cours/sinistres";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const AGE = 34, TAUX = 18, REVENU = 14_400;
const ipp = corporelIpp(AGE, TAUX), metier = (REVENU * partMetier(AGE, 2)) / 100, moral = SMIG40 * 0.25;
const TOTAL = 3_200 + 4_500 + ipp + metier + moral;
if (valeurPoint(AGE, TAUX) !== 12 || metier !== 2_880 || Math.round(TOTAL) !== 24_180) throw new Error("corporel : l'exemple ne correspond plus au texte.");
const tranche = (i: number) => `${i ? POINT[i - 1]![0] + 1 : 1} à ${POINT[i]![0]} %`;

export function corporel() {
  return chapitre("corporel", {
    chapeau: "Une voiture se remplace. Une jambe, non. Pourtant, il faut bien écrire un montant au bas d'une page. Ce chapitre explique comment la médecine devient un taux, puis comment le taux devient une somme.",
    objectifs: ["employer les mots justes : consolidation, incapacité, point ;", "suivre une victime de l'hôpital à la signature ;", "préparer une expertise médicale ;", "lire les deux barèmes officiels du code ;", "chiffrer un dossier complet ;", "savoir quand demander une avance ou rouvrir un dossier."],
    ouverture: {
      titre: "La jambe de Tarek",
      blocs: [
        p("Tarek est menuisier à Moknine. Il a 34 ans. Un soir, il rentre dans la voiture d'un ami. Un camion grille un feu. Fracture du tibia, opération, cinq mois sans travailler."),
        p("Un an après, il marche. Mais il ne s'agenouille plus. Or un menuisier passe sa vie à genoux. Une lettre arrive : « Vous êtes convoqué à une expertise médicale. »"),
        p("« Ils vont me donner une note ? » demande-t-il à Emna, qui gère son dossier. « Non, dit-elle. Ils vont écrire ce que l'accident vous a pris. À vous de ne rien oublier. »"),
      ],
      note: `Personnages fictifs. Les règles générales, le décès, les délais de l'offre et le fonds de garantie sont au chapitre ${numero("auto")}. Ici, on ouvre le dossier d'un blessé.`,
    },
    sections: [
      section("mots", "Quatre mots qui décident de tout",
        def("itt", "Période pendant laquelle le blessé ne peut pas travailler du tout. Elle est écrite sur le certificat médical."),
        def("consolidation", "Jour où l'état du blessé ne change plus, ni en mieux ni en pire. Il n'est pas forcément guéri. On peut enfin mesurer ce qui reste."),
        p("[[ipp|L'incapacité permanente]] est ce qui reste après ce jour-là. On l'exprime de 1 à 100. Le médecin s'appuie sur un barème officiel. Il compare le corps d'aujourd'hui avec le corps **juste avant** l'accident."),
        tableau("Le même genou, trois métiers", ["La personne", "Incapacité du corps", "Effet sur le métier"], [
          ["Un comptable, assis", "18 %", "faible"], ["Un menuisier, souvent à genoux", "18 %", "moyen à important"], ["Un carreleur, toujours à genoux", "18 %", "grave"],
        ], { largeurs: [42, 28, 30], note: "Exemple composé pour ce livre. Le médecin décide, au cas par cas." }),
        p("Voilà pourquoi la loi sépare deux préjudices. Le corps d'un côté. Le métier de l'autre. Un dossier qui oublie le second oublie parfois l'essentiel."),
      ),
      section("parcours", "De l'ambulance à la signature",
        etapes("Le chemin de Tarek", { etapes: [
          { t: "Les soins", x: "Il garde chaque ordonnance, chaque reçu, chaque radio.", c: "prix", quand: "jour 1" },
          { t: "Le certificat médical initial", x: "Il décrit les blessures et fixe le premier arrêt. Une blessure oubliée ici sera difficile à prouver plus tard.", c: "cout", quand: "jour 2" },
          { t: "La réclamation", x: "Il écrit à l'assureur et joint ses pièces.", c: "prix", quand: "après le procès-verbal" },
          { t: "L'avance", x: "Quatre mois après sa lettre, son état n'est pas encore stable. L'assureur propose une avance.", c: "cie", quand: "6 mois" },
          { t: "La consolidation", x: "Le chirurgien écrit que l'état est stable.", c: "cout", quand: "10 mois" },
          { t: "L'expertise médicale", x: "Un médecin inscrit sur la liste officielle fixe les taux.", c: "cout", quand: "12 mois" },
          { t: "L'offre, puis la signature", x: "Chaque préjudice a sa ligne. Tarek peut demander une explication pour chacune.", c: "cie", quand: "14 mois" },
        ] }, { note: "Durées de l'exemple." }),
        loi("Ne pas attendre sans rien", "Code des assurances, articles 164 et 165", "code-assurances", undefined, ["Si l'assureur n'a pas appris la consolidation dans les **quatre mois** après la réclamation, il propose une avance.", "Elle couvre au moins les soins et l'arrêt de travail.", "Elle est payée dans les **quinze jours** après le rapport du médecin.", "L'offre définitive suit dans les **deux mois** après la consolidation.", "Si l'avance est refusée, le juge des urgences peut l'ordonner."]),
        p(`Cette avance change tout. Un blessé sans argent signe n'importe quoi. Un gestionnaire qui la propose vite évite aussi un procès. Les autres délais sont au chapitre ${numero("auto")}.`),
      ),
      section("medecin", "Le jour de l'expertise médicale",
        p("L'examen dure trente à quarante minutes. Il pèse sur vingt ans de vie. Il se prépare donc."),
        loi("Les règles de l'examen", "Code des assurances, articles 138 à 142", "code-assurances", undefined, ["Le médecin figure sur une **liste officielle**. L'assureur le paie.", "La victime est prévenue au moins **quinze jours** avant.", "Elle peut venir avec **son propre médecin**, à ses frais.", "Le rapport arrive dans les quinze jours ; ce délai se prolonge une seule fois.", "En cas de désaccord, on peut demander en justice l'avis de **trois médecins**. Celui qui conteste paie les frais."]),
        h3("Ce que Tarek apporte"),
        liste("Les radios, dans l'ordre des dates.", "Les ordonnances et les comptes rendus d'opération.", "La preuve de ses revenus : déclaration fiscale ou de la caisse.", "Une page écrite à la main : « ce que je ne fais plus ».", "Une description de son métier : gestes, charges, positions."),
        p("La page écrite à la main est la plus utile. Le jour venu, on est intimidé et l'on répond « ça va ». Le papier, lui, n'est pas intimidé."),
        tableau("Dire vrai, dire précis", ["Trop vague", "Utile au médecin"], [
          ["« J'ai mal. »", "« J'ai mal après vingt minutes debout. »"], ["« Je ne peux plus travailler. »", "« Je ne m'agenouille plus. Je refuse les parquets. »"], ["« Je dors mal. »", "« Je me réveille trois fois par nuit depuis mars. »"],
        ], { largeurs: [40, 60] }),
        p("Il ne faut ni exagérer, ni se taire. Un mensonge découvert abîme tout le dossier. Un silence coûte aussi cher."),
        p("À la fin, le médecin fixe six choses : l'arrêt de travail, la date de consolidation, le taux d'incapacité, l'effet sur le métier, le préjudice moral et esthétique, et le besoin d'une aide humaine."),
      ),
      section("point", "Du taux à la somme : le barème du corps",
        p("Le code donne un prix au point d'incapacité. Ce prix dépend de deux choses : l'âge et le taux. Il s'exprime en part du SMIG d'une année, au régime de 40 heures."),
        formule("Préjudice corporel", "×", "nombre de points", "part du tableau", "SMIG annuel"),
        tableau("Valeur d'un point, en % du SMIG annuel", ["Incapacité", ...AGES_POINT], POINT.map((l, i) => [tranche(i), ...l.slice(1).map((v) => `${v}`)]), { droite: [1, 2, 3, 4, 5, 6], largeurs: [22, 15, 12, 12, 13, 13, 13], note: "Code des assurances, article 133. Tableau recopié à la main depuis la version arabe publiée par le CGA, où il est une image." }),
        calcul("Le corps de Tarek", `Il a ${AGE} ans et ${TAUX} % d'incapacité. Le SMIG de 40 heures vaut 470,251 DT par mois en 2026, soit ${dt(SMIG40)} par an.`, [
          ["Case du tableau", "30 à 39 ans, 16 à 20 %", "12 %"], ["Un point", `${nb(SMIG40)} × 12 %`, dt(SMIG40 * 0.12, 2)], ["Préjudice corporel", "18 × 677,16", dt(ipp, 2), true],
        ], "Le salaire de Tarek n'entre pas ici. Un genou a le même prix pour un ministre et pour un maçon."),
        h3("Les marches de l'escalier"),
        p("Le prix du point monte par tranches. Passer de 20 à 21 % ne change presque rien au corps. Sur le papier, tous les points changent de prix d'un coup."),
        barres("Un seul point d'écart, une grande marche", { alt: "Préjudice corporel à 34 ans selon le taux d'incapacité.", unite: "DT", dec: 0, items: [10, 15, 20, 21, 30, 40, 50].map((x) => ({ nom: `${x} %`, v: Math.round(corporelIpp(AGE, x)), c: x === 21 ? "cout" as const : "prix" as const, ...(x === 21 && { fort: true }) })) }, { note: "Victime de 34 ans, SMIG de 2026." }),
        p(`Entre 20 et 21 %, la somme passe de ${dt(Math.round(corporelIpp(AGE, 20)))} à ${dt(Math.round(corporelIpp(AGE, 21)))}. C'est pourquoi les médecins discutent longtemps d'un point quand on approche d'une marche.`),
        atelier("corporel", "Chiffrer un blessé", "Changez l'âge, le taux, le revenu et l'effet sur le métier. Cherchez les marches : 5, 10, 15, 20, 30…"),
      ),
      section("metier", "Le métier, l'image et le reste",
        p("Le deuxième tableau parle du travail. Le médecin choisit un degré, de un à six. Le tableau donne une part du revenu d'une année."),
        tableau("Préjudice professionnel, en % du revenu annuel", ["Effet sur le métier", ...AGES_METIER], METIER.map((l, i) => [`${i + 1}. ${DEGRES[i]!}`, ...l.map((v) => `${v}`)]), { droite: [1, 2, 3, 4, 5, 6, 7], largeurs: [23, 11, 11, 11, 11, 11, 11, 11], note: "Code des assurances, article 134. Même source, recopiée à la main. Le tableau commence à 18 ans." }),
        calcul("Le dossier complet de Tarek", `Il gagne 1 200 DT par mois, déclarés. Il ne reçoit rien d'une caisse. Le médecin retient : cinq mois d'arrêt, ${TAUX} %, effet moyen sur le métier, préjudice esthétique modéré.`, [
          ["Soins remboursés", "factures", "3 200 DT"], ["Arrêt de travail", "5 × 1 200 × ¾", "4 500 DT"], ["Préjudice corporel", "18 × 677,16", dt(ipp, 2)], ["Préjudice professionnel", "14 400 × 20 %", "2 880 DT"], ["Moral et esthétique", `${nb(SMIG40)} × 25 %`, dt(moral, 2)], ["Total", "somme des cinq lignes", dt(TOTAL, 2), true],
        ], "Tarek était passager : sa part n'est réduite d'aucune responsabilité."),
        loi("Le barème moral et esthétique", "Code des assurances, article 136", "code-assurances", "En part du SMIG annuel : très léger 10 %, léger 15 %, modéré 25 %, moyen 40 %, assez important 80 %, important 150 %, très important 300 %."),
        p(`Devant un juge, chaque ligne peut bouger de 15 % en plus ou en moins. Pour ce dossier, l'indemnité ira donc de ${dt(Math.round(TOTAL * 0.85))} à ${dt(Math.round(TOTAL * 1.15))}. Un bon gestionnaire donne cette fourchette à la victime, avec les délais d'un procès.`),
        erreur("Le revenu que personne n'a déclaré", "Un maçon gagne 1 800 DT par mois, payés en espèces. Il ne déclare rien.",
          ["« Tout le monde sait ce que je gagne »", `Sans déclaration, la loi retient le SMIG : ${dt(SMIG40)} par an, au lieu de 21 600 DT.`],
          ["Déclarer, même un peu tard", "La déclaration fiscale ou celle de la caisse protège le travailleur le jour où il ne peut plus travailler."]),
      ),
      section("suite", "Après la signature, la vie continue",
        tableau("Quatre situations particulières", ["La situation", "Ce que dit le code", "Article"], [
          ["L'état s'aggrave", "on peut demander un complément dans les **cinq ans** après la fixation du taux", "132"],
          ["Le blessé a besoin d'aide chaque jour", "à partir de 80 % d'incapacité : 20 % du préjudice corporel en plus", "137"],
          ["Le blessé est un enfant", "le juge des tutelles contrôle l'accord et la forme du paiement", "135, 161"],
          ["C'était aussi un accident du travail", "la victime reçoit seulement la différence entre les deux indemnités", "121"],
        ], { largeurs: [30, 55, 15] }),
        calcul("L'accident sur le chemin du travail", "Le code des assurances donne 40 000 DT. L'indemnisation de l'accident du travail représente 26 000 DT.", [["Versé par l'assureur de la voiture", "40 000 − 26 000", "14 000 DT", true]], `La loi évite de payer deux fois. Le chapitre ${numero("accidentstravail")} explique l'autre calcul.`),
        h3("Capital ou versements réguliers ?"),
        p("L'indemnité du corps et du métier peut être payée en une fois, ou petit à petit. La victime choisit. Un capital permet d'acheter un logement adapté ou un outil. Des versements réguliers protègent celui qui craint de tout dépenser."),
        h3("Parler à une victime"),
        liste("Dites « votre blessure », jamais « votre sinistre ».", "Dites « le barème donne », jamais « vous valez ».", "Appelez avant d'écrire, surtout pour une mauvaise nouvelle.", "Expliquez chaque ligne. Une somme sans explication ressemble à une insulte."),
      ),
    ],
    essentiel: [
      "La consolidation est le jour où l'état ne change plus.",
      "Le corps et le métier sont deux préjudices différents.",
      "Le point dépend de l'âge et du taux, jamais du salaire.",
      "Aux marches du barème, un seul point déplace beaucoup d'argent.",
      "Quatre mois après la réclamation, sans consolidation : l'assureur propose une avance.",
      "Un revenu non déclaré est compté comme un SMIG.",
    ],
    exercices: [
      exo("La retraitée", "Une passagère de 63 ans garde 10 % d'incapacité. Prenez un SMIG annuel de 6 000 DT. Quelle est la valeur d'un point ? Quel est le préjudice corporel ?", [["Un point", 540, "DT"], ["Préjudice corporel", 5_400, "DT"]], "60 ans et plus, 6 à 10 % : 9 %. Un point : 6 000 × 9 % = **540 DT**.", "10 × 540 = **5 400 DT**."),
      exo("La marche", "Un homme de 27 ans, même SMIG de 6 000 DT. Comparez 30 % et 31 % d'incapacité.", [["À 30 %", 25_200, "DT"], ["À 31 %", 27_900, "DT"]], "À 30 % : 30 × 14 % × 6 000 = **25 200 DT**.", "À 31 % : 31 × 15 % × 6 000 = **27 900 DT**."),
      exo("La couturière", "Elle a 42 ans et gagne 9 600 DT par an. L'effet sur son métier est important (degré 4). Quel préjudice professionnel ?", [["Préjudice professionnel", 2_880, "DT"]], "Colonne 40 à 44 ans, degré 4 : 30 %. 9 600 × 30 % = **2 880 DT**."),
      exo("La fourchette du juge", "Le barème donne 20 000 DT pour un préjudice. Quel est le montant le plus bas que le juge peut fixer ? Et le plus haut ?", [["Minimum", 17_000, "DT"], ["Maximum", 23_000, "DT"]], "20 000 × 85 % = **17 000 DT**.", "20 000 × 115 % = **23 000 DT**."),
    ],
    sources: [
      CODE("articles 121 à 142, 161, 164 et 165"),
      source("Tableaux des articles 133 et 134", "version arabe du code publiée par le CGA, pages 56 et 58 ; lus à l'écran et recopiés, car ils y sont des images", "https://www.cga.gov.tn/fileadmin/contenus/pdf/Code_Assurance_Version_Arabe.pdf"),
      source("SMIG de 2026, régime de 40 heures", "470,251 DT par mois, d'après Managers du 30 avril 2026 ; année calculée sur douze mois pour ce livre", "https://managers.tn/2026/04/30/voici-le-nouveau-smig-en-tunisie/"),
      source("Lecture du tableau de l'article 134", "nous appliquons le taux une seule fois au revenu d'une année ; à faire confirmer par un spécialiste avant tout dossier réel"),
      source("Tarek, Emna et leurs montants", "exemples fictifs"),
    ],
  });
}
