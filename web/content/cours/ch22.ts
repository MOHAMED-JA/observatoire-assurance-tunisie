/** Chapitre 22 : le marché tunisien. */
import { atelier, barres, chapitre, empile, erreur, etapes, exo, h3, lignes, liste, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import type { Marche } from "@/lib/cours/marche";
import { BRANCHES_MARCHE as B, COMPAGNIES25, STRUCTURE, tcam } from "@/lib/cours/pays2025";
import { COMPTE25, TOTAL25 as T } from "@/lib/cours/secteur2025";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const HAUSSE = B.total[1] - B.total[0], gain = (k: keyof typeof B) => B[k][1] - B[k][0], evol = (a: number, b: number) => b / a - 1;
const NOMS: [keyof typeof B, string][] = [["vie", "Assurance vie"], ["auto", "Automobile"], ["sante", "Santé"], ["incendie", "Incendie"], ["divers", "Risques divers"], ["autres", "Transport, crédit, agricole…"]];
const GROUPES = [["STAR", 482.8, 431.2], ["Maghrebia et Maghrebia Vie", 294.0 + 143.0, 268.6 + 128.4], ["COMAR et Hayett", 282.3 + 134.2, 270.6 + 112.3], ["GAT et GAT Vie", 289.9 + 89.6, 259.8 + 72.4], ["Assurances BIAT", 318.2, 279.6]] as const;
const D = (x: number) => (100 * x) / T.acquises;

export function marche(m: Marche) {
  const pr = m.primes.filter((x) => x.annee <= 2025), a = pr[0]!, z = pr.at(-1)!, ans = z.annee - a.annee, taux = tcam(a.v, z.v, ans);
  const pen = m.penetration.filter((x) => x.annee <= 2025), pa = pen[0]!, pz = pen.at(-1)!;
  return chapitre("marche", {
    strates: [{ nom: "Automobile", v: 39, c: "pure" }, { nom: "Vie", v: 32, c: "secu" }, { nom: "Santé", v: 15, c: "gain" }, { nom: "Le reste", v: 14, c: "frais" }],
    chapeau: `${nb(z.v / 1000, 1)} milliards de dinars de primes, vingt-trois assureurs, trois grandes branches. Derrière ces totaux, le marché change de visage, lentement et sûrement. Apprenons à le voir bouger.`,
    objectifs: ["mesurer une croissance sur une longue période ;", "trouver d'où vient la hausse d'une année ;", "distinguer grandir et gagner des parts ;", "expliquer l'écart entre deux rapports ;", "rédiger une note de marché en cinq phrases."],
    ouverture: {
      titre: "Le meilleur commercial de l'année",
      blocs: [
        p("Janvier, réunion annuelle. Karim affiche son graphique avec fierté : les ventes de son équipe ont augmenté de 7 %. Il attend les félicitations."),
        p("Au fond de la salle, la directrice pose une question. « Et le marché ? » Silence. Quelqu'un cherche dans le rapport : plus **11,1 %**. Karim regarde de nouveau sa courbe. Elle monte toujours. Mais il vient de comprendre que son équipe a reculé."),
        p("Un chiffre seul flatte ou inquiète sans raison. Pour savoir ce qu'il vaut, il faut le marché en face."),
      ],
      note: "Karim est un personnage imaginaire. Toutes les données du marché, dans ce chapitre, sont réelles et sourcées.",
    },
    sections: [
      section("temps", "Vingt-deux ans en une courbe",
        lignes("Les primes ont été multipliées par sept", { alt: "Primes totales du marché tunisien, de 2003 à 2025.", unite: "MD", dec: 0, min: 0, x: pr.map((x) => x.annee), series: [{ nom: "Primes émises", c: "prix", v: pr.map((x) => x.v) }] }, { source: "FTUSA, rapports annuels, en millions de dinars courants." }),
        p("Diviser la dernière valeur par la première donne 7,2. Pour obtenir un rythme annuel, on ne divise pas par vingt-deux : la croissance s'applique chaque année sur un montant déjà grandi. On utilise le [[taux-moyen]]."),
        reel("Le taux annuel moyen", "Primes de 2003 et de 2025.", [["Multiplication", `${nb(z.v, 1)} ÷ ${nb(a.v, 1)}`, nb(z.v / a.v, 2)], ["Racine 22e", "7,24 puissance 1/22", nb(1 + taux, 3)], ["Taux annuel moyen", "", pct(taux, 1), true]], "Vérification : 1,094 multiplié par lui-même vingt-deux fois redonne environ 7,2."),
        p(`Une partie de cette hausse vient de l'inflation : tout a coûté plus cher. Pour l'écarter, on compare les primes à la richesse du pays, elle aussi en dinars du moment. C'est le taux de pénétration. Il est passé de ${nb(pa.v, 2)} % en ${pa.annee} à ${nb(pz.v, 2)} % en ${pz.annee} : le progrès est réel, et beaucoup plus lent.`),
      ),
      section("moteurs", "D'où vient la croissance ?",
        p(`En 2025, le marché gagne ${nb(HAUSSE, 1)} millions de dinars. Qui les apporte ? On calcule la hausse de chaque branche, puis sa part dans la hausse totale : c'est sa [[contribution]].`),
        tableau("Les moteurs de 2025", ["Branche", "2024", "2025", "Hausse", "Évolution", "Contribution"], [...NOMS.map(([k, nom]) => [nom, nb(B[k][0], 1), nb(B[k][1], 1), nb(gain(k), 1), pct(evol(B[k][0], B[k][1]), 1), pct(gain(k) / HAUSSE, 0)]), ["Total", nb(B.total[0], 1), nb(B.total[1], 1), nb(HAUSSE, 1), pct(evol(B.total[0], B.total[1]), 1), "100 %"]], { droite: [1, 2, 3, 4, 5], total: true, largeurs: [30, 13, 13, 13, 14, 17], note: "FTUSA et CGA, rapports annuels 2025, en millions de dinars. Contributions arrondies." }),
        p(`L'assurance vie pèse moins du tiers du marché, et elle apporte ${pct(gain("vie") / HAUSSE, 0)} de sa hausse. L'automobile, plus lourde, en apporte ${pct(gain("auto") / HAUSSE, 0)}. Une branche contribue beaucoup quand elle est grande, quand elle va vite, ou les deux.`),
        empile("En dix ans, la vie a gagné treize points", { alt: "Répartition des affaires directes en 2015 et 2025.", unite: "%", dec: 0, parts: [{ nom: "Vie", c: "cie" }, { nom: "Automobile", c: "prix" }, { nom: "Santé", c: "cout" }, { nom: "Autres", c: "taxe" }], rows: ([["2015", STRUCTURE.tn2015], ["2025", STRUCTURE.tn]] as const).map(([nom, s]) => ({ nom, v: [s[0], s[1], s[2], s[3] + s[4]] })) }, { source: "FTUSA, calculs de l'Observatoire, en % des affaires directes." }),
        p("L'automobile grandit toujours en dinars, mais recule en part. Les deux phrases sont vraies ensemble. Au niveau mondial, la vie dépasse 40 % des primes, rappelle le CGA : la transition tunisienne n'est donc pas terminée."),
      ),
      section("parts", "Grandir ou gagner des parts",
        p("La [[part-marche]] est le poids d'une compagnie dans le total. Elle ne progresse que si la compagnie va **plus vite que le marché**."),
        tableau("Les dix premières compagnies en 2025", ["Compagnie", "Primes, MD", "Évolution", "Part 2025", "Écart de part"], COMPAGNIES25.map(([nom, v, w]) => { const e = 100 * (v / B.total[1] - w / B.total[0]); return [nom, nb(v, 1), pct(v / w - 1, 1), pct(v / B.total[1], 1), `${e < 0 ? "−" : "+"} ${nb(Math.abs(e), 2)}`]; }), { droite: [1, 2, 3, 4], note: "CGA, rapport annuel 2025, annexe 1 ; parts calculées par l'Observatoire. Écart en points de pourcentage. Marché : + 11,1 %." }),
        p("Plusieurs compagnies ont vendu davantage et perdu du terrain. C'est la situation de Karim. Ce n'est pas forcément une faute : une compagnie peut refuser des contrats mal payés. Le chapitre " + numero("ratios") + " permet de trancher."),
        barres("Regroupées, les compagnies sœurs changent le classement", { alt: "Primes 2025 après regroupement avec la compagnie vie du même groupe.", unite: "MD", dec: 0, items: GROUPES.map(([nom, v]) => ({ nom, v, c: "cie" as const })) }, { source: "CGA, rapport annuel 2025, annexe 1. Addition simple des primes de la compagnie et de sa sœur spécialisée en vie." }),
        p("Certains groupes logent la vie dans une société séparée, d'autres vendent tout sous une seule enseigne. Comparer l'une avec l'autre sans les regrouper désavantage les premiers."),
        h3("Le bon marché"),
        p("Une part se calcule aussi dans une branche. La COTUNACE représente 0,3 % du marché total. Dans l'assurance crédit et export, elle en détient plus de la moitié. Avant d'écrire « petite compagnie », demandez-vous : petite sur **quel marché** ?"),
      ),
      section("resultat", "Le marché gagne-t-il de l'argent ?",
        reel("Cent dinars de prime acquise en 2025", "Ensemble du marché, vie et non-vie.", [["Prestations et provisions", "3 162,6 ÷ 4 167,9", `− ${nb(D(T.prestations), 1)}`], ["Frais", "991,8 ÷ 4 167,9", `− ${nb(D(T.frais), 1)}`], ["Placements, nets", "699,6 ÷ 4 167,9", `+ ${nb(D(T.financier), 1)}`], ["Réassurance", "288,8 ÷ 4 167,9", `− ${nb(D(-T.reassurance), 1)}`], ["Résultat technique", "424,4 ÷ 4 167,9", nb(D(T.technique), 1), true]], "FTUSA, rapport annuel 2025. Placements : après participation des assurés aux bénéfices."),
        barres("L'automobile et la vie portent le résultat du marché", { alt: "Résultat technique du marché par branche en 2025.", unite: "MD", dec: 1, items: [...COMPTE25].sort((x, y) => y.technique - x.technique).map((x) => ({ nom: x.nom, v: x.technique, c: x.technique < 0 ? "cout" as const : "prix" as const })) }, { source: "FTUSA, rapport annuel 2025, après réassurance et produits financiers." }),
        p(`Au total, le marché dégage ${nb(T.technique, 1)} millions de résultat technique et ${nb(T.resultat, 1)} millions de résultat net.`),
      ),
      section("sources", "Deux rapports, deux chiffres",
        p("Le CGA annonce un résultat technique de 383 millions en 2025. La FTUSA en annonce 424. Qui se trompe ? Personne. Le CGA précise qu'il laisse de côté la CTAMA, dont les comptes n'étaient pas encore approuvés. La FTUSA présente l'ensemble du marché."),
        etapes("Avant de citer un chiffre", { etapes: [
          { t: "Le périmètre", x: "Combien de compagnies ? La réassurance est-elle comprise ?", c: "prix" },
          { t: "La définition", x: "Primes émises, nettes, acquises ? Avec ou sans acceptations ?", c: "cie" },
          { t: "La date", x: "Chiffre provisoire ou définitif ? A-t-il été révisé l'année suivante ?", c: "cout" },
          { t: "La source", x: "Le document d'origine et sa page, jamais seulement un article qui le cite.", c: "prix" },
        ] }),
        p("L'Observatoire applique cette discipline : chaque valeur y renvoie au document et à la page d'où elle vient. Quand une donnée manque, il écrit « non disponible » au lieu de deviner."),
      ),
      section("note", "Écrire une note de marché",
        p("Un directeur lit cinq phrases, rarement cinquante. Voici un modèle, rempli avec les données de ce chapitre."),
        liste("**Le fait** : le marché atteint 4 243 millions de dinars en 2025, en hausse de 11,1 %.", "**Le moteur** : l'assurance vie apporte 45 % de cette hausse.", "**La comparaison** : c'est un peu plus que la moyenne des cinq dernières années, 10,6 %.", "**La nuance** : une partie vient de l'inflation ; la pénétration ne gagne que 0,02 point.", "**La question** : notre compagnie a-t-elle suivi la vie, ou seulement l'automobile ?"),
        atelier("marche", "Projetez le marché en 2030", "Choisissez les rythmes de la vie, du reste du marché et de l'économie."),
        erreur("Confondre pourcentage et point", "La part de la vie passe de 30,1 % à 31,5 %.",
          ["Elle augmente de 1,4 %", "Ce serait passer de 30,1 % à 30,5 % environ."],
          ["Elle augmente de 1,4 point", "Un point est l'écart entre deux pourcentages. En pourcentage, la hausse est de près de 5 %."]),
        p(`Reste à savoir si 2,47 % de pénétration, c'est beaucoup ou peu. Les voisins donnent une première réponse, au chapitre ${numero("maghreb")}.`),
      ),
    ],
    essentiel: [
      "Une évolution se compare toujours à celle du marché.",
      "Le taux annuel moyen se calcule avec une racine, pas une division.",
      "Contribution : la part d'une branche dans la hausse totale.",
      "On gagne des parts en allant plus vite que le marché.",
      "Deux rapports diffèrent souvent par leur périmètre.",
      "Un point n'est pas un pour cent.",
    ],
    exercices: [
      exo("Le taux annuel moyen", "Une compagnie passe de 100 à 121 MD de primes en deux ans. Quel est son taux annuel moyen ?", [["Taux", 10, "%"]], "√1,21 = 1,10, soit **10 %** par an."),
      exo("La contribution", "Le marché gagne 50 MD. La santé passe de 80 à 92 MD. Quelle est sa contribution à la hausse ?", [["Contribution", 24, "%"]], "12 ÷ 50 = **24 %**."),
      exo("Karim et le marché", "L'équipe vend 42,8 MD, soit 7 % de plus. Le marché passe de 400 à 444 MD. Quelles étaient sa part avant et sa part après ?", [["Part avant", 10, "%"], ["Part après", 9.6, "%"]], "Ventes de l'an passé : 42,8 ÷ 1,07 = 40. 40 ÷ 400 = **10 %**.", "42,8 ÷ 444 = **9,6 %** : 0,4 point perdu, malgré la hausse."),
      exo("Points et pourcentages", "Une part de marché passe de 8 % à 10 %. De combien de points ? De quel pourcentage ?", [["Pourcentage", 25, "%"]], "Deux points. 10 ÷ 8 − 1 = **25 %**."),
      exo("Pénétration", "Primes : 4 500 MD. PIB : 180 000 MD. Quel est le taux de pénétration ?", [["Pénétration", 2.5, "%"]], "4 500 ÷ 180 000 = **2,5 %**."),
    ],
    sources: [
      source("Primes, branches et résultats", "FTUSA, rapports annuels 2005 à 2025", "marche"),
      source("Primes par compagnie et structure du marché", "CGA, rapport annuel 2025, p. 24 à 36", "concentration"),
      source("Toutes les séries", "données ouvertes de l'Observatoire", "donnees"),
    ],
  });
}
