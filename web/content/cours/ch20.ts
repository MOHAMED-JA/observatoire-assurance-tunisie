/** Chapitre 20 : les ratios. */
import { atelier, calcul, chapitre, colonnes, empile, erreur, exo, formule, h3, liste, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { ASTREE as A, RATIOS25 as Q, URL_ASTREE } from "@/lib/cours/astree2025";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const M = (x: number) => nb(Math.abs(x) / 1e6, 1), N = A.nonVie;
const NETTES = N.acquises + N.cedeesAcquises, FRAIS = N.acquises * Q.frais, FRAIS_NET = (FRAIS - N.commissions) / NETTES;
const MOYENS = (A.passif.propres + A.avant.propres) / 2, ENCOURS = (A.actif.placements + A.avant.placements) / 2;
const MARGE = A.resultat.net / Q.primesAcquises, ROTATION = Q.primesAcquises / MOYENS, PRODUITS = Q.produitsPlacements - Q.chargesPlacements;
const SRC = "Comptes 2025 d'ASTREE publiés par le CMF ; calculs de l'Observatoire";

export function ratios() {
  return chapitre("ratios", {
    strates: [{ nom: "Sinistres", v: 68, c: "cout" }, { nom: "Frais", v: 18, c: "frais" }, { nom: "Solde", v: 14, c: "gain" }],
    chapeau: "Un ratio est une division. Sa difficulté n'est pas le calcul : c'est de savoir ce que l'on met en haut, ce que l'on met en bas, et ce que le résultat ne dit pas.",
    objectifs: ["calculer le S/P, le taux de frais et le ratio combiné ;", "distinguer le brut et le net de réassurance ;", "décomposer la rentabilité des capitaux propres ;", "repérer un ratio trompeur ;", "comparer deux compagnies honnêtement."],
    ouverture: {
      titre: "Trois réponses pour une question",
      blocs: [
        p("Une réunion, trois analystes, une seule question : quelle est la rentabilité des capitaux propres d'ASTREE en 2025 ?"),
        p(`« ${pct(A.resultat.net / A.passif.propresAvant, 1)} », dit Farah. « ${pct(A.resultat.net / MOYENS, 1)} », dit Mehdi. « ${pct(A.resultat.net / A.passif.propres, 1)} », dit Olfa. Chacun soupçonne les autres d'une faute de frappe.`),
        p("Pourtant, les trois calculs sont exacts. Ils divisent le même bénéfice par des capitaux propres mesurés à trois moments : avant le résultat, en moyenne sur l'année, à la clôture. **Un ratio sans sa définition ne veut rien dire.** Ce sera notre règle."),
      ],
      note: "Les analystes sont imaginaires. Les comptes d'ASTREE sont réels et publics ; ils servent d'exemple de calcul, et non de conseil d'achat ou de vente.",
    },
    sections: [
      section("combine", "Les trois ratios du métier",
        p(`Vous connaissez déjà le premier (chapitre ${numero("prime")}) : le rapport des sinistres aux primes, ou S/P. Le deuxième est le [[taux-frais]]. Ajoutez-les : vous obtenez le [[ratio-combine]].`),
        formule("Ratio combiné", "+", "sinistres ÷ primes", "frais ÷ primes"),
        reel("ASTREE en non-vie, avant réassurance", "Sur les primes acquises de 2025.", [["S/P", "annexe 13", pct(Q.sp, 1)], ["Taux de frais", "annexe 13", pct(Q.frais, 1)], ["Ratio combiné", "67,6 + 18,6", pct(Q.combine, 1), true]], `L'annexe 13, par branche, range quelques charges autrement que le compte technique. ${"Au chapitre " + numero("comptes")}, celui-ci donnait un S/P de 66,3 %.`),
        p("Sous 100 %, les primes suffisent à payer les sinistres et les frais. Au-dessus, l'activité d'assurance seule perd de l'argent. Les placements peuvent alors la sauver, ou non."),
        p("Pour l'ensemble du marché tunisien, vie comprise, la FTUSA publie en 2025 un S/P de 76,0 % et un total de 99,8 % avec les frais. En moyenne, l'assurance vit donc de ses placements."),
      ),
      section("branches", "Regarder branche par branche",
        empile("Santé et automobile dépassent 100 dinars", { alt: "Ratio combiné brut d'ASTREE par branche, 2025.", unite: "%", dec: 1, parts: [{ nom: "Sinistres", c: "cout" }, { nom: "Frais", c: "prix" }], rows: Q.branches.map(([nom, sp, co]) => ({ nom, v: [sp * 100, (co - sp) * 100] })) }, { source: `${SRC}. Pour 100 DT de primes acquises, avant réassurance.` }),
        p(`L'automobile coûte 103,0 DT pour 100 DT de prime. Pourtant, elle termine l'année avec ${M(A.branches.auto)} millions de bénéfice technique. L'explication tient en un mot : la durée. Les dossiers corporels attendent des années, et l'argent mis de côté rapporte pendant ce temps.`),
        p("La santé n'a pas cette chance. Les soins se remboursent en quelques semaines, les provisions sont faibles, et les placements ne peuvent presque rien compenser. Le même ratio de 103 % serait donc acceptable en automobile et inquiétant en santé."),
      ),
      section("net", "Brut ou net ?",
        reel("Le même portefeuille, après réassurance", "ASTREE, non-vie, 2025.", [["S/P net", "après part des réassureurs", pct(Q.spNet, 1)], ["Taux de frais net", "après commissions reçues", pct(FRAIS_NET, 1)], ["Combiné net", "86,1 + 17,0", pct(Q.spNet + FRAIS_NET, 1), true]]),
        p(`De ${pct(Q.combine, 0)} à ${pct(Q.spNet + FRAIS_NET, 0)} : faut-il renvoyer le réassureur ? Regardons ce qui a été cédé : surtout de l'incendie et du transport, dont les sinistres ont été rares en 2025. La compagnie a donc abandonné de bonnes primes et gardé l'automobile et la santé. Une année de catastrophe, l'écart s'inverserait.`),
        liste("**Brut** : la qualité des contrats vendus.", "**Net** : ce que supportent vraiment les actionnaires.", "**L'écart** : le prix de la tranquillité, cette année-là."),
        p(`Le [[taux-cession]] complète l'image : ${pct(Q.cession, 1)} des primes non-vie d'ASTREE vont aux réassureurs.`),
      ),
      section("roe", "Ce que gagnent les actionnaires",
        p("La rentabilité des capitaux propres, ou [[roe]], compare le bénéfice à l'argent des actionnaires. Pour comprendre d'où elle vient, on la coupe en deux."),
        formule("ROE", "×", "marge nette", "rotation des capitaux"),
        reel("Le ROE d'ASTREE en deux morceaux", "Avec les capitaux propres moyens.", [["Marge nette", "34,8 ÷ 275,6 de primes", pct(MARGE, 1)], ["Rotation", "275,6 ÷ 194,2", nb(ROTATION, 2)], ["ROE", "12,6 % × 1,42", pct(MARGE * ROTATION, 1), true]], "Lecture : 100 DT de prime laissent 12,6 DT ; 1 DT de capital porte 1,42 DT de prime."),
        p("Deux compagnies peuvent afficher le même ROE pour des raisons opposées. L'une gagne beaucoup sur peu de contrats. L'autre gagne peu, avec beaucoup de primes pour peu de capital : c'est rentable, et plus fragile."),
        colonnes("Le ROE d'ASTREE progresse depuis trois ans", { alt: "ROE d'ASTREE de 2022 à 2025, capitaux propres moyens.", unite: "%", dec: 1, items: Q.roe.annees.map((a, i) => ({ nom: String(a), v: Q.roe.v[i]! * 100, c: "cie" })) }, { source: `${SRC}, capitaux propres moyens.` }),
        h3("Le rendement des placements"),
        reel("Combien rapporte un dinar placé ?", "ASTREE, 2025, toutes branches.", [["Produits nets", "63,8 − 3,7", `${M(PRODUITS)} MD`], ["Placements moyens", "(632,1 + 693,2) ÷ 2", `${M(ENCOURS)} MD`], ["Rendement", "60,1 ÷ 662,6", pct(PRODUITS / ENCOURS, 1), true]], "La page Benchmark affiche 6,1 % : elle ne retient que les produits inscrits dans les comptes techniques. Deux définitions, deux chiffres."),
      ),
      section("pieges", "Ce que les ratios cachent",
        h3("Le piège du mélange"),
        p("Voici deux compagnies fictives. Atlas est meilleure en automobile, et meilleure en incendie. Regardez pourtant la dernière ligne."),
        tableau("Meilleure partout, moins bonne au total", ["", "Atlas : primes", "Atlas : S/P", "Boréal : primes", "Boréal : S/P"], [["Automobile", "800", "80 %", "300", "84 %"], ["Incendie", "200", "30 %", "700", "35 %"], ["Total", "1 000", "70 %", "1 000", "49,7 %"]], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, primes en milliers de dinars." }),
        calcul("D'où vient la surprise ?", "Le total est une moyenne pondérée par les primes.", [["Atlas", "800 × 80 % + 200 × 30 %", "700"], ["Boréal", "300 × 84 % + 700 × 35 %", "497"]], "Atlas vend surtout de l'automobile, où le S/P est élevé chez tout le monde. Comparez donc les branches, jamais seulement le total."),
        h3("Quatre autres pièges"),
        tableau("Le ratio est bon, mais…", ["Ce que l'on voit", "Ce qu'il faut vérifier"], [["Un S/P en forte baisse", "Les provisions ont-elles été réduites ?"], ["Un S/P calculé sur les primes émises", "La compagnie grandit : les primes non acquises flattent le résultat"], ["Un taux de frais très bas", "Les réassureurs ont-ils versé de grosses commissions ? Des frais sont-ils passés en sinistres ?"], ["Un ROE spectaculaire", "Le capital est-il trop faible ? Un immeuble a-t-il été vendu ?"]], { largeurs: [42, 58] }),
        atelier("ratios", "Fabriquez une compagnie rentable", "Jouez sur les sinistres, les frais et le capital : le ROE réagit vite, dans les deux sens."),
      ),
      section("methode", "Comparer honnêtement",
        p("Avant de publier une comparaison, passez-la au filtre de cinq questions."),
        liste("Même **définition** : haut et bas du ratio identiques ?", "Même **année**, et au moins trois années de recul ?", "Même **métier** : vie, non-vie, takaful ?", "Même **niveau** : brut avec brut, net avec net ?", "Même **monnaie de comparaison** : des pourcentages, pas des millions ?"),
        tableau("Les ratios à retenir", ["Ratio", "Calcul", "Il répond à"], [["S/P", "sinistres ÷ primes acquises", "Le tarif est-il suffisant ?"], ["Taux de frais", "frais ÷ primes acquises", "La gestion est-elle économe ?"], ["Combiné", "S/P + frais", "Le métier gagne-t-il seul ?"], ["Taux de cession", "primes cédées ÷ primes émises", "Combien de risque est transféré ?"], ["Rendement", "produits nets ÷ placements", "L'argent travaille-t-il ?"], ["Couverture", "placements ÷ provisions", "Les promesses sont-elles gagées ?"], ["ROE", "résultat net ÷ capitaux propres", "Les actionnaires sont-ils payés ?"]], { largeurs: [22, 40, 38] }),
        erreur("Chercher le bon chiffre", "« Un bon ratio combiné, c'est combien ? »",
          ["95 %, partout et toujours", "Une branche longue supporte 103 %. Une branche courte a besoin de moins."],
          ["Cela dépend de la branche et de la durée", "Je compare avec les concurrents de la même branche, puis avec les années passées."]),
        p(`Un ratio manque à ce tableau, le plus surveillé de tous : la solvabilité. Elle mérite un chapitre entier, le chapitre ${numero("solvabilite")}.`),
      ),
    ],
    essentiel: [
      "Un ratio se cite toujours avec sa définition et son année.",
      "Combiné = S/P + frais. Sous 100 %, le métier gagne seul.",
      "Une branche longue supporte un combiné plus élevé qu'une branche courte.",
      "Brut : la qualité des contrats. Net : ce qui reste à la compagnie.",
      "ROE = marge nette × rotation des capitaux propres.",
      "Un total mélange les branches : comparez-les une par une.",
    ],
    exercices: [
      exo("Le ratio combiné", "Primes acquises : 80 MD. Sinistres : 58 MD. Frais : 18 MD. Quel est le ratio combiné ?", [["Combiné", 95, "%"]], "(58 + 18) ÷ 80 = 76 ÷ 80 = **95 %**."),
      exo("Sauvée par les placements ?", "Primes acquises : 50 MD, ratio combiné de 104 %, produits de placements alloués : 5 MD. Quel est le résultat technique, avant réassurance ?", [["Résultat", 3, "MD"]], "Perte du métier : 50 × 4 % = 2 millions. 5 − 2 = **3 millions de DT**."),
      exo("Décomposer un ROE", "Résultat net : 9 MD ; primes acquises : 120 MD ; capitaux propres moyens : 60 MD. Quelles sont la marge nette et le ROE ?", [["Marge nette", 7.5, "%"], ["ROE", 15, "%"]], "9 ÷ 120 = **7,5 %**.", "Rotation : 120 ÷ 60 = 2. 7,5 % × 2 = **15 %**."),
      exo("La moyenne pondérée", "Auto : 60 MD de primes, S/P de 85 %. Incendie : 40 MD, S/P de 35 %. Quel est le S/P global ?", [["S/P global", 65, "%"]], "60 × 85 % + 40 × 35 % = 51 + 14 = 65. 65 ÷ 100 = **65 %**."),
      exo("Acquises ou émises ?", "Primes émises : 100 MD ; primes acquises : 88 MD ; sinistres : 66 MD. Calculez le S/P juste, puis le S/P flatteur.", [["S/P juste", 75, "%"], ["S/P flatteur", 66, "%"]], "66 ÷ 88 = **75 %**.", "66 ÷ 100 = **66 %** : neuf points de différence, sans aucun sinistre de moins."),
    ],
    sources: [
      source("Comptes d'ASTREE", "états financiers au 31 décembre 2025, annexes 1 à 5, 9, 11 et 13, publiés par le CMF", URL_ASTREE),
      source("Ratios des compagnies", "page Benchmark de l'Observatoire, avec les définitions", "benchmark"),
      source("Ratios du marché", "FTUSA, rapport annuel 2025", "marche"),
    ],
  });
}
