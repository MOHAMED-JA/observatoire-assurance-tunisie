/** Chapitre 16 : les provisions techniques. */
import { atelier, barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, formule, h3, liste, loi, p, section, source, tableau, triangle } from "@/lib/cours/rediger";
import { chainLadder, ppna, TRIANGLE } from "@/lib/cours/provisions";
import { TOTAL25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const C = chainLadder(TRIANGLE), an = (i: number) => String(2022 + i), DOSSIERS = 1500, IBNR = C.total - DOSSIERS;
const P = TOTAL25.provisions, f = C.facteurs;
const CONTRATS = [["Contrat A", "1er janvier", 1_200, 365], ["Contrat B", "1er juillet", 1_460, 184], ["Contrat C", "1er décembre", 730, 31]] as const;
const RESTE = CONTRATS.map((c) => Math.round(ppna(c[2], c[3]))), PPNA = RESTE.reduce((a, b) => a + b, 0);

export function provisions() {
  return chapitre("provisions", {
    strates: [{ nom: "Autres", v: 3, c: "frais" }, { nom: "Mathématique", v: 51, c: "pure" }, { nom: "Sinistres à payer", v: 37, c: "cout" }, { nom: "Primes non acquises", v: 9, c: "secu" }],
    chapeau: "Le 31 décembre, à minuit, la caisse est pleine. Presque rien de cet argent n'appartient à la compagnie. Ce chapitre apprend à compter ce qu'elle doit, y compris pour des accidents dont personne ne lui a encore parlé.",
    objectifs: ["calculer une provision pour primes non acquises ;", "évaluer un sinistre à payer dossier par dossier ;", "construire un triangle et en tirer les IBNR ;", "savoir quand ajouter une provision pour risques en cours ;", "reconnaître une provision insuffisante."],
    ouverture: {
      titre: "L'accident du 29 décembre",
      blocs: [
        p("Le 29 décembre, vers 19 heures, une camionnette glisse sur la route de Zaghouan et renverse un cycliste. Fracture de la jambe, ambulance, constat des gendarmes. L'assuré appellera sa compagnie le 6 janvier : il y avait les fêtes."),
        p("Le 31 décembre, Rym arrête les comptes de cette compagnie. Son ordinateur affiche 4 212 sinistres ouverts en automobile. Celui du cycliste n'y est pas. Pourtant, l'accident a déjà eu lieu, et la compagnie le doit déjà."),
        p("Rym le sait, sans connaître ni le nom du cycliste ni la route. Chaque année, au début de janvier, des accidents de décembre arrivent. Reste à calculer combien."),
      ],
      note: FICTIF,
    },
    sections: [
      section("dette", "Une dette, pas une réserve",
        p("L'assureur encaisse avant de payer. À la clôture, il a donc des engagements : terminer les contrats en cours, régler les sinistres survenus, tenir les promesses de l'assurance vie. Il les inscrit au passif du bilan, sous le nom de [[provisions-techniques]]."),
        tableau("Les grandes provisions techniques", ["Provision", "La question à laquelle elle répond", "2025, en MD"], [
          ["Mathématique", "Que faut-il garder pour les contrats vie ?", nb(P.mathematique, 1)], ["Sinistres à payer", "Que coûteront les sinistres déjà survenus ?", nb(P.sapNonVie + P.sapVie, 1)], ["Primes non acquises", "Quelle part des primes concerne l'an prochain ?", nb(P.ppna, 1)], ["Participation aux bénéfices", "Que doit-on encore distribuer aux assurés ?", nb(P.participationVie + P.participationNonVie, 1)], ["Égalisation, équilibrage, autres", "Que garde-t-on pour les années extrêmes ?", nb(P.egalisation + P.autresVie + P.autresNonVie, 1)], ["Total", "", nb(P.total, 1)],
        ], { droite: [2], total: true, largeurs: [32, 48, 20], note: "Données réelles, en millions de dinars. FTUSA, rapport annuel 2025, p. 38." }),
        p(`Près de dix milliards de dinars : plus de deux années de primes. Une provision trop faible embellit le résultat aujourd'hui et le détruit demain. Une provision trop forte cache un bénéfice. Le chapitre ${numero("vie")} a déjà traité la provision mathématique ; voyons les autres.`),
      ),
      section("ppna", "Les primes non acquises",
        p("Un contrat d'un an signé le 1er décembre a consommé un seul mois à la clôture. Les onze autres appartiennent à l'exercice suivant : c'est la [[prime-non-acquise]]. La réglementation demande un calcul **contrat par contrat**, au prorata du temps, sur la prime commerciale."),
        formule("PPNA", "×", "prime", "jours restants ÷ 365"),
        tableau("Trois contrats au 31 décembre", ["Contrat", "Début", "Prime", "Jours courus", "Jours restants", "PPNA"], [...CONTRATS.map((c, i) => [c[0], c[1], nb(c[2]), nb(c[3]), nb(365 - c[3]), nb(RESTE[i]!)]), ["Total", "", nb(3_390), "", "", nb(PPNA)]], { droite: [2, 3, 4, 5], total: true, note: "Exemple fictif, en dinars, année de 365 jours." }),
        calcul("La prime acquise de l'année", "Provision au début de l'année : 1 000 DT.", [["Primes émises", "", dt(3_390)], ["Provision du début, reprise", "", `+ ${dt(1_000)}`], ["Provision de fin, constituée", "tableau précédent", `− ${dt(PPNA)}`], ["Primes acquises", `3 390 + 1 000 − ${nb(PPNA)}`, dt(4_390 - PPNA), true]], "C'est cette prime acquise, et non la prime émise, qui se compare aux sinistres."),
        h3("Quand la prime ne suffit pas"),
        p("Et si le tarif est trop bas ? La part de prime mise de côté ne paiera pas les sinistres de l'an prochain. La réglementation prévoit alors une [[risques-en-cours|provision pour risques en cours]]. On rapporte les sinistres et les frais aux primes, sur les deux dernières années. Si le résultat dépasse 100 %, on ajoute la différence."),
        calcul("Une branche déficitaire", "Primes non acquises : 2 millions de DT. Sinistres et frais sur deux ans : 11,5 millions. Primes : 10 millions.", [["Rapport", "11,5 ÷ 10", pct(1.15)], ["Insuffisance", "115 % − 100 %", pct(0.15)], ["Provision à ajouter", "2 000 000 × 15 %", dt(300_000), true]], "Calcul simplifié pour l'apprentissage."),
      ),
      section("sap", "Les sinistres à payer",
        p("La [[sap]] est la plus grosse provision des branches non-vie, et la plus difficile. Elle couvre tout ce qui reste à payer pour des accidents **déjà survenus**, connus ou non."),
        loi("Comment l'évaluer ?", "Arrêté du 27 février 2001, articles 21 à 24", "arrete-2001-02-27-art1", undefined, ["Dossier par dossier, au coût final prévisible.", "Sans déduire les recours ni la part des réassureurs.", "En automobile, les dommages corporels se calculent dossier par dossier. Pour les dommages matériels, on compare trois méthodes et on garde **la plus élevée**.", "On ajoute les sinistres survenus mais non déclarés.", "On ajoute les frais de gestion des sinistres : au moins 5 %."]),
        calcul("Un dossier corporel", "Le cycliste de Zaghouan, un an plus tard.", [["Coût estimé", "soins, incapacité, préjudices", dt(38_000)], ["Déjà payé", "avance sur les soins", `− ${dt(9_000)}`], ["Reste à payer", "38 000 − 9 000", dt(29_000)], ["Frais de gestion", "29 000 × 5 %", dt(1_450)], ["Provision du dossier", "29 000 + 1 450", dt(30_450), true]], "À chaque nouvelle information, expertise ou jugement, le gestionnaire révise l'estimation."),
        p("Quand un dossier se termine, on compare. S'il a coûté moins que la provision, on parle de **boni** ; plus, de **mali**. Des malis répétés, année après année, signalent une compagnie qui sous-estime ses dettes."),
      ),
      section("ibnr", "Les IBNR, pas à pas",
        p("Comment provisionner des accidents que l'on ne connaît pas ? En regardant le passé. Les [[ibnr]], de l'anglais « incurred but not reported », se calculent à partir d'un [[triangle]] : une ligne par année d'accident, une colonne par année écoulée."),
        h3("Étape 1 : ranger les paiements"),
        triangle("Paiements cumulés au 31 décembre 2025", { alt: "Triangle de paiements cumulés.", coin: "Accidents de", cols: ["1 an", "2 ans", "3 ans", "4 ans"], rows: TRIANGLE.map((r, i) => ({ nom: an(i), v: [0, 1, 2, 3].map((j) => r[j] ?? null), vus: r.length })) }, { source: "Exemple fictif, en milliers de dinars. Les cases vides sont l'avenir." }),
        p("Lisez la première ligne. Pour les accidents de 2022, la compagnie a payé 1 000 la première année, 1 640 au bout de deux ans, 1 953 au bout de quatre. On suppose que, au bout de quatre ans, tout est réglé."),
        h3("Étape 2 : mesurer le rythme"),
        p("De combien les paiements grossissent-ils d'une colonne à la suivante ? On additionne les années connues dans **les deux** colonnes, puis on divise. De 1 à 2 ans, par exemple : 1 640 + 1 700 + 1 940 = 5 280, et 1 000 + 1 100 + 1 200 = 3 300."),
        calcul("Les facteurs de développement", "Combien de fois plus, d'une année à la suivante ?", [["De 1 à 2 ans", "5 280 ÷ 3 300", nb(f[0]!, 2)], ["De 2 à 3 ans", "3 841 ÷ 3 340", nb(f[1]!, 2)], ["De 3 à 4 ans", "1 953 ÷ 1 860", nb(f[2]!, 2)]], "Lecture : entre la première et la deuxième année, les paiements augmentent de 60 %."),
        h3("Étape 3 : compléter le triangle"),
        p("On multiplie chaque dernière valeur connue par les facteurs suivants. Pour 2024 : 1 940 × 1,15 = 2 231, puis 2 231 × 1,05 = 2 343."),
        triangle("Le triangle complété", { alt: "Triangle complété.", coin: "Accidents de", cols: ["1 an", "2 ans", "3 ans", "4 ans"], rows: C.complet.map((r, i) => ({ nom: an(i), v: r.map(Math.round), vus: TRIANGLE[i]!.length })) }, { source: "En milliers de dinars. Les cases colorées sont des estimations." }),
        h3("Étape 4 : lire la provision"),
        tableau("Ce qui reste à payer", ["Accidents de", "Coût final estimé", "Déjà payé", "Reste à payer"], [...C.ultimes.map((u, i) => [an(i), nb(Math.round(u)), nb(TRIANGLE[i]!.at(-1)!), nb(Math.round(C.restes[i]!))]), ["Total", nb(Math.round(C.ultimes.reduce((a, b) => a + b, 0))), nb(TRIANGLE.reduce((s, r) => s + r.at(-1)!, 0)), nb(Math.round(C.total))]], { droite: [1, 2, 3], total: true, note: "En milliers de dinars, arrondis ; les totaux sont calculés avant arrondi." }),
        calcul("Des dossiers aux IBNR", "Les gestionnaires ont provisionné 1 500 milliers de dinars dans les dossiers ouverts.", [["Reste à payer estimé", "triangle", `${nb(Math.round(C.total))} milliers`], ["Provisions des dossiers", "", `− ${nb(DOSSIERS)} milliers`], ["IBNR", `${nb(Math.round(C.total))} − ${nb(DOSSIERS)}`, `${nb(Math.round(IBNR))} milliers`, true], ["Frais de gestion", `${nb(Math.round(C.total))} × 5 %`, `${nb(Math.round(C.total * 0.05))} milliers`]], "Ces IBNR couvrent les accidents inconnus, comme celui du cycliste, et l'insuffisance éventuelle des dossiers connus."),
        atelier("ibnr", "Votre triangle", "Modifiez un paiement et regardez la provision bouger."),
      ),
      section("limites", "Garder l'esprit critique",
        p("Cette méthode, appelée « chain ladder », repose sur une seule hypothèse : l'avenir ressemblera au passé. Elle se trompe chaque fois que quelque chose change."),
        liste("**L'inflation accélère** : les pièces et les soins coûtent plus cher, les facteurs sont trop bas.", "**Les règlements accélèrent** : la première colonne grossit, et le coût final paraît exagéré.", "**La loi change** : un nouveau barème modifie les dossiers ouverts.", "**Un sinistre exceptionnel** déforme une ligne : on le retire et on l'évalue à part."),
        erreur("Appliquer les facteurs sans regarder le triangle", "2023 affiche un paiement énorme la deuxième année.",
          ["Le logiciel a calculé, je recopie", "Un seul accident grave a gonflé le facteur ; toutes les années suivantes seront surestimées."],
          ["Je cherche d'abord pourquoi", "J'isole le sinistre exceptionnel, je recalcule, et j'écris ma décision."]),
        p("Un actuaire indépendant refait ces calculs pour les commissaires aux comptes, et son rapport est remis au CGA dans les six mois suivant la clôture. Le modèle de rapport demande au moins dix années d'historique. L'actuaire ne doit pas avoir travaillé pour la même compagnie au cours des trois années précédentes."),
      ),
      section("autres", "Lisser les années extrêmes",
        p("Certains risques sont calmes neuf ans sur dix. La dixième année, ils explosent. La réglementation impose de mettre de côté une partie des bons résultats."),
        etapes("Deux provisions d'égalisation", { etapes: [
          { t: "Crédit et caution", x: "75 % de l'excédent technique, jusqu'à 150 % des primes les plus fortes des cinq dernières années.", c: "prix" },
          { t: "Grêle", x: "75 % de l'excédent, jusqu'à 200 % des primes.", c: "cie" },
        ] }, { source: "Arrêté du 27 février 2001, articles 24 et 25." }),
        barres("Près de neuf dixièmes des provisions tiennent en deux lignes", { alt: "Provisions techniques du marché, 2025.", unite: "MD", dec: 0, items: [{ nom: "Mathématiques", v: P.mathematique, c: "prix" }, { nom: "Sinistres à payer", v: P.sapNonVie + P.sapVie, c: "cout" }, { nom: "Primes non acquises", v: P.ppna, c: "cie" }, { nom: "Autres", v: P.total - P.mathematique - P.sapNonVie - P.sapVie - P.ppna, c: "taxe" }] }, { source: `Données réelles, 2025, en millions de dinars. FTUSA, rapport annuel, p. 38. Les deux premières lignes : ${nb(((P.mathematique + P.sapNonVie + P.sapVie) / P.total) * 100, 1)} % du total.` }),
        p("Tout cet argent n'attend pas dans un coffre. Il est placé, selon des règles strictes : c'est le sujet du chapitre " + numero("placements") + "."),
      ),
    ],
    essentiel: [
      "Les provisions techniques sont des dettes envers les assurés et les victimes.",
      "PPNA = prime × jours restants ÷ 365, contrat par contrat.",
      "Sinistres à payer : dossier par dossier, plus les IBNR, plus 5 % de frais au moins.",
      "Triangle : ranger, mesurer les facteurs, compléter, soustraire ce qui est payé.",
      "La méthode suppose que l'avenir ressemble au passé : vérifier avant d'y croire.",
      "Des malis répétés trahissent des provisions trop faibles.",
    ],
    exercices: [
      exo("La prime non acquise", "Un contrat d'un an à 1 095 DT a couru 120 jours au 31 décembre. Quelle est la provision ?", [["PPNA", 735, "DT"]], `1 095 × (365 − 120) ÷ 365 = 3 × 245 = **${dt(735)}**.`),
      exo("La prime acquise", "Primes émises : 900 000 DT. Provision au début : 310 000 DT ; à la fin : 350 000 DT. Quelle est la prime acquise ?", [["Prime acquise", 860_000, "DT"]], `900 000 + 310 000 − 350 000 = **${dt(860_000)}**.`),
      exo("Un facteur", "Accidents 2023 : 400 payés à 1 an, 600 à 2 ans. Accidents 2024 : 500 à 1 an, 750 à 2 ans. Quel est le facteur de 1 à 2 ans ? Pour 2025, 560 sont payés à 1 an : combien attendre à 2 ans ?", [["Facteur", 1.5, ""], ["Paiements à 2 ans", 840, ""]], "(600 + 750) ÷ (400 + 500) = **1,5**.", "560 × 1,5 = **840**."),
      exo("Les IBNR", "Le triangle estime le reste à payer à 2 400 000 DT. Les dossiers contiennent 1 950 000 DT. Quel est le montant des IBNR ? Et les frais de gestion à 5 % du reste à payer ?", [["IBNR", 450_000, "DT"], ["Frais de gestion", 120_000, "DT"]], `2 400 000 − 1 950 000 = **${dt(450_000)}**.`, `2 400 000 × 5 % = **${dt(120_000)}**.`),
      exo("Boni ou mali ?", "Un dossier était provisionné à 18 000 DT. Il se termine pour 21 500 DT. Quel est l'écart, et comment l'appelle-t-on ?", [["Écart", 3_500, "DT"]], `21 500 − 18 000 = **${dt(3_500)}** de plus que prévu : c'est un **mali**.`),
    ],
    sources: [
      CODE("articles 59 à 61"),
      source("Liste et calcul des provisions techniques", "arrêté du 27 février 2001, articles 1 à 28 ; norme NC 29", "reglementation/arrete-2001-02-27-art1"),
      source("Travaux de l'actuaire", "règlement du CGA n° 3-2018 et avenant du 4 novembre 2026", "reglementation/reglement-2018-3"),
      source("Provisions du marché", "FTUSA, rapport annuel 2025, p. 37 et 38", "marche"),
    ],
  });
}
