/** Chapitre sur la création d'un produit d'assurance. Code des assurances, articles 46 et 47 ; arrêté du 22 novembre 2001. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { lancer, PRODUIT as BASE } from "@/lib/cours/metier";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const A = lancer(BASE), B = lancer({ ...BASE, contrats: 4_000 }), C = lancer({ ...BASE, frequence: 0.12, contrats: 4_000 }), D = lancer({ ...BASE, prime: 72, frequence: 0.12, contrats: 4_000 });
if (A.marge !== 15 || A.seuil !== 3_000 || A.resultat !== -15_000 || B.resultat !== 15_000 || C.resultat !== -41_000 || Math.abs(D.resultat + 200) > 0.01) throw new Error(`Produit : les exemples ne correspondent plus au texte (${[A.marge, A.seuil, A.resultat, B.resultat, C.resultat, D.resultat].join(" ; ")}).`);
const N = [0, 1_000, 2_000, 3_000, 4_000, 5_000, 6_000];

export function produit() {
  return chapitre("produit", {
    chapeau: "Un contrat d'assurance ne se fabrique pas en usine, mais il se conçoit comme un objet : on part d'un besoin, on dessine, on calcule, on teste, on demande les autorisations. Ce chapitre suit une idée, de la conversation de café à la fin de sa première année.",
    objectifs: ["transformer une idée en besoin vérifié ;", "écrire une garantie que le client comprend ;", "calculer un prix et un seuil de rentabilité ;", "préparer le dossier à communiquer au CGA ;", "lancer sans surprendre le réseau ni les sinistres ;", "décider, au bout d'un an, de corriger, continuer ou arrêter."],
    ouverture: {
      titre: "Le téléphone au fond du thé",
      blocs: [
        p("Khaoula travaille au service marketing d'une compagnie. Un matin, au café, son téléphone tombe dans un verre de thé brûlant. L'écran s'éteint. À la table voisine, trois personnes racontent la même histoire : l'évier, la plage, le petit frère."),
        p("Elle note une phrase sur une serviette : « Assurer les téléphones ? » L'idée paraît évidente. C'est justement ce qui l'inquiète. Si elle est si évidente, pourquoi si peu de gens l'achètent ?"),
        p("Un an plus tard, son produit existe. Il a failli perdre de l'argent, il a été corrigé deux fois, et 4 000 clients l'ont choisi. Voici le chemin."),
      ],
      note: "Histoire et chiffres fictifs.",
    },
    sections: [
      section("besoin", "D'une idée à un besoin",
        p("Une idée répond à « que pourrions-nous vendre ? ». Un besoin répond à « quel problème quelqu'un paierait-il pour ne plus avoir ? ». La plupart des produits ratés n'ont jamais fait ce passage."),
        etapes("Quatre vérifications avant d'écrire une ligne", { etapes: [
          { t: "Le problème existe-t-il ?", x: "Khaoula interroge 40 personnes. Elle ne demande pas « achèteriez-vous ? », mais « la dernière fois, qu'avez-vous fait ? ».", c: "prix" },
          { t: "Fait-il assez mal ?", x: "Une réparation à 350 DT, c'est une dépense que l'on repousse. Un écran rayé, on vit avec.", c: "prix" },
          { t: "Est-il assurable ?", x: "Un accident soudain, oui. L'usure, la perte sans preuve, le modèle démodé, non.", c: "cout" },
          { t: "Pouvons-nous l'atteindre ?", x: "Le client pense à son téléphone le jour où il l'achète. C'est là qu'il faut être.", c: "cie" },
        ] }),
        h3("Les cinq conditions d'un risque assurable"),
        liste("**Un hasard.** Personne ne décide du sinistre.", "**Une perte mesurable.** Une facture, un constat, une expertise.", "**Beaucoup de personnes exposées**, et pas toutes le même jour.", "**Un prix supportable** par rapport à la chose protégée.", "**Un intérêt à ne pas subir la perte.** Celui qui gagne à casser son téléphone ne doit pas pouvoir s'assurer pour plus que sa valeur."),
        p(`La dernière condition porte un nom : lutter contre l'[[alea-moral]]. Le chapitre ${numero("risque")} l'a expliqué. Ici, elle va dessiner toute la garantie.`),
      ),
      section("garantie", "Dessiner la garantie",
        p("Khaoula pose une feuille sur la table et trace trois colonnes : ce que l'on paie, ce que l'on ne paie pas, ce que le client garde à sa charge. Chaque ligne a une raison. Si elle ne sait pas la dire, elle la supprime."),
        tableau("La première version du contrat", ["Élément", "Choix", "Pourquoi"], [
          ["Couvert", "casse accidentelle, contact avec un liquide", "les deux accidents cités par les clients"],
          ["Non couvert", "perte, vol sans violence, rayures", "impossible à vérifier, ou sans gravité"],
          ["Plafond", "la valeur du téléphone, 1 200 DT au plus", "personne ne gagne à le casser"],
          ["Franchise", "10 % de la réparation, 30 DT au moins", "écarte les petits dossiers, garde l'attention"],
          ["Délai de carence", "15 jours après la signature", "empêche d'assurer un téléphone déjà cassé"],
          ["Nombre de sinistres", "deux par an", "limite les abus sans punir la malchance"],
        ], { largeurs: [22, 38, 40] }),
        p("Puis vient l'épreuve du salon. Elle lit le contrat à voix haute à une personne qui n'a jamais travaillé dans l'assurance. À chaque sourcil levé, elle réécrit. « Oxydation consécutive à l'immersion » devient « téléphone mouillé »."),
        erreur("Cacher une exclusion pour vendre plus", "Le vol sans violence n'est pas couvert. Le marketing propose de l'écrire en petit, page 4.",
          ["On en parlera si le client demande", "Il découvrira la règle le jour du vol. Il fera une réclamation, puis un message public."],
          ["L'écrire en première page", "« Nous ne couvrons pas le vol à la tire. » On perd quelques ventes et l'on garde la confiance."]),
      ),
      section("prix", "Calculer un prix sans passé",
        p(`Le chapitre ${numero("prime")} calcule un prix avec des statistiques. Khaoula n'en a pas : le produit n'existe pas. Elle doit emprunter des chiffres ailleurs, puis avouer ses doutes.`),
        liste("**Demander** aux réparateurs combien d'appareils ils voient, et à quel prix.", "**Emprunter** l'expérience d'un réassureur ou d'un pays voisin, puis la corriger.", "**Comparer** avec une garantie proche, déjà vendue par la maison.", "**Ajouter une marge de prudence**, écrite noir sur blanc, à réviser après un an."),
        p("Elle retient 8 sinistres pour 100 contrats par an, et 350 DT par sinistre après franchise. Le prix envisagé est de 60 DT par an."),
        calcul("Que laisse un contrat ?", "Prix hors taxes. Commission de 15 %, frais de gestion de 8 DT par contrat.", [
          ["Sinistres attendus", "8 % × 350", "28 DT"], ["Commission", "60 × 15 %", "9 DT"], ["Gestion", "par contrat", "8 DT"], ["Marge d'un contrat", "60 − 28 − 9 − 8", "15 DT", true],
        ], "Quinze dinars qui restent, sur soixante. C'est avec eux qu'il faut payer tout le reste."),
        def("seuil-rentabilite", "Le nombre de contrats à partir duquel le produit cesse de perdre de l'argent. En dessous, la marge ne couvre pas les dépenses de lancement."),
        formule("Seuil de rentabilité", "÷", "dépenses fixes", "marge d'un contrat"),
        calcul("Combien faut-il en vendre ?", "Site, formation, publicité, étude : 45 000 DT de dépenses fixes la première année.", [["Seuil", "45 000 ÷ 15", "3 000 contrats", true], ["Avec 2 000 contrats", "2 000 × 15 − 45 000", "− 15 000 DT"], ["Avec 4 000 contrats", "4 000 × 15 − 45 000", "+ 15 000 DT"]]),
        lignes("Au troisième millier, la courbe passe au-dessus de zéro", { alt: "Marge totale et dépenses fixes selon le nombre de contrats.", unite: "DT", dec: 0, min: 0, axe: "Nombre de contrats vendus", x: N.map((n) => nb(n)), series: [{ nom: "Marge totale", c: "prix", v: N.map((n) => n * A.marge) }, { nom: "Dépenses fixes", c: "cout", tirets: true, v: N.map(() => BASE.fixes) }] }, { note: "Exemple fictif : 15 DT de marge par contrat, 45 000 DT de dépenses fixes." }),
        atelier("produit", "Lancez votre produit", "Changez le prix, la fréquence et le nombre de contrats. Cherchez le seuil, puis cassez-le."),
      ),
      section("cga", "Le dossier et le calendrier",
        p("Un produit d'assurance n'est pas une boisson. Avant de le proposer au public, la compagnie doit en informer l'autorité de contrôle."),
        loi("Deux textes à communiquer", "Code des assurances, articles 46 et 47", "code-assurances", undefined, ["**Les conditions générales** sont communiquées au CGA un mois avant leur diffusion au public, selon un modèle fixé par arrêté.", "**Les tarifs** lui sont communiqués avant leur application.", "**En assurance vie**, le tarif est certifié par un actuaire inscrit au registre, qui a signé un cahier des charges."]),
        tableau("Ce que le modèle de dossier demande", ["Rubrique", "Ce que Khaoula prépare"], [
          ["Identité", "nom et siège de la compagnie, nom commercial du contrat"],
          ["Déclaration du risque", "le formulaire que remplira le client"],
          ["Garanties", "chacune avec le numéro de sa catégorie d'assurance"],
          ["Vie du contrat", "durée, primes, résiliation"],
          ["Sinistre", "formalités et délais"],
          ["Litiges", "tribunal compétent et prescription"],
          ["Calendrier", "date de commercialisation"],
        ], { largeurs: [30, 70], note: "Arrêté du 22 novembre 2001. Les contrats vie demandent en plus : rachat, rendement minimum, information annuelle, renonciation, transfert." }),
        etapes("Un calendrier réaliste", { etapes: [
          { t: "Étude du besoin", x: "Entretiens, premiers chiffres, première décision : on continue ou on arrête.", c: "prix", quand: "mois 1" },
          { t: "Contrat, prix, réassurance", x: "Juristes, actuaires et sinistres autour de la même table.", c: "cie", quand: "mois 2 et 3" },
          { t: "Communication au CGA", x: "Le dossier part au moins un mois avant la diffusion.", c: "taxe", quand: "mois 4" },
          { t: "Système et formation", x: "Écrans de vente, courriers, formation du réseau et du service sinistres.", c: "cie", quand: "mois 4 et 5" },
          { t: "Vente pilote", x: "Dix points de vente, pas cent.", c: "prix", quand: "mois 6" },
        ] }, { note: "Durées données à titre d'exemple, sauf le mois prévu par la loi." }),
        p(`Le jour de la réunion, la conformité pose une question simple : « Comment vérifiez-vous que le client a bien reçu ses conditions ? » Le chapitre ${numero("conformite")} dit pourquoi il faut l'inviter au début, et non la veille du lancement.`),
      ),
      section("lancement", "Lancer petit, regarder de près",
        p("Khaoula choisit dix boutiques. Elle y passe deux jours elle-même. Elle découvre que les vendeurs oublient de citer le délai de quinze jours. Elle ajoute une ligne sur le reçu. Coût : zéro. Réclamations évitées : des dizaines."),
        h3("Le réseau doit pouvoir l'expliquer en trente secondes"),
        liste("Ce que ça couvre : la casse et l'eau.", "Ce que ça ne couvre pas : la perte et le vol sans violence.", "Ce que ça coûte : 60 DT par an, et 10 % de la réparation.", "Quand ça commence : dans quinze jours."),
        p("Le service sinistres reçoit le contrat avant le premier client. C'est lui qui tiendra la promesse. Un produit parfait, avec un dossier qui traîne six semaines, est un mauvais produit."),
      ),
      section("bilan", "Un an après : corriger, continuer, arrêter",
        p("Quatre mille contrats vendus. L'objectif est atteint. Le directeur félicite l'équipe. Khaoula, elle, regarde une autre ligne : 480 sinistres au lieu de 320."),
        empile("Un sinistre de plus sur vingt-cinq contrats efface toute la marge", { alt: "Ce que devient la prime de 60 dinars, prévu et réel, puis après correction du prix.", unite: "DT", dec: 1, parts: [{ nom: "Sinistres", c: "cout" }, { nom: "Commission", c: "cie" }, { nom: "Gestion", c: "taxe" }, { nom: "Marge", c: "gain" }], rows: [{ nom: "Prévu, 60 DT", v: [A.sinistre, A.commission, 8, A.marge] }, { nom: "Réel, 60 DT", v: [C.sinistre, C.commission, 8, C.marge] }, { nom: "Corrigé, 72 DT", v: [D.sinistre, D.commission, 8, D.marge] }] }, { note: "Fréquence prévue 8 %, réelle 12 %. Coût moyen de 350 DT." }),
        calcul("Le résultat de la première année", "Quatre mille contrats, fréquence réelle de 12 %.", [["Sinistres par contrat", "480 ÷ 4 000 × 350", "42 DT"], ["Marge d'un contrat", "60 − 42 − 9 − 8", "1 DT"], ["Résultat", "4 000 × 1 − 45 000", "− 41 000 DT", true]], "Le produit se vend bien. Il se vend même trop bien au mauvais prix."),
        p("Pourquoi 12 % ? Khaoula ouvre cent dossiers. Un quart vient de clients qui ont assuré un appareil de plus de trois ans. L'[[antiselection]] a trouvé la porte que personne n'avait fermée."),
        tableau("Trois corrections possibles", ["Décision", "Effet attendu", "Risque"], [
          ["Réserver le contrat aux appareils de moins de deux ans", "la fréquence redescend", "moins de clients"],
          ["Passer le prix à 72 DT", "la marge remonte à 11,2 DT", "les bons clients partent, les autres restent"],
          ["Porter la franchise à 60 DT", "moins de petits dossiers", "un client déçu sur un écran à 80 DT"],
        ], { largeurs: [42, 28, 30] }),
        p("Elle choisit la première, et garde le prix. Elle préfère corriger la cause plutôt que d'en faire payer le coût à tous."),
        barres("Quatre voyants à suivre chaque mois", { alt: "Fréquence, coût moyen, réclamations et renouvellement comparés à l'objectif, base 100.", unite: "%", dec: 0, items: [{ nom: "Fréquence des sinistres", v: 150, c: "cout", fort: true }, { nom: "Coût moyen", v: 100, c: "prix" }, { nom: "Réclamations", v: 80, c: "prix" }, { nom: "Renouvellements", v: 95, c: "cie" }] }, { note: "Réalisé en pourcentage de l'objectif. Un seul voyant s'allume, et c'est le bon à regarder." }),
        erreur("Juger un produit sur ses ventes", "4 000 contrats, objectif dépassé. Faut-il doubler la publicité ?",
          ["Oui, le public adore", `Chaque contrat laisse ${dt(C.marge)}. Il en faudrait ${nb(C.seuil)} pour payer les dépenses fixes.`],
          ["D'abord réparer la marge", `On corrige la garantie, on vérifie trois mois, puis on accélère. S/P : ${pct(C.sp, 0)} aujourd'hui, ${pct(A.sp, 0)} visé.`]),
      ),
    ],
    essentiel: [
      "Partir d'un problème vécu, pas d'une idée séduisante.",
      "Chaque ligne d'une garantie doit avoir une raison que l'on sait dire.",
      "Seuil de rentabilité = dépenses fixes ÷ marge d'un contrat.",
      "Conditions générales au CGA un mois avant la diffusion ; tarifs avant leur application.",
      "Lancer petit, avec le service sinistres prêt avant le premier client.",
      "Un produit se juge sur sa marge et ses réclamations, pas sur ses seules ventes.",
    ],
    exercices: [
      exo("La marge d'un contrat", "Une assurance bagages coûte 40 DT. Fréquence : 5 %. Coût moyen : 300 DT. Commission : 20 %. Gestion : 5 DT. Que laisse un contrat ?", [["Marge", 12, "DT"]], "Sinistres : 5 % × 300 = 15 DT. Commission : 40 × 20 % = 8 DT.", "Marge : 40 − 15 − 8 − 5 = **12 DT**."),
      exo("Le seuil", "Le même produit demande 30 000 DT de dépenses fixes. Combien de contrats faut-il vendre pour ne rien perdre ?", [["Contrats", 2_500, ""]], "30 000 ÷ 12 = **2 500** contrats."),
      exo("Quand la fréquence dérape", "Au bout d'un an, la fréquence de l'assurance bagages est de 8 % et non de 5 %. Que devient la marge d'un contrat ? Et le résultat avec 3 000 contrats ?", [["Marge", 3, "DT"], ["Résultat", -21_000, "DT"]], "Sinistres : 8 % × 300 = 24 DT. Marge : 40 − 24 − 8 − 5 = **3 DT**.", "Résultat : 3 000 × 3 − 30 000 = **−21 000 DT**."),
      exo("Le bon calendrier", "Le lancement est prévu le 1er septembre. Les conditions générales doivent être communiquées au CGA un mois avant. La rédaction demande 45 jours et commence le 1er juin. Combien de jours de marge reste-t-il avant la date limite du 1er août ?", [["Marge", 16, "jours"]], "Du 1er juin au 1er août : 30 + 31 = 61 jours.", "Marge : 61 − 45 = **16 jours**."),
    ],
    sources: [
      source("Code des assurances", "articles 46 et 47", "reglementation/code-assurances"),
      source("Arrêté du ministre des finances du 22 novembre 2001", "modèle de communication des conditions générales"),
      source("Prix, fréquences et calendrier", "chiffres fictifs, choisis pour le calcul"),
    ],
  });
}
