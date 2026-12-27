/** Chapitre 21 : la solvabilité. */
import { atelier, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { ASTREE as A, RATIOS25 as Q, URL_ASTREE } from "@/lib/cours/astree2025";
import { constituee, exigence, JASMIN as J } from "@/lib/cours/solvabilite";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const E = exigence(J.nonVie, J.vie), C = constituee(J.fonds), md = (x: number, d = 1) => `${nb(x, d)} MD`;
const N = A.nonVie, SIN = -N.sinistres / 1e6, NET = (N.sinistres + N.sinistresCedes) / N.sinistres;
const VIE = { provisions: A.provisions.vie / 1e6, netProvisions: 1 - A.provisionsVieCedees / A.provisions.vie, capitaux: 0, netCapitaux: 1 };
const R = exigence({ primes: N.emises / 1e6, retenues: 1 - Q.cession, sinistres: SIN, netSinistres: NET }, VIE);
const RC = (A.passif.propresAvant - A.actif.incorporels) / 1e6;
const ANS = Array.from({ length: 11 }, (_, k) => k), MARGE = ANS.map((k) => C * 1.05 ** k), BESOIN = ANS.map((k) => E.total * 1.15 ** k), RUPTURE = ANS.find((k) => BESOIN[k]! > MARGE[k]!)!;
if (RUPTURE !== 8) throw new Error("Chapitre 21 : l'année de rupture du texte ne correspond plus au calcul.");

export function solvabilite() {
  return chapitre("solvabilite", {
    strates: [{ nom: "Marge exigée", v: 25, c: "cout" }, { nom: "Marge libre", v: 75, c: "secu" }],
    chapeau: "Les provisions paient les sinistres que l'on attend. Mais qui paie ceux que personne n'attendait ? La loi exige une réserve de plus : la marge de solvabilité.",
    objectifs: ["distinguer provisions et marge de solvabilité ;", "calculer la marge exigée en non-vie et en vie ;", "calculer la marge constituée ;", "mesurer l'effet de la réassurance et de la croissance ;", "savoir ce que peut faire l'autorité de contrôle."],
    ouverture: {
      titre: "Deux compagnies, une même tempête",
      blocs: [
        p("Une nuit de novembre, un orage noie une zone industrielle. Au petit matin, deux compagnies font leurs comptes. Chacune devra payer 12 millions de dinars de plus que prévu, réassurance déduite."),
        p("Chez la première, la directrice financière ouvre le bilan : 40 millions de capitaux propres. L'année sera mauvaise. Les clients seront payés, et l'on en reparlera à la prochaine réunion du conseil."),
        p("Chez la seconde, il y en a 9. Les tarifs étaient bons, les provisions étaient justes, les gestionnaires compétents. **Il manquait seulement de quoi supporter l'imprévu.** Douze moins neuf : trois millions que personne ne possède."),
      ],
      note: FICTIF,
    },
    sections: [
      section("coussin", "Le troisième rempart",
        p(`Une promesse d'assurance est protégée trois fois. Les **provisions** couvrent les engagements estimés (chapitre ${numero("provisions")}). Les **placements** leur donnent une contrepartie réelle (chapitre ${numero("placements")}). La [[marge-solvabilite]] couvre l'erreur : un tarif trop bas, une catastrophe, un krach.`),
        etapes("Qui paie quand cela tourne mal ?", { etapes: [
          { t: "Les primes de l'année", x: "Elles paient les sinistres ordinaires.", c: "prix" },
          { t: "Les provisions et leurs placements", x: "Ils paient les sinistres déjà survenus.", c: "cie" },
          { t: "Les réassureurs", x: "Ils prennent leur part des gros sinistres.", c: "taxe" },
          { t: "La marge de solvabilité", x: "Elle absorbe ce que rien d'autre n'a couvert.", c: "cout" },
        ] }, { note: "Au-delà, il ne reste que les actionnaires, s'ils acceptent d'apporter de l'argent." }),
        p("Deux nombres se comparent. La marge **exigée** dépend des affaires de la compagnie. La marge **constituée** dépend de ses capitaux propres. La seconde doit dépasser la première, à tout moment."),
      ),
      section("nonvie", "La marge exigée en non-vie",
        p("La loi propose deux calculs et retient **le plus élevé**. Le premier part des primes, le second des sinistres. Une compagnie qui vend trop bon marché a peu de primes, mais beaucoup de sinistres : le second calcul la rattrape."),
        formule("Par les primes", "×", "20 %", "primes émises", "part conservée"),
        formule("Par les sinistres", "×", "25 %", "charge moyenne", "part conservée"),
        loi("Le calcul légal", "Code des assurances, article 58 bis, a", "code-assurances", undefined, ["Primes émises et acceptées, sans impôts ni annulations.", "Charge annuelle moyenne des sinistres sur les **trois derniers exercices** ; sept pour l'assurance crédit.", "La part conservée après réassurance compte **au minimum pour 50 %**."]),
        calcul("La compagnie Jasmin, non-vie", "Primes : 60 MD, dont 60 % conservés. Sinistres moyens : 44 MD, dont 75 % conservés.", [["Par les primes", "20 % × 60 × 60 %", md(E.primes)], ["Par les sinistres", "25 % × 44 × 75 %", md(E.sinistres, 2)], ["Marge exigée", "le plus élevé", md(E.nonVie, 2), true]]),
      ),
      section("vie", "La marge exigée en vie",
        p("En assurance vie, le danger vient de deux côtés : l'épargne à rendre, et les décès trop nombreux. La loi additionne donc deux montants."),
        formule("Vie", "+", "4 % des provisions", "3 ‰ des capitaux sous risque"),
        p("Les [[capitaux-sous-risque]] sont les capitaux assurés moins la provision mathématique : ce que la compagnie perdrait vraiment si tous les assurés mouraient demain. Ici encore, la réassurance allège le calcul, avec deux planchers : 85 % pour les provisions, 50 % pour les capitaux."),
        calcul("La compagnie Jasmin, vie et total", "Provisions : 90 MD, conservées à 95 %. Capitaux sous risque : 800 MD, conservés à 40 % seulement.", [["Sur les provisions", "4 % × 90 × 95 %", md(E.provisions, 2)], ["Sur les capitaux", "3 ‰ × 800 × 50 %", md(E.capitaux, 2)], ["Marge exigée en vie", "3,42 + 1,20", md(E.vie, 2)], ["Total avec la non-vie", "8,25 + 4,62", md(E.total, 2), true]], "Le plancher joue : 40 % sont conservés, 50 % sont comptés."),
      ),
      section("constituee", "La marge constituée",
        p("De l'autre côté de la balance, la loi dit ce qui compte et ce qui ne compte pas."),
        tableau("Ce qui entre dans la marge", ["Compte", "Ne compte pas"], [["Le capital versé, et la moitié du capital non encore versé", "Les actifs incorporels : logiciels, fonds de commerce"], ["Les réserves légales, statutaires et facultatives", "Les pertes, à déduire"], ["Les bénéfices reportés", "Les provisions techniques : elles appartiennent aux assurés"], ["Certaines plus-values, après accord du CGA", "Les plus-values sans cet accord"]], { largeurs: [50, 50], note: "Code des assurances, article 58. En takaful, une provision d'équilibrage peut s'ajouter." }),
        calcul("La marge constituée de Jasmin", "En millions de dinars.", [["Capital versé", "", "15"], ["Moitié du capital non versé", "5 × 50 %", "2,5"], ["Réserves et report", "9 + 1", "10"], ["Actifs incorporels", "", "− 1,5"], ["Marge constituée", "", md(C), true]], `26 ÷ 12,87 : la marge constituée vaut **${nb(C / E.total, 2)} fois** la marge exigée.`),
        p("Pourquoi écarter les logiciels ? Parce qu'on ne paie pas un assuré avec un logiciel. La marge ne retient que ce qui pourrait servir le jour où tout va mal."),
      ),
      section("astree", "Sur des comptes réels",
        p("Terminons l'étude d'ASTREE. Les comptes publiés permettent une **estimation**, avec deux limites. Les capitaux sous risque ne sont pas publiés. Et la moyenne des sinistres demande trois années : nous prenons 2025 seule."),
        reel("La marge exigée, estimée", "ASTREE, 2025, en millions de dinars.", [["Par les primes", "20 % × 190,9 × 71,1 %", nb(R.primes, 1)], ["Par les sinistres", "25 % × 125,2 × 91,7 %", nb(R.sinistres, 1)], ["Non-vie", "le plus élevé", nb(R.nonVie, 1)], ["Vie, provisions seules", "4 % × 272,6 × 99,3 %", nb(R.provisions, 1)], ["Total estimé", "", nb(R.total, 1), true]]),
        reel("La marge constituée, estimée", "ASTREE, 2025, en millions de dinars.", [["Capitaux propres, avant résultat", "bilan", nb(A.passif.propresAvant / 1e6, 1)], ["Actifs incorporels", "bilan", `− ${nb(A.actif.incorporels / 1e6, 1)}`], ["Marge constituée", "", nb(RC, 1)], ["Rapport", `${nb(RC, 1)} ÷ ${nb(R.total, 1)}`, `${nb(RC / R.total, 1)} fois`, true]], "La page Benchmark affiche 4,3 fois : faute de trois années lues, elle s'en tient à la méthode des primes. Le chiffre officiel appartient à la compagnie et au CGA."),
        h3("Combien vaut la réassurance ?"),
        p(`Sans réassurance, le calcul par les primes donnerait 20 % × 190,9, soit ${md(0.2 * N.emises / 1e6)}, au lieu de ${md(R.primes)}. Onze millions de différence : le réassureur ne vend pas seulement une protection, il **libère du capital**. C'est ce qu'annonçait le chapitre ${numero("reassurance")}. Le plancher de 50 % évite l'abus : on ne peut pas tout céder et ne plus rien garder.`),
      ),
      section("croissance", "Grandir coûte du capital",
        p("Jasmin couvre deux fois la marge exigée. Est-elle donc tranquille ? Supposons que ses affaires grandissent de 15 % par an, et sa marge de 5 % seulement, parce qu'elle distribue le reste."),
        lignes("Le jour où la croissance dévore la marge", { alt: "Marge constituée et marge exigée de Jasmin sur dix ans.", unite: "MD", dec: 0, min: 0, axe: "Années", x: ANS, series: [{ nom: "Marge exigée", c: "cout", v: BESOIN }, { nom: "Marge constituée", c: "prix", v: MARGE }] }, { note: "Exemple fictif : la marge exigée augmente de 15 % par an, la marge constituée de 5 %." }),
        p(`La huitième année, les courbes se croisent. Aucun accident, aucune perte : seulement des ventes brillantes et des bénéfices distribués. Trois remèdes existent : garder les bénéfices, augmenter le capital, ou céder davantage.`),
        atelier("solvabilite", "Votre compagnie tiendrait-elle ?", "Réglez les primes, la réassurance et le capital, puis ajoutez une catastrophe."),
      ),
      section("controle", "Quand la marge ne suffit plus",
        p("Le CGA reçoit des états tous les trois mois et un compte rendu annuel. Ses contrôleurs peuvent venir sur place à tout moment ; le secret professionnel ne leur est pas opposable. Si une compagnie manque à ses obligations, les réponses montent par degrés."),
        etapes("De l'avertissement au retrait", { etapes: [
          { t: "Avertissement, puis blâme", x: "Décidés par le CGA et portés devant le conseil d'administration.", c: "prix" },
          { t: "Mise sous surveillance", x: "La compagnie exécute un plan de redressement, suivi par le CGA.", c: "cie" },
          { t: "Administrateur provisoire", x: "Un juge peut remplacer la direction, à la demande du ministre des Finances.", c: "cout" },
          { t: "Transfert d'office des contrats, ou retrait de l'agrément", x: "Décidés par le ministre, sur avis du CGA. Les contrats peuvent passer à une autre compagnie.", c: "cout" },
        ] }, { source: "Code des assurances, articles 82, 83, 86 et 87." }),
        p("Un [[administrateur-provisoire]] n'arrive pas pour punir. Il conserve le patrimoine de la compagnie, donc l'argent des assurés, le temps de la redresser."),
        h3("Et ailleurs ?"),
        p("Le calcul tunisien repose sur des volumes : primes, sinistres, provisions. Il est simple et vérifiable. Mais il traite de la même façon un portefeuille d'obligations d'État et un portefeuille d'actions. L'Union européenne applique depuis 2016 un régime fondé sur les risques, appelé Solvabilité II, plus fin et beaucoup plus lourd à calculer."),
        erreur("Confondre provisions et marge", "« Nous avons 200 millions de provisions, nous sommes solides. »",
          ["Les provisions sont une réserve de sécurité", "Elles sont une dette : cet argent est déjà promis aux assurés."],
          ["La solidité se lit dans les capitaux propres", "Ils restent quand toutes les promesses sont tenues."]),
        liste("**Capital minimum** d'une société anonyme : 10 millions de dinars, versés en entier.", "**3 millions** pour une société qui ne pratique qu'une seule catégorie d'assurance.", "**Fonds commun d'une mutuelle** : au moins 1,5 million de dinars."),
        p("Ces trois seuils sont ceux des articles 54 et 57 du code. Ils ouvrent la porte du métier ; la marge de solvabilité, elle, se vérifie toute la vie."),
        p(`La partie consacrée à la compagnie s'achève ici. Le chapitre ${numero("marche")} change d'échelle : après une compagnie, le marché entier.`),
      ),
    ],
    essentiel: [
      "Les provisions couvrent le prévu, la marge couvre l'imprévu.",
      "Non-vie : 20 % des primes ou 25 % des sinistres, le plus élevé.",
      "Vie : 4 % des provisions plus 3 ‰ des capitaux sous risque.",
      "La réassurance réduit la marge exigée, avec un plancher.",
      "Croître vite sans garder ses bénéfices épuise la marge.",
      "Les sanctions vont de l'avertissement au retrait de l'agrément.",
    ],
    exercices: [
      exo("Par les primes", "Primes émises : 90 MD, dont 45 % cédés. Quelle marge exige le calcul par les primes ?", [["Marge", 9.9, "MD"]], "Part conservée : 55 %, au-dessus du plancher.", "20 % × 90 × 55 % = **9,9 millions de DT**."),
      exo("Le plancher", "Primes émises : 30 MD, dont 80 % cédés. Même question.", [["Marge", 3, "MD"]], "Part conservée : 20 %, donc le plancher de 50 % s'applique.", "20 % × 30 × 50 % = **3 millions de DT**."),
      exo("Le plus élevé", "Avec les primes de l'exercice 1, la charge moyenne des sinistres est de 72 MD, conservée à 60 %. Quelle est la marge exigée ?", [["Marge exigée", 10.8, "MD"]], "25 % × 72 × 60 % = 10,8. C'est plus que 9,9 : on retient **10,8 millions de DT**."),
      exo("En assurance vie", "Provisions mathématiques : 150 MD, sans réassurance. Capitaux sous risque : 1 000 MD, conservés à 70 %. Quelle est la marge exigée ?", [["Marge exigée", 8.1, "MD"]], "4 % × 150 = 6. 3 ‰ × 1 000 × 70 % = 2,1.", "6 + 2,1 = **8,1 millions de DT**."),
      exo("Constituée", "Capital versé : 20 MD ; réserves : 14 MD ; pertes reportées : 3 MD ; logiciels : 2 MD. Quelle est la marge constituée ? Combien de fois couvre-t-elle 14,5 MD ?", [["Marge constituée", 29, "MD"], ["Couverture", 2, ""]], "20 + 14 − 3 − 2 = **29 millions de DT**.", "29 ÷ 14,5 = **2 fois**."),
    ],
    sources: [
      CODE("articles 54, 57, 58, 58 bis, 59, 60, 82, 83, 86 et 87"),
      source("Comptes d'ASTREE", "états financiers au 31 décembre 2025, publiés par le CMF", URL_ASTREE),
      source("Marge des autres compagnies", "estimations de l'Observatoire, avec leur méthode", "benchmark"),
      source("Rapport annuel au CGA", "règlement CGA n° 1 de 2021", "reglementation/reglement-2021-1"),
    ],
  });
}
