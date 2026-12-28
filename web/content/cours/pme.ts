/** Chapitre de synthèse : assurer une PME de A à Z. Biscuiterie fictive ; renvois vers les chapitres qui détaillent chaque contrat. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, liste, loi, matrice, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const n = numero;
const BUDGET = [7_200, 6_500, 5_400, 9_800, 2_100, 3_000];
if (BUDGET.reduce((a, b) => a + b, 0) !== 34_000) throw new Error("budget PME");

export function pme() {
  return chapitre("pme", {
    chapeau: "Une petite entreprise n'a ni service juridique, ni directeur des risques. Elle a un patron pressé et une boîte à chaussures pleine de contrats. Ce chapitre remet tout à plat, en sept visites.",
    objectifs: ["dresser la carte des risques d'une PME ;", "séparer l'obligatoire, le vital et l'utile ;", "calculer les bons capitaux ;", "choisir une franchise ;", "construire un budget et un calendrier ;", "tenir un dossier d'assurance vivant."],
    ouverture: {
      titre: "La boîte à chaussures",
      blocs: [
        p("Hayet dirige une biscuiterie à Monastir. Quarante-cinq salariés, trois camionnettes, un four neuf. Elle reçoit Sami, son nouveau courtier. Elle pose devant lui une boîte à chaussures."),
        p("Dedans : onze contrats. Deux assurent la même camionnette, vendue il y a deux ans. Aucun ne parle du four. « Je paie 34 000 dinars par an, dit-elle. Je suis donc bien assurée ? »"),
        p("Sami referme la boîte. « Avant les papiers, montrez-moi l'usine. »"),
      ],
      note: "Personnages, contrats et montants fictifs.",
    },
    sections: [
      section("visite", "Première visite : marcher",
        p("On ne commence pas par les contrats. On commence par le chemin de la farine : le quai, le silo, le pétrin, le four, l'emballage, la livraison. À chaque pas, une seule question : **qu'est-ce qui pourrait tout arrêter ici ?**"),
        tableau("Ce que Sami a noté", ["Lieu", "Ce qui peut arriver", "Ce que cela coûterait"], [
          ["Four", "un feu, une panne", "deux mois d'arrêt"], ["Pétrin", "une main prise", "un drame, une enquête"], ["Stock de farine", "l'eau, les insectes", "20 000 DT"], ["Camionnettes", "un accident", "de 0 à des centaines de milliers de dinars"], ["Produit fini", "un allergène oublié sur l'étiquette", "un malade, un rappel de lots"], ["Bureau", "l'ordinateur chiffré par un pirate", "une semaine sans factures"],
        ], { largeurs: [22, 40, 38] }),
        matrice("La carte de la biscuiterie", { alt: "Risques de la biscuiterie selon leur fréquence et leur gravité.", items: [{ nom: "Incendie du four", f: 1, g: 5 }, { nom: "Intoxication d'un client", f: 1, g: 4 }, { nom: "Accident de camionnette", f: 4, g: 2 }, { nom: "Panne du four", f: 3, g: 3 }, { nom: "Vol de caisse", f: 3, g: 1 }] }, { note: `Fréquence de gauche à droite, gravité de bas en haut. Méthode au chapitre ${n("risques")}.` }),
        p("La règle tient en une phrase. Ce qui est **rare et grave** s'assure. Ce qui est **fréquent et petit** se prévient ou se garde."),
      ),
      section("trier", "Deuxième visite : trier",
        p("Tous les contrats n'ont pas la même importance. Sami fait trois piles."),
        tableau("L'obligatoire, le vital, l'utile", ["Pile", "Pour la biscuiterie", "Où l'apprendre"], [
          ["**Obligatoire**", "affiliation à la caisse pour les accidents du travail", `chapitre ${n("accidentstravail")}`],
          ["**Obligatoire**", "responsabilité civile de chaque véhicule", `chapitre ${n("auto")}`],
          ["**Obligatoire**", "incendie des locaux, du matériel et des stocks", `chapitre ${n("incendie")}`],
          ["**Obligatoire**", "transport des marchandises importées", `chapitre ${n("transport")}`],
          ["**Vital**", "perte d'exploitation, responsabilité du produit", `chapitres ${n("incendie")} et ${n("responsabilites")}`],
          ["**Vital**", "bris du four", `chapitre ${n("machines")}`],
          ["**Utile**", "santé de l'équipe, personne-clé, cyber, protection juridique", `chapitres ${n("sante")}, ${n("dirigeants")}, ${n("numerique")} et ${n("protectionjuridique")}`],
        ], { largeurs: [20, 48, 32], note: "Un entrepreneur du bâtiment ajoute la responsabilité décennale." }),
        loi("Deux obligations que les PME oublient", "Loi n° 80-88 du 31 décembre 1980, articles 29 et 30", "loi-1980-88-art29", undefined, ["Toute industrie, tout commerce et tout hôtel doit assurer contre l'incendie les biens de son exploitation.", "Le transport des marchandises importées doit être assuré **en Tunisie**."]),
        p("« Obligatoire » ne veut pas dire « suffisant ». Hayet a bien un contrat incendie. Mais si le four brûle, il paie le four. Il ne paie ni les salaires, ni les clients perdus."),
      ),
      section("capitaux", "Troisième visite : les bons chiffres",
        p("Presque toutes les PME déclarent de vieux montants. Prenez une heure, une fois par an."),
        def("capital-assure", "Somme déclarée à l'assureur pour chaque groupe de biens. Elle fixe la prime et le maximum de l'indemnité."),
        tableau("La fiche d'une page", ["Bien", "Quelle valeur ?", "Ancien montant", "Bon montant"], [
          ["Bâtiment", "coût de reconstruction, sans le terrain", "500 000", "800 000"], ["Machines", "prix du neuf aujourd'hui", "250 000", "420 000"], ["Stocks", "le **plus haut** niveau de l'année", "30 000", "90 000"], ["Marge annuelle", "ventes moins achats et frais variables", "0", "360 000"],
        ], { droite: [2, 3], largeurs: [20, 42, 19, 19], note: "En dinars. Le stock double avant le ramadan : c'est ce niveau qu'il faut déclarer." }),
        calcul("Ce que coûte un vieux chiffre", "Un feu abîme le bâtiment pour 160 000 DT. Hayet avait déclaré 500 000 DT au lieu de 800 000.", [
          ["Part assurée", "500 000 ÷ 800 000", "62,5 %"], ["Indemnité", "160 000 × 62,5 %", "100 000 DT", true], ["À sa charge", "160 000 − 100 000", "60 000 DT"],
        ], "Ces 60 000 DT valent presque deux ans de primes."),
      ),
      section("franchise", "Quatrième visite : garder les petits risques",
        p("La franchise est la part que l'on accepte de payer soi-même. Plus elle est haute, plus la prime baisse. Où s'arrêter ?"),
        formule("Coût d'une année", "+", "prime", "nombre de sinistres × franchise"),
        calcul("Deux offres pour les camionnettes", "Offre A : prime 6 000 DT, franchise 200 DT. Offre B : prime 4 200 DT, franchise 1 100 DT. Hayet a en moyenne un sinistre et demi par an.", [
          ["Offre A", "6 000 + 1,5 × 200", "6 300 DT"], ["Offre B", "4 200 + 1,5 × 1 100", "5 850 DT", true], ["Égalité", "(6 000 − 4 200) ÷ (1 100 − 200)", "2 sinistres"],
        ], "En dessous de deux sinistres par an, l'offre B gagne. Au-dessus, c'est l'offre A."),
        atelier("deux-offres", "Quelle offre choisir ?", "Entrez deux primes, deux franchises et votre nombre de sinistres. Le simulateur donne le point d'égalité."),
        p("Une limite simple : la franchise ne doit jamais dépasser ce que l'entreprise peut payer **demain matin**, sans emprunter. Une PME sans réserve achète la petite franchise, même plus chère."),
      ),
      section("budget", "Cinquième visite : le budget",
        p("Sami retire les doublons et ajoute les manques. Le total ne change pas. La protection, si."),
        tableau("Avant et après, pour 34 000 DT", ["Contrat", "Avant", "Après"], [
          ["Véhicules", "11 400", "7 200"], ["Incendie et vol", "9 600", "6 500"], ["Perte d'exploitation et bris du four", "0", "5 400"], ["Santé de l'équipe", "9 800", "9 800"], ["Responsabilité et produit", "0", "2 100"], ["Divers (cyber, juridique, personne-clé)", "3 200", "3 000"], ["Total", "34 000", "34 000"],
        ], { droite: [1, 2], total: true, largeurs: [56, 22, 22], note: "En dinars par an. Exemple fictif." }),
        barres("Où va le nouveau budget", { alt: "Répartition du nouveau budget d'assurance de la biscuiterie.", unite: "DT", dec: 0, items: [{ nom: "Véhicules", v: 7_200, c: "prix" }, { nom: "Incendie", v: 6_500, c: "prix" }, { nom: "Arrêt et four", v: 5_400, c: "cout" }, { nom: "Santé", v: 9_800, c: "cie" }, { nom: "Responsabilité", v: 2_100, c: "cout" }, { nom: "Divers", v: 3_000, c: "taxe" }] }, { note: "Arrêt, four et responsabilité : avant, rien de tout cela n'était couvert." }),
        p("Comment a-t-on économisé sur les véhicules ? La camionnette vendue est sortie du contrat, et la franchise a monté. Sur l'incendie ? Une porte coupe-feu et une meilleure note de visite."),
        erreur("Comparer deux prix, pas deux contrats", "Un voisin dit à Hayet qu'il paie moitié moins pour une usine « pareille ».",
          ["Elle change d'assureur pour le prix", "Elle découvre ensuite une franchise dix fois plus haute et le four exclu."],
          ["Elle compare ligne par ligne", "Mêmes capitaux, mêmes franchises, mêmes exclusions. Ensuite seulement, le prix."]),
      ),
      section("calendrier", "Sixième visite : le calendrier",
        p("Un contrat meurt d'oubli plus que de feu. Douze mois, quatre rendez-vous."),
        etapes("L'année d'une PME bien assurée", { etapes: [
          { t: "Recompter", x: "Bâtiment, machines, stock le plus haut, marge, liste des véhicules.", c: "prix", quand: "trois mois avant l'échéance" },
          { t: "Demander", x: "Une même fiche envoyée à deux ou trois compagnies, avec cinq ans de sinistres.", c: "cie", quand: "deux mois avant" },
          { t: "Décider", x: "Tableau de comparaison, questions écrites, choix. Attention au délai de préavis.", c: "cout", quand: "un mois avant" },
          { t: "Expliquer", x: "Une réunion de vingt minutes : qui appeler, quoi photographier, quoi ne pas jeter.", c: "taxe", quand: "le mois suivant" },
        ] }),
        h3("Et entre deux rendez-vous ?"),
        p("Certains événements n'attendent pas. Un fait nouveau qui rend fausses vos réponses se déclare dans les **huit jours**. Un sinistre, dans les **cinq jours ouvrés** au plus (article 7 du code)."),
        liste("un nouveau véhicule, ou un véhicule vendu ;", "une machine de plus, un deuxième atelier ;", "un nouveau produit, ou une première exportation ;", "des panneaux solaires, une chambre froide, un gardien en moins."),
      ),
      section("dossier", "Septième visite : le classeur vert",
        p("Sami jette la boîte à chaussures. Il laisse un classeur vert avec six intercalaires. N'importe qui doit pouvoir l'ouvrir à trois heures du matin."),
        tableau("Le classeur", ["Intercalaire", "Contenu"], [
          ["1. Une page", "numéros d'urgence, assureurs, numéros de contrat"], ["2. Contrats", "conditions particulières à jour, attestations"], ["3. Preuves", "factures, photos, plan, liste des machines"], ["4. Prévention", "extincteurs, entretien, formations, visites"], ["5. Sinistres", "une fiche par événement, même sans déclaration"], ["6. Accords", "bulletins signés des salariés, pactes, cautions en cours"],
        ], { largeurs: [28, 72] }),
        p("Une copie part chez Hayet, une autre en ligne. Un classeur qui brûle avec l'usine ne sert à rien."),
        p("Un an plus tard, le four tombe en panne. La fiche est prête, la pièce est louée, les salaires sont payés. Hayet appelle Sami : « Finalement, votre contrat le plus utile, c'était la promenade. »"),
      ),
    ],
    essentiel: [
      "On visite l'entreprise avant d'ouvrir les contrats.",
      "Trois piles : obligatoire, vital, utile.",
      "Les capitaux se recalculent chaque année ; le stock se déclare à son plus haut.",
      "Rare et grave : on assure. Fréquent et petit : on garde.",
      "On compare des contrats identiques, puis seulement les prix.",
      "Quatre rendez-vous par an et un classeur que tout le monde trouve.",
    ],
    exercices: [
      exo("Deux offres", "Offre A : 5 000 DT, franchise 300 DT. Offre B : 3 800 DT, franchise 900 DT. À partir de combien de sinistres l'offre A devient-elle meilleure ?", [["Point d'égalité", 2, ""]], "Écart de prime : 1 200 DT. Écart de franchise : 600 DT.", "Égalité : 1 200 ÷ 600 = **2** sinistres. Au-delà, l'offre A gagne."),
      exo("Le stock du ramadan", "Un magasin déclare 40 000 DT de stock. Le jour du feu, il y en avait 100 000 DT. Tout est détruit à moitié : 50 000 DT de perte. La règle proportionnelle s'applique. Quelle indemnité ?", [["Part assurée", 40, "%"], ["Indemnité", 20_000, "DT"]], "Part assurée : 40 000 ÷ 100 000 = **40 %**.", "Indemnité : 50 000 × 40 % = **20 000 DT**."),
      exo("La marge à assurer", "Ventes : 1 200 000 DT. Matières premières : 650 000 DT. Frais variables : 150 000 DT. Quelle marge déclarer ?", [["Marge", 400_000, "DT"]], "1 200 000 − 650 000 − 150 000 = **400 000 DT**."),
      exo("Le poids de l'assurance", "La biscuiterie paie 34 000 DT de primes pour 1 700 000 DT de ventes. Quelle part des ventes ?", [["Part", 2, "%"]], "34 000 ÷ 1 700 000 = **2 %**."),
      exo("Garder ou assurer ?", "Des vols de caisse coûtent en moyenne trois fois 250 DT par an. Le contrat vol coûte 1 100 DT, sans franchise. Que coûte le risque gardé, et combien économise-t-on ?", [["Coût moyen", 750, "DT"], ["Économie", 350, "DT"]], "Coût moyen : 3 × 250 = **750 DT**.", "Économie : 1 100 − 750 = **350 DT**. À une condition : que la caisse reste petite."),
    ],
    sources: [
      CODE("article 7 : questions, faits nouveaux, délai de déclaration"),
      source("Assurances obligatoires", "loi n° 80-88 du 31 décembre 1980, articles 29 et 30", "reglementation/loi-1980-88-art29"),
      source("Exemples", "biscuiterie, capitaux, primes et sinistres fictifs"),
    ],
  });
}
