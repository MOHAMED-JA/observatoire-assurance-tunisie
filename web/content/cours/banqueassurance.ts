/** Chapitre sur la bancassurance. Données réelles : CGA, primes par réseau de distribution, rapports annuels 2015 à 2022 (dernier détail publié). */
import { atelier, barres, calcul, chapitre, CODE, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { nb } from "@/lib/cours/typo";
import { numero } from "./plan";

/** Millions de dinars : primes vie vendues par les banques, total des primes vie. */
const VIE: [number, number, number][] = [[2015, 123.9, 303], [2016, 170.9, 377.4], [2017, 227, 443.3], [2018, 247.8, 507.4], [2019, 245.7, 559.5], [2020, 269.2, 624.4], [2021, 323.6, 722], [2022, 363.1, 903.2]];
const part = (a: number, b: number) => Math.round((a / b) * 1000) / 10;
if (part(363.1, 903.2) !== 40.2 || part(227, 443.3) !== 51.2 || part(373.7, 3189.8) !== 11.7 || part(363.1, 373.7) !== 97.2) throw new Error("banqueassurance : les parts ne correspondent plus au texte.");

export function banqueassurance() {
  return chapitre("banqueassurance", {
    chapeau: "On entre pour un crédit, on ressort avec une assurance. La banque est devenue un très grand vendeur d'assurance vie en Tunisie. Comment cela marche-t-il, qui gagne quoi, et que faut-il refuser de faire ?",
    objectifs: ["lire la place réelle des banques dans le marché ;", "citer ce qu'une banque a le droit de vendre ;", "suivre les étapes d'une convention ;", "calculer ce que gagne une agence bancaire ;", "mener une conversation honnête au guichet ;", "partager clairement le travail entre banque et assureur."],
    ouverture: {
      titre: "« Et l'assurance, c'est obligatoire ? »",
      blocs: [
        p("Oussama est conseiller dans une agence bancaire de Béja. Face à lui, un couple signe un crédit pour une cuisine. Il reste une feuille. « Et ça, c'est quoi ? » demande la femme. « L'assurance », dit Oussama. « C'est obligatoire ? »"),
        p("Il pourrait répondre « oui, oui » et tourner la page. C'est ce que faisait le collègue avant lui. Tout le monde gagnait trois minutes."),
        p("Deux ans plus tôt, un client avait signé ainsi. Il est mort sans que sa famille sache que l'assurance existait. Personne n'a rien réclamé, et la banque a continué à prélever les mensualités. Oussama pose son stylo. « Non. Je vous explique ce que c'est, et vous décidez. »"),
      ],
      note: "Personnages et montants fictifs. Les statistiques et les règles sont réelles.",
    },
    sections: [
      section("place", "Ce que pèse la banque, en vrais chiffres",
        p("Le CGA a longtemps publié un tableau précieux : les primes, vendeur par vendeur. Le dernier détail que nous avons trouvé porte sur **2022**. Les rapports suivants ne le contiennent plus. Nous nous arrêtons donc là, sans deviner la suite."),
        def("bancassurance", "Vente d'assurances par une banque, au nom et pour le compte d'une compagnie, dans le cadre d'une convention."),
        reel("Les banques en 2022", "Primes émises, en millions de dinars.", [
          ["Vendues par les banques", "vie et non-vie", "373,7 MD"], ["Part de tout le marché", "373,7 ÷ 3 189,8", "11,7 %"], ["Part de l'assurance vie", "363,1 ÷ 903,2", "40,2 %", true], ["Ce que l'assurance vie pèse dans leurs ventes", "363,1 ÷ 373,7", "97,2 %"],
        ], "Une banque vend presque uniquement de la vie. Et elle en vend énormément."),
        lignes("Quatre dinars sur dix, puis cinq, puis quatre", { alt: "Part des banques dans les primes d'assurance vie, de 2015 à 2022.", unite: "%", dec: 1, axe: "", min: 30, x: VIE.map(([a]) => a), series: [{ nom: "Part des banques dans la vie", c: "prix", v: VIE.map(([, a, b]) => part(a, b)) }] }, { source: "Données réelles. CGA, rapports annuels 2015 à 2022. Parts calculées par l'Observatoire." }),
        p(`Attention au piège. Entre 2017 et 2022, la **part** des banques descend de 51,2 à 40,2 %. On pourrait croire qu'elles vendent moins. C'est l'inverse : elles passent de 227 à 363,1 millions de dinars. Les autres ont simplement grandi plus vite. Une part et un montant racontent deux histoires.`),
        empile("Qui vend l'assurance vie ?", { alt: "Primes vie par réseau de vente, 2017 et 2022.", unite: "MD", parts: [{ nom: "Banques", c: "prix" }, { nom: "Bureaux de la compagnie", c: "cie" }, { nom: "Agents", c: "taxe" }, { nom: "Autres", c: "cout" }], rows: [{ nom: "2017", v: [227, 104, 53.3, 59] }, { nom: "2022", v: [363.1, 332.9, 108.4, 98.8] }] }, { source: "Données réelles. CGA, rapports annuels 2017 et 2022. « Autres » : courtiers, producteurs vie, Poste, microfinance, divers." }),
        p(`Le grand changement n'est donc pas à la banque. Il est dans les **bureaux des compagnies**, dont les ventes ont triplé : ${nb(104)} puis ${nb(332.9)} millions.`),
      ),
      section("droit", "Ce qu'une banque peut vendre",
        p("Une banque n'est pas une agence d'assurance générale. La loi lui ouvre une porte, pas toute la maison."),
        loi("Le droit de vendre", "Code des assurances, article 69", "code-assurances", "Les banques peuvent conclure des contrats au nom et pour le compte d'une ou plusieurs compagnies, si elles ont signé une convention. Le ministre des Finances fixe la liste des branches."),
        loi("La liste", "Arrêté du ministre des Finances du 8 août 2002, modifié en 2004", "arrete-2002-08-08-art1", undefined, ["Les risques agricoles.", "Le crédit et la caution.", "L'assistance.", "La vie et la capitalisation."]),
        p("La liste vaut aussi pour la **Poste**. Les **institutions de microfinance** peuvent vendre depuis 2011, selon une liste fixée elle aussi par arrêté. L'automobile et l'incendie ne figurent pas dans l'arrêté de 2002."),
        tableau("Trois guichets, une même idée", ["Le guichet", "Depuis", "Son atout"], [
          ["La banque", "2002", "elle connaît les revenus et accorde le crédit"],
          ["La Poste", "2003", "elle est présente jusque dans les villages"],
          ["La microfinance", "2011", "elle parle à ceux que personne d'autre ne visite"],
        ], { largeurs: [26, 14, 60], note: "Dates des textes qui ajoutent chaque intermédiaire à l'article 69. La vente réelle a pu commencer plus tard." }),
        p("Ces trois vendeurs n'ont pas besoin de la carte professionnelle (article 70). Est-ce un cadeau ? Pas vraiment. Le conseiller de banque vend une promesse aussi sérieuse que celle d'un agent. Il doit donc être formé aussi bien."),
      ),
      section("convention", "La convention, étape par étape",
        p("Rien ne commence par une poignée de main. Trois documents s'emboîtent, du plus général au plus précis."),
        etapes("De l'idée au premier contrat", { etapes: [
          { t: "La convention-cadre", x: "Signée entre la fédération des assureurs et l'association des banques. Approuvée par le ministre des Finances en 2003.", c: "taxe" },
          { t: "La convention bilatérale", x: "Une compagnie, une banque. Elle ne peut pas contredire la convention-cadre.", c: "cie" },
          { t: "L'examen du CGA", x: "La compagnie envoie le projet avant de signer. Sans objection, il est réputé accepté.", c: "taxe", quand: "1 mois" },
          { t: "La formation", x: "Le guichet apprend le produit, les exclusions et les mots à ne pas dire.", c: "prix" },
          { t: "La vente", x: "Notice remise, bulletin signé, dossier transmis sans délai.", c: "prix" },
        ] }, { source: "Règlement CGA n° 03/2022, articles 7 à 10. La formation est un conseil du livre." }),
        def("convention-bilaterale", "Contrat entre une compagnie et une banque, la Poste ou une institution de microfinance. Il dit qui vend quoi, qui fait quoi et qui paie quoi."),
        loi("Le client reste protégé", "Règlement CGA n° 03/2022, articles 4, 8, 9 et 10", "reglement-2022-3", undefined, ["L'adhérent reçoit une notice écrite. C'est à celui qui a souscrit le contrat collectif de prouver qu'il l'a remise.", "S'il quitte la banque, il **garde** son assurance jusqu'à la date prévue, sauf s'il veut partir.", "Si la compagnie et la banque se séparent, le CGA doit le savoir sous sept jours."]),
        p("Le deuxième point surprend souvent les conseillers. On change de banque : l'assurance ne s'arrête pas avec le compte."),
        h3("Quatre façons de se marier"),
        tableau("Du simple accord au même toit", ["Le lien", "Comment ça marche", "Le risque"], [
          ["Un accord de vente", "la banque vend, la compagnie fait tout le reste", "peu d'engagement des deux côtés"],
          ["Une exclusivité", "la banque ne vend qu'une compagnie", "le client n'a pas de choix"],
          ["Une société commune", "banque et assureur créent une compagnie", "des désaccords au sommet"],
          ["Un même groupe", "la compagnie et la banque ont le même propriétaire", "vendre pour le groupe, pas pour le client"],
        ], { largeurs: [24, 42, 34] }),
      ),
      section("argent", "Qui gagne quoi ?",
        p("Pour la compagnie, une banque est un réseau tout prêt : des bureaux, des clients, de la confiance. Pour la banque, l'assurance apporte un revenu qui n'immobilise pas d'argent, contrairement à un crédit."),
        def("taux-equipement", "Part des clients d'une banque qui ont acheté un produit donné."),
        formule("Commission", "×", "clients", "taux d'équipement", "prime", "taux de commission"),
        calcul("L'agence d'Oussama", "4 000 clients. 12 % ont une assurance vendue au guichet. Prime moyenne : 180 DT. Commission : 25 %.", [
          ["Contrats", "4 000 × 12 %", "480"], ["Primes", "480 × 180", "86 400 DT"], ["Commission pour la banque", "86 400 × 25 %", "21 600 DT", true],
        ], "Un point d'équipement de plus : 40 contrats, et 1 800 DT de commission. Le chiffre est tentant. C'est là que commencent les mauvaises habitudes."),
        atelier("guichet", "Le revenu d'un guichet", "Changez le nombre de clients, le taux d'équipement et la commission. Ajoutez le temps passé à expliquer."),
        h3("Le temps d'expliquer"),
        p("Le directeur d'Oussama s'inquiète : quinze minutes par client, c'est long. Faisons le calcul. Une vente rapporte 45 DT à la banque. Une heure de conseiller coûte 20 DT, donc quinze minutes coûtent 5 DT."),
        calcul("L'explication, payée ou perdue ?", "Un conseiller explique le contrat à 100 clients. 40 signent.", [
          ["Coût des explications", "100 × 5", "500 DT"], ["Commissions", "40 × 45", "1 800 DT"], ["Reste", "1 800 − 500", "1 300 DT", true],
        ], "Expliquer coûte peu. Un contrat annulé, une plainte ou un procès coûtent beaucoup plus."),
      ),
      section("guichet", "Une conversation honnête, en trois minutes",
        p("Voici comment Oussama répond au couple de la cuisine. Il ne récite pas un argumentaire. Il pose trois questions."),
        tableau("Trois questions, trois minutes", ["Il demande", "Pourquoi"], [
          ["« Si l'un de vous ne pouvait plus travailler, qui paierait la mensualité ? »", "faire voir le risque, sans faire peur"],
          ["« Avez-vous déjà une assurance qui couvre cela ? »", "ne pas vendre deux fois la même chose"],
          ["« Voulez-vous savoir ce qui n'est **pas** couvert ? »", "la question que personne ne pose, et qui crée la confiance"],
        ], { largeurs: [56, 44] }),
        p(`L'assurance d'un prêt a son chapitre complet : le ${numero("emprunteur")}. Retenez ici la règle du guichet. Si la banque **exige** une garantie pour accorder le prêt, elle le dit clairement, avant la signature. Si elle ne l'exige pas, elle dit que c'est un choix. Entre les deux, il n'y a pas de « c'est comme ça ».`),
        erreur("Le bulletin déjà rempli", "Pour gagner du temps, un conseiller a coché lui-même toutes les réponses du questionnaire de santé.",
          ["« Signez ici, et ici »", "Le client avait un traitement pour le cœur. À son décès, la réponse fausse apparaît. La famille accuse la banque, avec raison."],
          ["Laisser le client écrire", "On lui donne un stylo, une chaise à l'écart, et du temps. On ne lit pas ses réponses à voix haute."]),
        h3("Cinq phrases interdites"),
        liste("« C'est obligatoire », si ce n'est pas vrai.", "« C'est inclus », quand c'est payé en plus.", "« Vous êtes couvert pour tout. »", "« Ne vous inquiétez pas pour les questions médicales. »", "« C'est un placement garanti », sans dire ce qui est garanti, par qui et jusqu'à quand."),
      ),
      section("partage", "Qui fait quoi, le jour où ça va mal ?",
        p("Une cliente meurt. Son mari appelle la banque. La banque répond : « Voyez avec l'assurance. » L'assurance répond : « Voyez avec la banque. » Ce ping-pong est la plus grande honte du métier. Il se règle avant, sur une feuille."),
        tableau("La feuille accrochée au mur", ["La tâche", "Banque", "Compagnie"], [
          ["Expliquer et remettre la notice", "oui", "écrit la notice"],
          ["Accepter ou refuser le risque", "non", "oui"],
          ["Prélever la prime", "oui", "contrôle"],
          ["Transmettre le dossier", "oui, sans délai", "réclame s'il manque"],
          ["Recevoir la déclaration de sinistre", "oui, et l'envoie le jour même", "ouvre le dossier"],
          ["Décider et payer", "non", "oui"],
          ["Prévenir la famille qu'une assurance existe", "oui", "oui"],
        ], { largeurs: [44, 28, 28], note: "Partage proposé par le livre : la vraie répartition est celle de votre convention." }),
        p("La dernière ligne est la plus importante. Quand une banque ferme un compte pour décès, elle doit chercher si une assurance dort dans le dossier. La famille ne peut pas réclamer ce qu'elle ignore."),
        p(`La vigilance contre l'argent sale se partage aussi, mais elle ne se transfère pas : même si la banque connaît bien son client, la compagnie garde ses propres devoirs (règlement 03/2022, article 11). Le chapitre ${numero("conformite")} les détaille.`),
        barres("Savez-vous ce que couvre votre assurance ?", { alt: "Réponses de clients à une question simple : savez-vous ce que couvre votre assurance ?", unite: "", dec: 0, items: [{ nom: "Savent ce qui est couvert", v: 38, c: "prix" }, { nom: "Savent qu'ils ont une assurance, sans plus", v: 41, c: "taxe" }, { nom: "Découvrent qu'ils sont assurés", v: 21, c: "cout", fort: true }] }, { note: "Enquête fictive d'Oussama auprès de 100 clients de son agence." }),
        p("Oussama a posé la question à cent clients. Un sur cinq ignorait qu'il était assuré. Il a rappelé ces vingt et une personnes. Ce n'était dans aucun objectif. C'était seulement son travail."),
      ),
    ],
    essentiel: [
      "En 2022, les banques vendaient 40,2 % de l'assurance vie, et 11,7 % de tout le marché.",
      "Agricole, crédit et caution, assistance, vie : c'est la liste de 2002 pour les banques et la Poste.",
      "Projet de convention au CGA, avant de signer. Un mois sans objection vaut accord.",
      "Quitter sa banque ne fait pas perdre l'assurance.",
      "Obligatoire ou choisi : on le dit clairement, avant la signature.",
      "Le jour du décès, quelqu'un doit chercher l'assurance dans le dossier.",
    ],
    exercices: [
      exo("La part des banques", "En 2021, les banques ont vendu 323,6 millions de dinars d'assurance vie, sur un total de 722. Quelle est leur part, avec une décimale ?", [["Part", 44.8, "%"]], "323,6 ÷ 722 = **44,8 %**. Données réelles du CGA."),
      exo("La commission", "Une agence a 3 000 clients. 10 % achètent un contrat à 200 DT. La commission est de 20 %. Combien reçoit la banque ?", [["Contrats", 300, ""], ["Commission", 12_000, "DT"]], "3 000 × 10 % = **300** contrats.", "300 × 200 = 60 000 DT de primes. 60 000 × 20 % = **12 000 DT**."),
      exo("Part et montant", "Un réseau vend 50 MD sur un marché de 100 MD. Cinq ans après, il vend 80 MD sur un marché de 200 MD. Quelle était sa part ? Quelle est-elle maintenant ?", [["Part au début", 50, "%"], ["Part à la fin", 40, "%"]], "50 ÷ 100 = **50 %**.", "80 ÷ 200 = **40 %**. Ses ventes montent, sa part descend."),
      exo("Le temps d'expliquer", "Un conseiller explique un contrat à 60 clients. Chaque explication coûte 6 DT. 20 clients signent, et chaque vente rapporte 45 DT. Que reste-t-il ?", [["Reste", 540, "DT"]], "20 × 45 = 900 DT. 60 × 6 = 360 DT. 900 − 360 = **540 DT**."),
    ],
    sources: [
      CODE("articles 69, 70 et 78"),
      source("Branches permises", "arrêté du ministre des Finances du 8 août 2002, modifié le 10 mars 2004", "reglementation/arrete-2002-08-08-art1"),
      source("Conventions et protection du client", "règlement CGA n° 03/2022 du 11 novembre 2022", "reglementation/reglement-2022-3"),
      source("Primes par réseau de vente", "CGA, rapports annuels 2015 à 2022, annexes sur les réseaux de distribution"),
      source("Agence d'Oussama", "clients, commissions et enquête fictifs"),
    ],
  });
}
