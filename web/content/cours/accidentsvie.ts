/** Chapitre sur les accidents de la vie privée. Exemple fictif ; prestations de la CNSS et de la CNAM d'après la fiche du CLEISS (2025). */
import { atelier, barres, calcul, chapitre, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { numero } from "./plan";

export function accidentsvie() {
  return chapitre("accidentsvie", {
    chapeau: "On assure sa voiture parce que la loi l'exige. On oublie d'assurer ses mains, qui paient la voiture. Ce chapitre parle des accidents sans responsable, sans procès et souvent sans indemnité.",
    objectifs: ["repérer les accidents que personne n'indemnise ;", "lire un contrat individuel accident ;", "calculer un capital d'invalidité et une indemnité journalière ;", "comprendre ce que verse la sécurité sociale ;", "expliquer pourquoi ces sommes s'ajoutent aux autres ;", "choisir un montant à assurer."],
    ouverture: {
      titre: "L'échelle de Mourad",
      blocs: [
        p("Mourad est plombier à Bizerte. Un dimanche, il cueille des oranges dans le jardin de sa mère. L'échelle glisse. Son poignet droit se brise en trois endroits."),
        p("À qui demander réparation ? L'échelle était à lui. Personne ne l'a poussé. Ce n'était pas une heure de travail. Ce n'était pas une voiture. Aucun responsable, donc aucune indemnité de responsabilité."),
        p("Trois mois plus tard, le plâtre est parti, mais le poignet ne tourne plus comme avant. Mourad ouvre alors une enveloppe oubliée : un contrat individuel accident, signé pour ses sorties de pêche."),
      ],
      note: "Personnages et montants fictifs. Les règles de la sécurité sociale sont réelles.",
    },
    sections: [
      section("trou", "Le trou entre les filets",
        p("Beaucoup d'accidents trouvent un payeur. D'autres passent à travers. Pour s'y retrouver, posez toujours la même question : **y a-t-il quelqu'un d'autre pour payer ?**"),
        tableau("Quatre chutes, quatre réponses", ["L'accident", "Qui paie ?", "Où le lire dans ce livre"], [
          ["Une voiture renverse un piéton", "l'assureur de la voiture", `chapitre ${numero("auto")}`],
          ["Un salarié tombe sur son lieu de travail", "le régime des accidents du travail", "la CNAM"],
          ["Un client glisse dans un magasin mal entretenu", "l'assureur du magasin", `chapitre ${numero("responsabilites")}`],
          ["Un père tombe de sa propre échelle", "**personne**, sauf contrat personnel", "ce chapitre"],
        ], { largeurs: [42, 33, 25] }),
        p("La dernière ligne regroupe une bonne partie de la vie : la cuisine, le sport, le jardin, l'escalier, la plage. On y est presque toujours seul face à la facture."),
        def("individuelle-accident", "Contrat qui verse une somme prévue à l'avance quand l'assuré est blessé ou tué par un accident, même s'il est seul en cause."),
        p("Le mot important est **accident**. En général, le contrat exige un événement soudain, extérieur et involontaire. Une chute en est un. Un infarctus ou une hernie, le plus souvent, non : ce sont des maladies. Beaucoup de déceptions viennent de là."),
      ),
      section("forfait", "Des sommes fixées d'avance",
        p("Ici, on ne rembourse pas une perte. On verse le montant écrit au contrat. On parle de prestation forfaitaire."),
        tableau("Les quatre garanties habituelles", ["Garantie", "Quand elle joue", "Ce que Mourad a choisi"], [
          ["Décès", "l'accident est mortel", "40 000 DT"], ["Invalidité permanente", "une gêne reste pour toujours", "60 000 DT, réduits selon le taux"], ["Indemnité journalière", "l'assuré ne peut pas travailler", "25 DT par jour, après 7 jours"], ["Frais de soins", "médecin, chirurgie, rééducation", "2 000 DT au maximum"],
        ], { largeurs: [26, 38, 36], note: "Contrat fictif." }),
        formule("Capital versé", "×", "capital assuré", "taux d'invalidité"),
        calcul("Le contrat de Mourad", "Arrêt de travail : 90 jours. Le médecin fixe l'invalidité à 15 %. Frais de soins restants : 1 300 DT.", [
          ["Invalidité permanente", "60 000 × 15 %", "9 000 DT"], ["Indemnité journalière", "(90 − 7) × 25", "2 075 DT"], ["Frais de soins", "sous le plafond de 2 000", "1 300 DT"], ["Total versé", "9 000 + 2 075 + 1 300", "12 375 DT", true],
        ]),
        h3("Le taux ne dit pas tout"),
        p("Un taux de 15 % pour un poignet raide gêne un comptable. Il peut arrêter un plombier. Le contrat applique souvent un barème unique : un tableau qui donne un taux pour chaque blessure. Demandez à le voir **avant** de signer."),
        barres("Le même contrat verse très peu pour les petits taux", { alt: "Capital versé selon le taux d'invalidité, pour 60 000 DT assurés.", unite: "DT", dec: 0, items: [5, 15, 30, 50, 100].map((x) => ({ nom: `${x} %`, v: 600 * x, c: x === 15 ? "cout" as const : "prix" as const, fort: x === 15 })) }, { note: "60 000 DT assurés. Certains contrats ne paient rien sous un seuil, par exemple 10 %." }),
      ),
      section("cumul", "Pourquoi l'argent s'ajoute au lieu de se remplacer",
        loi("Deux articles qui changent tout", "Code des assurances, articles 34 et 35", "code-assurances", undefined, ["**Article 34.** L'assurance contre les accidents qui touchent les personnes est une assurance de personnes. Les parties fixent elles-mêmes les sommes.", "**Article 35.** Après avoir payé, l'assureur ne peut pas se retourner contre le responsable."]),
        p("Pour une maison, l'assurance ne paie jamais plus que la perte. Pour une personne, il n'y a pas de prix à ne pas dépasser. Deux contrats peuvent donc payer tous les deux. Et si un chauffard est en cause, la victime garde son contrat **et** son indemnité."),
        erreur("« J'ai déjà été payé, je n'ose pas déclarer »", "Une cycliste est renversée. L'assureur de la voiture lui verse 11 000 DT. Elle a aussi un contrat individuel accident.",
          ["Elle croit devoir choisir entre les deux", "Elle abandonne un capital pour lequel elle a payé des primes."],
          ["Elle déclare aux deux assureurs", "Les sommes fixées au contrat s'ajoutent à l'indemnité du responsable."]),
        p("Une exception : les frais de soins. Beaucoup de contrats les remboursent « en complément », sur factures et après la CNAM. Là, on ne peut pas être payé deux fois."),
        p("À l'étranger, certains contrats dits « accidents de la vie » suivent une autre logique : ils évaluent la perte réelle, comme un tribunal. Avant de comparer, demandez donc : somme fixe, ou perte calculée ?"),
      ),
      section("social", "Ce que verse déjà la sécurité sociale",
        p("Un salarié déclaré n'est pas sans rien. Mais il faut connaître les délais et les plafonds."),
        tableau("La protection d'un salarié du secteur privé", ["Situation", "Ce qui est versé", "Conditions principales"], [
          ["Arrêt de travail", "deux tiers du salaire journalier moyen, dans la limite de deux fois le SMIG", "à partir du 6e jour, jusqu'à 180 jours ; 50 jours de travail sur deux trimestres"],
          ["Invalidité lourde", "pension de 50 % du salaire de référence", "perte des deux tiers de la capacité ; 60 mois de cotisation, sauf accident"],
          ["Décès", "un capital, puis une pension aux proches", `voir le chapitre ${numero("etapesvie")}`],
        ], { largeurs: [18, 42, 40], note: "Source : CLEISS, régime tunisien des salariés, fiche 2025. À vérifier auprès de la CNAM et de la CNSS avant toute démarche." }),
        calcul("Trois mois d'arrêt pour un salarié", "Un ouvrier déclaré gagne 900 DT par mois, soit 30 DT par jour. Il s'arrête 90 jours.", [
          ["Salaire perdu", "3 × 900", "2 700 DT"], ["Indemnité par jour", "30 × 2 ÷ 3", "20 DT"], ["Jours indemnisés", "90 − 5", "85 jours"], ["Reçu de la caisse", "85 × 20", "1 700 DT"], ["Reste à sa charge", "2 700 − 1 700", "1 000 DT", true],
        ], "En cas d'hospitalisation ou de longue maladie, les cinq jours d'attente sont supprimés."),
        p("Remarquez le seuil de la pension : les **deux tiers** de la capacité de travail. Mourad, avec 15 %, en est très loin. C'est dans cet espace, entre la petite gêne et l'invalidité lourde, que le contrat personnel est le plus utile."),
        p("Un indépendant, un commerçant ou une mère au foyer n'a pas forcément la même protection. Son premier travail est donc de vérifier ce qu'il a déjà."),
      ),
      section("combien", "Quel montant choisir ?",
        p("On choisit souvent un chiffre rond, au hasard. Partez plutôt de votre vie."),
        etapes("Trois questions, trois montants", { etapes: [
          { t: "Combien de jours puis-je tenir sans revenu ?", x: "Ce chiffre donne le délai d'attente. Celui qui a trois mois d'épargne peut accepter trente jours et payer moins cher.", c: "prix" },
          { t: "Combien me manque-t-il par jour ?", x: "Dépenses de la famille, moins ce que verse la caisse. C'est l'indemnité journalière à choisir.", c: "cie" },
          { t: "Que coûterait un changement de métier ?", x: "Une à trois années de revenu : un ordre de grandeur pour le capital d'invalidité.", c: "cout" },
        ] }),
        calcul("Une décoratrice indépendante", "Ses dépenses fixes sont de 1 500 DT par mois. Elle n'a aucune indemnité et 3 000 DT d'épargne.", [
          ["Durée tenable", "3 000 ÷ 1 500", "2 mois"], ["Besoin par jour", "1 500 ÷ 30", "50 DT"], ["Capital d'invalidité", "2 années de dépenses : 24 × 1 500", "36 000 DT", true],
        ], "Elle peut accepter un délai d'attente d'un mois : son épargne le couvre deux fois."),
        atelier("accident", "Que se passe-t-il si je tombe ?", "Changez le revenu, la durée d'arrêt, le taux d'invalidité et le capital. Comparez la perte et ce que verse le contrat."),
      ),
      section("lire", "Lire le contrat du bon côté",
        p("Commencez par la fin : la page des exclusions. Elle dit pour qui le contrat n'est pas fait."),
        liste("**Les sports.** Plongée, moto, chasse, arts martiaux : souvent exclus, parfois rachetables.", "**L'âge.** Beaucoup de garanties s'arrêtent vers 65 ou 70 ans, quand les chutes deviennent fréquentes.", "**Le métier.** Un couvreur et un bibliothécaire ne paient pas le même prix. Un changement de métier se déclare.", "**L'alcool, la bagarre, l'accident volontaire.** Presque toujours exclus.", "**Les maladies.** Le dos bloqué au réveil n'est pas un accident."),
        loi("Une exclusion doit se voir", "Code des assurances, article 12", "code-assurances", "Une clause qui prévoit une nullité, une déchéance ou une exclusion est nulle si elle n'est pas écrite en caractères très apparents."),
        h3("Après l'accident"),
        p("Voyez un médecin le jour même et demandez un certificat qui **décrit** la blessure. Notez le lieu et les témoins. Déclarez dans le délai du contrat. Puis attendez la consolidation : c'est le moment où l'état ne change plus. Le médecin fixe alors le taux."),
        p(`Le taux vous semble faux ? Demandez l'avis d'un autre médecin. Le chapitre ${numero("sinistre")} décrit la suite d'un désaccord. Attention au temps : l'action s'éteint en principe après deux ans (article 14).`),
      ),
    ],
    essentiel: [
      "Un accident sans responsable n'est indemnisé que par un contrat personnel.",
      "Le contrat exige un accident : événement soudain, extérieur, involontaire.",
      "Capital versé = capital assuré × taux d'invalidité.",
      "En assurance de personnes, les sommes fixées s'ajoutent aux autres indemnités.",
      "La caisse verse les deux tiers du salaire, après cinq jours et dans une limite.",
      "Délai d'attente long si l'on a de l'épargne, court si l'on n'en a pas.",
    ],
    exercices: [
      exo("Un genou abîmé", "Une joueuse de volley garde une invalidité de 12 %. Son contrat prévoit un capital de 50 000 DT. Combien reçoit-elle ?", [["Capital versé", 6_000, "DT"]], "50 000 × 12 % = **6 000 DT**."),
      exo("Soixante jours d'arrêt", "Un contrat verse 30 DT par jour après un délai de 10 jours. L'assuré est arrêté 60 jours. Combien reçoit-il ?", [["Indemnité", 1_500, "DT"]], "Jours payés : 60 − 10 = 50.", "Indemnité : 50 × 30 = **1 500 DT**."),
      exo("La part de la caisse", "Une salariée gagne 750 DT par mois, soit 25 DT par jour, en dessous du plafond. Elle est arrêtée 35 jours, sans hospitalisation. La caisse verse les deux tiers à partir du sixième jour. Combien reçoit-elle ?", [["Jours indemnisés", 30, "jours"], ["Total reçu", 500, "DT"]], "Jours indemnisés : 35 − 5 = **30**.", "Total : 30 × 25 × 2 ÷ 3 = **500 DT**."),
      exo("Deux payeurs", "Un piéton blessé reçoit 8 000 DT de l'assureur du véhicule. Son contrat individuel accident prévoit 30 000 DT et son taux est de 10 %. Combien touche-t-il en tout ?", [["Contrat personnel", 3_000, "DT"], ["Total", 11_000, "DT"]], "Contrat : 30 000 × 10 % = **3 000 DT**.", "Total : 8 000 + 3 000 = **11 000 DT**.", "Les deux sommes s'ajoutent (articles 34 et 35)."),
    ],
    sources: [
      CODE("articles 12, 14, 34 et 35"),
      source("CLEISS, régime tunisien de sécurité sociale (salariés)", "fiche 2025 : indemnités de maladie et pension d'invalidité", "https://www.cleiss.fr/docs/regimes/regime_tunisie_salaries.html"),
      source("Exemples", "contrats, taux et montants fictifs, construits pour l'apprentissage"),
    ],
  });
}
