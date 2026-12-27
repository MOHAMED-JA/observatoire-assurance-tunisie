/** Chapitre 1 : à quoi sert l'assurance. */
import { FTUSA25 } from "@/lib/cours/secteur2025";
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, colonnes, def, erreur, etapes, exo, FICTIF, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const pharma = { valeur: 180_000, epargne: 20_000, chance: 0.004, prime: 900, commerces: 1_000 };
const attendu = pharma.valeur * pharma.chance, feux = pharma.commerces * pharma.chance;
const pret = { capital: 120_000, rembourse: 45_000 };
const export_ = { facture: 250_000, quotite: 0.9 };

export function utilite(m: Marche) {
  const der = m.primes.at(-1)!, prem = m.primes[0]!, pen = m.penetration.at(-1)!, pen0 = m.penetration[0]!, hab = m.parHabitant.at(-1)!;
  const an = der.annee, ind = (k: string) => m.dernier(`indemnisations_marche.${k}`).v;
  const total = ind("total"), parJour = total / 365;
  const pib = der.v / (pen.v / 100);
  return chapitre("utilite", {
    strates: [{ nom: "Stock", v: 95, c: "pure" }, { nom: "Rayonnages", v: 40, c: "frais" }, { nom: "Matériel", v: 30, c: "gain" }, { nom: "Caisse", v: 15, c: "taxe" }],
    chapeau: "Payer une petite somme certaine pour ne pas risquer une grande perte : l'idée tient en une ligne. Ses effets vont bien au-delà du chèque versé après un incendie.",
    objectifs: ["dire ce qu'est une assurance, avec les mots de la loi ;", "expliquer pourquoi on accepte de payer plus que la perte moyenne ;", "citer les assurances obligatoires en Tunisie ;", "montrer comment l'assurance aide le crédit, le commerce et l'épargne ;", "lire un taux de pénétration et une prime par habitant."],
    ouverture: {
      titre: "La pharmacie de Salma",
      blocs: [
        p(`Salma a ouvert sa pharmacie à Nabeul il y a trois ans. Le stock, les rayonnages, le matériel et la caisse valent ${dt(pharma.valeur)}. À la banque, elle a ${dt(pharma.epargne)} d'épargne. Une nuit de février, un court-circuit met le feu à la réserve. Au matin, il ne reste rien.`),
        p(`Deux suites sont possibles. Sans contrat, Salma perd sa pharmacie, son épargne ne couvre qu'une petite partie des dégâts et elle doit encore rembourser son prêt. Avec un contrat à ${dt(pharma.prime)} par an, elle déclare le sinistre, reçoit de quoi racheter son stock et rouvre au printemps.`),
        p("Entre ces deux histoires, il y a une signature et moins de trois dinars par jour. Ce chapitre explique ce que Salma a vraiment acheté, pourquoi le prix lui convient alors qu'elle n'aura sans doute jamais d'incendie, et ce que tout un pays y gagne."),
      ],
      note: FICTIF,
    },
    sections: [
      section("definition", "Transférer un risque contre un prix",
        def("assurance", "Un contrat par lequel une personne paie une prime pour que l'assureur lui verse une prestation si un événement prévu au contrat se réalise."),
        p("Trois mots portent cette définition. La **prime** est certaine : Salma la paie chaque année, feu ou pas. L'**événement** est incertain : personne ne sait s'il arrivera, ni quand. La **prestation** est une promesse : elle n'est due que si l'événement arrive et si le contrat le couvre."),
        p("L'assurance ne supprime donc pas le risque. Elle n'éteint aucun feu et n'évite aucun accident. Elle change la personne qui en supporte les conséquences financières. Avant la signature, c'est Salma ; après, c'est la compagnie."),
        loi("La définition légale", "Code des assurances, articles 1 et 4", "code-assurances", "L'article 1 définit le contrat d'assurance par cet échange : l'assureur fournit une prestation en argent à l'assuré ou au bénéficiaire quand le risque se réalise, en contrepartie d'une prime ou d'une cotisation. L'article 4 ajoute que toute personne qui a un intérêt légitime à la conservation d'une chose peut la faire assurer."),
        p("Cinq personnes peuvent apparaître dans un contrat, et la même personne joue souvent plusieurs rôles. Quand un père assure sa voiture, il est à la fois souscripteur et assuré. Quand une entreprise assure la santé de ses salariés, les rôles se séparent."),
        tableau("Qui est qui dans un contrat", ["Rôle", "Ce qu'il fait", "Dans une entreprise qui assure la santé de ses salariés"], [
          ["[[assureur|L'assureur]]", "Porte le risque et paie la prestation", "La compagnie"],
          ["[[souscripteur|Le souscripteur]]", "Signe le contrat et paie la prime", "L'entreprise"],
          ["[[assure|L'assuré]]", "Est exposé au risque", "Le salarié"],
          ["[[beneficiaire|Le bénéficiaire]]", "Reçoit la prestation", "Le salarié, pour lui, son conjoint et ses enfants"],
          ["[[tiers|Le tiers]]", "N'a pas signé, mais peut être indemnisé", "Personne ici ; en auto, le piéton blessé"],
        ], { largeurs: [22, 33, 45] }),
      ),
      section("choix", "Pourquoi payer plus que la perte moyenne ?",
        p(`Faisons le calcul de Salma. Parmi mille commerces comme le sien, ${nb(feux)} brûlent chaque année en moyenne. Sa perte moyenne est donc bien plus faible que la valeur de sa pharmacie.`),
        calcul("Le compte de Salma", `Une chance sur ${nb(1 / pharma.chance)} de tout perdre dans l'année, pour un bien de ${dt(pharma.valeur)}.`, [
          ["Perte moyenne par an", `${nb(pharma.valeur)} × ${pct(pharma.chance)}`, dt(attendu), true],
          ["Prime demandée", "tarif de la compagnie", dt(pharma.prime)],
          ["Écart", `${nb(pharma.prime)} − ${nb(attendu)}`, dt(pharma.prime - attendu)],
        ], `Chaque année, Salma paie ${dt(pharma.prime - attendu)} de plus que sa perte moyenne. Cet écart paie le travail de la compagnie et sa marge de sécurité.`),
        p(`Est-ce une mauvaise affaire ? Regardez ce qui lui reste au lendemain d'un incendie, puis au lendemain d'une année calme. La perte moyenne de ${dt(attendu)} n'arrivera jamais : dans la réalité, Salma perd ${dt(0)} ou ${dt(pharma.valeur)}. Or ${dt(pharma.valeur)}, elle ne les a pas.`),
        barres("Le contrat coûte un peu chaque année et évite la ruine", { alt: "Épargne de Salma en fin d'année.", unite: "DT", items: [
          { nom: "Année calme, sans contrat", v: pharma.epargne, c: "cout" }, { nom: "Année calme, avec contrat", v: pharma.epargne - pharma.prime, c: "prix" },
          { nom: "Incendie, sans contrat", v: pharma.epargne - pharma.valeur, c: "cout", fort: true }, { nom: "Incendie, avec contrat", v: pharma.epargne - pharma.prime, c: "prix", fort: true },
        ] }, { note: "Épargne en fin d'année, avec un départ à 20 000 DT. Exemple fictif : le contrat rembourse ici la totalité des biens." }),
        p("Avec le contrat, les deux années se ressemblent. C'est exactement ce que Salma achète : un résultat connu d'avance. Les économistes parlent d'[[aversion-risque]]. La plupart des gens préfèrent une petite perte certaine à une petite chance de tout perdre, même si la première coûte un peu plus cher en moyenne."),
        h3("Ce qu'il faut assurer, et ce qu'il vaut mieux garder"),
        p("Ce raisonnement donne une règle simple. Un risque mérite un contrat quand il est rare et que sa conséquence dépasse ce que l'on peut payer soi-même. Un téléphone rayé, une vitre cassée ou un petit accrochage coûtent peu : on peut les garder à sa charge et économiser sur la prime."),
        tableau("Faut-il assurer ce risque ?", ["", "Perte supportable", "Perte insupportable"], [
          ["**Événement fréquent**", "Le garder : on le prévoit dans son budget", "Le prévenir d'abord ; l'assureur refusera ou demandera très cher"],
          ["**Événement rare**", "Au choix : une franchise suffit souvent", "**L'assurer** : incendie, décès, blessure grave causée à autrui"],
        ], { largeurs: [22, 36, 42] }),
        atelier("assurer", "Faut-il s'assurer ?", "Changez la valeur du bien et l'épargne. Regardez à partir de quand la perte devient insupportable."),
        erreur("« J'ai payé dix ans pour rien »", `Une cliente n'a eu aucun sinistre et regrette ses ${nb(10)} primes de ${dt(pharma.prime)}.`,
          [`10 × ${nb(pharma.prime)} = ${dt(10 * pharma.prime)} perdus`, "Le raisonnement juge le contrat après coup, quand on sait déjà qu'il n'y a pas eu de feu."],
          [`10 ans de protection de ${dt(pharma.valeur)}`, `Le service a été rendu chaque jour. Il aurait fallu ${nb(pharma.valeur / pharma.prime)} ans d'économies à ${dt(pharma.prime)} pour réunir la même somme.`]),
      ),
      section("payer", "Ce que l'assurance paie en Tunisie",
        p(`En ${an}, les compagnies tunisiennes ont versé **${nb(total, 1)} millions de dinars** (MD) à leurs assurés et aux victimes. Cela fait ${nb(parJour, 1)} millions de dinars par jour, dimanches et jours fériés compris. La figure 1.2 montre où va cet argent.`),
        barres(`L'automobile reçoit ${pct(ind("auto") / total, 0)} des indemnités versées en ${an}`, { alt: `Indemnités versées en ${an}.`, unite: "MD", dec: 1, items: [
          ["Automobile", "auto"], ["Vie et capitalisation", "vie"], ["Santé (groupe maladie)", "sante"], ["Incendie", "incendie"], ["Risques divers", "risques_divers"], ["Transport", "transport"], ["Agricole", "agricole"], ["Crédit", "credit_export"], ["Accidents du travail", "accidents_travail"],
        ].map(([nom, k]) => ({ nom: nom!, v: ind(k!), c: "cout" as const })) }, { source: `Données réelles, millions de dinars. CGA, rapport annuel ${an}, indemnisations réglées. Les acceptations en réassurance (${nb(ind("acceptations"), 1)} MD) ne sont pas dessinées.` }),
        p("Derrière ces barres, il y a des situations très différentes : un garagiste payé pour une aile froissée, une famille qui touche un capital après un décès, un salarié remboursé de ses lunettes, une usine reconstruite. On peut les ranger en trois familles."),
        liste("**Protéger ce que l'on possède** : maison, voiture, stock, récolte. Ce sont les assurances de choses.", "**Protéger ce que l'on doit aux autres** : si vous blessez un piéton, la dette peut dépasser toute une vie de salaire. C'est l'[[responsabilite|assurance de responsabilité]].", "**Protéger les personnes** : maladie, accident, invalidité, décès, retraite."),
        p(`Les deux premières familles réparent une perte et ne doivent jamais enrichir l'assuré. La troisième verse une somme convenue d'avance, car la vie humaine n'a pas de prix de marché. Nous reviendrons sur cette différence au chapitre ${numero("contrat")}.`),
      ),
      section("credit", "Sans assurance, moins de crédit et moins de commerce",
        p("L'effet le moins visible de l'assurance est aussi l'un des plus utiles : elle rend possibles des opérations que personne n'oserait faire sans elle."),
        h3("Le prêt immobilier"),
        p(`Mehdi emprunte ${dt(pret.capital)} pour un appartement. La banque prête sur vingt ans à un homme dont la vie peut s'arrêter demain. Elle lui demande donc un contrat décès : si Mehdi meurt, l'assureur rembourse ce qui reste dû. S'il a déjà remboursé ${dt(pret.rembourse)} de capital, l'assureur versera ${nb(pret.capital)} − ${nb(pret.rembourse)} = **${dt(pret.capital - pret.rembourse)}** à la banque. La famille garde l'appartement, sans dette.`),
        p("Sans ce contrat, la banque prêterait moins, plus cher, ou demanderait un garant. L'assurance protège ici trois personnes d'un coup : la famille, la banque et le garant qu'il n'a pas fallu trouver."),
        h3("La vente à l'étranger"),
        p(`Une huilerie de Sfax vend pour ${dt(export_.facture)} d'huile d'olive à un nouveau client italien, payable à 90 jours. Si le client fait faillite, l'huilerie peut disparaître avec lui. L'[[credit-export|assurance-crédit à l'exportation]] rembourse une grande part de la facture impayée. Avec une garantie de ${pct(export_.quotite)}, l'huilerie récupère ${nb(export_.facture)} × ${pct(export_.quotite)} = **${dt(export_.facture * export_.quotite)}**.`),
        p("Le contrat change aussi sa façon de vendre. Elle peut accorder des délais, accepter un client qu'elle ne connaît pas et obtenir une avance de sa banque sur une facture désormais garantie."),
        etapes("Une garantie, et toute la chaîne avance", { cote: true, etapes: [
          { t: "L'assureur", x: "garantit la facture ou le prêt", c: "cie" }, { t: "La banque", x: "accepte de prêter ou d'avancer l'argent", c: "prix" }, { t: "L'entreprise", x: "investit, achète, livre à crédit", c: "prix" }, { t: "Le client", x: "obtient un délai de paiement", c: "cout" },
        ] }),
      ),
      section("obligatoires", "Quand la loi oblige à s'assurer",
        p("Laisser chacun choisir fonctionne quand le risque ne concerne que lui. Quand il menace les autres, la loi intervient. Un automobiliste sans contrat qui blesse un enfant ne pourra jamais payer les soins : c'est la victime qui supporterait la perte. L'obligation protège donc surtout ceux qui n'ont rien signé."),
        tableau("Les principales assurances obligatoires en Tunisie", ["Assurance", "Qui doit la souscrire", "Texte"], [
          ["Responsabilité civile automobile", "Toute personne dont le véhicule terrestre à moteur, ou la remorque, circule", "Code des assurances, article 110"],
          ["[[decennale|Responsabilité décennale]]", "Les intervenants dans la construction d'un ouvrage", "Code des assurances, articles 95 à 100"],
          ["Incendie des entreprises", "Les exploitants d'une industrie, d'un commerce ou d'un hôtel", "Loi n° 80-88, article 29"],
          ["Transport à l'importation", "Les importateurs de marchandises", "Loi n° 80-88, article 30"],
        ], { largeurs: [27, 43, 30], note: "Liste non exhaustive : d'autres textes imposent une assurance à certaines professions ou activités." }),
        p(`Salma n'avait donc pas le choix : une pharmacie est un commerce, et l'assurance incendie y est obligatoire. L'amende prévue par la loi n° 80-88 va de ${nb(100)} à ${dt(1000)}, et double en cas de récidive.`),
        loi("Et si je roule sans assurance ?", "Code des assurances, article 115", "code-assurances", "Le contrevenant risque une amende de 100 à 1 000 DT et un emprisonnement de seize jours à trois mois, ou l'une de ces deux peines. L'amende est doublée en cas de récidive. S'il blesse quelqu'un, le fonds de garantie des victimes peut indemniser le blessé, puis se retourner contre lui."),
        p(`Une obligation n'a de sens que si chacun peut trouver un assureur. Le code prévoit donc un recours en cas de refus : le bureau central de tarification pour l'automobile (chapitre ${numero("prime")}), et le ministre chargé des Finances pour l'incendie et le transport à l'importation.`),
      ),
      section("epargne", "Des primes qui financent l'économie",
        p(`L'assureur encaisse la prime en début d'année et paie les sinistres plus tard, parfois des années plus tard. Entre les deux, l'argent ne dort pas : il est placé. Fin ${FTUSA25.annee}, les compagnies détenaient **${nb(FTUSA25.placements, 0)} millions de dinars** de placements, soit plus de deux fois et demie leurs primes de l'année.`),
        p("Une partie est prêtée à l'État sous forme de bons du Trésor. Une autre achète des obligations d'entreprises, des actions cotées à la Bourse de Tunis ou des immeubles. L'assuré qui paie sa prime participe donc, sans le savoir, au financement d'une école, d'une usine ou d'une route."),
        lignes("Les placements dépassent deux fois et demie les primes de l'année", { alt: "Primes et placements de 2023 à 2025.", unite: "MD", dec: 0, x: FTUSA25.trois.annees, series: [{ nom: "Placements en fin d'année", c: "cie", v: FTUSA25.trois.placements }, { nom: "Primes de l'année", c: "prix", v: FTUSA25.trois.emises }] }, { source: "Données réelles, millions de dinars. FTUSA, rapport 2025, pages 6, 34 et 40." }),
        p(`Cet argent n'appartient pas librement à la compagnie. Il garantit les promesses faites aux assurés, et la loi encadre son emploi : une part minimale en titres de l'État, des plafonds pour les immeubles et les actions. Le chapitre ${numero("placements")} détaille ces règles.`),
      ),
      section("mesurer", "Mesurer la place de l'assurance dans un pays",
        p("Deux nombres reviennent dans tous les rapports. Le [[penetration]] compare les primes à la richesse produite dans l'année, le PIB. La [[densite]] divise les primes par le nombre d'habitants."),
        reel(`La Tunisie en ${an}`, `Les primes ont atteint ${nb(der.v, 1)} MD.`, [
          ["Taux de pénétration", "primes ÷ PIB", `${nb(pen.v, 2)} %`, true],
          ["PIB qui correspond", `${nb(der.v, 0)} ÷ ${nb(pen.v, 2)} %`, `${nb(pib / 1000, 0)} milliards DT`],
          ["Prime par habitant", "primes ÷ population", dt(hab.v), true],
        ]),
        lignes(`En ${an - prem.annee} ans, la pénétration est passée de ${nb(pen0.v, 2)} % à ${nb(pen.v, 2)} %`, { alt: "Taux de pénétration de l'assurance en Tunisie.", unite: "%", dec: 2, x: m.penetration.map((x) => x.annee), series: [{ nom: "Taux de pénétration", c: "prix", v: m.penetration.map((x) => x.v) }] }, { source: "Données réelles. CGA et FTUSA, rapports annuels." }),
        p(`Le taux a gagné ${nb(pen.v - pen0.v, 2)} point en ${an - prem.annee} ans. C'est peu, alors que les primes ont été multipliées par ${nb(der.v / prem.v, 1)} sur la même période. Les deux faits sont vrais ensemble : le PIB, lui aussi, a beaucoup augmenté en dinars. Un taux de pénétration stable ne signifie donc pas que l'assurance recule ; elle avance alors au même pas que l'économie.`),
        colonnes(`Chaque habitant paie en moyenne ${nb(hab.v)} DT de primes en ${an}`, { alt: "Primes par habitant depuis 2018.", unite: "DT", dec: 0, items: m.parHabitant.filter((x) => x.annee >= 2018).map((x) => ({ nom: String(x.annee), v: x.v })) }, { source: "Données réelles, en dinars courants. FTUSA, rapports annuels." }),
        erreur("Comparer des montants sans penser à l'inflation", `La prime par habitant est passée de ${nb(m.parHabitant.at(-2)!.v)} à ${dt(hab.v)} en un an.`,
          ["« Les Tunisiens sont mieux protégés »", "Une partie de la hausse vient seulement des prix : une voiture plus chère à réparer coûte plus cher à assurer."],
          ["« Les primes montent plus vite que les prix »", "On compare d'abord la hausse des primes à l'inflation de la même année, puis on regarde le nombre de contrats."]),
      ),
      section("limites", "Ce que l'assurance ne fait pas",
        p("Un bon professionnel sait aussi expliquer les limites de son produit. Il y en a quatre, et chacune répond à une raison précise."),
        liste("**Elle ne couvre pas ce qui est certain.** Un toit usé qui finira par fuir relève de l'entretien, pas du hasard.", "**Elle ne couvre pas ce que l'assuré provoque exprès.** L'article 4 du code exclut la faute intentionnelle ou dolosive.", "**Elle ne remplace pas la prévention.** Un extincteur évite l'incendie ; le contrat ne fait que le payer.", "**Elle ne rend pas ce qui n'a pas de prix.** Un capital aide une famille à vivre, il ne remplace personne."),
        p("Il existe un piège plus discret. Quand on se sait couvert, on fait parfois moins attention : on ferme moins bien la porte, on roule un peu plus vite. C'est l'[[alea-moral]]. Les franchises, le bonus-malus et les contrôles servent à le limiter, en laissant à l'assuré une raison de rester prudent."),
      ),
    ],
    essentiel: [
      "Assurer, c'est échanger une petite perte certaine, la prime, contre la protection d'une grande perte incertaine.",
      "La prime dépasse la perte moyenne. Elle reste avantageuse quand la perte possible dépasse ce que l'on peut payer.",
      "Un risque rare et grave s'assure ; un petit risque fréquent se garde.",
      "Certaines assurances sont obligatoires, surtout pour protéger les victimes.",
      "L'assurance facilite le crédit et le commerce, et ses placements financent l'économie.",
      `En ${an}, les primes représentent ${nb(pen.v, 2)} % du PIB tunisien, soit ${nb(hab.v)} DT par habitant.`,
    ],
    exercices: [
      exo("La perte moyenne d'un atelier", "Un atelier de couture vaut 90 000 DT. Le risque d'incendie total est de 1 sur 300 par an. Quelle est la perte moyenne annuelle ? Si la prime est de 420 DT, quel est l'écart ?", [["Perte moyenne", 90_000 / 300, "DT"], ["Écart", 420 - 300, "DT"]], `90 000 ÷ 300 = **${dt(300)}**.`, `420 − 300 = **${dt(120)}**. Cet écart paie les frais et la marge de sécurité de l'assureur.`),
      exo("Le capital restant", "Un emprunteur a pris un prêt de 150 000 DT. Il a remboursé 40 % du capital quand il décède. Quelle somme l'assureur verse-t-il à la banque ?", [["Capital versé", 150_000 * 0.6, "DT"]], `Il reste ${pct(0.6)} du capital à rembourser : 150 000 × ${pct(0.6)} = **${dt(90_000)}**.`),
      exo("La facture impayée", "Une entreprise de dattes de Tozeur exporte pour 80 000 DT. Le client fait faillite. La garantie est de 85 %. Que reçoit-elle, et que perd-elle ?", [["Indemnité", 68_000, "DT"], ["Perte", 12_000, "DT"]], `80 000 × ${pct(0.85)} = **${dt(68_000)}**.`, `Il lui reste à charge 80 000 − 68 000 = **${dt(12_000)}**.`),
      exo("Le taux de pénétration", "Dans un pays imaginaire, les primes sont de 6 000 MD, le PIB de 200 000 MD et la population de 15 millions d'habitants. Calculez le taux de pénétration et la prime par habitant.", [["Pénétration", 3, "%"], ["Prime par habitant", 400, "DT"]], `6 000 ÷ 200 000 = **${pct(0.03)}**.`, `6 000 millions ÷ 15 millions = **${dt(400)}**.`),
      exo("Garder ou assurer ?", "Une école possède 40 tablettes à 600 DT. Elle en casse 5 % par an. Combien doit-elle prévoir dans son budget ? L'assureur propose 1 500 DT pour couvrir la casse : quel est le surcoût ?", [["Budget de casse", 1_200, "DT"], ["Surcoût", 300, "DT"]], `40 × ${pct(0.05)} = 2 tablettes, soit 2 × 600 = **${dt(1_200)}**.`, `1 500 − 1 200 = **${dt(300)}**. La perte est petite et prévisible : l'école a intérêt à la garder.`),
    ],
    sources: [
      CODE("articles 1, 4, 95 à 100, 110, 112 et 115"),
      source("Assurance incendie obligatoire", "loi n° 80-88 du 31 décembre 1980, articles 29 et 31 ; décret n° 81-1595", "reglementation/loi-1980-88-art29"),
      source("Assurance du transport à l'importation", "loi n° 80-88, article 30 ; décret n° 81-1596", "reglementation/loi-1980-88-art30"),
      source("Indemnisations par branche", `CGA, rapport annuel ${an}`, "marche"),
      source("Primes, placements, pénétration", `FTUSA, rapport ${FTUSA25.annee}, pages 6 et 34 à 41`),
    ],
  });
}
