/** Chapitre 17 : les placements. */
import { atelier, barres, calcul, chapitre, erreur, exo, FICTIF, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { ASTREE as A, URL_ASTREE } from "@/lib/cours/astree2025";
import { obligation } from "@/lib/cours/placements";
import { FTUSA25, TOTAL25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const P = A.portefeuille, M = (x: number) => x / 1e6;
const PRIX = obligation(1_000, 0.06, 0.08, 5), ANNUITE = PRIX - 1_000 / 1.08 ** 5, ANS = Array.from({ length: 11 }, (_, k) => 2 * k);

export function placements() {
  return chapitre("placements", {
    strates: [{ nom: "État et monétaire", v: 53, c: "pure" }, { nom: "Dépôts", v: 16, c: "secu" }, { nom: "Fonds", v: 10, c: "frais" }, { nom: "Actions", v: 9, c: "cout" }, { nom: "Autres", v: 12, c: "taxe" }],
    chapeau: "Entre la prime et le sinistre, l'argent travaille. Mais il est promis à quelqu'un : la loi dit donc où la compagnie peut le placer, et jusqu'à quelle limite. Ce chapitre ouvre le catalogue officiel.",
    objectifs: ["expliquer pourquoi l'assureur place des milliards ;", "lire le catalogue des actifs admis, avec ses planchers et ses plafonds ;", "calculer un taux de couverture ;", "mesurer l'effet d'une hausse des taux sur une obligation ;", "distinguer valeur comptable et valeur de marché."],
    ouverture: {
      titre: "Deux millions à placer avant midi",
      blocs: [
        p("Lundi, neuf heures. Une grande entreprise vient de payer sa prime annuelle : deux millions de dinars entrent sur le compte de la compagnie. Slim, qui gère les placements, reçoit trois appels dans la matinée."),
        p("Un promoteur lui propose un immeuble qui rapporterait 12 %. Un courtier en Bourse vante une action qui a doublé en deux ans. La banque offre un dépôt, sans histoire, bien moins généreux. Son collègue des sinistres, lui, pose une seule question : « Et si l'usine brûle en mars, on paie avec quoi ? »"),
        p("Slim n'a pas à choisir le placement qui rapporte le plus. Il doit choisir celui qui sera là le jour où l'assuré en aura besoin."),
      ],
      note: FICTIF,
    },
    sections: [
      section("role", "L'argent des autres",
        p(`À la fin de 2025, les assureurs tunisiens détenaient ${nb(TOTAL25.placements / 1000, 2)} milliards de dinars de placements. Ce trésor vient surtout des provisions techniques du chapitre ${numero("provisions")} : il appartient, en réalité, aux assurés et aux victimes.`),
        lignes("Les placements restent au-dessus des provisions", { alt: "Placements et provisions techniques du marché.", unite: "MD", dec: 0, x: FTUSA25.trois.annees, series: [{ nom: "Placements", c: "cie", v: FTUSA25.trois.placements }, { nom: "Provisions techniques", c: "cout", v: [8105.5, 8860.2, TOTAL25.provisions.total] }] }, { source: "Données réelles, millions de dinars. FTUSA, rapport annuel 2025, p. 38 à 40." }),
        p("Un bon placement d'assureur réunit quatre qualités. Aucun actif ne les possède toutes."),
        tableau("Quatre qualités à équilibrer", ["Qualité", "La question", "Ce qui la menace"], [["Sûreté", "Serai-je remboursé ?", "la faillite de l'émetteur"], ["Liquidité", "Puis-je vendre cette semaine ?", "un immeuble, une action non cotée"], ["Rendement", "Combien cela rapporte-t-il ?", "l'inflation, qui ronge les gains"], ["Durée", "L'argent revient-il au bon moment ?", "un placement trop long ou trop court"]], { largeurs: [18, 40, 42] }),
        p("La durée dépend de la branche. Un remboursement de soins se paie en quelques semaines, un accident corporel en plusieurs années, un contrat d'épargne après quinze ou vingt ans. L'argent de l'assurance vie peut donc partir loin ; celui de la santé doit rester à portée de main."),
      ),
      section("catalogue", "Le catalogue officiel",
        p("L'article 59 du code des assurances oblige la compagnie à inscrire ses provisions au passif et à les **représenter** à l'actif. Représenter, c'est montrer, en face de chaque dinar dû, un dinar bien placé : on parle de [[couverture]]. L'arrêté du 27 février 2001 donne la liste des actifs admis."),
        tableau("Les principaux actifs admis et leurs limites", ["Actif", "Par émetteur ou par bien", "Au total"], [
          ["Titres de l'État ou garantis par lui", "", "**20 % au moins**"], ["[[obligation|Emprunts obligataires]]", "", "50 % au plus"], ["Immobilier", "10 % par immeuble ; 5 % par société immobilière", "20 % au plus"], ["Actions cotées à Tunis", "10 % par société", "50 % au plus"], ["Fonds de placement ([[opcvm]])", "10 % par organisme", "50 % au plus"], ["SICAR et SICAF", "5 % par société", "10 % au plus"], ["Autres actions et valeurs", "5 % par émetteur", "20 % au plus"], ["Assureurs et réassureurs étrangers", "autorisation préalable", "50 % au plus"], ["Dépôts et marché monétaire", "", "50 % au plus"],
        ], { largeurs: [38, 38, 24], note: "Pourcentages du total des provisions techniques. Pour les actions et les parts de société, la compagnie ne dépasse pas non plus 30 % du capital de l'émetteur. Le siège social échappe à la limite de 10 % par immeuble. Arrêté du 27 février 2001, article 31, modifié en 2016." }),
        p("D'autres éléments peuvent s'ajouter, dans des limites propres : les avances sur contrats vie, les frais d'acquisition reportés jusqu'à 22 % des primes non acquises, les quittances de moins de trois mois jusqu'à 10 % des primes, les créances sur les fonds de garantie, et certaines lettres de garantie des réassureurs, avec l'accord du ministre des finances."),
        h3("La logique derrière les chiffres"),
        liste("**Un plancher pour l'État** : une base jugée sûre, que chaque compagnie doit détenir.", "**Un plafond par émetteur** : la faillite d'une seule entreprise ne doit pas emporter la compagnie. C'est la mutualisation, appliquée aux placements.", "**Un plafond par catégorie** : un krach immobilier ou boursier ne touche qu'une partie du portefeuille.", "**Un plafond de 30 % du capital** : l'assureur place, il ne dirige pas l'entreprise."),
      ),
      section("couverture", "Calculer la couverture",
        formule("Taux de couverture", "÷", "actifs admis", "provisions techniques"),
        p("Le piège se trouve dans le mot **admis**. Un actif peut exister, valoir cher, et ne compter que pour une partie."),
        tableau("La Compagnie du Cap doit 100 millions", ["Placement", "Valeur", "Limite", "Retenu", "Écarté"], [["Titres de l'État", "30", "20 au moins", "30", "0"], ["Obligations", "22", "50", "22", "0"], ["Immobilier", "23", "20", "20", "3"], ["Société Alpha, cotée", "11", "10", "10", "1"], ["Autres actions cotées", "7", "10 chacune", "7", "0"], ["Dépôts bancaires", "12", "50", "12", "0"], ["Total", "105", "", "101", "4"]], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, en millions de dinars." }),
        calcul("Couverte, mais de peu", "Provisions techniques : 100 millions de dinars.", [["Placements au bilan", "", "105 MD"], ["Part écartée", "3 + 1", "− 4 MD"], ["Actifs admis", "105 − 4", "101 MD"], ["Taux de couverture", "101 ÷ 100", pct(1.01), true]], "Au bilan, la marge semblait de 5 millions. Elle n'est que d'un million."),
        atelier("placements", "Votre portefeuille", "Répartissez les placements d'une compagnie qui doit 100 millions, et cherchez les règles que vous enfreignez."),
        reel("Le marché en 2025", "Placements et provisions techniques de l'ensemble des compagnies.", [["Placements", "", `${nb(TOTAL25.placements, 1)} MD`], ["Provisions techniques", "", `${nb(TOTAL25.provisions.total, 1)} MD`], ["Rapport", "11 152,7 ÷ 9 757,3", pct(TOTAL25.placements / TOTAL25.provisions.total, 1), true]], "Source : FTUSA, rapport annuel 2025, p. 38 à 40. Ce rapport porte sur tous les placements, pas seulement sur les actifs admis."),
      ),
      section("astree", "Dans le portefeuille d'une vraie compagnie",
        p("Les sociétés cotées publient le détail de leurs placements. Prenons ASTREE, l'une d'elles : nous garderons ses comptes de 2025 comme exemple jusqu'à la fin de cette partie."),
        barres("ASTREE prête surtout, et achète peu d'actions", { alt: "Placements d'ASTREE au 31 décembre 2025, valeur nette.", unite: "MD", dec: 1, items: [{ nom: "Bons du Trésor et créances négociables", v: M(P.etatEtCreances), c: "prix", fort: true }, { nom: "Dépôts bancaires", v: M(P.depots), c: "prix" }, { nom: "Fonds (OPCVM)", v: M(P.opcvm), c: "prix" }, { nom: "Actions et participations", v: M(P.actions), c: "prix" }, { nom: "Obligations", v: M(P.obligations), c: "prix" }, { nom: "Immobilier", v: M(P.immobilier), c: "prix" }, { nom: "Prêts et divers", v: M(P.prets), c: "prix" }] }, { source: `Données réelles, millions de dinars, valeur nette comptable. États financiers d'ASTREE au 31 décembre 2025, annexe 9. Total : ${nb(M(P.net), 1)} millions.` }),
        p(`Sur 100 dinars placés, ${nb(Math.round((P.etatEtCreances / P.net) * 100))} sont en bons du Trésor et créances négociables, ${nb(Math.round((P.depots / P.net) * 100))} en dépôts, ${nb(Math.round((P.actions / P.net) * 100))} en actions. Le document réunit les bons du Trésor et les autres titres négociables : on ne peut donc pas en déduire la part exacte de l'État.`),
        reel("Combien rapportent les placements du marché ?", "Produits nets de 2025, rapportés aux placements de fin d'année.", [["Produits nets", "", `${nb(TOTAL25.produitsPlacements, 1)} MD`], ["Placements", "31 décembre 2025", `${nb(TOTAL25.placements, 1)} MD`], ["Rendement", "739,8 ÷ 11 152,7", pct(TOTAL25.produitsPlacements / TOTAL25.placements, 2), true]], "Source : FTUSA, rapport annuel 2025, p. 40 et 41. Le même calcul donnait 6,08 % en 2023 et 6,30 % en 2024."),
        p("Un rendement se juge face à l'inflation. Un placement à 6,5 %, quand les prix montent de 5 %, enrichit réellement de 1,065 ÷ 1,05 − 1, soit **1,4 %** seulement."),
      ),
      section("taux", "Quand les taux montent",
        p("Une obligation est un prêt : l'émetteur verse un intérêt fixe, le coupon, puis rembourse. Rien de plus tranquille, si on la garde jusqu'au bout. Mais son prix bouge tous les jours."),
        calcul("Une obligation de 1 000 DT à 6 %", "Il reste cinq ans. Les nouvelles obligations rapportent maintenant 8 %.", [["Coupon annuel", "1 000 × 6 %", dt(60)], ["Cinq coupons, valeur actuelle", "60 × 3,9927", dt(ANNUITE, 2)], ["Remboursement, valeur actuelle", "1 000 ÷ 1,08⁵", dt(1_000 / 1.08 ** 5, 2)], ["Prix aujourd'hui", "somme", dt(PRIX, 2), true]], `Personne ne paie 1 000 DT un titre à 6 % quand on trouve mieux à côté. Celui qui doit vendre perd ${dt(1_000 - PRIX, 2)}.`),
        lignes("Plus l'échéance est loin, plus le prix tombe", { alt: "Prix d'une obligation à 6 % quand le marché exige 8 %, selon la durée restante.", unite: "DT", dec: 0, axe: "Années restantes", x: ANS, series: [{ nom: "Prix quand le marché exige 8 %", c: "cout", v: ANS.map((n) => obligation(1_000, 0.06, 0.08, n)) }, { nom: "Valeur remboursée", c: "taxe", tirets: true, v: ANS.map(() => 1_000) }] }, { note: "Calcul théorique, coupon annuel de 6 %, nominal de 1 000 DT." }),
        p("D'où la règle du métier : faire coïncider les dates. Des obligations qui arrivent à échéance quand les sinistres doivent être payés n'ont pas besoin d'être vendues, et leur baisse de prix ne coûte rien."),
      ),
      section("valeur", "Combien vaut le portefeuille ?",
        p("La norme comptable NC 31 suit une règle de prudence : on inscrit un placement à son **prix d'achat**. S'il perd de la valeur, on enregistre la perte par une provision. S'il en gagne, on attend de l'avoir vendu. La [[plus-value-latente]] existe, mais elle ne figure pas dans le résultat."),
        tableau("Trois actions achetées 100 000 DT chacune", ["Action", "Prix d'achat", "Valeur d'usage", "Provision", "Valeur au bilan"], [["Alpha", "100 000", "130 000", "0", "100 000"], ["Bêta", "100 000", "82 000", "18 000", "82 000"], ["Gamma", "100 000", "100 000", "0", "100 000"], ["Total", "300 000", "312 000", "18 000", "282 000"]], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, en dinars. Le gain d'Alpha ne compense pas la perte de Bêta." }),
        reel("La réserve discrète d'ASTREE", "Portefeuille au 31 décembre 2025, en millions de dinars.", [["Juste valeur", "annexe 9", nb(M(P.juste), 1)], ["Valeur nette au bilan", "annexe 9", `− ${nb(M(P.net), 1)}`], ["Plus-value latente", "720,8 − 693,2", nb(M(P.juste - P.net), 1), true]], "Source : états financiers 2025. Cette somme ne deviendra un bénéfice que si les actifs sont vendus à ce prix."),
        erreur("Confondre « placé » et « disponible »", "Une compagnie affiche 105 millions de placements pour 100 millions de provisions.",
          ["Tout va bien, elle est couverte", "Quarante millions sont en terrains et en actions non cotées : impossibles à vendre en un mois."],
          ["Je regarde la composition et les échéances", "Je compare ce qui est vendable rapidement aux sinistres à payer cette année."]),
      ),
      section("regimes", "Trois régimes particuliers",
        loi("Des portefeuilles séparés", "Arrêté du 27 février 2001, articles 30 à 32 et 31 bis", "code-assurances", undefined, ["**Vie et non-vie** : les actifs sont totalement séparés, achats, ventes et revenus compris. C'est le [[cantonnement]].", "**Contrats en unités de compte** : l'argent va dans les actifs choisis comme référence, évalués au prix du marché. Ils ne doivent pas reposer sur un seul type de placement.", "**Takaful** : des sukuk remplacent les obligations, dont 20 % au moins émis ou garantis par l'État ; les actions cotées doivent être approuvées par le comité de charia."]),
        p("Pourquoi séparer la vie ? Imaginez un hiver catastrophique en automobile. Sans cloison, l'épargne de vingt ans d'un retraité paierait des tôles froissées. Le cantonnement l'interdit."),
        p("La compagnie ne peut pas non plus retirer librement ces titres. Ils sont inscrits chez un intermédiaire agréé. Pour les retirer, il faut réemployer la même somme, ou prouver que les provisions ont baissé et obtenir une autorisation."),
      ),
    ],
    essentiel: [
      "Les placements viennent surtout des provisions : c'est l'argent des assurés.",
      "Sûreté, liquidité, rendement, durée : on équilibre, on ne maximise pas.",
      "Titres de l'État : 20 % au moins. Immobilier : 20 % au plus.",
      "Taux de couverture = actifs admis ÷ provisions techniques.",
      "Quand les taux montent, le prix des obligations baisse.",
      "Au bilan : prix d'achat moins les pertes ; les gains latents restent dehors.",
    ],
    exercices: [
      exo("Le plancher de l'État", "Une compagnie a 640 millions de provisions techniques. Combien doit-elle détenir au moins en titres de l'État ?", [["Minimum", 128, "MD"]], "640 × 20 % = **128 millions de DT**."),
      exo("L'immeuble de trop", "Provisions : 80 millions. Immobilier : 19 millions, réparti sur quatre immeubles de moins de 8 millions. Quelle part n'est pas admise ?", [["Part écartée", 3, "MD"]], "Plafond : 80 × 20 % = 16 millions. 19 − 16 = **3 millions** écartés."),
      exo("Le taux de couverture", "Placements au bilan : 482 millions, dont 14 non admis. Provisions : 450 millions. Quel est le taux de couverture ?", [["Taux", 104, "%"]], "482 − 14 = 468 millions admis. 468 ÷ 450 = **104 %**."),
      exo("Le prix d'une obligation", "Une obligation de 1 000 DT verse 70 DT par an. Il reste deux ans. Le marché exige 10 %. Quel est son prix ?", [["Prix", 947.93, "DT"]], `70 ÷ 1,10 = 63,64. (1 000 + 70) ÷ 1,21 = 884,30. Total : **${dt(obligation(1_000, 0.07, 0.1, 2), 2)}**.`),
      exo("Le rendement", "Placements au début de l'année : 480 millions ; à la fin : 520 millions. Produits nets : 33 millions. Quel est le rendement sur l'encours moyen ?", [["Rendement", 6.6, "%"]], "(480 + 520) ÷ 2 = 500. 33 ÷ 500 = **6,6 %**."),
    ],
    sources: [
      source("Code des assurances", "loi n° 92-24 du 9 mars 1992, article 59", "reglementation/code-assurances"),
      source("Représentation des provisions techniques", "arrêté du 27 février 2001, articles 29 à 36, modifié le 1er mars 2016", "reglementation/arrete-2001-02-27-art1"),
      source("Placements dans les entreprises d'assurance", "norme comptable NC 31", "reglementation/norme-31"),
      source("Placements et rendement du marché", "FTUSA, rapport annuel 2025, p. 38 à 41", "marche"),
      source("Comptes d'ASTREE", "états financiers au 31 décembre 2025, publiés par le CMF", URL_ASTREE),
    ],
  });
}
