/** Chapitre sur les navires, la pêche et la plaisance. Bateaux fictifs ; règles du code de commerce maritime. */
import { atelier, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const CCM = "code-commerce-maritime";
/** Article 133 : 150 DT (matériel) et 250 DT (corporel) par tonneau ; un navire de moins de 300 tonneaux compte pour 300. */
export const limiteArmateur = (tonneaux: number) => ({ materiel: 150 * Math.max(300, tonneaux), corporel: 250 * Math.max(300, tonneaux) });
if (limiteArmateur(40).materiel !== 45_000 || limiteArmateur(5_000).corporel !== 1_250_000) throw new Error("article 133");

export function navires() {
  return chapitre("navires", {
    chapeau: "La mer a inventé l'assurance. Elle garde ses propres mots et ses propres lois. Du chalutier au voilier, ce chapitre explique comment on assure ce qui flotte.",
    objectifs: ["distinguer les quatre contrats d'un bateau ;", "lire une valeur agréée ;", "partager un dommage après un abordage ;", "comprendre le délaissement ;", "calculer la limite de responsabilité d'un armateur ;", "préparer l'assurance d'un bateau de plaisance."],
    ouverture: {
      titre: "La nuit de l'Amira",
      blocs: [
        p("Béchir pêche la sardine au large de Mahdia. Son bateau s'appelle l'Amira. Une nuit sans lune, un voilier de plaisance coupe sa route. Le choc est sourd. Personne n'est blessé."),
        p("Au port, chacun montre du doigt. Le voilier n'avait pas de feux. L'Amira allait trop vite. « Nous avions tort tous les deux, admet Béchir. Alors, qui paie quoi ? »"),
        p("Le vieux commissaire d'avaries sourit. « En mer, Béchir, on ne coupe pas un tort en deux. On le pèse. »"),
      ],
      note: "Personnages, bateaux et montants fictifs. Les articles cités sont ceux du code de commerce maritime.",
    },
    sections: [
      section("quatre", "Un bateau, quatre contrats",
        p("Une voiture a un contrat avec plusieurs garanties. Un bateau de travail en a souvent plusieurs, parfois chez des assureurs différents."),
        tableau("Ce que l'on assure", ["Contrat", "Il protège", "Exemple"], [
          ["Corps", "la coque, le moteur, les équipements", "la coque de l'Amira est percée"],
          ["Responsabilité", "les autres : personnes, quais, bateaux", "l'Amira abîme un ponton"],
          ["Facultés", "les marchandises transportées", `voir le chapitre ${numero("transport")}`],
          ["Individuelle marine", "l'équipage et les passagers", "un matelot se casse le bras"],
        ], { largeurs: [22, 42, 36] }),
        def("corps-navire", "Assurance du navire lui-même : coque, machines et accessoires. On dit « corps » par opposition aux « facultés », les marchandises."),
        p("Le code de commerce maritime date de 1962. Il a ses propres articles sur l'assurance, à côté du code des assurances. Trois règles de base se retrouvent partout (articles 298 et 301) : l'assurance ne doit jamais enrichir, elle se prouve par écrit, et l'on n'assure que ce que l'on risque de perdre."),
        p("Un détail surprend : l'assureur répond aussi des fautes de l'équipage et des employés à terre (article 306). C'est normal : on s'assure justement contre l'erreur humaine."),
      ),
      section("exclus", "Ce qui n'est pas couvert, sauf accord",
        loi("La guerre reste à quai", "Code de commerce maritime, article 309", CCM, "Certains risques ne sont garantis que si le contrat le dit, notamment :", ["la guerre et les mines ;", "les émeutes et les grèves ;", "la piraterie."]),
        p("Un armateur qui passe près d'une zone de conflit achète donc une garantie en plus, pour quelques jours. Son prix peut changer d'une semaine à l'autre."),
        p("Et le défaut caché ? Un acier mal soudé que personne ne pouvait voir est couvert pour le corps du navire (article 330). Un entretien oublié, non."),
        erreur("Le bateau parti sans prévenir", "Un propriétaire a assuré un bateau pour la pêche côtière. L'été, il transporte des touristes. Il ne dit rien.",
          ["Il attend le renouvellement pour en parler", "Le risque a changé. L'aggravation se déclare dans les cinq jours (article 315). Un silence peut coûter la garantie."],
          ["Il déclare avant la première sortie", "L'assureur adapte le contrat et ajoute les passagers. La prime monte, la garantie existe."]),
      ),
      section("valeur", "Se mettre d'accord sur la valeur",
        p("Que vaut un chalutier de vingt ans, dont le moteur a trois ans ? Deux experts donneront trois réponses. On fixe donc la valeur **avant**, dans le contrat."),
        def("valeur-agreee", "Valeur du bateau acceptée d'avance par l'assureur et l'assuré, inscrite au contrat pour éviter la dispute après le sinistre."),
        p("Si la valeur déclarée est trop basse, l'assuré supporte une partie des dommages (article 319). C'est la même règle proportionnelle que sur terre."),
        calcul("Une coque sous-évaluée", "Valeur réelle : 250 000 DT. Valeur assurée : 200 000 DT. Dommage : 40 000 DT.", [
          ["Part assurée", "200 000 ÷ 250 000", "80 %"], ["Payé par l'assureur", "40 000 × 80 %", "32 000 DT", true], ["Reste à l'armateur", "40 000 − 32 000", "8 000 DT"],
        ]),
        p("Autre habitude maritime : la garantie se compte **par événement** (article 336). Deux tempêtes dans l'année sont deux dossiers. Et l'on ne paie que les réparations nécessaires, avec une réduction quand du neuf remplace du vieux, selon le contrat (article 337)."),
      ),
      section("abordage", "Quand deux coques se touchent",
        def("abordage", "Collision entre deux bateaux. Rien à voir avec les pirates."),
        tableau("À qui la faute ?", ["Situation", "Qui supporte le dommage"], [
          ["Un seul bateau est en faute", "celui qui a commis la faute"], ["Les deux sont en faute", "chacun selon la **gravité** de sa faute ; à parts égales si l'on ne sait pas"], ["Hasard, tempête, ou doute sur la cause", "chacun garde son propre dommage"],
        ], { largeurs: [40, 60], note: "Code de commerce maritime, articles 238 à 240." }),
        calcul("L'Amira et le voilier", "Dommages : 60 000 DT pour le voilier, 20 000 DT pour l'Amira. L'expert pèse les fautes : voilier 75 %, Amira 25 %.", [
          ["Dommage total", "60 000 + 20 000", "80 000 DT"], ["Part de l'Amira", "80 000 × 25 %", "20 000 DT"], ["Part du voilier", "80 000 × 75 %", "60 000 DT"], ["Dû par l'Amira au voilier", "60 000 × 25 %", "15 000 DT"], ["Dû par le voilier à l'Amira", "20 000 × 75 %", "15 000 DT"], ["Solde", "15 000 − 15 000", "0 DT", true],
        ], "Hasard des chiffres : ici, personne ne doit rien à l'autre. Chacun a supporté exactement sa part."),
        p("Le contrat corps va plus loin qu'une assurance auto « dommages ». Il paie aussi les dommages causés **aux autres** par la collision, mais pas les blessures (article 332). Pour les personnes, il faut le contrat de responsabilité."),
        atelier("abordage", "Pesez les fautes", "Changez les deux dommages et la part de faute. Cherchez à quel moment l'argent change de sens."),
      ),
      section("limite", "Pourquoi la responsabilité a un plafond",
        p("Un seul navire peut causer un dommage plus grand que tout ce que possède son armateur. Depuis des siècles, le droit maritime accepte donc une limite. L'armateur dépose une somme. Les victimes se la partagent."),
        formule("Limite pour les dommages matériels", "×", "150 DT", "tonneaux de jauge"),
        p("Le tonneau mesure un **volume**, pas un poids. Pour les blessures et les décès, la limite est de 250 DT par tonneau. Un petit bateau compte toujours pour au moins 300 tonneaux (article 133)."),
        tableau("Trois bateaux, trois plafonds", ["Bateau", "Jauge retenue", "Matériel", "Corporel"], [
          ["Barque de pêche, 40 tonneaux", "300", "45 000", "75 000"], ["Caboteur, 1 200 tonneaux", nb(1_200), nb(180_000), nb(300_000)], ["Cargo, 5 000 tonneaux", nb(5_000), nb(limiteArmateur(5_000).materiel), nb(limiteArmateur(5_000).corporel)],
        ], { droite: [1, 2, 3], largeurs: [40, 18, 21, 21], note: "En dinars. Montants fixés par le texte publié dans le code." }),
        p("Ces plafonds paraissent bas aujourd'hui. Des conventions internationales prévoient parfois d'autres montants. Pour un vrai dossier, un avocat maritime vérifie quel texte s'applique."),
      ),
      section("abandonner", "Abandonner le navire à l'assureur",
        p("Parfois, réparer n'a plus de sens. L'assuré peut alors **délaisser** : il laisse le bateau à l'assureur et reçoit toute la somme assurée."),
        def("delaissement", "Acte par lequel l'assuré abandonne le bien à l'assureur et demande la totalité de la somme assurée."),
        loi("Quatre portes d'entrée", "Code de commerce maritime, article 338", CCM, undefined, ["Le navire est entièrement détruit.", "Il n'a plus donné de nouvelles depuis **trois mois**.", "Il n'est pas réparable, ou pas là où il se trouve.", "Les réparations coûtent au moins les **trois quarts** de sa valeur."]),
        colonnes("Réparer ou délaisser ?", { alt: "Coût des réparations comparé au seuil des trois quarts pour un navire de 200 000 DT.", unite: "DT", dec: 0, axe: "Navire d'une valeur de 200 000 DT", items: [{ nom: "Devis A", v: 90_000, c: "prix" }, { nom: "Seuil", v: 150_000, c: "taxe" }, { nom: "Devis B", v: 165_000, c: "cout" }] }, { note: "Avec le devis A, on répare. Avec le devis B, le délaissement est possible." }),
        p("Le délaissement est total et sans condition : on ne garde pas le moteur (articles 322 et 323). Il se demande par lettre recommandée. L'assureur a trente jours pour répondre."),
        h3("Sauver d'abord"),
        etapes("Les réflexes du capitaine", { etapes: [
          { t: "Les personnes", x: "Porter secours est un devoir. L'oublier peut mener en prison (article 253).", c: "cout" },
          { t: "Le bateau", x: "L'assuré doit limiter le dommage, comme s'il n'était pas assuré (article 320).", c: "prix" },
          { t: "Les preuves", x: "Heure, position, météo, photos, noms des témoins. Un rapport au port dès l'arrivée.", c: "cie" },
          { t: "Le temps", x: "En assurance maritime, l'action s'éteint après un an, pas deux (article 364).", c: "taxe", quand: "1 an" },
        ] }),
        p("Et si un autre bateau vous sauve ? Il a droit à une récompense, mais seulement si le sauvetage réussit, et jamais plus que la valeur sauvée (article 245). Votre contrat corps peut la prendre en charge."),
      ),
      section("plaisance", "Le voilier du dimanche",
        p("L'assurance d'un bateau de plaisance n'est pas obligatoire en Tunisie, d'après un spécialiste de la presse nautique. Mais pour laisser son bateau dans un port, il faut en général présenter une attestation. Elle couvre au moins la responsabilité civile, et souvent les frais de **retirement** : sortir l'épave de l'eau."),
        liste("**Responsabilité** : le quai, les autres bateaux, un incendie qui se propage.", "**Retirement** : un petit bateau coulé peut coûter plus cher à sortir qu'à acheter.", "**Personnes à bord** : frais médicaux, invalidité, décès.", "**Vol** : le moteur hors-bord part souvent en premier.", "**Zone et saison** : jusqu'où, de quel mois à quel mois ?"),
        p("Vendez-vous le bateau ? Prévenez l'assureur dans les dix jours (article 343). Et relisez les conditions d'hivernage : beaucoup de bateaux coulent au port, un soir de vent, avec une pompe en panne."),
      ),
    ],
    essentiel: [
      "Corps, responsabilité, facultés, personnes : quatre risques, quatre contrats.",
      "Guerre, grève et piraterie ne sont couvertes que si le contrat le dit.",
      "La valeur agréée évite la dispute, si elle est juste.",
      "Après un abordage, on pèse les fautes ; en cas de doute, chacun garde sa perte.",
      "Délaissement possible à partir de réparations égales aux trois quarts de la valeur.",
      "En maritime, on agit dans l'année.",
    ],
    exercices: [
      exo("Partager un abordage", "Bateau A : 30 000 DT de dommages, 40 % de faute. Bateau B : 50 000 DT de dommages, 60 % de faute. Que doit A à B, et B à A ?", [["A doit à B", 20_000, "DT"], ["B doit à A", 18_000, "DT"], ["Solde payé par A", 2_000, "DT"]], "A paie 40 % du dommage de B : 50 000 × 40 % = **20 000 DT**.", "B paie 60 % du dommage de A : 30 000 × 60 % = **18 000 DT**.", "Solde : 20 000 − 18 000 = **2 000 DT**, de A vers B."),
      exo("Le seuil des trois quarts", "Un chalutier vaut 320 000 DT. À partir de quel devis peut-on délaisser ?", [["Seuil", 240_000, "DT"]], "320 000 × 75 % = **240 000 DT**."),
      exo("La limite d'un caboteur", "Un navire jauge 2 000 tonneaux. Quelles sont les deux limites de responsabilité ?", [["Matériel", 300_000, "DT"], ["Corporel", 500_000, "DT"]], "Matériel : 2 000 × 150 = **300 000 DT**.", "Corporel : 2 000 × 250 = **500 000 DT**."),
      exo("La barque", "Une barque jauge 25 tonneaux. Quelle est la limite pour des dommages matériels ?", [["Jauge retenue", 300, ""], ["Limite", 45_000, "DT"]], "Un petit bateau compte pour **300** tonneaux.", "Limite : 300 × 150 = **45 000 DT**."),
      exo("Une valeur trop basse", "Valeur réelle : 120 000 DT. Valeur assurée : 90 000 DT. Dommage : 16 000 DT. Que paie l'assureur ?", [["Indemnité", 12_000, "DT"]], "Part assurée : 90 000 ÷ 120 000 = 75 %. Indemnité : 16 000 × 75 % = **12 000 DT**."),
    ],
    sources: [
      source("Code de commerce maritime", "articles 133, 238 à 240, 245, 253, 298 à 344 et 364", `reglementation/${CCM}`),
      source("Assurance de plaisance", "article de WMC du 26 août 2025 : absence d'obligation légale et exigences des ports", "https://www.webmanagercenter.com/2025/08/26/550894/assurances-maghrebia-et-winboat-sunissent-pour-offrir-des-solutions-dediees-aux-plaisanciers/"),
      source("Exemples", "bateaux, dommages et devis fictifs"),
    ],
  });
}
