/** Takaful, deuxième niveau : prix de la gestion, placements, contrat familial, partage du surplus, prêt, retakaful, lecture de comptes réels. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { comparerModeles, partager, rembourser, tauxWakala } from "@/lib/cours/outils";
import { numero } from "./plan";

const CMF = "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/rapports-societes/";
const ZT = `${CMF}zitouna_takaful_efd311225.pdf`, AT = `${CMF}attakafulia_efd311225.pdf`;
const W = tauxWakala(4_200_000, 17_500_000, 0.02, 20_000_000), Q = rembourser(900_000, [250_000, 400_000, 700_000]);
const M = [{ cotisation: 1000, recu: 0 }, { cotisation: 1000, recu: 400 }, { cotisation: 2000, recu: 0 }, { cotisation: 2000, recu: 3000 }];
const D = partager(1800, M), B = comparerModeles(10, 6.2, 0.6), N = comparerModeles(10, 9, 0.6);
const egal = (a: number, b: number) => Math.abs(a - b) < 1e-6;
if (!egal(W.taux, 0.26) || !egal(W.commission, 5_200_000) || Q[2]!.rendu !== 250_000 || Q[2]!.libre !== 450_000 || D.tous.join() !== "300,300,600,600" || D.sansSinistre.join() !== "600,0,1200,0" || D.net.join() !== "500,300,1000,0"
  || !egal(B.tunisie.fonds, 1.45) || !egal(B.partage.gestion, 2.64) || !egal(N.tunisie.fonds, -1.35) || !egal(N.partage.gestion, 0.96) || Math.round(6_283_042 * 1.19) !== 4_516_145 + 2_960_675) throw new Error("takaful2 : les calculs ne correspondent plus au texte.");

export function takaful2() {
  return chapitre("takaful2", {
    chapeau: `Le chapitre ${numero("takaful")} a raconté les deux caisses de Lotfi. Le chapitre ${numero("comptabilite")} a montré leurs écritures. Reste le plus délicat : qui fixe le prix de la gestion ? Comment partager équitablement un surplus ? Que valent les vrais comptes publiés ?`,
    objectifs: ["calculer une commission wakala ;", "lire une commission sur les placements ;", "comparer trois contrats de gestion ;", "comprendre le takaful familial ;", "partager un surplus de trois façons ;", "suivre un prêt sans intérêt ;", "juger une compagnie takaful sur ses comptes."],
    ouverture: {
      titre: "La question de la dame au foulard bleu",
      blocs: [
        p("Une fois par an, la compagnie Nakhla Takaful invite ses adhérents. Il y a du jus, des petits gâteaux et beaucoup de tableaux. Au premier rang, une dame au foulard bleu lève la main."),
        p("« Monsieur, vous dites que la caisse est à nous. Alors, qui a décidé que vous prenez 26 dinars sur 100 ? Vous ? » Un silence. Lassaad, l'auditeur charaïque, repose son gâteau."),
        p("« Madame, c'est la meilleure question de la soirée. Ce chiffre ne se décide pas. Il se **démontre**. » Et il se lève pour prendre le feutre."),
      ],
      note: "Nakhla Takaful, ses chiffres et ses adhérents sont fictifs. Les comptes de Zitouna Takaful et d'At-Takafulia, plus loin, sont réels et publiés.",
    },
    sections: [
      section("prix", "Combien vaut la gestion ?",
        p("La compagnie est une mandataire. Elle travaille pour les adhérents, et sa paie s'appelle la [[wakala]]. Un arrêté de 2022 dit comment la calculer. On part des **dépenses de l'année précédente**, et non d'une envie."),
        h3("D'abord, ranger chaque dépense"),
        etapes("Trois tiroirs pour une facture", { etapes: [
          { t: "La compagnie paie, seule", x: "Des dépenses qui ne regardent pas les adhérents.", c: "cie" },
          { t: "La compagnie paie, la wakala rembourse", x: "Ce qui sert à gérer la caisse commune.", c: "prix" },
          { t: "La caisse paie elle-même", x: "Ce qui la concerne directement, selon une liste officielle.", c: "cout" },
        ] }),
        p("Le tableau annexé à l'arrêté passe les dépenses en revue, une par une. Une dépense absente de la liste ? Il faut l'avis du comité charaïque, puis l'**accord préalable du CGA**. On ne glisse donc pas le tapis du directeur dans la caisse des adhérents."),
        formule("Taux de wakala", "+", "dépenses couvertes ÷ cotisations", "marge de bénéfice"),
        calcul("Le feutre de Lassaad", "L'an dernier, Nakhla a dépensé 4,2 MD pour gérer la caisse. Les cotisations nettes valaient 17,5 MD. Marge : 2 %.", [
          ["Coût de la gestion", "4,2 ÷ 17,5", "24 %"], ["Avec la marge", "24 % + 2 %", "26 %"], ["Commission prévue sur 20 MD", "20 × 26 %", "5,2 MD", true],
        ], "Si la compagnie dépense vraiment 4,6 MD cette année, elle gagne 0,6 MD. Si elle en dépense 5,5, elle perd 0,3 MD. La caisse, elle, paie 26 % dans les deux cas."),
        loi("Le taux ne se négocie pas en cours de route", "Arrêté du 15 mars 2022", "arrete-2022-03-15", undefined, ["Le taux de wakala ne dépasse jamais **30 %** ; celui sur les placements, jamais **25 %**.", "Les taux sont fixés **avant le début** de l'année.", "Le comité charaïque les approuve, et le CGA en est informé sous **quinze jours**.", "Le calcul est séparé pour le takaful général et pour le familial. Il peut l'être aussi par catégorie d'assurance."]),
        p("La dame au foulard bleu a trouvé la faille : « Donc, si vous dépensez trop, vous serez mieux payés l'année suivante ? » Lassaad sourit. « Oui, jusqu'à 30 %. C'est pourquoi il faut regarder ce taux **plusieurs années de suite**. »"),
        atelier("wakala", "Démontrer un taux", "Changez les dépenses, les cotisations et la marge. Cherchez le moment où le plafond se déclenche."),
      ),
      section("placements", "La part de celui qui place l'argent",
        p("La [[moudharaba]] récompense celui qui fait travailler l'argent. L'arrêté précise sur quoi elle se calcule : les revenus des placements, **moins** les frais, les pertes et les baisses de valeur."),
        calcul("Une belle année, un mauvais titre", "Les placements de Nakhla rapportent 900 000 DT. Il y a 40 000 DT de frais, et un titre perd 160 000 DT. Taux : 20 %.", [
          ["Revenu net", "900 000 − 40 000 − 160 000", "700 000 DT"], ["Part de la compagnie", "700 000 × 20 %", "140 000 DT"], ["Reste aux adhérents", "700 000 − 140 000", "560 000 DT", true],
        ], "Sans déduire la perte, la compagnie aurait pris 180 000 DT. Une ligne oubliée coûte 40 000 DT aux adhérents."),
        h3("La taxe que l'on oublie"),
        p("Dans les comptes 2025 de Zitouna Takaful, la commission **reçue** par l'entreprise ne ressemble pas à la commission **payée** par les fonds. Une erreur ? Non : la TVA de 19 %."),
        reel("Retrouver le même dinar des deux côtés", "Zitouna Takaful, exercice 2025, en dinars.", [
          ["Reçu par l'entreprise", "", "6 283 042"], ["Avec la TVA", "6 283 042 × 1,19", "7 476 820"], ["Payé par le fonds familial", "", "4 516 145"], ["Payé par le fonds général", "", "2 960 675"], ["Total payé", "4 516 145 + 2 960 675", "7 476 820", true],
        ], "Au dinar près. La TVA sort de la caisse des adhérents et va à l'État."),
      ),
      section("modeles", "Trois contrats, une même année",
        p("La Tunisie a choisi un mariage : wakala pour l'assurance, moudharaba pour les placements. On pourrait imaginer d'autres contrats. Comparons-les, avec 10 MD de cotisations et 0,6 MD de revenus."),
        tableau("Ce que reçoit la compagnie, ce qui reste au fonds, en MD", ["Le contrat", "Bonne année", "Mauvaise année"], [
          ["**Wakala 28 % et moudharaba 25 %**", "2,95 et 1,45", "2,95 et −1,35"], ["**Wakala seule, 28 %**", "2,80 et 1,60", "2,80 et −1,20"], ["**Partage du surplus**, 60 % à la compagnie", "2,64 et 1,76", "0,96 et 0,64"],
        ], { largeurs: [44, 28, 28], note: "Comparaison théorique. Bonne année : 6,2 MD de sinistres. Mauvaise : 9 MD. Le premier nombre va à la compagnie, le second au fonds. Dans la troisième ligne, elle paie ses dépenses sur sa part." }),
        barres("Le salaire de la compagnie quand l'année est mauvaise", { alt: "Rémunération de la compagnie selon le contrat, année difficile.", unite: "MD", dec: 2, items: [{ nom: "Wakala et moudharaba", v: 2.95, c: "cie", fort: true }, { nom: "Wakala seule", v: 2.8, c: "cie" }, { nom: "Partage du surplus", v: 0.96, c: "cout" }] }, { note: "Comparaison théorique, 9 MD de sinistres." }),
        p("Le troisième contrat semble plus juste : la compagnie souffre avec le fonds. Mais il lui donne aussi une raison de **refuser des sinistres**. Chaque dinar non payé grossit sa part. Le code tunisien ferme cette porte : aucun bénéfice pour les actionnaires sur le surplus."),
        def("waqf", "Bien que l'on immobilise pour toujours au profit d'une cause. Dans une variante du takaful, la caisse commune appartient à ce bien, et non aux adhérents."),
        p("Chaque contrat a donc sa tentation. Avec une commission sur les ventes, la compagnie peut être tentée de vendre trop et trop vite. C'est au comité, à l'auditeur et au CGA de surveiller."),
      ),
      section("familial", "Le takaful familial : deux poches dans un contrat",
        p("Le takaful **familial** correspond à l'assurance vie : épargner, protéger ses enfants, préparer sa retraite. Dans un contrat d'épargne, la cotisation se divise."),
        def("don-solidarite", "Part de la cotisation que l'adhérent donne à la caisse commune, pour aider la famille touchée. En arabe : tabarrou."),
        empile("1 200 DT par an, deux poches et un salaire", { alt: "Partage d'une cotisation de takaful familial.", unite: "DT", dec: 0, parts: [{ nom: "Épargne de l'adhérent", c: "prix" }, { nom: "Don à la caisse", c: "cout" }, { nom: "Gestion", c: "cie" }], rows: [{ nom: "Contrat d'épargne", v: [984, 96, 120] }, { nom: "Contrat décès seul", v: [0, 864, 336] }] }, { note: "Exemple fictif : 10 % de gestion pour le premier, 28 % pour le second." }),
        p("La première poche reste à l'adhérent. Elle grandit avec les placements, et peut aussi baisser : personne n'a le droit de **promettre un intérêt**. La seconde est donnée. On ne la reprend pas, même si l'on n'a jamais eu de malheur."),
        calcul("Après dix ans", "Épargne de 984 DT par an, versée en fin d'année. Rendement net de 5 %, une hypothèse.", [["Total versé", "984 × 10", "9 840 DT"], ["Valeur au bout de dix ans", "984 × 12,5779", "12 377 DT", true]], "Et si le rendement est de 2 % ? 10 775 DT. On montre toujours les deux au client."),
        p("Attention à la comparaison des surplus. En 2025, le fonds familial de Zitouna Takaful a reçu 61,7 MD de cotisations et dégagé 0,57 MD de surplus. Ce n'est pas un échec. La plus grande part, 46,2 MD, est partie grossir les **provisions** : c'est l'argent promis plus tard aux adhérents."),
      ),
      section("partage", "Partager un surplus sans fâcher la famille",
        p("Nakhla a 1 800 DT à rendre à quatre adhérents. C'est tout petit, mais les disputes de famille commencent souvent avec moins. Le règlement de 2022 propose trois méthodes. Le comité charaïque peut en approuver une autre."),
        tableau("Quatre adhérents, trois partages, en dinars", ["Adhérent", "Cotisé", "Reçu", "À tous", "Sans sinistre", "Net"], [
          ["Amel", "1 000", "0", "300", "600", "500"], ["Béchir", "1 000", "400", "300", "0", "300"], ["Chadia", "2 000", "0", "600", "1 200", "1 000"], ["Driss", "2 000", "3 000", "600", "0", "0"], ["**Total**", "**6 000**", "**3 400**", "**1 800**", "**1 800**", "**1 800**"],
        ], { droite: [1, 2, 3, 4, 5], largeurs: [20, 15, 15, 15, 20, 15], note: "Exemple fictif. « Net » : au prorata de la cotisation moins ce que l'on a reçu." }),
        tableau("Ce que chaque méthode dit aux adhérents", ["Méthode", "Son message", "Son point faible"], [
          ["À tous", "« Nous sommes une seule famille »", "Driss reçoit 600 DT après 3 000 DT de sinistre"], ["Sans sinistre", "« Merci à ceux qui n'ont rien demandé »", "Béchir perd 300 DT pour un petit sinistre : il hésitera à déclarer"], ["Net", "« Chacun selon ce qu'il a laissé dans la caisse »", "plus longue à calculer et à expliquer"],
        ], { largeurs: [20, 38, 42] }),
        loi("Quatre portes fermées", "Règlement du CGA n° 1 de 2022, articles 3 à 5", "reglement-2022-1", undefined, ["Le surplus efface d'abord le **déficit ancien** du même fonds.", "Le fonds général n'aide pas le fonds familial, et l'inverse non plus.", "La méthode figure dans les **conditions générales** du contrat, et ne change pas au gré des années.", "Pour distribuer moins de la moitié, il faut l'accord préalable du CGA et l'étude d'un actuaire indépendant."]),
        h3("Dans la vraie vie : les règles de Zitouna Takaful"),
        p("Ses comptes 2025 décrivent sa méthode pour le fonds général. L'adhérent doit avoir une ancienneté minimale. Le rapport de ses sinistres à ses cotisations, mesuré sur plusieurs années, ne doit pas dépasser **70 %**. Les contrats d'épargne, eux, ne participent pas au surplus du fonds familial."),
        reel("Que devient le surplus de 2024 ?", "Zitouna Takaful, les deux fonds ensemble, en dinars.", [["Surplus de 2024", "", "1 727 362"], ["Vers la réserve d'équilibrage", "1 727 362 ÷ 2", "863 681"], ["À distribuer aux adhérents", "1 727 362 ÷ 2", "863 681", true]], "La moitié pour demain, la moitié pour les adhérents."),
        p("Tout le monde ne vient pas chercher son argent. Fin 2025, 463 497 DT du fonds familial et 923 315 DT du fonds général attendaient encore leurs propriétaires. Selon ces comptes, les sommes du fonds familial restent disponibles **quinze ans**, puis vont au Trésor. Avez-vous déjà posé la question pour votre contrat ?"),
      ),
      section("pret", "Le prêt qui dure trois ans",
        p(`Le chapitre ${numero("takaful")} a présenté le [[qard]] : la compagnie prête à la caisse vide, sans intérêt. Mais comment rembourse-t-on ? Avec les surplus suivants, et **avant tout le reste**.`),
        tableau("Un prêt de 900 000 DT", ["Année", "Surplus", "Remboursé", "Encore dû", "Reste à partager"], [["1", "250 000", "250 000", "650 000", "0"], ["2", "400 000", "400 000", "250 000", "0"], ["3", "700 000", "250 000", "0", "450 000"]], { droite: [0, 1, 2, 3, 4], largeurs: [12, 21, 22, 21, 24], note: "Exemple fictif, en dinars. Article 214 du code des assurances." }),
        p("Pendant deux ans, les adhérents ont eu un vrai surplus, et n'ont rien reçu. Il faut le leur expliquer **la première année**, et non au bout de la seconde."),
        erreur("Un cadeau qui n'en est pas un", "La caisse a besoin de 900 000 DT. Les capitaux propres de la compagnie sont de 700 000 DT.",
          ["Prêter quand même", "La loi limite le prêt aux capitaux propres de la compagnie."],
          ["Corriger la cause", "On revoit le tarif, on protège mieux le fonds, on demande du capital. Un prêt soigne la fièvre, pas la maladie."]),
        atelier("pret", "Rembourser la compagnie", "Choisissez le prêt et le surplus moyen. Regardez quand les adhérents retrouvent leur part."),
        p("Autre détail précieux : la compagnie ne porte pas les pertes de la caisse, **sauf si elles viennent de sa faute**. Un tarif jamais révisé ou un contrat mal rédigé peuvent donc lui revenir."),
      ),
      section("retakaful", "Réassurer sans changer de principe",
        def("retakaful", "Réassurance organisée selon les règles du takaful : les compagnies cèdent une part de leurs risques à une caisse commune plus grande."),
        p("Une caisse takaful doit, elle aussi, se protéger des très gros sinistres. La règle est claire : on frappe d'abord à la porte des **réassureurs takaful**."),
        etapes("L'escalier de l'article 216", { etapes: [
          { t: "Chercher un réassureur takaful", x: "C'est la règle.", c: "prix" },
          { t: "Prouver le manque", x: "Pas assez de capacité, ou aucune offre pour ce risque.", c: "taxe" },
          { t: "Demander au comité charaïque", x: "Son accord vient avant la signature.", c: "cie" },
          { t: "Réassureur classique, au minimum", x: "La plus petite part, pour la plus courte durée possible.", c: "cout" },
        ] }),
        p("Garder les courriels de refus n'est pas de la paperasse. C'est la **preuve** de la deuxième marche. Sans elle, l'auditeur charaïque écrira une remarque dans son rapport."),
        h3("Un autre mur : on ne mélange pas"),
        liste("Une compagnie ne peut pas vendre à la fois du takaful et de l'assurance classique.", "Un agent non plus.", "Un portefeuille takaful ne se transfère qu'à une autre compagnie takaful. Même règle pour une fusion."),
        p(`Le chapitre ${numero("fusion")} parle de mariages entre compagnies. Pour une société takaful, la liste des fiancés est donc très courte.`),
      ),
      section("argent", "De l'argent placé, mais pas n'importe où",
        p(`Le chapitre ${numero("placements")} donne la liste légale des placements. Une compagnie takaful ajoute un second filtre : son comité charaïque.`),
        tableau("Deux filtres pour une même idée", ["On propose…", "Filtre financier", "Filtre charaïque"], [
          ["Une obligation d'État à 9 %", "sûre", "non : c'est un intérêt"], ["Des [[sukuk]] garantis par l'État", "sûrs", "oui, si le comité approuve le montage"], ["Des actions d'une brasserie", "à étudier", "non : l'activité"], ["Un immeuble de bureaux", "à étudier", "oui, selon les locataires"], ["Un compte bancaire rémunéré", "sûr", "seulement selon un contrat admis"],
        ], { largeurs: [36, 24, 40], note: "Exemples pédagogiques. C'est le comité de chaque compagnie qui tranche." }),
        def("purification", "Fait d'écarter d'un revenu la petite part jugée non conforme, puis de la donner à une bonne cause."),
        calcul("Écarter la part gênante", "Une action verse 20 000 DT. 3 % des revenus de la société viennent d'intérêts bancaires.", [["À écarter", "20 000 × 3 %", "600 DT"], ["Gardé par le fonds", "20 000 − 600", "19 400 DT", true]], "Le code tunisien ne fixe pas cette méthode. Le comité charaïque dit s'il faut le faire, et comment."),
        p("Moins de choix veut dire moins de dispersion. C'est le vrai risque : tous les œufs dans trois paniers très corrects. L'actuaire et le comité doivent donc se parler."),
      ),
      section("comptes", "Lire de vrais comptes, comme un inspecteur",
        p("Quittons Nakhla. Voici deux compagnies réelles, avec leurs comptes publiés pour 2025. On ne cherche pas la meilleure. On apprend **où regarder**."),
        tableau("Deux compagnies takaful en 2025, en millions de dinars", ["", "Zitouna Takaful", "At-Takafulia"], [
          ["Cotisations", "157,2", "75,0"], ["Commission wakala", "29,1", "11,3"], ["Wakala pour 100 DT de cotisations", "18,5", "15,0"], ["Commission moudharaba", "6,3", "1,3"], ["Surplus des deux fonds", "1,8", "2,9"], ["Prêt sans intérêt en cours", "0", "0"], ["Résultat net de l'entreprise", "7,4", "1,6"],
        ], { droite: [1, 2], largeurs: [46, 27, 27], note: "États financiers au 31 décembre 2025, publiés par le CMF. Calculs de l'Observatoire." }),
        p("Une ligne étonne. Zitouna Takaful annonce un taux de wakala de **28 %**, mais on trouve 18,5 DT pour 100 DT de cotisations. Nous n'avons pas trouvé, dans ses notes, le calcul qui relie les deux. Un inspecteur ne conclut rien : il écrit une question."),
        h3("Quand un chiffre change de place"),
        reel("Le surplus d'At-Takafulia en 2025", "En dinars.", [["Surplus de l'année", "", "5 893 204"], ["Changement de méthode comptable", "", "− 3 008 869"], ["Surplus publié", "5 893 204 − 3 008 869", "2 884 335", true]], "La compagnie gardait à l'actif une part de wakala reportée sur l'année suivante. Elle l'a annulée d'un coup, et l'explique dans ses notes."),
        reel("Et que devient son surplus de 2024 ?", "En dinars.", [["Surplus de 2024", "", "3 000 958"], ["Pour effacer les déficits anciens", "", "− 1 557 373"], ["Vers la réserve d'équilibrage", "3 000 958 − 1 557 373", "1 443 585", true]], "Rien n'a été distribué cette année-là, d'après ce tableau. Le règlement permet de distribuer moins de la moitié, avec l'accord préalable du CGA. Nous n'avons pas trouvé, dans les notes, si cet accord a été demandé : c'est encore une question à poser, et non une réponse."),
        etapes("Cinq questions pour toute compagnie takaful", { etapes: [
          { t: "Le taux", x: "Quelle wakala, et comment évolue-t-elle ?", c: "prix" }, { t: "La réserve", x: "Combien d'avance pour une mauvaise année ?", c: "cie" }, { t: "Le partage", x: "Quelle méthode, et combien de DT vraiment rendus ?", c: "cout" }, { t: "Le prêt", x: "Y en a-t-il un, et depuis quand ?", c: "taxe" }, { t: "Le comité", x: "Qu'a-t-il refusé cette année ?", c: "prix" },
        ] }),
        p("À la fin de la soirée, la dame au foulard bleu revient vers Lassaad. « Et mon surplus de l'année dernière ? » Il vérifie sur son téléphone. « Il vous attend depuis huit mois, madame. » Elle éclate de rire. « Alors, vous voyez, moi aussi je dois lire vos lettres. »"),
      ),
    ],
    essentiel: [
      "Le taux de wakala se démontre : dépenses couvertes ÷ cotisations, plus une marge, 30 % au plus.",
      "La part sur les placements se calcule après les frais et les pertes, 25 % au plus.",
      "Dans un contrat familial d'épargne, une poche reste à l'adhérent, l'autre est donnée.",
      "Trois méthodes de partage : à tous, sans sinistre, ou net des sinistres.",
      "Le prêt sans intérêt se rembourse avant toute réserve et tout partage.",
      "Un réassureur classique ne vient qu'en dernier, avec l'accord du comité.",
    ],
    exercices: [
      exo("Démontrer un taux", "Dépenses couvertes l'an dernier : 5 MD. Cotisations : 25 MD. Marge : 3 %. Quel est le taux ? Quelle commission sur 28 MD de cotisations ?", [["Taux", 23, "%"], ["Commission", 6.44, "MD"]], "5 ÷ 25 = 20 %. 20 + 3 = **23 %**.", "28 × 23 % = **6,44 MD**."),
      exo("Le plafond", "Dépenses couvertes : 8,1 MD. Cotisations : 27 MD. Marge souhaitée : 2 %. Quel taux la compagnie peut-elle appliquer ?", [["Taux", 30, "%"]], "8,1 ÷ 27 = 30 %. Avec la marge : 32 %. Le plafond est de **30 %**. Elle travaillera donc sans marge."),
      exo("La part des placements", "Revenus : 600 000 DT. Frais et pertes : 80 000 DT. Taux : 25 %. Combien prend la compagnie ? Combien reste-t-il au fonds ?", [["Compagnie", 130_000, "DT"], ["Fonds", 390_000, "DT"]], "600 000 − 80 000 = 520 000. 520 000 × 25 % = **130 000 DT**.", "520 000 − 130 000 = **390 000 DT**, avant la TVA."),
      exo("Partager selon le net", "Surplus : 900 DT. Rym a cotisé 1 500 DT et n'a rien reçu. Tarek a cotisé 1 500 DT et reçu 1 200 DT. Quelle est la part de chacun, au net ?", [["Rym", 750, "DT"], ["Tarek", 150, "DT"]], "Net : 1 500 et 300, soit 1 800 en tout. 900 × 1 500 ÷ 1 800 = **750 DT**.", "900 × 300 ÷ 1 800 = **150 DT**."),
      exo("Rembourser le prêt", "Prêt : 500 000 DT. Surplus : 200 000 DT, puis 450 000 DT. Combien reste-t-il à partager la deuxième année ?", [["Reste à partager", 150_000, "DT"]], "Première année : 200 000 remboursés, il reste 300 000 à rendre.", "Deuxième année : 450 000 − 300 000 = **150 000 DT**."),
    ],
    sources: [
      source("Commissions", "arrêté de la ministre des Finances du 15 mars 2022 et son annexe, en arabe", "reglementation/arrete-2022-03-15"),
      source("Surplus", "règlement du CGA n° 1 de 2022", "reglementation/reglement-2022-1"),
      source("Règles générales", "code des assurances, articles 201 à 217", "reglementation/code-assurances"),
      source("Zitouna Takaful", "états financiers au 31 décembre 2025 : règles de partage, commissions, fonds", ZT),
      source("At-Takafulia", "états financiers au 31 décembre 2025 : fonds, commissions, changement de méthode", AT),
      source("Purification et waqf", "notions générales de finance islamique, sans texte tunisien : signalées comme telles"),
    ],
  });
}
