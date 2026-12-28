/** Chapitre sur les accidents du travail et les maladies professionnelles. Exemple fictif ; règles de la loi n° 94-28 du 21 février 1994. */
import { atelier, barres, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { tauxUtile } from "@/lib/cours/entreprise";
import { nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const L = "https://faolex.fao.org/docs/pdf/tun217569.pdf";
if (tauxUtile(100) !== 100 || tauxUtile(70) !== 55) throw new Error("article 42");
/** SMIG de 2026, régime de 48 heures : 554,736 DT pour 208 heures. */
const HEURE = 554.736 / 208, PLANCHER = HEURE * 2_400, PLAFOND = 6 * PLANCHER;

export function accidentstravail() {
  return chapitre("accidentstravail", {
    chapeau: "En Tunisie, un accident du travail n'est pas indemnisé par une compagnie d'assurance. Il l'est par la caisse. Ce chapitre explique la règle, les délais, le calcul des rentes, et la place qui reste au contrat privé.",
    objectifs: ["reconnaître un accident du travail ou de trajet ;", "déclarer dans les délais ;", "calculer l'indemnité journalière ;", "calculer un capital ou une rente ;", "expliquer ce que risque un employeur négligent ;", "situer le rôle de l'assurance privée."],
    ouverture: {
      titre: "Le lundi d'Anouar",
      blocs: [
        p("Anouar est maçon à Sousse. Un lundi, à neuf heures, une planche cède. Il tombe de trois mètres. Le chef de chantier le conduit à l'hôpital, puis rentre finir la dalle."),
        p("Le soir, l'employeur appelle son agent d'assurance. « J'ai un contrat pour le chantier, vous allez payer. » L'agent répond doucement : « Pas cela. Avez-vous fait la déclaration à la caisse ? Vous avez trois jours. »"),
        p("L'employeur découvre alors un système à part. Il a son propre payeur, ses propres délais et sa propre façon de compter."),
      ],
      note: "Personnages et montants fictifs. Les règles citées viennent de la loi n° 94-28 du 21 février 1994.",
    },
    sections: [
      section("systeme", "Un système à part",
        p("Avant 1995, des employeurs assuraient ce risque auprès de compagnies. La loi de 1994 a mis fin à ces contrats (article 103). Depuis, un organisme public gère tout. La loi parle de « Caisse Nationale ». Aujourd'hui, c'est la **CNAM**. La cotisation, elle, est encaissée par la CNSS."),
        def("accident-travail", "Accident survenu par le fait ou à l'occasion du travail, quels qu'en soient la cause et le lieu."),
        p("Lisez bien : « quelle qu'en soit la cause ». Le salarié n'a pas à prouver une faute de son patron. En échange, il ne reçoit pas une réparation complète. Il reçoit des sommes fixées par la loi. On appelle cela une réparation **forfaitaire**."),
        tableau("Trois situations, une seule caisse", ["Situation", "Exemple", "Condition"], [
          ["Accident du travail", "une chute sur le chantier", "par le fait ou à l'occasion du travail"],
          ["Accident de trajet", "une collision entre la maison et l'atelier", "trajet ni interrompu ni détourné pour un motif personnel"],
          ["Maladie professionnelle", "une surdité après des années de bruit", "maladie inscrite sur une liste officielle"],
        ], { largeurs: [27, 38, 35], note: "Loi n° 94-28, article 3. La liste est révisée au moins tous les trois ans." }),
        p("La loi protège tous les travailleurs du secteur privé, mais aussi les **stagiaires**, les **apprentis** et les élèves des écoles techniques (article 4). Un accident pendant un stage compte donc."),
        h3("Qui paie la cotisation ?"),
        p("L'employeur seul. Le taux va de 0,4 % à 4 % des salaires, selon le secteur. Il peut changer selon les efforts ou les manquements de l'entreprise en matière de sécurité. Retenir cette cotisation sur le salaire est interdit : la clause est nulle (article 91)."),
        calcul("Le même effectif, deux métiers", "Deux entreprises versent chacune 400 000 DT de salaires par an. Les taux sont choisis dans la fourchette légale.", [
          ["Bureau d'études, à 0,4 %", "400 000 × 0,4 %", "1 600 DT"], ["Chantier, à 4 %", "400 000 × 4 %", "16 000 DT", true],
        ], "Le risque du métier se lit dans la cotisation, comme il se lit dans une prime."),
      ),
      section("declarer", "Déclarer : une affaire de jours",
        p("Un bon dossier commence le jour même. Chacun a son délai."),
        etapes("De la chute à la réponse de la caisse", { etapes: [
          { t: "La victime prévient l'employeur", x: "Le jour même, ou au plus tard dans les 48 heures ouvrables, sauf force majeure (article 62).", c: "prix", quand: "48 heures" },
          { t: "L'employeur déclare", x: "À la caisse, au poste de police ou de garde nationale, et à l'inspection du travail. Même si la victime n'a pas cessé de travailler (article 63).", c: "cout", quand: "3 jours ouvrables" },
          { t: "La caisse répond", x: "Elle fait connaître sa position à la victime (article 69).", c: "cie", quand: "1 mois" },
          { t: "Un désaccord ?", x: "Le juge cantonal est compétent (article 76).", c: "taxe", quand: "en cas de refus" },
        ] }, { source: "Loi n° 94-28 du 21 février 1994." }),
        p("Avant même un accident, l'employeur a deux devoirs : s'affilier, et déclarer chaque nouvelle recrue dans les 48 heures ouvrables (article 7). Le salarié embauché « à l'essai, sans papiers » est le cas le plus dangereux pour tout le monde."),
        erreur("« Il a repris le travail, inutile de déclarer »", "Une ouvrière se coupe la main. Elle met un pansement et continue. L'employeur ne dit rien.",
          ["Il attend de voir si cela s'aggrave", "Deux mois plus tard, un tendon est touché. Il n'y a ni déclaration, ni certificat du premier jour. Le dossier part mal, et une amende est possible."],
          ["Il déclare le jour même", "La déclaration est due même sans arrêt de travail. Elle protège la salariée et l'employeur."]),
      ),
      section("arret", "Pendant l'arrêt : deux tiers du salaire",
        p("Les soins d'abord. La victime choisit librement son médecin. Les frais sont pris en charge dans la limite du tarif officiel. L'employeur avance les premiers secours (article 32)."),
        formule("Indemnité journalière", "×", "salaire journalier habituel", "2/3"),
        p("Elle est due tous les jours, y compris le vendredi, le dimanche et les jours fériés. Trois détails changent le résultat (article 35) :"),
        liste("le **jour de l'accident** est payé en entier par l'employeur ;", "les **trois jours suivants** ne sont pas payés, sauf hospitalisation ou accident dont la gravité est prouvée ;", "le salaire de base est celui du **meilleur trimestre** parmi les quatre derniers."),
        calcul("Soixante jours pour Anouar", "Il gagne 1 200 DT par mois, soit 40 DT par jour. Il a été hospitalisé : les trois jours d'attente ne s'appliquent pas.", [
          ["Indemnité par jour", "40 × 2 ÷ 3", "26,667 DT"], ["Pour 60 jours", "60 × 40 × 2 ÷ 3", "1 600 DT", true], ["Salaire perdu", "2 × 1 200", "2 400 DT"], ["Manque", "2 400 − 1 600", "800 DT"],
        ], "Ce manque est l'une des places possibles pour un contrat privé."),
      ),
      section("rente", "Quand une gêne reste pour toujours",
        p("Un jour, l'état ne change plus. C'est la consolidation. Un médecin fixe alors un taux d'incapacité permanente. La loi prévoit trois cas."),
        tableau("Ce que donne le taux", ["Taux d'incapacité", "Ce qui est versé"], [
          ["5 % ou moins", "aucune somme"], ["Plus de 5 %, moins de 15 %", "un **capital**, égal à trois années de rente"], ["15 % ou plus", "une **rente** à vie, payée chaque mois"],
        ], { largeurs: [40, 60], note: "Loi n° 94-28, article 42." }),
        p("Le calcul de la rente surprend. On ne multiplie pas le salaire par le taux. On corrige d'abord le taux : **divisé par deux** jusqu'à 50 %, **augmenté de moitié** au-delà."),
        calcul("Deux taux, deux mondes", "Salaire annuel : 14 400 DT.", [
          ["Taux de 30 %, corrigé", "30 ÷ 2", "15 %"], ["Rente annuelle", "14 400 × 15 %", "2 160 DT", true], ["Par mois", "2 160 ÷ 12", "180 DT"],
          ["Taux de 70 %, corrigé", "50 ÷ 2 + 20 × 1,5", "55 %"], ["Rente annuelle", "14 400 × 55 %", "7 920 DT", true],
        ], "Le taux a un peu plus que doublé. La rente a presque quadruplé."),
        colonnes("La loi protège surtout les blessures lourdes", { alt: "Rente annuelle selon le taux d'incapacité pour un salaire annuel de 14 400 DT.", unite: "DT", dec: 0, axe: "Taux d'incapacité permanente", items: [15, 30, 50, 70, 85, 100].map((t) => ({ nom: `${t} %`, v: 144 * tauxUtile(t), c: t > 50 ? "cout" as const : "prix" as const })) }, { note: "Salaire annuel de 14 400 DT. À 100 %, la rente égale le salaire." }),
        p("Si la victime ne peut plus s'habiller ou manger seule, la rente est augmentée d'un quart du salaire annuel (article 43)."),
        h3("Un salaire ni trop bas, ni trop haut"),
        p(`Le salaire retenu a un plancher et un plafond : une fois et six fois le SMIG horaire multiplié par 2 400 heures (article 53). Avec le SMIG de 2026, cela donne environ ${nb(Math.round(PLANCHER / 100) * 100)} DT et ${nb(Math.round(PLAFOND / 100) * 100)} DT par an. Un cadre bien payé n'est donc protégé que jusqu'au plafond.`),
        atelier("incapacite", "Calculez une rente", "Changez le salaire, la durée de l'arrêt et le taux. Passez de 14 à 15 %, puis de 50 à 60 %, et regardez ce qui change."),
      ),
      section("deces", "Quand l'accident tue",
        p("Les proches reçoivent une part du salaire annuel. La loi la fixe à l'avance."),
        tableau("La part de chacun", ["Bénéficiaire", "Part du salaire annuel"], [
          ["Conjoint, sans enfant à charge", "50 %"], ["Conjoint, avec enfants", "40 %"], ["Un orphelin", "20 %"], ["Deux orphelins", "30 %"], ["Plus de deux orphelins", "40 %"], ["Un père ou une mère, sans conjoint ni enfant", "20 % chacun, 50 % au plus"],
        ], { droite: [1], largeurs: [60, 40], note: "Loi n° 94-28, articles 49 et 51. Avec un conjoint et des enfants, le total ne dépasse pas 80 %." }),
        calcul("Une veuve et deux enfants", "Salaire annuel du défunt : 14 400 DT.", [
          ["Conjoint", "14 400 × 40 %", "5 760 DT"], ["Deux enfants", "14 400 × 30 %", "4 320 DT"], ["Total par an", "5 760 + 4 320", "10 080 DT", true],
        ], "La part des enfants baisse quand l'un d'eux atteint la limite d'âge."),
        p("Ces drames ne sont pas rares. En 2023, la CNAM a compté **26 251 accidents** et **120 morts**. Le bâtiment et les travaux publics en comptent 31 à eux seuls."),
      ),
      section("faute", "L'employeur négligent",
        p("La caisse paie. L'employeur est-il pour autant tranquille ? Non. La loi garde une menace pour les fautes sérieuses."),
        loi("Trois degrés de faute", "Loi n° 94-28, articles 5, 21, 23 et 85", L, undefined, ["**Faute ordinaire.** La caisse indemnise. La victime ne peut pas réclamer davantage à son employeur.", "**Faute grave de l'employeur.** L'indemnité est augmentée. La caisse récupère ce supplément auprès de lui.", "**Faute intentionnelle.** La victime garde le droit de demander le reste au tribunal.", "**Accident voulu par la victime.** Aucune indemnité."]),
        p("Un garde-corps absent, une machine sans protection, une alerte écrite restée sans réponse : ces détails font passer d'un degré à l'autre. La loi oblige aussi l'employeur à prévenir les risques. Un casque coûte moins cher qu'un procès."),
        h3("Où est la place de l'assurance privée ?"),
        tableau("Trois contrats qui complètent la caisse", ["Contrat", "À quoi il sert", "La question à poser"], [
          ["Individuelle accident collective", "ajoute un capital ou une indemnité au salarié", "le trajet est-il compris ?"],
          ["Responsabilité civile de l'employeur", "défend l'entreprise et peut couvrir certaines conséquences d'une faute", "la faute grave est-elle couverte, ou exclue ?"],
          ["Prévoyance collective", "maintient une partie du salaire", `voir le chapitre ${numero("prevoyance")}`],
        ], { largeurs: [31, 40, 29], note: "Usages du métier. Les garanties varient d'un contrat à l'autre : demandez une réponse écrite." }),
        p("Ne vendez jamais ces contrats comme un remplacement de la caisse. L'affiliation reste obligatoire. D'ailleurs, pour répondre à un marché public, l'entreprise doit produire les documents de la caisse (article 14)."),
      ),
      section("prevenir", "Prévenir, le seul vrai gain",
        p("Un accident coûte aussi ce que personne n'indemnise : la machine arrêtée, l'équipe choquée, le client qui attend. C'est la partie cachée."),
        barres("Ce que l'accident d'Anouar coûte à l'entreprise", { alt: "Coûts supportés par l'entreprise et non remboursés, exemple fictif.", unite: "DT", dec: 0, items: [{ nom: "Remplaçant et formation", v: 2_800, c: "cout" }, { nom: "Retard de chantier", v: 4_500, c: "cout", fort: true }, { nom: "Heures perdues par l'équipe", v: 900, c: "cout" }, { nom: "Réparation de l'échafaudage", v: 600, c: "cout" }] }, { note: "Exemple fictif : 8 800 DT, à comparer au prix d'un garde-corps." }),
        liste("**Regardez** : faites le tour du chantier chaque lundi, avant le premier geste.", "**Notez** : les presque-accidents annoncent les vrais.", "**Corrigez** : une date et un nom en face de chaque défaut.", "**Formez** : surtout la première semaine d'un nouveau."),
      ),
    ],
    essentiel: [
      "L'accident du travail relève de la caisse, pas d'une compagnie d'assurance.",
      "L'employeur déclare dans les trois jours ouvrables, même sans arrêt.",
      "Pendant l'arrêt : deux tiers du salaire habituel.",
      "À partir de 15 % d'incapacité : une rente. Entre 5 et 15 % : un capital.",
      "Le taux compte pour moitié jusqu'à 50 %, puis pour une fois et demie.",
      "Le contrat privé complète la caisse ; il ne la remplace jamais.",
    ],
    exercices: [
      exo("Une fracture au doigt", "Une couturière gagne 30 DT par jour. Elle est arrêtée 23 jours après le jour de l'accident, sans hospitalisation. Combien verse la caisse ?", [["Jours payés", 20, "jours"], ["Indemnité", 400, "DT"]], "Les trois premiers jours ne sont pas payés : 23 − 3 = **20**.", "Indemnité : 20 × 30 × 2 ÷ 3 = **400 DT**."),
      exo("Un petit taux", "Salaire annuel : 12 000 DT. Taux d'incapacité : 10 %. Quel capital est versé ?", [["Rente théorique", 600, "DT"], ["Capital", 1_800, "DT"]], "Taux corrigé : 10 ÷ 2 = 5 %. Rente : 12 000 × 5 % = **600 DT**.", "Le taux est entre 5 et 15 % : on verse trois années, soit 3 × 600 = **1 800 DT**."),
      exo("Un taux lourd", "Même salaire, taux de 80 %. Quelle est la rente annuelle ?", [["Taux corrigé", 70, "%"], ["Rente", 8_400, "DT"]], "Taux corrigé : 50 ÷ 2 + 30 × 1,5 = 25 + 45 = **70 %**.", "Rente : 12 000 × 70 % = **8 400 DT**."),
      exo("Trois enfants", "Un salarié meurt au travail. Il gagnait 15 000 DT par an. Il laisse une épouse et trois enfants. Quelle rente totale ?", [["Part du salaire", 80, "%"], ["Rente totale", 12_000, "DT"]], "Conjoint : 40 %. Plus de deux orphelins : 40 %. Total : **80 %**.", "Rente : 15 000 × 80 % = **12 000 DT** par an."),
      exo("La cotisation", "Un atelier verse 250 000 DT de salaires. Son taux est de 2 %. Combien paie-t-il par an ?", [["Cotisation", 5_000, "DT"]], "250 000 × 2 % = **5 000 DT**, entièrement à la charge de l'employeur."),
    ],
    sources: [
      source("Loi n° 94-28 du 21 février 1994", "régime de réparation des accidents du travail et des maladies professionnelles, Journal officiel n° 15 de 1994", L),
      source("CLEISS, cotisations en Tunisie", "taux de 0,4 % à 4 %, à la charge de l'employeur, fiche 2025", "https://www.cleiss.fr/docs/cotisations/tunisie.html"),
      source("Statistiques de 2023", "chiffres de la CNAM rapportés par L'Économiste maghrébin le 5 novembre 2024", "https://www.leconomistemaghrebin.com/2024/11/05/120-accidents-du-travail-mortels-en-2023-en-tunisie/"),
      source("SMIG de 2026", "554,736 DT par mois pour 48 heures, d'après Managers du 30 avril 2026 ; plancher et plafond calculés pour ce livre", "https://managers.tn/2026/04/30/voici-le-nouveau-smig-en-tunisie/"),
      source("Exemples", "personnages, salaires et coûts fictifs"),
    ],
  });
}
