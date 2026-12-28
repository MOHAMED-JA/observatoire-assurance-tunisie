/** Chapitre sur les décisions de justice. Principes affichés par Juridoc ; histoires d'illustration inventées. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { DECISIONS } from "@/lib/cours/decisions";
import { SMIG40 } from "@/lib/cours/sinistres";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

type No = keyof typeof DECISIONS;
/** Encadré d'une décision : ce que dit le principe publié. */
const arret = (no: No, titre: string, x: string) => { const d = DECISIONS[no]; return loi(titre, `Cour de cassation, n° ${d.no}, ${d.date}`, d.url, x); };
const perte = (24_000 - SMIG40) * 0.375;
if (Math.round(24_000 * 0.375) !== 9_000 || Math.round(perte * 1000) !== 6_883_875) throw new Error("jurisprudence : l'exemple ne correspond plus au texte.");

export function jurisprudence() {
  return chapitre("jurisprudence", {
    chapeau: "La loi donne la règle. Le juge montre comment elle vit. Ce chapitre raconte quinze décisions tunisiennes récentes, avec des mots de tous les jours et une leçon pour le bureau.",
    objectifs: ["dire ce que fait la Cour de cassation, et ce qu'elle ne fait pas ;", "comprendre le choix offert à une victime de la route ;", "savoir quelles preuves tiennent devant un juge ;", "tirer d'une décision une leçon pour ses contrats ;", "éviter les erreurs qui ferment la porte du tribunal ;", "rédiger une fiche d'une demi-page."],
    ouverture: {
      titre: "Le classeur rouge",
      blocs: [
        p("Hela commence au contentieux d'une compagnie. Sur son bureau, un classeur rouge : des décisions, en arabe, serrées, sans titre. « Lis-les », dit son chef, et il part en réunion."),
        p("À midi, elle a lu vingt pages et n'a rien compris. L'après-midi, elle change de méthode. Pour chaque décision, elle écrit trois lignes : **la question, la réponse, ce que je change lundi**."),
        p("Un mois plus tard, toute l'équipe photocopie ses fiches. Voici les quinze premières."),
      ],
      note: "Nous n'avons lu que le principe et la date affichés publiquement par la base Juridoc, pas le texte complet, réservé aux abonnés. Les petites histoires sont inventées. Avant d'utiliser une décision, lisez-la en entier.",
    },
    sections: [
      section("lire", "Lire une décision sans se noyer",
        def("jurisprudence", "L'ensemble des décisions des tribunaux. Elle montre comment les juges comprennent la loi. Elle guide ; elle ne remplace pas la loi."),
        p("La Cour de cassation n'est pas un troisième procès. Elle ne demande pas « qui a grillé le feu ? ». Elle demande « le juge a-t-il bien appliqué la règle, et bien expliqué sa décision ? »"),
        arret("85468", "La Cour ne refait pas l'accident", "La Cour de cassation ne contrôle pas la façon dont les juges ont apprécié la responsabilité d'un accident de la route."),
        arret("85734", "Mais elle surveille les faits déformés", "Une cour d'appel avait déformé des faits établis dans le procès-verbal de l'enquête pénale. Sa décision est annulée."),
        p("Les deux vont ensemble. Le juge est libre de **peser** les faits. Il n'est pas libre de les **changer**. Si le procès-verbal dit « feu rouge », on ne peut pas écrire « feu vert »."),
        h3("Trois mots à connaître"),
        tableau("Le petit lexique du classeur", ["Le mot", "Il veut dire"], [["Pourvoi", "la demande faite à la Cour de cassation"], ["Rejet", "la décision d'avant reste valable"], ["Cassation", "la décision d'avant est annulée ; en général, d'autres juges reprennent l'affaire"]], { largeurs: [28, 72] }),
      ),
      section("victime", "La victime, l'assureur et le tribunal",
        p("**L'histoire.** Une passagère est blessée dans un choc entre trois voitures. Le code dit qu'un seul assureur doit lui faire une offre. Elle n'en veut pas. Elle va directement au tribunal. Qui peut-elle attaquer ?"),
        arret("82226", "Elle choisit le tribunal : elle choisit aussi l'adversaire", "La victime qui va directement en justice peut attaquer n'importe lequel des assureurs. Elle n'est pas obligée d'attaquer celui qui devait faire l'offre amiable."),
        p("**Lundi au bureau.** « Ce n'est pas à nous de faire l'offre » n'est donc pas une bonne défense au tribunal. Ouvrez un dossier dès que votre assuré est impliqué."),
        p("**L'histoire.** Un conducteur est condamné au pénal pour l'accident. Au civil, son assureur recommence le débat sur la faute."),
        arret("83056", "Le jugement pénal compte au civil", "Pour la responsabilité d'un accident de la route, la décision du juge pénal s'impose devant le juge civil."),
        p("**Lundi au bureau.** Suivez le procès pénal dès le premier jour. Quand il est fini, il est souvent trop tard pour discuter la faute."),
        arret("80554", "Le juge doit creuser", "Les juges doivent examiner à fond les circonstances matérielles de l'accident, puis appliquer le cas prévu par la loi qui y correspond."),
        p("**Lundi au bureau.** Un croquis précis, les distances, les points de choc : donnez au juge de quoi creuser. Un dossier vide sera jugé à vide."),
      ),
      section("preuves", "Prouver un corps, prouver un revenu",
        p("**L'histoire.** Une compagnie conteste le taux d'incapacité. Son médecin rend un avis sur dossier. Il n'a jamais vu la victime."),
        arret("94233", "Un médecin doit voir le blessé", "L'avis médical qui ne repose pas sur un examen direct de la victime n'a pas de valeur de preuve."),
        p("**Lundi au bureau.** Un avis sur papier peut aider à réfléchir. Pour contester, il faut une vraie expertise, comme au chapitre " + numero("corporel") + "."),
        p("**L'histoire.** Un plombier dit gagner 2 000 DT par mois. Il n'a aucune déclaration."),
        arret("67798", "Pas de preuve, donc le SMIG", "Sans preuve du revenu réel déclaré, on calcule l'indemnité sur le SMIG annuel."),
        calcul("Ce que coûte une déclaration absente", "Il est arrêté six mois. La loi paie trois quarts de la perte. Six mois sont la moitié d'une année.", [
          ["Avec 24 000 DT déclarés par an", "24 000 × ½ × ¾", "9 000 DT"], ["Avec le SMIG seulement", `${nb(SMIG40)} × ½ × ¾`, dt(Math.round(SMIG40 * 0.375))], ["Ce qu'il perd", "9 000 − 2 116", dt(Math.round(perte)), true],
        ], "Et ce n'est que l'arrêt de travail. Le préjudice professionnel baisse de la même façon."),
        atelier("preuve", "Le prix d'un revenu non déclaré", "Entrez le revenu réel, la part déclarée et les mois d'arrêt."),
        p("**L'histoire.** Un livreur est blessé pendant sa tournée. L'assureur dit : « c'est aussi un accident du travail ». Le tribunal n'en parle pas dans son jugement."),
        arret("91126", "Le juge doit répondre", "Le tribunal qui ne répond pas à l'argument de l'accident du travail porte atteinte aux droits de la défense."),
        arret("81201", "On ne paie que la différence", "Un agent des forces de sécurité, blessé sur la route pendant son service, reçoit la différence, après déduction de ce que lui verse déjà la loi n° 50 de 2013."),
        p("**Lundi au bureau.** Première question à toute victime : « Étiez-vous au travail, ou sur le chemin ? » Écrivez la réponse. Écrivez aussi cet argument dans vos conclusions, clairement, sur une ligne à part."),
      ),
      section("contrat", "Le contrat lu par un juge",
        p("**L'histoire.** Un commerçant déclare un sinistre avec trois semaines de retard. La compagnie refuse de payer. Pourtant son contrat ne dit nulle part ce qui arrive en cas de retard."),
        arret("71188", "Le retard ne suffit pas", "Un simple retard dans la déclaration ne fait pas perdre la garantie, si le contrat ne prévoit pas cette sanction."),
        p("**Lundi au bureau.** Avant tout refus pour retard, cherchez la clause. Pas de clause, pas de refus. Et si la clause existe, vérifiez qu'elle est lisible et que l'assuré l'a reçue."),
        p("**L'histoire.** Un contrat couvre « les personnes transportées ». Le conducteur est blessé. Est-il une personne transportée ?"),
        arret("77870", "Les conditions particulières décident", "La garantie s'étend au conducteur quand les conditions particulières le comptent parmi les personnes transportées."),
        p("**Lundi au bureau.** Une petite ligne ajoutée par l'agent pèse plus que trente pages imprimées. Relisez vos conditions particulières comme un juge les lirait."),
        p("**L'histoire.** Une cliente laisse sa voiture au garage. Le mécanicien l'essaie et renverse un cycliste."),
        arret("82023", "Au garage, c'est l'assureur du garage", "Quand la voiture est remise à un réparateur pour son travail, la garantie de responsabilité passe à l'assureur du professionnel."),
        p("**Lundi au bureau.** Demandez toujours où était la voiture, et entre les mains de qui. Et si vous assurez un garage, vérifiez qu'il a bien cette garantie."),
        erreur("La clause devinée", "Un gestionnaire refuse un dossier. « Tout le monde sait qu'il faut déclarer dans les cinq jours. »",
          ["Il cite l'habitude", "Le juge demande la clause. Il n'y en a pas. La compagnie paie, avec des frais."],
          ["Il cite une page et une ligne", "Le délai légal existe (article 7). Mais la sanction, elle, se lit dans le contrat."]),
      ),
      section("portes", "Les portes que l'on ferme soi-même",
        p("Beaucoup de recours échouent avant même la vraie question. Ces quatre décisions disent la même chose : **parlez tôt, et montrez tout**."),
        arret("93809", "Pas de nouvelle pièce en cassation", "On ne peut pas présenter de nouvelles preuves pour la première fois devant la Cour de cassation."),
        arret("80238", "Pas de nouvel argument non plus", "Un argument soulevé pour la première fois en cassation est refusé, s'il ne touche pas à l'ordre public."),
        arret("81330", "Le bon tribunal se choisit sur la somme demandée", "Après un paiement partiel, on regarde le montant **réclamé**, pas celui de la dette d'origine."),
        calcul("Quel juge pour le reste ?", "Une prime de 11 000 DT était due. Le client a payé 5 000 DT. La compagnie réclame le reste.", [["Montant réclamé", "11 000 − 5 000", "6 000 DT", true], ["Seuil du juge cantonal", "code de procédure", "7 000 DT"]], `6 000 est sous le seuil : c'est le juge cantonal. Le chapitre ${numero("proces")} explique ce choix, et invite à vérifier le seuil en vigueur.`),
        etapes("La règle de l'entonnoir", { etapes: [
          { t: "Première instance", x: "Tout est ouvert : faits, preuves, arguments. C'est ici que l'on gagne.", c: "prix" },
          { t: "Appel", x: "On rejuge, mais sur ce que l'on conteste.", c: "cie" },
          { t: "Cassation", x: "Plus de faits nouveaux, plus de pièces nouvelles. Seulement le droit.", c: "cout" },
        ] }),
      ),
      section("fiche", "Faire sa propre fiche",
        p("Voici le modèle de Hela. Il tient sur une demi-page. S'il déborde, c'est que l'on n'a pas encore compris."),
        etapes("Les cinq lignes d'une fiche", { etapes: [
          { t: "L'adresse", x: "Quelle cour, quel numéro, quelle date.", c: "cie" }, { t: "L'histoire", x: "Trois phrases, sans nom de personne.", c: "prix" }, { t: "La question", x: "Une seule phrase, avec un point d'interrogation.", c: "prix" },
          { t: "La réponse", x: "Avec l'article sur lequel elle repose.", c: "cout" }, { t: "Lundi", x: "Ce que l'on change : une lettre, une clause, une habitude.", c: "cie" },
        ] }),
        barres("De quoi parlent ces décisions ?", { alt: "Les quinze décisions du chapitre, classées par thème.", unite: "", dec: 0, items: [{ nom: "La procédure", v: 5, c: "cie" }, { nom: "Les preuves et le calcul", v: 4, c: "prix" }, { nom: "La victime et la faute", v: 3, c: "cout" }, { nom: "Le contrat", v: 3, c: "taxe" }] }, { note: "Classement de ce livre. Ces décisions ne sont pas un échantillon statistique." }),
        h3("Trois prudences"),
        liste("**Une décision n'est pas une loi.** Une autre affaire, d'autres faits, une autre réponse.", "**Les tribunaux changent d'avis.** Cherchez toujours la plus récente.", "**Un titre n'est pas un texte.** Notre source ne montre ici que le principe. Un avocat, lui, lit tout."),
      ),
    ],
    essentiel: [
      "La Cour de cassation juge l'application du droit, pas l'accident.",
      "La victime qui va au tribunal choisit l'assureur qu'elle attaque.",
      "Un avis médical sans examen ne prouve rien.",
      "Sans revenu déclaré, l'indemnité part du SMIG.",
      "Pas de sanction écrite au contrat, pas de refus pour simple retard.",
      "Toutes les preuves et tous les arguments se donnent dès le premier procès.",
    ],
    exercices: [
      exo("Le bon juge", "Une facture de 15 000 DT a été payée à hauteur de 9 000 DT. Quel montant sert à choisir le tribunal ?", [["Montant réclamé", 6_000, "DT"]], "15 000 − 9 000 = **6 000 DT**. C'est la somme demandée qui compte."),
      exo("Le revenu prouvé", "Une victime déclare 12 000 DT par an. Elle s'arrête trois mois, soit un quart d'année. La loi paie trois quarts de la perte. Combien reçoit-elle ?", [["Indemnité", 2_250, "DT"]], "12 000 × ¼ × ¾ = **2 250 DT**."),
      exo("Le revenu non prouvé", "Même victime, sans déclaration. Prenez un SMIG annuel de 6 000 DT. Combien reçoit-elle ? Combien a-t-elle perdu ?", [["Indemnité", 1_125, "DT"], ["Perte", 1_125, "DT"]], "6 000 × ¼ × ¾ = **1 125 DT**.", "2 250 − 1 125 = **1 125 DT**."),
      exo("La différence", "Le code des assurances donne 50 000 DT. L'indemnisation de l'accident du travail représente 35 000 DT. Que verse l'assureur de la voiture ?", [["Versé", 15_000, "DT"]], "50 000 − 35 000 = **15 000 DT**."),
    ],
    sources: [
      source("Quinze décisions de la Cour de cassation tunisienne", "principes, numéros et dates affichés par la base Juridoc, consultée en décembre 2026 ; textes complets non lus", "https://juridoc.tn/ar/category/599"),
      CODE("articles 7, 119, 121, 127, 130, 149 et 151"),
      source("SMIG de 2026, régime de 40 heures", "470,251 DT par mois, d'après Managers du 30 avril 2026", "https://managers.tn/2026/04/30/voici-le-nouveau-smig-en-tunisie/"),
      source("Histoires, Hela et son classeur", "inventés pour ce livre"),
    ],
  });
}
