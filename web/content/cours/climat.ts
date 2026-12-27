/** Chapitre sur le climat et les catastrophes naturelles. Chiffres : rapport de synthèse CGA et Banque mondiale. */
import { atelier, barres, calcul, chapitre, colonnes, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { auMoinsUneFois, calamite, parametrique } from "@/lib/cours/suite";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const RAPPORT = "https://www.cga.gov.tn/fileadmin/contenus/pdf/Rapport_de_Synthese__Base_deDonnees_Des_Expositions_Financieres_de_la_Tunisie_aux_Catastrophes_Naturelles.pdf";
const EXPO = 625_227, INOND = 394.72, SEISME = 425.46;
const C = calamite(40_000, 0.5), P = parametrique(140, 200, 100, 20_000);
if (C.indemnite !== 12_000 || P !== 12_000 || pct(auMoinsUneFois(100, 30), 0) !== pct(0.26)) throw new Error("Climat : les exemples ne correspondent plus au texte.");
const T: [number, number][] = [10, 20, 30, 50, 70, 100].map((n) => [n, auMoinsUneFois(100, n) * 100]);

export function climat() {
  return chapitre("climat", {
    chapeau: "Un incendie choisit une maison. Une crue choisit une ville entière. Cette différence change tout : le prix, le contrat, la réassurance, et le rôle de l'État.",
    objectifs: ["raconter les grandes catastrophes que le pays a connues ;", "expliquer pourquoi elles sont si difficiles à assurer ;", "lire une période de retour sans se tromper ;", "dire qui paie après une crue ou une sécheresse ;", "calculer une aide du fonds des calamités agricoles ;", "comprendre une assurance qui paie selon la pluie."],
    ouverture: {
      titre: "Nabeul, septembre 2018",
      blocs: [
        p("Près de 200 millimètres d'eau en quelques heures : ce que la région reçoit d'habitude en six mois. Six personnes meurent. Plus de 2 500 maisons et 57 écoles sont abîmées, 1 791 agriculteurs sont sinistrés. Ces chiffres sont réels."),
        p("Imaginons maintenant Mourad, épicier au bord de l'oued. L'eau est montée à la hauteur du comptoir. Il est assuré contre l'incendie et le vol. Il appelle son agent, plein d'espoir. Un silence, puis : « Monsieur Mourad, avez-vous pris l'extension inondation ? »"),
        p("Il ne savait pas qu'elle existait. Personne ne le lui avait dit. **Ce chapitre est écrit pour que cette phrase ne soit plus jamais prononcée après la pluie.**"),
      ],
      note: "Les faits et les chiffres de la crue de 2018 viennent du rapport de synthèse du CGA et de la Banque mondiale. Mourad et les autres personnes du chapitre sont imaginaires.",
    },
    sections: [
      section("memoire", "Ce que le pays a déjà vécu",
        def("catastrophe-naturelle", "Un événement de la nature d'une force exceptionnelle, qui frappe en même temps un grand nombre de personnes et de biens."),
        tableau("Cinq dates à retenir", ["Année", "Événement", "Ce qu'il a laissé"], [
          ["1957", "Séisme de Jendouba, magnitude 5,6", "13 morts, plusieurs bâtiments effondrés"],
          ["1969", "Pluies d'automne, de 600 à 900 mm, centre et sud", "542 morts, 340 000 sans-abri, 70 540 foyers détruits"],
          ["1973", "Crue de la Medjerda", "100 morts"],
          ["1987 à 1989", "Sécheresse sur tout le pays", "récoltes perdues, puis une invasion de criquets"],
          ["2018", "Crue soudaine de Nabeul", "6 morts, plus de 2 500 maisons et 57 écoles touchées"],
        ], { largeurs: [16, 44, 40], note: "Source : rapport de synthèse du CGA et de la Banque mondiale, p. 11 à 13." }),
        barres("Les inondations ont tué bien plus que les séismes", { alt: "Nombre de morts par événement.", unite: "", dec: 0, items: [{ nom: "Pluies de 1969", v: 542, c: "cout" }, { nom: "Crue de 1973", v: 100, c: "cout" }, { nom: "Séisme de 1957", v: 13, c: "prix" }, { nom: "Crue de 2018", v: 6, c: "cout" }] }, { source: "Données réelles. Rapport de synthèse CGA et Banque mondiale." }),
        p("Le climat change la donne. Selon le même rapport, la température moyenne a augmenté d'environ 1,4 °C au cours du vingtième siècle. La pluie annuelle baisse, mais les pluies très fortes deviennent plus fréquentes au nord. Moins d'eau, et plus d'inondations : ce n'est pas une contradiction, c'est la même eau qui tombe plus mal."),
      ),
      section("difficile", "Pourquoi c'est si difficile à assurer",
        p(`Le chapitre ${numero("risque")} posait une condition : pour se partager les pertes, il faut que les sinistres ne tombent pas tous ensemble. L'incendie respecte cette condition. La crue la détruit.`),
        calcul("Mille maisons, deux dangers", "Chaque maison vaut 150 000 DT. Un incendie touche une maison sur 500 par an, au hasard. Une crue arrive une année sur cinquante et abîme 300 maisons, pour un cinquième de leur valeur.", [
          ["Incendies par an", "1 000 ÷ 500", "2 maisons"], ["Coût d'une année ordinaire", "2 × 150 000", dt(300_000)],
          ["Coût de la crue", "300 × 150 000 ÷ 5", dt(9_000_000), true], ["Crue, moyenne par an", "9 000 000 ÷ 50", dt(180_000)],
        ], "En moyenne, la crue coûte moins cher que l'incendie. Mais elle réclame trente années d'incendies en une seule matinée."),
        colonnes("Sept années calmes ne préparent pas à la huitième", { alt: "Coût annuel, en milliers de dinars : la dernière année est celle de la crue.", unite: "", dec: 0, axe: "Coût annuel, en milliers de dinars", items: [["1", 300], ["2", 150], ["3", 450], ["4", 300], ["5", 600], ["6", 300], ["7", 150], ["8", 9_300]].map(([nom, v]) => ({ nom: `An ${nom}`, v: v as number, c: v === 9_300 ? "cout" as const : "prix" as const })) }, { note: "Exemple fictif : sept années d'incendies, puis une année avec incendies et crue." }),
        p("Trois autres difficultés s'ajoutent :"),
        liste("**L'antisélection** : celui qui habite au bord de l'oued veut s'assurer. Celui de la colline, non.", "**L'oubli** : trois ans après la crue, plus personne ne demande la garantie.", "**Le manque de données** : on ne calcule pas bien ce qui n'est arrivé que trois fois."),
      ),
      section("cent-ans", "La crue de cent ans n'attend pas cent ans",
        def("periode-retour", "Le nombre moyen d'années entre deux événements d'une même force. Une crue « de cent ans » a une chance sur cent d'arriver chaque année. Elle peut donc revenir l'an prochain."),
        p("Imaginez un maire qui déclare : « Nous l'avons eue, nous sommes tranquilles pour un siècle. » C'est l'erreur du joueur qui croit que la pièce se souvient. Chaque année, le tirage recommence."),
        formule("Chance de vivre l'événement", "−", "1", "(1 − 1 ÷ période) puissance années"),
        calcul("Une maison, trente ans de crédit", "La maison se trouve dans une zone touchée par la crue de cent ans.", [
          ["Chance d'être épargné une année", "1 − 1 ÷ 100", "99 %"], ["Trente années de suite", "0,99 puissance 30", "74 %"], ["Être inondé au moins une fois", "1 − 74 %", "26 %", true],
        ], "Plus d'une chance sur quatre, pendant la durée d'un crédit. Expliqué ainsi, le mot « cent ans » rassure beaucoup moins."),
        colonnes("Plus on reste, plus la crue de cent ans devient probable", { alt: "Probabilité de vivre au moins une crue de cent ans.", unite: "%", dec: 0, axe: "Probabilité d'au moins une crue", items: T.map(([n, v]) => ({ nom: `${n} ans`, v, c: n === 30 ? "cout" as const : "prix" as const })) }, { note: "Calcul de probabilité. Même en cent ans, la crue n'est pas certaine." }),
        atelier("crue", "Votre maison et la crue", "Choisissez la période de retour et le nombre d'années où vous comptez habiter là."),
      ),
      section("exposition", "Combien vaut ce qui peut être détruit ?",
        p("Avec l'appui de la Banque mondiale, le CGA et le ministère des Finances ont compté les bâtiments du pays, gouvernorat par gouvernorat, et estimé leur valeur. C'est l'[[exposition]] : non pas ce que l'on perdra, mais ce qui se trouve sur la table."),
        barres("Les logements représentent près de 79 % de la valeur exposée", { alt: "Exposition par secteur, en milliards de dinars.", unite: "", dec: 1, items: [["Logements", 492.3], ["Éducation", 43.1], ["Commerce", 32.9], ["Industrie", 31.9], ["Tourisme", 18.1], ["Santé", 5.8], ["Finance", 1.1]].map(([nom, v]) => ({ nom: nom as string, v: v as number, c: "cie" as const })) }, { source: "Données réelles, en milliards de dinars ; total : 625,2. Rapport de synthèse CGA et Banque mondiale, p. 32 à 34." }),
        p("Puis on croise ces valeurs avec les cartes de crues et de séismes. On obtient la **perte annuelle moyenne** : ce qu'il faudrait mettre de côté chaque année, en moyenne sur des siècles, pour réparer les bâtiments."),
        reel("Ce que coûtent les catastrophes, par an, en moyenne", "En millions de dinars, bâtiments seulement.", [
          ["Inondations", "estimation du rapport", nb(INOND, 1)], ["Séismes", "estimation du rapport", nb(SEISME, 1)], ["Ensemble", `${nb(INOND, 1)} + ${nb(SEISME, 1)}`, nb(INOND + SEISME, 1), true],
          ["Rapporté à la valeur exposée", `${nb(INOND + SEISME, 1)} ÷ ${nb(EXPO)}`, pct((INOND + SEISME) / EXPO, 2)],
        ], "Le séisme, oublié parce que rare, pèse autant que l'inondation dans la moyenne."),
        barres("Pour les inondations, Jendouba arrive en tête", { alt: "Perte annuelle moyenne due aux inondations, cinq premiers gouvernorats.", unite: "MD", dec: 1, items: [["Jendouba", 66.76], ["Manouba", 39.74], ["Béja", 33.94], ["Sousse", 30.49], ["Bizerte", 30.01]].map(([nom, v]) => ({ nom: nom as string, v: v as number, c: "cout" as const })) }, { source: "Données réelles, en millions de dinars par an. Ces cinq gouvernorats réunissent 51 % du total. Rapport CGA et Banque mondiale, p. 34." }),
        barres("Pour les séismes, ce sont Sousse et Nabeul", { alt: "Perte annuelle moyenne due aux séismes, six premiers gouvernorats.", unite: "MD", dec: 1, items: [["Sousse", 49.88], ["Nabeul", 43.59], ["Tunis", 35.73], ["Ben Arous", 33.4], ["Ariana", 29.23], ["Manouba", 29.14]].map(([nom, v]) => ({ nom: nom as string, v: v as number, c: "prix" as const })) }, { source: "Données réelles, en millions de dinars par an. Rapport CGA et Banque mondiale, p. 35." }),
        p("Attention à la lecture : ce sont des moyennes calculées par un modèle. Aucune année ne ressemblera à la moyenne. La plupart coûteront presque rien, et une seule coûtera très cher."),
      ),
      section("paie", "Le lendemain, qui paie ?",
        p("En Tunisie, la catastrophe naturelle n'est pas couverte automatiquement. D'après le rapport, elle se vend le plus souvent comme une **extension** du contrat de dommages, avec une franchise propre. Le rapport ajoute que l'état de catastrophe doit être constaté par un arrêté publié au Journal officiel pour que la garantie joue. Lisez donc la clause exacte de votre contrat."),
        tableau("Les deux extensions courantes", ["Extension", "Ce qu'elle couvre", "Le point à vérifier"], [
          ["Tremblement de terre", "les dommages, y compris l'incendie qui suit, et le raz-de-marée consécutif", "la franchise, souvent en part de la valeur"],
          ["Inondation", "débordement de rivière, eau de pluie, mer, coulée de boue", "la définition : une fuite d'eau n'est pas une inondation"],
        ], { largeurs: [22, 46, 32], note: "D'après les annexes I-16 et I-17 publiées par la FTUSA et citées par le rapport." }),
        etapes("Une facture, plusieurs étages", { etapes: [
          { t: "La famille ou l'entreprise", x: "paie la franchise, et tout ce qui n'est pas assuré.", c: "prix" },
          { t: "La compagnie", x: "paie les sinistres garantis, jusqu'à la limite qu'elle garde pour elle.", c: "cie" },
          { t: "Les réassureurs", x: "prennent le relais au-dessus. Tunis Re participe à tous les programmes du marché.", c: "cie" },
          { t: "L'État et la solidarité", x: "secours, fonds publics, dons : utiles, mais ni garantis ni complets.", c: "cout" },
        ] }),
        reel("Ce qu'a payé le fonds public après Nabeul", "Une loi de 2019 a permis, à titre exceptionnel, d'utiliser le fonds de garantie des assurés pour les entreprises sinistrées.", [
          ["Entreprises indemnisées", "gestion confiée à Tunis Re", "173"], ["Montant total", "en dinars", dt(7_010_000)], ["Moyenne par entreprise", "7 010 000 ÷ 173", dt(Math.round(7_010_000 / 173)), true],
        ], "Les besoins de reconstruction, tous secteurs réunis, avaient été estimés à environ 100 millions de dollars. L'aide publique arrive, mais ne remplace pas un contrat."),
        erreur("Compter sur l'État", "Un hôtelier refuse l'extension inondation, trop chère à ses yeux.",
          ["« En cas de malheur, l'État paiera »", "L'aide de 2018 était exceptionnelle, limitée à certaines entreprises, et décidée après coup."],
          ["Assurer le grave, garder le léger", "Une franchise plus élevée fait baisser le prix, et la garantie reste là pour le désastre."]),
      ),
      section("fonds", "La sécheresse et le fonds des calamités",
        p(`Le chapitre ${numero("transport")} l'annonçait : la sécheresse frappe tout le monde à la fois, et les compagnies l'assurent peu. La loi de finances pour 2018 a donc créé un fonds d'indemnisation des dommages agricoles dus aux [[calamite|calamités naturelles]]. L'agriculteur y adhère, et cotise.`),
        loi("La base du fonds", "Loi de finances pour 2018, complétée par la loi de finances pour 2025, article 19", "loi-2024-48-art1", "Depuis 2025, le fonds est géré selon une convention entre le ministre des finances et celui de l'agriculture. Deux décrets de 2018 fixent ses règles de calcul."),
        tableau("Les règles en chiffres", ["Règle", "Valeur"], [["Contribution de l'agriculteur", "2,5 % de la valeur de production, ou des coûts, qu'il déclare"], ["Dommage minimal", "25 %"], ["Part indemnisée", "60 %, appliquée au taux de dommage"], ["Durée du contrat", "3 ans, renouvelable au début d'une saison"], ["Déclencheur", "un décret qui reconnaît la calamité, sa zone, sa période et les activités touchées"], ["Limite", "l'argent disponible dans le fonds"]], { largeurs: [36, 64], note: "Décrets gouvernementaux n° 2018-821 et n° 2018-822 du 9 octobre 2018." }),
        calcul("Le blé de Hayet", `Hayet déclare une production de ${dt(40_000)}. La sécheresse en détruit la moitié. Un décret reconnaît la calamité dans sa région.`, [
          ["Contribution payée", "40 000 × 2,5 %", dt(C.contribution)], ["Dommage", "40 000 × 50 %", dt(C.dommage)], ["Seuil de 25 %", "50 % > 25 %", "atteint"], ["Aide calculée", "20 000 × 60 %", dt(C.indemnite), true],
        ], "Elle garde 8 000 DT de perte. Et si le fonds manque d'argent cette année-là, l'aide peut être plus faible."),
        p("Le seuil a un effet brutal : avec 24 % de pertes, Hayet ne reçoit rien ; avec 25 %, elle reçoit 6 000 DT. D'où l'importance de l'expertise, et de la date à laquelle on la fait."),
        atelier("calamite", "Le fonds, pas à pas", "Changez la valeur déclarée et le dommage. Cherchez l'effet du seuil de 25 %."),
      ),
      section("parametrique", "L'assurance qui paie selon la pluie",
        def("parametrique", "Un contrat qui ne mesure pas la perte, mais un chiffre incontestable : la pluie tombée, la force du vent, la magnitude d'un séisme. Quand ce chiffre franchit un seuil, le contrat paie."),
        p("Plus d'expert, plus de facture, plus de discussion. Une station météo ou un satellite donne le chiffre. L'argent peut partir en quelques jours, au moment où l'agriculteur doit acheter ses semences."),
        calcul("Un contrat sur la pluie", "Capital : 20 000 DT. Le contrat commence à payer sous 200 mm de pluie. Il paie tout à partir de 100 mm. Cette année, il est tombé 140 mm.", [
          ["Pluie manquante", "200 − 140", "60 mm"], ["Largeur de la zone", "200 − 100", "100 mm"], ["Part payée", "60 ÷ 100", "60 %"], ["Versement", "20 000 × 60 %", dt(P), true],
        ]),
        lignes("Moins il pleut, plus le contrat paie", { alt: "Versement selon la pluie de la saison.", unite: "DT", dec: 0, min: 0, axe: "Pluie de la saison, en mm", x: [60, 80, 100, 120, 140, 160, 180, 200, 220, 240], series: [{ nom: "Versement", c: "cie", v: [60, 80, 100, 120, 140, 160, 180, 200, 220, 240].map((x) => parametrique(x, 200, 100, 20_000)) }] }, { note: "Exemple fictif, construit pour le cours." }),
        h3("Son défaut porte un nom"),
        p("La station a reçu 210 mm. Le champ de Hayet, à douze kilomètres, seulement 130. Le contrat ne paie rien, alors que la récolte est perdue. L'inverse existe aussi : le contrat paie un agriculteur qui n'a rien perdu. C'est le [[risque-base]]. On le réduit avec plus de stations, des satellites et de petites zones ; on ne le supprime pas."),
        tableau("Deux façons d'assurer une récolte", ["", "Contrat classique", "Contrat paramétrique"], [["Ce que l'on mesure", "la perte, dans le champ", "un indice, pour toute la zone"], ["Délai", "expertises, puis calcul", "quelques jours après le relevé"], ["Coût de gestion", "élevé", "faible"], ["Risque de fraude", "à surveiller", "presque nul"], ["Le défaut", "lent et cher", "peut payer à côté"]], { largeurs: [26, 36, 38] }),
        atelier("pluie", "Réglez votre contrat", "Déplacez la pluie et les deux seuils. Voyez à partir de quand le contrat paie."),
        p("Ce contrat est un exemple d'école. Dans les documents que nous avons consultés, nous n'avons pas trouvé de produit paramétrique vendu aux agriculteurs tunisiens."),
      ),
      section("agir", "Réduire la facture avant l'orage",
        tableau("Chacun à sa place", ["Qui", "Avant", "Le jour même"], [
          ["Une famille", "papiers et photos en lieu haut, extension lue avec l'agent", "couper l'électricité, monter, ne jamais traverser l'eau en voiture"],
          ["Un commerce", "stock sur palettes, copie des comptes ailleurs", "photographier avant de nettoyer, garder les biens abîmés"],
          ["Un agent", "proposer l'extension par écrit à chaque client", "appeler ses clients de la zone, sans attendre leurs appels"],
          ["Une compagnie", "carte de tous ses contrats, réassurance adaptée", "équipe d'experts réservée, avances rapides"],
        ], { largeurs: [18, 42, 40] }),
        h3("Connaître son cumul"),
        p("Une compagnie peut assurer 400 maisons dans la même vallée sans le savoir, si elles ont été vendues par six agents. La première protection est donc une carte. La seconde est la réassurance par événement : elle additionne tous les sinistres d'une même crue avant de les comparer au seuil (chapitre " + numero("reassurance") + ")."),
        calcul("La crue et la réassurance", "Une crue coûte 11 millions de dinars à une compagnie. Son traité par événement paie 15 millions au-delà de 3 millions.", [
          ["Coût de l'événement", "tous les sinistres réunis", "11 MD"], ["Part de la compagnie", "la priorité", "3 MD"], ["Part des réassureurs", "11 − 3", "8 MD", true],
        ], "Sans traité par événement, aucun sinistre isolé n'aurait dépassé les 3 millions, et la compagnie aurait tout payé."),
        empile("La même crue, avec et sans traité", { alt: "Qui paie les 11 millions.", unite: "MD", dec: 0, parts: [{ nom: "Compagnie", c: "cout" }, { nom: "Réassureurs", c: "cie" }], rows: [{ nom: "Avec traité", v: [3, 8] }, { nom: "Sans traité", v: [11, 0] }] }, { note: "Exemple fictif." }),
      ),
    ],
    essentiel: [
      "Une catastrophe frappe tout le monde à la fois : le partage ne suffit plus.",
      "Une crue de cent ans a une chance sur cent d'arriver chaque année.",
      "Sur trente ans, cela fait plus d'une chance sur quatre.",
      "L'extension inondation ou séisme se demande ; elle n'est pas automatique.",
      "Fonds agricole : 2,5 % de contribution, 25 % de dégâts au moins, 60 % d'aide.",
      "Un contrat paramétrique paie vite, et parfois à côté.",
    ],
    exercices: [
      exo("La crue de cinquante ans", "Une crue a une période de retour de 50 ans. Quelle est sa probabilité chaque année ? Et sur deux ans, au moins une fois ?", [["Chaque année", 2, "%"], ["En deux ans", 3.96, "%"]], "1 ÷ 50 = **2 %**.", "0,98 × 0,98 = 0,9604. 100 − 96,04 = **3,96 %**, un peu moins que 4 %."),
      exo("Le fonds des calamités", "Un arboriculteur déclare 60 000 DT de production. Le gel détruit 35 % de sa récolte, et la calamité est reconnue. Quelle est sa contribution ? Quelle aide peut-il espérer ?", [["Contribution", 1_500, "DT"], ["Aide", 12_600, "DT"]], `60 000 × 2,5 % = **${dt(1_500)}**.`, `35 % dépasse 25 %. 60 000 × 35 % × 60 % = **${dt(12_600)}**, dans la limite de l'argent du fonds.`),
      exo("Sous le seuil", "Même agriculteur, mais 20 % de dégâts. Quelle aide ?", [["Aide", 0, "DT"]], "20 % est inférieur au seuil de 25 % : **0 DT**, même avec 12 000 DT de perte."),
      exo("Le contrat pluie", "Capital : 30 000 DT. Seuil : 250 mm. Paiement total à 150 mm. Il est tombé 225 mm. Combien le contrat verse-t-il ?", [["Versement", 7_500, "DT"]], `250 − 225 = 25 mm manquants sur une zone de 100 : 25 %. 30 000 × 25 % = **${dt(7_500)}**.`),
      exo("Le traité par événement", "Une crue coûte 21 millions de dinars. Le traité paie 15 millions au-delà de 3 millions. Combien reste-t-il à la compagnie, en millions ?", [["Reste", 6, "MD"]], "Le réassureur paie au plus 15. 21 − 15 = **6 millions** : la priorité de 3, et 3 au-dessus du plafond."),
    ],
    sources: [
      source("Expositions financières de la Tunisie aux catastrophes naturelles", "CGA, ministère des Finances et Banque mondiale, rapport de synthèse, p. 11 à 37", RAPPORT),
      source("Fonds des calamités agricoles, organisation", "décret gouvernemental n° 2018-821 du 9 octobre 2018 (texte arabe)", "https://faolex.fao.org/docs/pdf/tun208175.pdf"),
      source("Fonds des calamités agricoles, contribution et indemnité", "décret gouvernemental n° 2018-822 du 9 octobre 2018 (texte arabe)", "https://faolex.fao.org/docs/pdf/tun208176.pdf"),
      source("Loi de finances pour 2025", "loi n° 2024-48 du 9 décembre 2024, article 19", "reglementation/loi-2024-48-art1"),
      source("Assurance paramétrique", "principe général ; contrat fictif"),
    ],
  });
}
