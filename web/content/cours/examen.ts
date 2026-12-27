/** Dernier chapitre : cinquante questions corrigées et cinq problèmes. */
import type { Marche } from "@/lib/cours/marche";
import { chapitre, exo, h3, liste, p, section, source } from "@/lib/cours/rediger";
import type { Bloc, Chapitre, Question } from "@/lib/cours/types";
import { dt } from "@/lib/cours/typo";
import { numero } from "./plan";

/** [question, bonne réponse, fausse, fausse, explication, « chapitre#section »] */
type Q = [string, string, string, string, string, string];
const SERIES: [string, string, string, Q[]][] = [
  ["bases", "Première série : les bases", "Les sept premiers chapitres. Tout le reste s'appuie sur eux.", [
    ["À quoi sert d'abord l'assurance ?", "À partager entre beaucoup une perte qui frappe quelques-uns", "À empêcher les accidents", "À faire fructifier une épargne", "L'épargne et la prévention existent aussi, mais le partage du risque est l'idée de départ.", "utilite#definition"],
    ["Un groupe d'assurés passe de 100 à 100 000 personnes. Que se passe-t-il ?", "La moyenne des sinistres devient plus prévisible", "Le nombre de sinistres baisse", "Chaque personne a moins d'accidents", "C'est la loi des grands nombres : le hasard de chacun demeure, celui du groupe s'efface.", "risque#grands-nombres"],
    ["Sur 100 véhicules, 5 ont un accident dans l'année. Un accident coûte 3 000 DT. Quelle est la prime pure ?", "150 DT", "600 DT", "3 000 DT", "Fréquence × coût moyen : 5 % × 3 000 = 150 DT.", "prime#prime-pure"],
    ["Qui le courtier représente-t-il ?", "Son client", "La compagnie", "Le CGA", "L'agent est mandaté par une compagnie, le courtier par son client.", "acteurs#intermediaires"],
    ["Un assuré a oublié, sans le vouloir, de déclarer un élément. L'assureur le découvre après un sinistre. Que se passe-t-il ?", "L'indemnité est réduite en proportion", "Le contrat est nul", "Rien du tout", "La nullité suppose un mensonge prouvé. Une erreur de bonne foi réduit l'indemnité.", "contrat#declaration"],
    ["En général, dans quel délai déclare-t-on un sinistre ?", "Cinq jours ouvrés", "Un mois", "Deux ans", "Cinq jours ouvrés en général, deux pour un vol. Deux ans, c'est la prescription.", "sinistre#premiers"],
    ["Un bien de 100 000 DT est assuré pour 80 000. Un dégât coûte 10 000 DT. Quelle est l'indemnité avant franchise ?", "8 000 DT", "10 000 DT", "2 000 DT", "Règle proportionnelle : 10 000 × 80 000 ÷ 100 000 = 8 000 DT.", "sinistre#sous"],
    ["Qu'est-ce que la franchise ?", "La part du dommage qui reste à l'assuré", "Une réduction de prime offerte au bon client", "Le délai avant le début du contrat", "Elle évite de gérer les tout petits sinistres et fait baisser la prime.", "sinistre#franchise"],
    ["Un règlement du CGA semble contredire la loi. Lequel l'emporte ?", "La loi", "Le règlement, parce qu'il est plus précis", "Le plus récent des deux", "Chaque étage précise celui du dessus ; il ne peut pas le contredire.", "droit#etages"],
    ["Que doit contenir une bonne réponse à une réclamation ?", "Les faits, la décision, sa raison et le recours possible", "Des excuses et une promesse", "Le numéro du contrat, rien de plus", "Le client doit comprendre ce qui est accepté, ce qui est refusé, et ce qu'il peut faire.", "sinistre#reclamation"],
  ]],
  ["branches", "Deuxième série : les branches", "Automobile, santé, incendie, transport, vie, takaful.", [
    ["Que répare la responsabilité civile automobile ?", "Les dommages causés aux autres", "Votre propre voiture", "Vos propres blessures", "Pour vous et votre voiture, il faut d'autres garanties.", "auto#garanties"],
    ["Collision sans blessé, constat signé, 4 000 DT de dégâts. Qui vous indemnise ?", "Votre propre compagnie", "La compagnie de l'autre conducteur", "Le fonds de garantie", "Jusqu'à 7 000 DT, avec un constat signé, l'indemnisation est directe.", "auto#materiel"],
    ["Un blessé ne retrouve pas le conducteur en fuite. De combien de temps dispose-t-il pour saisir le fonds de garantie ?", "Trois ans", "Cinq jours", "Dix ans", "Le fonds indemnise les blessés si la demande arrive dans les trois ans.", "auto#delais"],
    ["Les garanties libres d'un parc coûtent 42 000 DT. Son S/P est de 90 %, l'objectif de 70 %. Quelle est la prime corrigée ?", "54 000 DT", "46 200 DT", "37 800 DT", "42 000 × 90 ÷ 70 = 54 000 DT.", "auto#flotte"],
    ["Que mesure le S/P d'un groupe santé ?", "Les remboursements, comparés aux primes", "Le nombre de malades", "La satisfaction des salariés", "Il se lit sur trois ans, en isolant les gros dossiers.", "sante#sp"],
    ["Pour quel montant assure-t-on un stock qui varie ?", "Son niveau le plus haut", "Sa moyenne de l'année", "Son niveau le plus bas", "Sinon, un incendie en pleine saison tombe sous la règle proportionnelle.", "incendie#capitaux"],
    ["À partir de quand courent les dix ans de la garantie décennale ?", "La réception des travaux", "L'ouverture du chantier", "La première fissure", "La réception est l'acte écrit par lequel le maître de l'ouvrage accepte les travaux.", "incendie#construction"],
    ["Pour sauver un navire, on jette une partie de la cargaison. Qui paie ?", "Tous ceux qui avaient une valeur à bord", "Le propriétaire de la marchandise jetée", "Le capitaine", "C'est l'avarie commune : chacun contribue selon la valeur sauvée pour lui.", "transport#avaries"],
    ["On vous promet 1 050 DT dans un an. Le taux est de 5 %. Combien cela vaut-il aujourd'hui ?", "1 000 DT", "1 050 DT", "1 102,5 DT", "1 050 ÷ 1,05 = 1 000 DT. Un dinar demain vaut moins qu'un dinar aujourd'hui.", "vie#actuelle"],
    ["Dans le takaful, à qui revient l'excédent du fonds ?", "Aux adhérents, après une réserve", "Aux actionnaires", "À l'État", "Les actionnaires sont rémunérés par la wakala et la moudharaba.", "takaful#excedent"],
  ]],
  ["technique", "Troisième série : la technique", "Distribution, réassurance, provisions, placements, fraude, numérique.", [
    ["Prime nette de 1 000 DT, taxe de 12 %, commission de 15 %. Combien gagne l'intermédiaire ?", "150 DT", "168 DT", "120 DT", "La commission se calcule sur la prime nette, sans la taxe : 1 000 × 15 %.", "distribution#commission"],
    ["Un traité en quote-part cède 40 %. Un sinistre coûte 100 000 DT. Combien paie le réassureur ?", "40 000 DT", "60 000 DT", "100 000 DT", "Le même pourcentage s'applique aux primes et aux sinistres.", "reassurance#quote-part"],
    ["Un traité paie 500 000 DT au-delà de 100 000. Un sinistre coûte 350 000 DT. Combien paie le réassureur ?", "250 000 DT", "350 000 DT", "100 000 DT", "350 000 − 100 000 = 250 000, sous la limite de 500 000.", "reassurance#excedent"],
    ["Une prime annuelle de 1 200 DT commence le 1er octobre. Que reste-t-il de non acquis au 31 décembre, en mois entiers ?", "900 DT", "300 DT", "1 200 DT", "Trois mois sont écoulés, neuf restent : 1 200 × 9 ÷ 12 = 900 DT.", "provisions#ppna"],
    ["Que couvrent les IBNR ?", "Des sinistres déjà survenus, encore mal connus ou non déclarés", "Des sinistres de l'an prochain", "Des primes impayées", "L'accident a eu lieu ; c'est l'information qui manque.", "provisions#ibnr"],
    ["À quoi servent d'abord les placements d'une compagnie ?", "À couvrir ses engagements envers les assurés", "À spéculer", "À payer les dividendes", "Chaque dinar de provision doit avoir un actif admis en face.", "placements#couverture"],
    ["Les taux d'intérêt montent. Que devient le prix d'une ancienne obligation à taux fixe ?", "Il baisse", "Il monte", "Il ne bouge jamais", "Les nouvelles rapportent plus : l'ancienne ne se vend que moins cher.", "placements#taux"],
    ["Un logiciel signale un dossier suspect. Que fait-on ?", "On ouvre une vérification", "On refuse l'indemnité", "On porte plainte", "Un signe n'est pas une preuve. Beaucoup d'alertes visent des dossiers honnêtes.", "fraude#signes"],
    ["Qui doit prouver la mauvaise foi de l'assuré ?", "L'assureur", "L'assuré", "L'expert", "L'article 8 du code le dit : sans preuve de l'assureur, pas de nullité.", "fraude#loi"],
    ["Sur quels dossiers juge-t-on un modèle automatique ?", "Des dossiers qu'il n'a jamais vus", "Ceux qui ont servi à l'entraîner", "Les plus simples", "Sur les anciens, il peut réciter par cœur.", "numerique#ia"],
  ]],
  ["controle", "Quatrième série : comptes et contrôle", "Comptabilité, ratios, solvabilité, conformité.", [
    ["La taxe encaissée avec la prime est, pour la compagnie…", "une dette envers l'État", "un revenu", "un bénéfice", "Elle ne fait que passer : la prime entre en revenu sans la taxe.", "comptabilite#prime"],
    ["Quel taux de provision pour un arriéré de prime de l'année précédente ?", "20 %", "0 %", "50 %", "20 % pour l'année N − 1, 100 % pour les années plus anciennes.", "comptabilite#arrieres"],
    ["Selon IFRS 17, quand montre-t-on une perte attendue ?", "Tout de suite", "À la fin des contrats", "Jamais", "Le bénéfice attendu s'étale, la perte attendue s'inscrit immédiatement.", "comptabilite#ifrs17"],
    ["Où figurent les provisions techniques dans le bilan ?", "Au passif", "À l'actif", "Hors bilan", "Ce sont des dettes envers les assurés et les victimes.", "comptes#passif"],
    ["Ratio combiné : 104 %. Qu'est-ce que cela veut dire, avant les placements ?", "On perd 4 DT pour 100 DT de primes", "On gagne 4 DT pour 100 DT de primes", "Les primes ont augmenté de 4 %", "Sinistres et frais dépassent les primes. Les produits financiers peuvent encore sauver l'année.", "ratios#combine"],
    ["Que divise-t-on pour obtenir le ROE ?", "Le résultat net par les fonds propres", "Les sinistres par les primes", "Les primes par le PIB", "Il mesure ce que rapporte l'argent des actionnaires.", "ratios#roe"],
    ["À quoi sert la marge de solvabilité ?", "À absorber une mauvaise année sans léser les assurés", "À payer les commissions", "À fixer les tarifs", "C'est le coussin, derrière les primes et les provisions.", "solvabilite#coussin"],
    ["Une compagnie double ses primes en un an. Que devient la marge exigée ?", "Elle augmente", "Elle baisse", "Elle ne change pas", "Grandir coûte du capital : plus de primes, plus d'engagements.", "solvabilite#croissance"],
    ["Vous déclarez un soupçon de blanchiment. Que dites-vous au client ?", "Rien de la déclaration", "Qu'il a été déclaré", "Qu'il doit s'expliquer devant la CTAF", "Le prévenir est interdit : la déclaration reste confidentielle.", "conformite#soupcon"],
    ["Pourquoi l'auditeur interne ne contrôle-t-il pas son propre travail ?", "Parce qu'il doit rester indépendant de ce qu'il examine", "Parce qu'il manque de temps", "Parce que le CGA le fait à sa place", "On ne juge pas bien ce que l'on a fait soi-même.", "conformite#audit"],
  ]],
  ["secteur", "Cinquième série : le secteur", "Marché, Maghreb, climat, métiers.", [
    ["Avant de citer un chiffre du marché, que vérifie-t-on ?", "Le périmètre, la définition, la date et la source", "Sa couleur dans le graphique", "S'il est connu de tous", "Deux rapports sérieux peuvent donner deux chiffres justes, sur deux périmètres.", "marche#sources"],
    ["Le marché progresse de 11 % et votre compagnie de 7 %. Que devient votre part de marché ?", "Elle recule", "Elle augmente", "Elle reste stable", "On peut grandir et perdre du terrain en même temps.", "marche#parts"],
    ["Comment calcule-t-on le taux de pénétration ?", "Primes ÷ PIB", "Primes ÷ population", "Assurés ÷ population", "Primes ÷ population donne la densité.", "maghreb#mesures"],
    ["Lequel des trois pays a la pénétration la plus élevée ?", "Le Maroc", "La Tunisie", "L'Algérie", "Le Maroc est devant la Tunisie, et l'Algérie loin derrière.", "maghreb#penetration"],
    ["Pour comparer la croissance de deux pays, que retire-t-on d'abord ?", "L'inflation", "La population", "Les taxes", "Des primes qui montent de 8 % avec 8 % d'inflation n'ont pas bougé.", "maghreb#rythme"],
    ["Quelle est, chaque année, la probabilité d'une crue de cent ans ?", "1 %", "Presque nulle si elle vient d'arriver", "100 % après un siècle", "Chaque année, le tirage recommence. Le passé ne protège pas.", "climat#cent-ans"],
    ["Un agriculteur adhérent au fonds des calamités perd 20 % de sa récolte. Que reçoit-il ?", "Rien : le seuil est de 25 %", "60 % de sa perte", "20 % de sa contribution", "Le dommage doit atteindre 25 %, et la calamité être reconnue par décret.", "climat#fonds"],
    ["Que mesure un contrat paramétrique ?", "Un indice, comme la pluie tombée", "La perte de chaque assuré", "Le prix des récoltes", "Il paie vite et sans expert, mais parfois à côté : c'est le risque de base.", "climat#parametrique"],
    ["Un commerce assuré contre l'incendie et le vol est inondé. Que vérifie-t-on ?", "S'il a pris l'extension inondation", "Si l'État paiera", "S'il a un extincteur", "La garantie des catastrophes naturelles se demande ; elle n'est pas automatique.", "climat#paie"],
    ["Quel métier calcule les tarifs et les provisions ?", "L'actuaire", "L'expert", "L'inspecteur commercial", "L'expert évalue les dommages, l'inspecteur accompagne le réseau.", "metiers#familles"],
  ]],
];
/** Place de la bonne réponse, pour qu'aucun rythme ne la trahisse. */
const PLACES = [1, 0, 2, 2, 1, 0, 2, 0, 1, 1, 2, 0, 0, 1, 2, 1, 0, 2, 1, 0, 0, 2, 1, 2, 0, 1, 1, 2, 0, 2, 0, 1, 2, 0, 1, 2, 2, 0, 1, 0, 1, 2, 0, 2, 1, 0, 2, 1, 0, 1];

export function examen(_: Marche, lire: (id: string) => Chapitre) {
  const lus = new Map<string, Chapitre>();
  const question = ([q, bon, f1, f2, pourquoi, ou]: Q, n: number): Question => {
    const [c, s] = ou.split("#") as [string, string], ch = lus.get(c) ?? lire(c), sec = ch.sections.find((x) => x.id === s), k = PLACES[n - 1]!;
    lus.set(c, ch);
    if (!sec) throw new Error(`Examen, question ${n} : section inconnue ${ou}`);
    const choix = [f1, f2];
    choix.splice(k, 0, bon);
    return { n, q, choix, bonne: k, pourquoi, revoir: { c, s, n: sec.n, titre: sec.titre } };
  };
  let n = 0;
  const series = SERIES.map(([id, titre, x, qs]) => ({ id, titre, x, questions: qs.map((q) => question(q, ++n)) }));
  return chapitre("examen", {
    chapeau: "Cinquante questions, cinq problèmes, et aucune note éliminatoire. Le but n'est pas de vous juger. Il est de vous dire quelles pages rouvrir.",
    objectifs: ["mesurer ce que vous savez, série par série ;", "repérer les sections à relire ;", "enchaîner plusieurs calculs dans un même dossier ;", "expliquer une réponse, au lieu de la réciter."],
    ouverture: {
      titre: "La veille de l'entretien",
      blocs: [
        p("Farah a rendez-vous demain à neuf heures dans une compagnie. Elle a lu tout le livre. Elle se croit prête. Sa sœur ouvre une page au hasard : « Un ratio combiné de 104 %, c'est bien ? » Farah hésite. Elle avait compris, pourtant."),
        p("Lire et savoir sont deux choses. On croit connaître une idée parce qu'on la reconnaît. On la connaît vraiment quand on la retrouve seul, sans la page sous les yeux."),
        p("Ce soir, Farah ne relit pas tout. Elle répond à cinquante questions, note ses erreurs, et rouvre sept sections. Demain, à neuf heures cinq, on lui parlera du ratio combiné."),
      ],
      note: "Les personnes et les compagnies de ce chapitre sont imaginaires. Les questions portent sur les chapitres précédents, où se trouvent les textes et les sources.",
    },
    sections: [
      ...series.map((s, i) => section(s.id, s.titre,
        ...(i ? [] : [p("**Comment faire ?** Répondez sans rouvrir le livre. Une seule réponse est juste. En cas d'hésitation, choisissez quand même : une erreur corrigée se retient mieux qu'une case vide. Une série demande environ dix minutes.")]),
        p(s.x), { t: "quiz", ...s } as Bloc)),
      section("bilan", "Votre score, et la suite",
        p("Un point par bonne réponse. Regardez surtout la colonne des séries : 40 sur 50 avec une série à 4 n'appelle pas le même travail que 40 bien réparti."),
        { t: "bilan", series } as Bloc,
        h3("Que faire de ce résultat ?"),
        liste("**45 et plus** : passez aux problèmes ci-dessous, sans calculatrice pour les ordres de grandeur.", "**De 35 à 44** : relisez les sections de vos erreurs, puis refaites l'examen dans une semaine.", "**De 25 à 34** : reprenez une partie entière, la plus faible, avec ses exercices.", `**Moins de 25** : rien de grave. Recommencez par les chapitres ${numero("risque")}, ${numero("contrat")} et ${numero("prime")}. Ils ouvrent tous les autres.`),
        p("Ces repères sont ceux de ce livre. Ils ne correspondent à aucun diplôme."),
      ),
    ],
    essentiel: [
      "Se tester apprend plus que relire.",
      "Une erreur comprise vaut mieux qu'une bonne réponse au hasard.",
      "Un résultat se vérifie : l'ordre de grandeur, l'unité, le sens.",
      "Une bonne réponse s'explique à quelqu'un qui n'est pas du métier.",
      "Revenez dans une semaine : c'est là que la mémoire se fixe.",
    ],
    exercices: [
      exo("Problème 1 : du risque au prix", "Sur 2 000 commerces, 40 subissent un sinistre dans l'année, pour 5 000 DT en moyenne. Quelle est la prime pure ? Si frais, commissions et marge représentent 35 % de la prime nette, quelle est la prime nette, arrondie au millime près ?", [["Prime pure", 100, "DT"], ["Prime nette", 153.846, "DT"]], "Fréquence : 40 ÷ 2 000 = 2 %. Prime pure : 2 % × 5 000 = **100 DT**.", `Il reste 65 % pour les sinistres : 100 ÷ 0,65 = **${dt(153.846, 3)}**.`),
      exo("Problème 2 : le dépôt inondé", "Un dépôt a pris l'extension inondation. Stock réel : 400 000 DT, assuré pour 300 000. Dommage : 120 000 DT. Franchise : 10 % de l'indemnité. Quelle est l'indemnité avant franchise ? Et après ?", [["Avant franchise", 90_000, "DT"], ["Après franchise", 81_000, "DT"]], `120 000 × 300 000 ÷ 400 000 = **${dt(90_000)}**.`, `Franchise : 9 000 DT. 90 000 − 9 000 = **${dt(81_000)}**.`),
      exo("Problème 3 : le même sinistre, vu par la compagnie", "Ce dossier de 81 000 DT est réassuré : quote-part de 30 % d'abord, puis un traité qui paie au-delà de 40 000 DT sur ce que garde la compagnie. Combien garde-t-elle après la quote-part ? Combien paie le second traité ?", [["Après quote-part", 56_700, "DT"], ["Second traité", 16_700, "DT"]], `81 000 × 70 % = **${dt(56_700)}**.`, `56 700 − 40 000 = **${dt(16_700)}**. À la fin, la compagnie garde 40 000 DT.`),
      exo("Problème 4 : l'année d'une petite compagnie", "Primes acquises : 20 millions de dinars. Sinistres : 13,6 millions. Frais : 6 millions. Produits financiers : 1,5 million. Quel est le ratio combiné ? Quel est le résultat technique, en millions, sans réassurance ?", [["Ratio combiné", 98, "%"], ["Résultat", 1.9, "MD"]], "(13,6 + 6) ÷ 20 = **98 %**.", "20 − 13,6 − 6 + 1,5 = **1,9 million**. Sans les placements, il ne resterait que 0,4."),
      exo("Problème 5 : le dossier douteux", "Un service reçoit 500 dossiers, dont 4 % de fraudes. L'outil repère 90 % des fraudes et signale à tort 10 % des autres. Combien de dossiers signale-t-il en tout ? Combien sont honnêtes ?", [["Signalés", 66, ""], ["Honnêtes signalés", 48, ""]], "Fraudes : 20, dont 18 repérées. Dossiers honnêtes : 480, dont **48** signalés.", "18 + 48 = **66** dossiers. Près de trois sur quatre sont honnêtes : on vérifie, on n'accuse pas."),
    ],
    sources: [
      source("Questions", "composées pour ce livre à partir de ses chapitres ; chaque réponse renvoie à la section où figurent les textes et les sources"),
      source("Problèmes", "exemples fictifs"),
    ],
  });
}
