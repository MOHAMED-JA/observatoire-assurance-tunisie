/** Chapitre 23 : Tunisie, Algérie, Maroc. */
import { atelier, calcul, chapitre, empile, erreur, exo, h3, lignes, liste, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { PENETRATION as P, PRIMES_PAYS as R, STRUCTURE, tcam } from "@/lib/cours/pays2025";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const base = (v: readonly number[]) => v.map((x) => (100 * x) / v[0]!), fin = (v: readonly number[]) => v.at(-1)!;
const T = { tn: tcam(R.tn[0], fin(R.tn), 10), ma: tcam(R.ma[0], fin(R.ma), 10), dz: tcam(R.dz[0], fin(R.dz), 10) };
const parts = [{ nom: "Vie", c: "cie" as const }, { nom: "Automobile", c: "prix" as const }, { nom: "Santé", c: "cout" as const }, { nom: "Autres", c: "taxe" as const }];
const ligne = (s: readonly number[]) => [s[0]!, s[1]!, s[2]!, s[3]! + s[4]!];

export function maghreb() {
  return chapitre("maghreb", {
    strates: [{ nom: "Maroc", v: 56, c: "secu" }, { nom: "Tunisie", v: 37, c: "pure" }, { nom: "Algérie", v: 7, c: "cout" }],
    chapeau: "Trois pays voisins, trois monnaies, trois histoires. Les comparer apprend beaucoup, à une condition : ne comparer que ce qui est comparable.",
    objectifs: ["choisir des indicateurs qui traversent les frontières ;", "situer la Tunisie face à ses deux voisins ;", "utiliser un indice base 100 ;", "chercher les causes d'un écart ;", "refuser une comparaison trompeuse."],
    ouverture: {
      titre: "Le graphique qui ne voulait rien dire",
      blocs: [
        p("Yasmine prépare une conférence à Casablanca. Elle trace trois barres : la Tunisie à 4,2, le Maroc à 64, l'Algérie à 200. Des milliards, tous. Le graphique est superbe."),
        p("Un collègue s'arrête derrière elle. « Des milliards de quoi ? » De dinars tunisiens, de dirhams et de dinars algériens. Yasmine efface ses barres. Elle venait de comparer des mètres, des kilos et des litres."),
        p("Elle aurait pu tout convertir en dollars. Mais à quel taux ? Celui du jour, celui de l'année, celui d'il y a dix ans ? Il existe une meilleure idée : choisir des mesures **qui n'ont pas de monnaie**."),
      ],
      note: "Yasmine est un personnage imaginaire. Les données des trois pays sont réelles : FTUSA et CGA pour la Tunisie, ACAPS pour le Maroc, CNA et ONS pour l'Algérie.",
    },
    sections: [
      section("mesures", "Des mesures sans monnaie",
        p("Un pourcentage, un indice ou un nombre de compagnies se lit de la même façon à Tunis, à Alger et à Rabat."),
        tableau("Quatre mesures qui voyagent bien", ["Mesure", "Ce qu'elle compare", "Sa limite"], [["Pénétration", "les primes et la richesse du pays", "Le PIB peut être révisé plusieurs années après"], ["Part d'une branche", "la structure des marchés", "Les branches ne portent pas toujours le même nom"], ["Taux annuel moyen", "les rythmes de croissance", "L'inflation diffère d'un pays à l'autre"], ["Concentration", "la forme de la concurrence", "Le nombre de marchés séparés compte aussi"]], { largeurs: [22, 36, 42] }),
        p("Il faut encore vérifier les définitions. L'Algérie publie les **assurances de personnes** en un seul bloc : vie, décès, accidents, maladie, assistance. La Tunisie et le Maroc isolent la vie. Mettre ces deux chiffres côte à côte serait une erreur ; nous ne le ferons pas."),
      ),
      section("penetration", "Le poids de l'assurance",
        lignes("Le Maroc devant, la Tunisie progresse, l'Algérie recule", { alt: "Taux de pénétration de l'assurance dans les trois pays, 2015 à 2024.", unite: "%", dec: 1, min: 0, x: [...P.annees], series: [{ nom: "Maroc", c: "cie", v: [...P.ma] }, { nom: "Tunisie", c: "prix", v: [...P.tn] }, { nom: "Algérie", c: "cout", v: [...P.dz] }] }, { source: "FTUSA, ACAPS ; Algérie : primes du CNA rapportées au PIB de l'ONS, calcul de l'Observatoire." }),
        p(`En 2024, dernière année connue pour les trois pays, le Maroc consacre ${nb(fin(P.ma), 1)} % de sa richesse à l'assurance, la Tunisie ${nb(fin(P.tn), 2)} % et l'Algérie ${nb(fin(P.dz), 2)} %. En 2025, le Maroc reste à 3,7 % et la Tunisie passe à 2,47 %. Depuis 2020, l'écart se réduit, lentement.`),
        p("Attention à la lecture algérienne. Le PIB y dépend beaucoup du prix du pétrole et du gaz. Quand ce prix monte, la richesse gonfle d'un coup et le taux de pénétration baisse, même si les Algériens s'assurent autant qu'avant."),
      ),
      section("rythme", "Qui va le plus vite ?",
        p("Pour comparer des rythmes, on ramène chaque pays à 100 la même année. C'est l'[[indice-base]] : chacun n'est comparé qu'à lui-même."),
        lignes("En dix ans, la Tunisie a grandi le plus vite", { alt: "Primes des trois pays, base 100 en 2015.", unite: "", dec: 0, min: 0, x: [...R.annees], series: [{ nom: "Tunisie", c: "prix", v: base(R.tn) }, { nom: "Maroc", c: "cie", v: base(R.ma) }, { nom: "Algérie", c: "cout", v: base(R.dz) }] }, { source: "FTUSA, ACAPS, CNA ; primes en monnaie locale courante, 2015 = 100." }),
        reel("Le rythme annuel moyen, de 2015 à 2025", "Chaque pays dans sa monnaie.", [["Tunisie", "(4 242,6 ÷ 1 678,2)", pct(T.tn, 1)], ["Maroc", "(64 127 ÷ 30 421)", pct(T.ma, 1)], ["Algérie", "(200,5 ÷ 131,2)", pct(T.dz, 1)]], "Rapport entre parenthèses, puis racine dixième, comme au chapitre précédent. Inflation comprise."),
        p("La Tunisie est-elle championne ? Prudence. Ces montants contiennent la hausse des prix, qui n'a pas été la même partout. Une croissance de 9 % avec 6 % d'inflation ne vaut pas mieux qu'une croissance de 5 % avec 2 %."),
        calcul("Enlever l'inflation", "Deux pays imaginaires.", [["Pays A", "1,09 ÷ 1,06 − 1", "2,8 %"], ["Pays B", "1,05 ÷ 1,02 − 1", "2,9 %"]], "B progresse un peu plus vite que A, alors que son taux affiché est presque deux fois plus faible."),
      ),
      section("structure", "Ce que chaque pays assure",
        empile("Au Maroc, la vie pèse presque la moitié du marché", { alt: "Répartition des affaires directes en 2025.", unite: "%", dec: 0, parts, rows: [{ nom: "Maroc", v: ligne(STRUCTURE.ma) }, { nom: "Tunisie", v: ligne(STRUCTURE.tn) }, { nom: "Tunisie en 2015", v: ligne(STRUCTURE.tn2015) }] }, { source: "FTUSA, ACAPS ; regroupement commun de l'Observatoire, en % des affaires directes." }),
        p("Le graphique contient trois lignes, et la troisième est la plus parlante : la Tunisie d'aujourd'hui s'est rapprochée de la structure marocaine. En dix ans, sa part de vie est passée de 18 à 32 %."),
        p("En Algérie, l'automobile représente 42 % des affaires directes en 2025, et l'ensemble des assurances de personnes 12 %. Même avec une définition plus large, ce bloc reste donc loin de la seule assurance vie de ses voisins."),
        h3("Chercher les causes"),
        p("Un écart se constate en une minute. L'expliquer demande plus de soin. Trois pistes sérieuses :"),
        liste("**L'épargne.** Au Maroc, l'épargne en dirhams forme à elle seule 23,6 milliards de primes en 2025, plus que l'automobile.", "**Le partage avec le secteur public.** Au Maroc, les compagnies vendent l'assurance des accidents du travail : 2,9 milliards de dirhams. En Tunisie, ce risque relève de la CNSS depuis 1995.", "**Les réseaux.** Au Maroc, quinze banques distribuent des assurances, à côté de 1 625 agents et 530 courtiers."),
        p("Remarquez les mots « pistes sérieuses ». Une coïncidence n'est pas une cause. Pour conclure, il faudrait suivre les mêmes ménages ou mesurer l'effet d'une réforme, avant et après."),
      ),
      section("concurrence", "Des marchés plus ou moins concentrés",
        tableau("La concurrence en trois chiffres", ["", "Tunisie, 2024", "Maroc, 2024", "Algérie, dommages, 2022"], [["Compagnies", "23", "20", "14"], ["Part des trois premières", "25,6 %", "47,6 %", "52,8 %"], ["Indice de concentration", "593", "1 160", "1 287"]], { droite: [1, 2, 3], largeurs: [28, 22, 22, 28], note: "CGA, ACAPS, CNA ; calculs de l'Observatoire. Algérie : dernière année lisible, assurances de dommages seulement." }),
        p("Le marché tunisien est le plus dispersé des trois. Pour l'assuré, c'est du choix et des prix disputés. Pour les compagnies, c'est une question de taille : il faut répartir l'informatique, les experts et la réassurance sur un portefeuille plus petit."),
        p("Un indicateur complète l'image marocaine. La rentabilité des capitaux propres du secteur y atteint 11,2 % en 2025, après 9,9 % en 2024. Pour la Tunisie, le résultat net de 404 millions, rapporté à 2 210 millions de fonds propres, donne 18,3 %. Même calcul ? Pas certain : chaque autorité a sa façon de mesurer les fonds propres. **Ne rangez donc pas ces deux nombres dans un classement.**"),
      ),
      section("lecons", "Ce que la comparaison nous apprend",
        p("Comparer ne sert pas à distribuer des médailles. Cela sert à poser de meilleures questions chez soi."),
        tableau("Trois questions pour la Tunisie", ["Constat", "Question"], [["La vie grandit et reste sous le niveau marocain", "Quels produits d'épargne manquent encore aux ménages ?"], ["La santé pèse davantage qu'au Maroc, et elle perd de l'argent", "Comment équilibrer cette branche sans exclure ?"], ["Beaucoup de compagnies, peu de très grandes", "Des regroupements sont-ils souhaitables, et pour qui ?"]], { largeurs: [46, 54] }),
        p("Le Maroc a aussi vendu 2,8 millions de contrats de micro-assurance en 2025 : de petites garanties, à petit prix, pour des familles que l'assurance classique n'atteint pas. L'idée mérite d'être étudiée."),
        atelier("maghreb", "Combien d'années pour rejoindre le Maroc ?", "Réglez le rythme de progression de la pénétration tunisienne."),
        erreur("Convertir trop vite", "« En dollars, le marché de ce pays a chuté de 20 %. »",
          ["Les gens s'assurent moins", "La monnaie locale a peut-être perdu 25 % face au dollar."],
          ["Je regarde d'abord en monnaie locale", "Puis en part du PIB. Le dollar vient en dernier, et la date du taux est indiquée."]),
        p(`Vous savez maintenant lire un contrat, un compte et un marché. Il reste la question la plus personnelle : quelle place y prendre ? C'est le chapitre ${numero("metiers")}.`),
      ),
    ],
    essentiel: [
      "Entre pays, comparez des taux, des parts et des indices.",
      "Pénétration 2024 : Maroc 3,7 %, Tunisie 2,45 %, Algérie 0,51 %.",
      "La base 100 compare chacun à lui-même.",
      "Une hausse en monnaie courante contient l'inflation.",
      "Vérifiez que les mots désignent la même chose partout.",
      "Un écart constaté n'est pas encore une explication.",
    ],
    exercices: [
      exo("Base 100", "Les primes d'un pays passent de 40 à 58 milliards. Quel est l'indice d'arrivée, base 100 au départ ?", [["Indice", 145, ""]], "58 ÷ 40 × 100 = **145**."),
      exo("Croissance réelle", "Les primes augmentent de 8,12 % et les prix de 6 %. Quelle est la croissance réelle ?", [["Croissance réelle", 2, "%"]], "1,0812 ÷ 1,06 = 1,02, soit **2 %**."),
      exo("Pénétration", "Primes : 60 milliards. PIB : 1 600 milliards. Quel est le taux de pénétration, avec deux décimales ?", [["Pénétration", 3.75, "%"]], "60 ÷ 1 600 = **3,75 %**."),
      exo("Quand le PIB gonfle", "Primes : 100, PIB : 10 000. L'année suivante, les primes gagnent 5 % et le PIB 25 %. Quel est le nouveau taux de pénétration, avec deux décimales ?", [["Pénétration", 0.84, "%"]], "105 ÷ 12 500 = **0,84 %**, contre 1 % auparavant : les primes ont pourtant augmenté."),
      exo("Trois premières compagnies", "Leurs primes : 24, 18 et 12 MD. Le marché : 120 MD. Quelle est leur part cumulée ?", [["Part", 45, "%"]], "(24 + 18 + 12) ÷ 120 = 54 ÷ 120 = **45 %**."),
    ],
    sources: [
      source("Maroc", "ACAPS, situation du secteur des assurances 2015-2025 et données par compagnie 2024", "https://www.acaps.ma"),
      source("Algérie", "CNA, notes de conjoncture du quatrième trimestre et chiffres par société ; ONS, comptes économiques", "https://cna.dz"),
      source("Tunisie", "FTUSA et CGA, rapports annuels 2025", "marche"),
      source("Comparaison complète", "page Tunisie, Maroc et Algérie de l'Observatoire", "maroc"),
    ],
  });
}
