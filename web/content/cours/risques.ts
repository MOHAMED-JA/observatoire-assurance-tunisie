/** Chapitre sur la gestion des risques de la compagnie : carte, limites, tests de résistance, équilibre actif-passif. */
import { atelier, barres, calcul, chapitre, def, erreur, etapes, exo, formule, h3, lignes, liste, loi, matrice, p, section, source, tableau } from "@/lib/cours/rediger";
import { duree, resister, valeurFlux } from "@/lib/cours/metier";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const R = resister({ fp: 60, exige: 35, actions: 40, baisse: 0.25, provisions: 120, derive: 0.05, crue: 30, retention: 4 });
const DEP = 100 / 1.07 ** 10, TROIS = DEP * 1.07 ** 3, BAISSE = TROIS * 1.04 ** 7, HAUSSE = TROIS * 1.09 ** 7;
const OB = [10, 10, 10, 10, 110], D = duree(OB, 0.07), OB8 = valeurFlux(OB, 0.08);
const ok = (x: number, y: number, e = 0.006) => Math.abs(x - y) < e;
if (!ok(R.apres, 40) || !ok(DEP, 50.83) || !ok(TROIS, 62.27) || !ok(BAISSE, 81.95, 0.02) || !ok(HAUSSE, 113.84, 0.02) || !ok(D.duree, 4.22) || !ok(D.sensibilite, 3.94)) throw new Error("Risques : les exemples ne correspondent plus au texte.");
const AN = Array.from({ length: 11 }, (_, k) => k), chemin = (t: number) => AN.map((k) => (k <= 3 ? DEP * 1.07 ** k : TROIS * (1 + t) ** (k - 3)));

export function risques() {
  return chapitre("risques", {
    chapeau: "Une compagnie vend de la tranquillité aux autres. Qui veille sur la sienne ? La gestion des risques imagine le pire un jour de beau temps, et prépare la réponse pendant qu'il reste le temps de choisir.",
    objectifs: ["dresser la carte des risques d'une compagnie ;", "choisir entre éviter, réduire, transférer et accepter ;", "fixer une limite que l'on peut vérifier ;", "mener un test de résistance, et le lire à l'envers ;", "comprendre pourquoi une baisse des taux peut ruiner un assureur vie ;", "mettre des dates en face des dates."],
    ouverture: {
      titre: "La réunion que personne ne voulait",
      blocs: [
        p("L'année a été belle. Les primes montent, le résultat aussi. Haythem, responsable des risques, demande une heure au comité de direction. Son sujet : « Trois façons de tout perdre. »"),
        p("On soupire. On regarde les montres. Il allume l'écran : une crue comme celle de 2018, une baisse de la Bourse, des provisions un peu trop courtes. Chacune est supportable. Les trois ensemble, la même année ?"),
        p("Personne ne parle. Puis la directrice générale demande : « Et on fait quoi, si ça arrive ? » C'était la seule question qu'il attendait."),
      ],
      note: "Personnages, compagnie et montants fictifs.",
    },
    sections: [
      section("carte", "Dessiner la carte",
        def("cartographie-risques", "La liste des risques d'une entreprise, placés sur un dessin selon deux questions : est-ce probable ? Est-ce grave ? Elle montre d'un coup d'œil où agir d'abord."),
        p("Haythem ne la remplit pas seul dans son bureau. Il interroge quarante personnes, avec toujours la même question : « Qu'est-ce qui vous empêche de dormir ? » Un informaticien, une caissière et un gestionnaire de sinistres voient des dangers que nul rapport ne mentionne."),
        tableau("Cinq familles de risques", ["Famille", "Exemple", "Où en parle le livre"], [
          ["Assurance", "sinistres plus nombreux, provisions trop faibles", `chapitres ${numero("provisions")} et ${numero("actuariat")}`],
          ["Marché", "taux d'intérêt, actions, immobilier", `chapitre ${numero("placements")}`],
          ["Contrepartie", "un réassureur ou un agent qui ne paie pas", `chapitre ${numero("reassurance")}`],
          ["Opérationnel", "panne, erreur, fraude, cyberattaque", `chapitres ${numero("fraude")} et ${numero("numerique")}`],
          ["Conformité et réputation", "sanction, scandale, réclamations", `chapitre ${numero("conformite")}`],
        ], { largeurs: [26, 44, 30] }),
        matrice("La carte de Haythem", { alt: "Carte des risques : probabilité de gauche à droite, gravité de bas en haut.", items: [
          { nom: "Crue majeure", f: 2, g: 5 }, { nom: "Baisse de la Bourse", f: 3, g: 3 }, { nom: "Provisions trop faibles", f: 3, g: 4 }, { nom: "Panne informatique longue", f: 3, g: 5 },
          { nom: "Défaut d'un réassureur", f: 1, g: 5 }, { nom: "Arriérés de primes", f: 5, g: 3 }, { nom: "Fraude aux petits sinistres", f: 5, g: 2 }, { nom: "Départ d'un expert clé", f: 4, g: 2 },
        ] }, { note: "Exemple fictif. Chaque risque porte une note de probabilité et une note de gravité, de 1 à 5." }),
        formule("Note d'un risque", "×", "probabilité", "gravité"),
        p("La panne informatique et les arriérés obtiennent 15 tous les deux. Faut-il les traiter pareil ? Non. L'un vide la caisse un peu chaque jour. L'autre arrête tout un matin. La multiplication sert à trier, jamais à décider."),
        erreur("Ranger la carte dans un tiroir", "La carte est superbe. Elle date d'il y a deux ans.",
          ["Le travail est fait", "Depuis, la compagnie a lancé la vente en ligne. Le plus gros risque n'est pas sur le dessin."],
          ["La carte vit", "On la relit chaque trimestre, et à chaque nouveau produit, système ou partenaire."]),
      ),
      section("reponse", "Quatre réponses, pas une de plus",
        etapes("Que faire d'un risque ?", { cote: true, etapes: [
          { t: "Éviter", x: "Ne plus assurer les dépôts d'artifices.", c: "cout" }, { t: "Réduire", x: "Doubler la sauvegarde informatique.", c: "prix" }, { t: "Transférer", x: "Réassurer la crue.", c: "cie" }, { t: "Accepter", x: "Vivre avec les petites fraudes, et les compter.", c: "taxe" },
        ] }),
        p("Accepter n'est pas oublier. Un risque accepté porte un nom, un responsable et un montant. Un risque oublié n'en a aucun."),
        def("appetence", "Le niveau de risque qu'une compagnie accepte de prendre pour atteindre ses objectifs. Il se décide au conseil d'administration, s'écrit en une phrase, et se décline en limites chiffrées."),
        tableau("D'une phrase à des limites", ["La phrase du conseil", "La limite qui la rend vérifiable"], [
          ["« Un seul événement ne doit pas effacer une année de bénéfice »", "perte nette par événement : 4 millions au plus"],
          ["« Nous restons solides même dans une mauvaise année »", "marge au moins égale à 130 % de l'exigence, après choc"],
          ["« Nous pouvons payer sans vendre dans l'urgence »", "trois mois de sinistres en placements liquides"],
          ["« Nous ne dépendons de personne »", "pas plus de 30 % des cessions chez un même réassureur"],
        ], { largeurs: [52, 48], note: "Limites fictives, propres à cet exemple." }),
        p("Une limite sans suite ne vaut rien. Haythem ajoute donc une troisième colonne dans son document interne : qui est prévenu, dans quel délai, et qui a le droit d'accorder une exception. Par écrit."),
        loi("Un comité pour cela", "Décision du CGA n° 1 du 13 juillet 2016, article 10", "decision-2016-1", "Au sein du conseil, un comité de gestion des risques est chargé notamment de :", ["préparer la stratégie et fixer l'appétence au risque ;", "analyser l'exposition de la société ;", "évaluer en permanence les provisions techniques et l'adéquation des fonds propres ;", "étudier les risques des décisions stratégiques ;", "proposer des mesures correctives."]),
      ),
      section("resistance", "Le test de résistance : casser le modèle avant la réalité",
        def("test-resistance", "Un calcul qui applique un événement grave, mais possible, aux comptes de la compagnie, puis regarde ce qui reste. Il ne prédit rien : il mesure la solidité."),
        loi("Un exercice demandé chaque année", "Règlement du CGA n° 1 de 2021, article 8", "reglement-2021-1", "Le rapport annuel contient une analyse prospective de la marge de solvabilité, fondée sur l'effet de tests de résistance sur les fonds propres. La société choisit ses scénarios. Le texte cite :", ["des sinistres exceptionnels ;", "une hausse de la mortalité ;", "un changement des taux d'intérêt ;", "une baisse des actions ;", "un réassureur en difficulté."]),
        p("Voici les trois chocs de Haythem, en millions de dinars. La compagnie a 60 millions de fonds propres. La loi en exige 35."),
        calcul("Une année où tout va mal", "Actions : 40 millions. Provisions pour sinistres : 120 millions. La réassurance limite la crue à 4 millions.", [
          ["La Bourse perd un quart", "40 × 25 %", "− 10"], ["Les provisions étaient 5 % trop faibles", "120 × 5 %", "− 6"], ["Une crue de 30 millions", "part gardée", "− 4"], ["Fonds propres après chocs", "60 − 10 − 6 − 4", "40", true], ["Couverture de l'exigence", "40 ÷ 35", pct(R.taux, 0)],
        ], "Avant : 60 ÷ 35, soit 171 %. La compagnie survit, mais passe sous sa propre limite de 130 %."),
        barres("La crue fait peur, la Bourse fait mal", { alt: "Perte de fonds propres causée par chaque choc.", unite: "MD", dec: 0, items: [{ nom: "Baisse des actions", v: R.a, c: "cout" }, { nom: "Provisions trop faibles", v: R.p, c: "cout" }, { nom: "Crue, après réassurance", v: R.c, c: "prix" }, { nom: "Crue, sans réassurance", v: 30, c: "taxe" }] }, { note: "Exemple fictif. Sans réassurance, la crue aurait coûté 30 millions : il ne serait resté que 14 millions." }),
        h3("Le test à l'envers"),
        p("On peut poser la question autrement : que faudrait-il pour descendre exactement à l'exigence ? On ne part plus du choc, mais de la chute."),
        calcul("Combien d'erreur les provisions supportent-elles ?", "Un seul choc, les autres absents.", [["Coussin au-dessus de l'exigence", "60 − 35", "25 millions"], ["En part des provisions", "25 ÷ 120", "20,8 %", true]], "Une erreur de 21 % sur les provisions suffit. La question devient concrète : notre marge d'erreur, la connaissons-nous ?"),
        p(`Le chapitre ${numero("actuariat")} apprend justement à la calculer.`),
        atelier("resistance", "Secouer la compagnie", "Dosez les trois chocs. Trouvez la combinaison qui fait passer sous 100 %."),
        h3("Le plan qui va avec"),
        liste("**Qui décide** dans les deux heures, et qui le remplace ?", "**Que vend-on d'abord** si l'on a besoin d'argent ?", "**Que cesse-t-on de souscrire**, et dès quand ?", "**Qui parle** aux clients, au CGA, à la presse ?"),
        p("Un test sans plan est un film catastrophe. On frissonne, puis on rentre chez soi."),
      ),
      section("alm", "Des dates en face des dates",
        p(`Le chapitre ${numero("placements")} a montré qu'une hausse des taux fait baisser le prix des obligations. Beaucoup en concluent qu'un assureur craint la hausse. Pour un assureur vie, c'est souvent l'inverse.`),
        calcul("Une promesse à dix ans", "Une compagnie doit payer 100 millions dans dix ans. Les placements rapportent 7 % par an.", [["À mettre de côté aujourd'hui", "100 ÷ 1,07 puissance 10", "50,83 millions", true]], "Le calcul est parfait. Il suppose seulement que l'argent rapporte 7 % pendant dix ans."),
        p("Le directeur financier achète des titres sur trois ans. « On verra ensuite. » Au bout de trois ans, il a 62,27 millions, comme prévu. Mais les taux sont tombés à 4 %."),
        lignes("Trois ans trop court, et 18 millions manquent", { alt: "Valeur des placements selon le taux obtenu à partir de la quatrième année.", unite: "MD", dec: 1, min: 40, axe: "Années", x: AN, series: [{ nom: "Taux à 9 % après 3 ans", c: "cie", v: chemin(0.09) }, { nom: "Taux resté à 7 %", c: "prix", v: chemin(0.07) }, { nom: "Taux à 4 % après 3 ans", c: "cout", v: chemin(0.04) }] }, { note: `À l'arrivée : ${nb(HAUSSE, 1)}, 100 ou ${nb(BAISSE, 1)} millions, pour une promesse de 100.` }),
        calcul("Ce qui manque le jour venu", "Sept années à 4 % au lieu de 7 %.", [["Après trois ans", "50,83 × 1,07 puissance 3", "62,27"], ["Sept ans plus tard", "62,27 × 1,04 puissance 7", nb(BAISSE, 2)], ["Manque", `100 − ${nb(BAISSE, 2)}`, nb(100 - BAISSE, 2), true]], "Avec un titre à dix ans, acheté le premier jour, le résultat aurait été 100, quels que soient les taux."),
        p("La règle tient en une phrase : une promesse longue demande un placement long. Encore faut-il savoir mesurer cette longueur."),
        def("duration", "La date moyenne des paiements d'un placement ou d'un engagement, en donnant plus de poids aux plus gros. Elle se compte en années."),
        calcul("La duration d'une obligation à cinq ans", "Elle verse 10 par an, puis 110 la dernière année. Taux du marché : 7 %.", [["Valeur aujourd'hui", "somme des cinq paiements actualisés", nb(D.valeur, 2)], ["Duration", "moyenne des dates, pondérée", `${nb(D.duree, 2)} ans`, true], ["Baisse si les taux gagnent 1 point", `4,22 ÷ 1,07`, `${nb(D.sensibilite, 2)} %`]], `Vérification : à 8 %, elle vaut ${nb(OB8, 2)}, soit ${nb((1 - OB8 / D.valeur) * 100, 2)} % de moins. L'approximation est bonne.`),
        h3("Quand les dates ne se répondent pas"),
        tableau("Les taux baissent d'un point", ["", "Valeur", "Sensibilité", "Effet"], [["Placements", "100", "4 %", "+ 4"], ["Engagements", "90", "8 %", "+ 7,2"], ["Fonds propres", "10", "", "− 3,2"]], { droite: [1, 2, 3], total: true, note: "En millions, valeurs économiques et non comptables. Exemple fictif." }),
        p("Les placements ont gagné de la valeur, et la compagnie s'est appauvrie d'un tiers. Les dettes ont grossi plus vite. Rien n'apparaît encore dans les comptes en prix d'achat. C'est pourquoi le règlement cité plus haut demande aussi une analyse de l'actif et du passif, sur la liquidité et la concordance des durations, séparément en vie et en non-vie."),
        atelier("echeances", "Accorder les durées", "Changez la durée des placements et le mouvement des taux."),
      ),
      section("liquidite", "Riche, et à court d'argent",
        p("Une compagnie possède un immeuble de 30 millions et doit payer 5 millions de sinistres vendredi. Elle est solide. Elle est aussi en retard de paiement."),
        tableau("L'échéancier de trésorerie de Haythem", ["Mois", "Encaissements", "Décaissements", "Solde du mois", "Solde cumulé"], [["Janvier", "14", "9", "+ 5", "5"], ["Février", "6", "9", "− 3", "2"], ["Mars", "5", "11", "− 6", "− 4"], ["Avril", "12", "8", "+ 4", "0"]], { droite: [1, 2, 3, 4], note: "En millions, exemple fictif. Le trimestre semblait équilibré ; mars ne l'est pas." }),
        p("Le tableau ne demande aucun génie. Il demande de le tenir à jour. En voyant mars dès janvier, on conserve 4 millions en compte au lieu de les bloquer. En le découvrant le 28 mars, on vend un titre au mauvais prix."),
      ),
      section("quotidien", "Une journée ordinaire",
        p("On imagine le responsable des risques en prophète de malheur. Voici plutôt ce que Haythem a fait mardi."),
        etapes("Mardi", { etapes: [
          { t: "Lire le registre des incidents", x: "Un courrier envoyé au mauvais client. Petit, mais c'est le troisième ce mois-ci.", c: "cout", quand: "9 h" },
          { t: "Contrôler une limite", x: "Un réassureur atteint 28 % des cessions. La limite est à 30 %. Il prévient avant, pas après.", c: "cie", quand: "10 h" },
          { t: "Donner un avis sur un nouveau produit", x: "Trois questions, une réserve, une suggestion.", c: "prix", quand: "14 h" },
          { t: "Préparer le comité", x: "Une page. Les trois risques qui ont bougé, et rien d'autre.", c: "prix", quand: "16 h" },
        ] }),
        p("Le meilleur compliment qu'il ait reçu tient en une phrase, d'un directeur commercial : « Je t'appelle avant, maintenant. »"),
      ),
    ],
    essentiel: [
      "Note = probabilité × gravité : elle trie, elle ne décide pas.",
      "Quatre réponses : éviter, réduire, transférer, accepter.",
      "Une appétence s'écrit en une phrase et se vérifie par une limite.",
      "Un test de résistance mesure ce qui reste, et appelle un plan.",
      "Une promesse longue demande un placement long : comparer les durations.",
      "On peut être solide et manquer d'argent : tenir l'échéancier.",
    ],
    exercices: [
      exo("Classer deux risques", "Risque A : probabilité 4, gravité 3. Risque B : probabilité 2, gravité 5. Quelles sont leurs notes ?", [["Note de A", 12, ""], ["Note de B", 10, ""]], "A : 4 × 3 = **12**. B : 2 × 5 = **10**.", "A passe devant dans la liste. Mais B peut tuer l'entreprise : il mérite un plan à lui."),
      exo("Après le choc", "Fonds propres : 80 millions. Exigence : 50. Les actions, 60 millions, perdent 30 %. Les provisions, 150 millions, étaient trop faibles de 4 %. Que reste-t-il, et quelle est la couverture ?", [["Fonds propres", 56, "MD"], ["Couverture", 112, "%"]], "Actions : 60 × 30 % = 18. Provisions : 150 × 4 % = 6.", "Reste : 80 − 18 − 6 = **56** millions. Couverture : 56 ÷ 50 = **112 %**."),
      exo("À l'envers", "Même compagnie, avant tout choc. De combien, en pourcentage, les actions peuvent-elles baisser seules avant d'atteindre l'exigence ?", [["Baisse", 50, "%"]], "Coussin : 80 − 50 = 30 millions. 30 ÷ 60 = **50 %**."),
      exo("Les durées", "Placements : 200 millions, sensibilité 5 %. Engagements : 180 millions, sensibilité 9 %. Les taux baissent d'un point. De combien varient les fonds propres ?", [["Variation", -6.2, "MD"]], "Placements : + 10. Engagements : 180 × 9 % = + 16,2.", "Fonds propres : 10 − 16,2 = **−6,2** millions."),
    ],
    sources: [
      source("Règlement du CGA n° 1 de 2021", "article 8 : gestion actif-passif, tests de résistance", "reglementation/reglement-2021-1"),
      source("Décision du CGA n° 1 du 13 juillet 2016", "articles 9 et 10 : comité de gestion des risques", "reglementation/decision-2016-1"),
      source("Compagnie, limites et chocs", "exemples fictifs"),
    ],
  });
}
