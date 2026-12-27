/** Chapitre d'actuariat, deuxième niveau : tarif à plusieurs critères, crédibilité, Bornhuetter-Ferguson, marge d'erreur. */
import { atelier, barres, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { bornhuetter, credibilite, credible, mack, marges } from "@/lib/cours/metier";
import { chainLadder, TRIANGLE } from "@/lib/cours/provisions";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const EXPO = [[4_000, 1_000], [1_000, 2_000]], CH = [[600_000, 225_000], [100_000, 300_000]];
const T = marges(EXPO, CH), CL = chainLadder(TRIANGLE), K = mack(TRIANGLE), F = CL.facteurs.reduce((x, y) => x * y, 1);
const ATT = 2_520, BF = bornhuetter(ATT, F), HAUT = 2_000 * F, BFH = 2_000 + BF, ECART = K.erreur / K.reste;
const NAIF = (165 * 175) / 153.125;
const ok = (x: number, y: number, e = 0.01) => Math.abs(x - y) < e;
if (!ok(T.base, 150) || !ok(T.lignes[1]!, 2 / 3) || !ok(T.colonnes[1]!, 1.5) || !ok(F, 1.932) || !ok(BF, 1215.65, 0.1) || !ok(K.reste, 1806.4) || !ok(K.erreur, 154.67) || !ok(NAIF, 188.57)) throw new Error("Actuariat : les exemples ne correspondent plus au texte.");
const NS = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1_000, 1_100, 1_200];

export function actuariat() {
  return chapitre("actuariat", {
    chapeau: "Les premiers calculs du livre donnaient un prix et une provision. L'actuaire pose ensuite deux questions plus dures : ce chiffre est-il juste pour chacun ? Et de combien puis-je me tromper ?",
    objectifs: ["découvrir pourquoi deux moyennes justes donnent un tarif faux ;", "construire un tarif à deux critères ;", "doser l'expérience d'un client et celle du marché ;", "estimer une année trop jeune avec Bornhuetter-Ferguson ;", "donner une marge d'erreur à une provision ;", "écrire une note que la direction comprend."],
    ouverture: {
      titre: "Le tarif qui se trompait deux fois",
      blocs: [
        p("Meriem vient d'être embauchée comme actuaire. On lui confie un tarif automobile de garanties libres. Deux critères : la zone, et l'ancienneté du permis. Son prédécesseur a calculé une moyenne par zone, une moyenne par ancienneté, puis il a multiplié."),
        p("Chaque moyenne est exacte. Meriem les a refaites trois fois. Pourtant, les jeunes conducteurs de la ville coûtent bien plus que prévu, et ceux de la campagne s'en vont chez les concurrents."),
        p("« Tes chiffres sont justes, lui dit sa cheffe. C'est ta multiplication qui ment. »"),
      ],
      note: "Personnages et données fictifs.",
    },
    sections: [
      section("deux", "Deux moyennes justes, un tarif faux",
        p("Voici les données de Meriem : le nombre de contrats et la charge de sinistres, pour chaque case."),
        tableau("Huit mille contrats, quatre cases", ["", "Permis de plus de 5 ans", "Permis récent", "Ensemble"], [
          ["Ville : contrats", "4 000", "1 000", "5 000"], ["Ville : charge", "600 000", "225 000", "825 000"], ["Campagne : contrats", "1 000", "2 000", "3 000"], ["Campagne : charge", "100 000", "300 000", "400 000"], ["Ensemble : charge", "700 000", "525 000", "1 225 000"],
        ], { droite: [1, 2, 3], total: true, note: "Charges en dinars. Données fictives." }),
        calcul("Le tarif du prédécesseur", "On veut le prix pur d'un permis récent en ville.", [["Moyenne générale", "1 225 000 ÷ 8 000", "153,125 DT"], ["Moyenne de la ville", "825 000 ÷ 5 000", "165 DT"], ["Moyenne des permis récents", "525 000 ÷ 3 000", "175 DT"], ["Son prix", "165 × 175 ÷ 153,125", "188,57 DT", true], ["Le coût réel de la case", "225 000 ÷ 1 000", "225 DT"]], "Il manque plus de 36 DT par contrat."),
        p("Où est l'erreur ? Regardez les contrats : les permis récents habitent surtout la campagne, où les sinistres coûtent moins. Leur moyenne est donc tirée vers le bas par la campagne, pas par leur prudence. La moyenne mélange deux effets."),
        barres("Le même produit, cher pour les uns, bradé pour les autres", { alt: "Prix pur réel et prix du tarif naïf, pour deux cases.", unite: "DT", dec: 1, items: [{ nom: "Ville, permis récent : coût réel", v: 225, c: "cout" }, { nom: "Ville, permis récent : tarif naïf", v: NAIF, c: "prix" }, { nom: "Campagne, permis récent : coût réel", v: 150, c: "cout" }, { nom: "Campagne, permis récent : tarif naïf", v: ((400_000 / 3_000) * 175) / 153.125, c: "prix" }] }, { note: "Le tarif naïf fait payer 152,4 DT au lieu de 150 à la campagne, et 188,6 DT au lieu de 225 en ville." }),
      ),
      section("tarif", "Construire un tarif à deux critères",
        def("tarif-multiplicatif", "Un tarif qui part d'un prix de base et le multiplie par un coefficient pour chaque critère. Les coefficients se calculent ensemble, et non un par un."),
        p("L'idée est simple : le tarif doit rendre exactement la charge de chaque ligne et de chaque colonne. On corrige les lignes, puis les colonnes, puis encore les lignes. Au bout de quelques tours, plus rien ne bouge."),
        etapes("La méthode des marges", { etapes: [
          { t: "Partir de coefficients égaux à 1", x: "Tout le monde paie le même prix.", c: "taxe" },
          { t: "Ajuster les lignes", x: "On choisit les coefficients de zone qui rendent la charge de la ville et celle de la campagne.", c: "prix" },
          { t: "Ajuster les colonnes", x: "Même travail pour l'ancienneté. Les lignes se dérèglent un peu.", c: "cie" },
          { t: "Recommencer", x: "L'écart diminue à chaque tour. On s'arrête quand il est négligeable.", c: "prix" },
        ] }, { note: "Un tableur y suffit. Les logiciels appellent cela un modèle linéaire généralisé." }),
        tableau("Le tarif de Meriem", ["Élément", "Coefficient", "Ce qu'il dit"], [["Base : ville, permis de plus de 5 ans", dt(T.base, 0), "le prix pur de départ"], ["Campagne", nb(T.lignes[1]!, 3), "un tiers de moins"], ["Permis récent", nb(T.colonnes[1]!, 1), "moitié plus"]], { droite: [1], largeurs: [44, 20, 36] }),
        calcul("La preuve par les quatre cases", "Prix pur de chaque profil.", [["Ville, permis ancien", "150", "150 DT"], ["Ville, permis récent", "150 × 1,5", "225 DT", true], ["Campagne, permis ancien", "150 × 2 ÷ 3", "100 DT"], ["Campagne, permis récent", "150 × 2 ÷ 3 × 1,5", "150 DT"]], "Les quatre prix tombent juste. L'effet réel du permis récent était de 50 %, et non de 14 %, comme le croyait la première version."),
        p(`Dans la vraie vie, les cases ne tombent jamais aussi rond. Un bon tarif explique l'essentiel sans courir après le hasard de chaque case. Le chapitre ${numero("numerique")} a montré jusqu'où cette finesse peut aller, et quand elle détruit le partage.`),
      ),
      section("credibilite", "Croire le client, ou croire le marché ?",
        p("Une entreprise de transport assure 60 camions. Son ratio de sinistres est de 60 %, contre 75 % pour le marché. Elle demande une baisse. A-t-elle raison, ou a-t-elle eu de la chance ?"),
        def("credibilite", "Le poids, entre 0 et 1, que l'on accorde à l'expérience propre d'un client. Le reste du poids va à l'expérience du marché. Plus le client a de sinistres observés, plus on le croit."),
        formule("Ratio retenu", "+", "Z × ratio du client", "(1 − Z) × ratio du marché"),
        p("Reste à choisir Z. Une règle classique fixe la pleine confiance à **1 082 sinistres** : avec ce nombre, on a neuf chances sur dix d'être à moins de 5 % de la vraie fréquence. En dessous, on prend une racine carrée."),
        formule("Z", "", "√(nombre de sinistres ÷ 1 082), sans dépasser 1"),
        calcul("Trois clients, la même demande", "Chacun affiche 60 %, le marché 75 %.", [25, 270, 1_100].map((n) => { const c = credible(0.6, 0.75, n); return [`${nb(n)} sinistres observés`, `Z = ${nb(c.z, 2)}`, pct(c.retenu, 1), ...(n === 270 ? [true as const] : [])] as [string, string, string, true?]; }), "Le premier a surtout eu de la chance. Le troisième mérite sa baisse entière. Le deuxième coupe la poire en deux."),
        lignes("La confiance vient vite au début, puis lentement", { alt: "Crédibilité selon le nombre de sinistres observés.", unite: "%", dec: 0, min: 0, axe: "Nombre de sinistres observés", x: NS.map((n) => nb(n)), series: [{ nom: "Poids accordé au client", c: "prix", v: NS.map((n) => credibilite(n) * 100) }] }, { note: "Règle de la racine carrée, norme de 1 082 sinistres." }),
        atelier("credibilite", "Doser l'expérience", "Changez le nombre de sinistres et le ratio du client."),
        p("Cette règle ne regarde que le nombre de sinistres, pas leur montant. Un seul accident très grave demande un autre traitement : on le coupe."),
        h3("Couper les sinistres graves"),
        calcul("Onze sinistres, une moyenne absurde", "Dix sinistres de 2 000 DT, et un de 180 000 DT.", [["Moyenne brute", "(20 000 + 180 000) ÷ 11", "18 182 DT"], ["On coupe à 20 000 DT", "(20 000 + 20 000) ÷ 11", "3 636 DT", true], ["Excédent à partager entre tous", "180 000 − 20 000", "160 000 DT"]], "L'excédent n'est pas oublié : on le répartit sur tout le portefeuille, parce que ce malheur aurait pu frapper n'importe qui."),
      ),
      section("bf", "L'année trop jeune : Bornhuetter-Ferguson",
        p(`Au chapitre ${numero("provisions")}, le triangle donnait le coût final de chaque année. Sa dernière ligne ne contient qu'un chiffre : 1 400 payés, multipliés par 1,932. Un seul chiffre, et tout en dépend.`),
        erreur("Laisser un accident décider de toute l'année", "En décembre, un accident grave fait passer les paiements de 1 400 à 2 000.",
          ["Multiplier quand même", `2 000 × 1,932 = ${nb(HAUT, 0)}. La méthode suppose que tous les accidents futurs seront aussi plus lourds.`],
          ["Séparer ce que l'on sait de ce que l'on attend", "L'accident est payé. Il n'annonce rien pour les autres dossiers."]),
        p("Deux actuaires, Ronald Bornhuetter et Ronald Ferguson, ont proposé en 1972 une idée de bon sens. On part d'un coût attendu, tiré du tarif. Puis on se demande quelle part de ce coût n'a pas encore été payée."),
        formule("Reste à payer", "×", "coût attendu", "part non encore payée"),
        calcul("La dernière année du triangle", "En milliers de dinars. Primes : 3 600. Ratio attendu : 70 %.", [["Coût attendu", "3 600 × 70 %", "2 520"], ["Part déjà payée, en principe", "1 ÷ 1,932", pct(1 / F, 1)], ["Part à venir", `100 % − ${pct(1 / F, 1)}`, pct(1 - 1 / F, 1)], ["Reste à payer", `2 520 × ${pct(1 - 1 / F, 1)}`, nb(BF, 0), true], ["Coût final", `1 400 + ${nb(BF, 0)}`, nb(1_400 + BF, 0)]], `Le triangle seul donnait ${nb(CL.ultimes[3]!, 0)}. Les deux méthodes se tiennent : c'est bon signe.`),
        tableau("Quand l'accident arrive, une seule méthode garde son calme", ["Paiements de l'année", "Triangle", "Bornhuetter-Ferguson"], [["1 400", nb(CL.ultimes[3]!, 0), nb(1_400 + BF, 0)], ["2 000", nb(HAUT, 0), nb(BFH, 0)], ["Différence", nb(HAUT - CL.ultimes[3]!, 0), "600"]], { droite: [0, 1, 2], total: true, note: "Coût final estimé, en milliers de dinars." }),
        p("La seconde ajoute 600, exactement le surplus payé. La première en ajoute presque le double. Mais Bornhuetter-Ferguson a sa faiblesse : si le ratio attendu est trop optimiste, elle le croit sur parole."),
        tableau("Laquelle choisir ?", ["Situation", "Méthode conseillée"], [["Années anciennes, beaucoup de paiements", "le triangle"], ["Dernière année, paiements rares", "Bornhuetter-Ferguson"], ["Produit nouveau, sans passé", "le coût attendu, seul"], ["Les deux résultats s'écartent beaucoup", "aucune : cherchez pourquoi"]], { largeurs: [56, 44] }),
        atelier("bornhuetter", "Deux méthodes face à face", "Augmentez les paiements de la dernière année, puis changez le ratio attendu."),
      ),
      section("erreur", "Dire de combien on peut se tromper",
        p(`Le triangle annonce ${nb(K.reste, 0)} milliers de dinars à payer. Pas 1 805, pas 1 807. Cette précision est une politesse du tableur. Un directeur mérite de savoir si l'on parle de 1 800 à 50 près ou à 500 près.`),
        def("erreur-type", "L'écart habituel entre une estimation et ce qui arrivera vraiment. Environ deux fois sur trois, la réalité tombe à moins d'une erreur type du chiffre annoncé."),
        p("En 1993, Thomas Mack a montré comment tirer cette erreur du triangle lui-même. L'idée : si les facteurs de développement se ressemblent d'une année à l'autre, on peut s'y fier. S'ils sautent, la marge s'élargit."),
        tableau("Les facteurs bougent-ils ?", ["Passage", "Selon les années", "Facteur retenu"], [["1ʳᵉ à 2ᵉ année", TRIANGLE.slice(0, 3).map((r) => nb(r[1]! / r[0]!, 3)).join(" ; "), nb(CL.facteurs[0]!, 2)], ["2e à 3e année", TRIANGLE.slice(0, 2).map((r) => nb((r as readonly number[])[2]! / r[1]!, 3)).join(" ; "), nb(CL.facteurs[1]!, 2)], ["3e à 4e année", nb(1953 / 1860, 3), nb(CL.facteurs[2]!, 2)]], { largeurs: [30, 45, 25] }),
        calcul("Le résultat de Mack sur notre triangle", "Calcul fait par ordinateur, en milliers de dinars.", [["Reste à payer", "somme des années", nb(K.reste, 0)], ["Erreur type", "formule de Mack", nb(K.erreur, 0), true], ["Rapportée au total", `${nb(K.erreur, 0)} ÷ ${nb(K.reste, 0)}`, pct(ECART, 1)], ["Fourchette habituelle", `${nb(K.reste, 0)} ± ${nb(K.erreur, 0)}`, `${nb(K.reste - K.erreur, 0)} à ${nb(K.reste + K.erreur, 0)}`]], "Nous avons contrôlé notre programme sur l'exemple publié le plus connu de la profession : il retrouve le même résultat."),
        colonnes("L'erreur se concentre sur les années récentes", { alt: "Erreur type par année de survenance, de la plus ancienne à la plus récente.", unite: "", dec: 0, axe: "Erreur type, en milliers de dinars", items: K.lignes.map((x, i) => ({ nom: ["Plus ancienne", "2e", "3e", "Dernière"][i]!, v: x.erreur, c: i === 3 ? "cout" as const : "prix" as const })) }, { note: "La dernière année pèse le plus : elle repose sur un seul paiement." }),
        h3("Provisionner au milieu, ou avec prudence ?"),
        p(`Provisionner exactement ${nb(K.reste, 0)}, c'est accepter d'avoir tort une fois sur deux. En ajoutant 1,28 fois l'erreur type, soit ${nb(1.28 * K.erreur, 0)}, on couvre à peu près neuf cas sur dix. Ce choix n'appartient pas à l'actuaire seul. Il le chiffre, la direction décide, et la règle reste la même d'une année à l'autre.`),
        p("Une limite honnête : quatre années, c'est trop peu pour ce genre de calcul. Notre triangle est là pour apprendre. Dans la pratique, on en demande dix au moins."),
      ),
      section("note", "Écrire pour être compris",
        loi("L'actuariat, une fonction indépendante", "Règlement du CGA n° 2 du 2 avril 2018, article II", "reglement-2018-2", "Les compagnies prévoient dans leur organigramme des structures chargées de l'audit interne, de la gestion des risques, de l'actuariat et de la conformité. Ces fonctions sont indépendantes des structures opérationnelles."),
        p("Un calcul juste que personne ne comprend ne sert à rien. Meriem remet à sa cheffe une note d'une page, en cinq phrases."),
        liste("**Le chiffre.** « Il reste environ 1,8 million à payer. »", "**La marge.** « Je peux me tromper de 150 000 DT, dans un sens ou dans l'autre. »", "**La raison.** « La dernière année pèse près des trois quarts du total. »", "**Le doute.** « L'inflation des pièces n'est pas visible dans le passé. »", "**La décision attendue.** « Souhaitez-vous ajouter une marge de prudence de 200 000 DT ? »"),
        p("Remarquez ce qui n'y figure pas : aucune formule. Elles sont dans l'annexe, pour celui qui voudra vérifier. Et il faut que quelqu'un veuille vérifier."),
      ),
    ],
    essentiel: [
      "Deux moyennes exactes peuvent donner un tarif faux si les critères sont liés entre eux.",
      "Un tarif multiplicatif se calcule d'un seul bloc, jusqu'à rendre chaque total.",
      "Crédibilité : Z × expérience du client + (1 − Z) × expérience du marché.",
      "Bornhuetter-Ferguson : reste = coût attendu × part non payée. Utile pour les années jeunes.",
      "Une provision s'annonce avec sa marge d'erreur.",
      "Une bonne note dit le chiffre, la marge, la raison, le doute et la décision attendue.",
    ],
    exercices: [
      exo("Un tarif à deux critères", "Prix de base : 120 DT. Coefficient de zone : 1,25. Coefficient d'âge du véhicule : 0,8. Quel est le prix pur ?", [["Prix pur", 120, "DT"]], "120 × 1,25 × 0,8 = **120 DT**. Les deux effets s'annulent : ce client ressemble à la base, sans lui être identique."),
      exo("Croire un peu", "Un client a un ratio de 50 %, le marché 80 %. Sa crédibilité est de 0,4. Quel ratio retenir ?", [["Ratio retenu", 68, "%"]], "0,4 × 50 + 0,6 × 80 = 20 + 48 = **68 %**."),
      exo("Calculer Z", "La pleine confiance est fixée à 1 082 sinistres. Un parc en a déclaré 173. Combien vaut Z, à deux décimales ?", [["Z", 0.4, ""]], "173 ÷ 1 082 = 0,16. La racine carrée de 0,16 est **0,40**."),
      exo("Bornhuetter-Ferguson", "Primes : 5 000. Ratio attendu : 60 %. Facteur jusqu'au terme : 2. Payé : 1 800. Quel est le reste à payer, puis le coût final ? Et que donne le triangle seul ?", [["Reste à payer", 1_500, ""], ["Coût final", 3_300, ""], ["Triangle", 3_600, ""]], "Coût attendu : 5 000 × 60 % = 3 000. Part à venir : 1 − 1 ÷ 2 = 50 %.", "Reste : 3 000 × 50 % = **1 500**. Coût final : 1 800 + 1 500 = **3 300**.", "Triangle : 1 800 × 2 = **3 600**."),
      exo("La fourchette", "Une provision est estimée à 4 000, avec une erreur type de 250. Quelle est la borne haute habituelle ? Et le montant avec une prudence de 1,28 erreur type ?", [["Borne haute", 4_250, ""], ["Avec prudence", 4_320, ""]], "4 000 + 250 = **4 250**.", "4 000 + 1,28 × 250 = 4 000 + 320 = **4 320**."),
    ],
    sources: [
      source("Règlement du CGA n° 2 du 2 avril 2018", "article II : fonctions indépendantes", "reglementation/reglement-2018-2"),
      source("R. Bornhuetter et R. Ferguson, 1972", "« The Actuary and IBNR », Proceedings of the Casualty Actuarial Society"),
      source("T. Mack, 1993", "« Distribution-free calculation of the standard error of chain ladder reserve estimates », ASTIN Bulletin. Programme contrôlé sur le triangle de Taylor et Ashe"),
      source("Données du chapitre", "fictives. Le triangle est celui du chapitre " + numero("provisions") + ""),
    ],
  });
}
