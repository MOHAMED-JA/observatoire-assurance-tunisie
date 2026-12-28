/** Chapitre sur la prévoyance collective et la retraite complémentaire. Entreprise fictive ; régimes d'après le CLEISS, le code des assurances et le code de l'impôt. */
import { atelier, calcul, chapitre, CODE, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { capitaliser } from "@/lib/cours/entreprise";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const SEUIL = 6 * 554.736, TRANCHE = 5_000 - SEUIL;
const C20 = capitaliser(1_164, 0.05, 20), C30 = capitaliser(1_164, 0.05, 30);
if (Math.round(C20) !== 38_489 || Math.round(C30) !== 77_335) throw new Error(`capital retraite ${C20} ${C30}`);

export function prevoyance() {
  return chapitre("prevoyance", {
    chapeau: "Un bon salaire s'arrête le jour où l'on s'arrête. La prévoyance protège contre l'arrêt brutal. La retraite complémentaire prépare l'arrêt prévu. L'entreprise peut offrir les deux à toute son équipe.",
    objectifs: ["distinguer les trois étages de protection ;", "bâtir un contrat de prévoyance collective ;", "calculer un capital retraite simple ;", "comprendre qui paie quoi ;", "connaître les droits du salarié affilié ;", "éviter les pièges de l'impôt et du départ."],
    ouverture: {
      titre: "La démission de Dorra",
      blocs: [
        p("Dorra dirige l'atelier d'une menuiserie de quarante salariés, à Nabeul. Un vendredi, elle pose une lettre sur le bureau du gérant, Fethi. Elle part chez un concurrent."),
        p("« Il te paie mieux ? — Non. Le même salaire. Mais il y a un contrat pour l'équipe. Si je tombe malade, mon salaire continue. Si je meurs, mes enfants finissent leurs études. »"),
        p("Fethi croyait que la caisse suffisait. Ce soir-là, il sort une feuille et trace trois étages."),
      ],
      note: "Personnages et montants fictifs. Les règles citées sont réelles.",
    },
    sections: [
      section("etages", "Trois étages, du sol au toit",
        p("La protection d'un salarié ressemble à une maison. Le premier étage est obligatoire. Les suivants se choisissent."),
        tableau("La maison de la protection", ["Étage", "Qui le tient ?", "Pour qui ?"], [
          ["1. Régime de base", "CNSS et CNAM", "tous les salariés déclarés"],
          ["2. Régime complémentaire de la CNSS", "CNSS", "salariés des entreprises adhérentes, sur la part haute du salaire"],
          ["3. Contrat collectif", "une compagnie d'assurance", "l'équipe d'une entreprise qui a signé"],
        ], { largeurs: [34, 28, 38] }),
        def("prevoyance", "Ensemble des garanties qui remplacent un revenu ou versent un capital en cas de décès, d'invalidité ou d'arrêt de travail."),
        h3("Le deuxième étage ne concerne que les hauts salaires"),
        p(`La cotisation complémentaire de la CNSS est de 9 % : 6 % pour l'employeur, 3 % pour le salarié. Elle ne porte que sur la part du salaire qui dépasse **six fois le SMIG**. En 2026, six fois 554,736 DT font ${dt(SEUIL)} par mois.`),
        calcul("Un directeur payé 5 000 DT par mois", "L'entreprise est adhérente.", [
          ["Part au-dessus du seuil", `5 000 − ${nb(SEUIL)}`, dt(TRANCHE)], ["Cotisation totale", `${nb(TRANCHE)} × 9 %`, dt(TRANCHE * 0.09), true], ["Dont salarié", `${nb(TRANCHE)} × 3 %`, dt(TRANCHE * 0.03)],
        ], "Un ouvrier payé 1 200 DT ne cotise rien ici, et n'a donc aucun droit à cet étage."),
      ),
      section("arret", "La prévoyance : trois malheurs, trois réponses",
        p("Un contrat de prévoyance répond à trois questions. Que se passe-t-il si le salarié meurt ? S'il reste invalide ? S'il s'arrête trois mois ?"),
        tableau("Le contrat que Fethi étudie", ["Malheur", "Garantie", "Montant choisi"], [
          ["Décès", "un capital aux bénéficiaires", "24 mois de salaire"], ["Invalidité totale et définitive", "le même capital, versé au salarié", "24 mois de salaire"], ["Arrêt de travail", "un complément au salaire", "de quoi atteindre 90 % du salaire"], ["Enfants", "une rente pendant les études", "10 % du salaire par enfant"],
        ], { largeurs: [28, 40, 32], note: "Contrat fictif." }),
        calcul("Un arrêt de 90 jours", "Salaire : 1 200 DT par mois, soit 40 DT par jour. La caisse verse les deux tiers à partir du sixième jour. Le contrat complète jusqu'à 90 % pour les mêmes jours.", [
          ["Jours indemnisés", "90 − 5", "85 jours"], ["Caisse", "85 × 40 × 2 ÷ 3", "2 266,667 DT"], ["Objectif", "85 × 40 × 90 %", "3 060 DT"], ["Versé par le contrat", "3 060 − 2 266,667", "793,333 DT", true],
        ], `Les règles de la caisse sont expliquées au chapitre ${numero("accidentsvie")}.`),
        empile("D'où vient le revenu pendant l'arrêt", { alt: "Part de la caisse, du contrat et du manque dans le salaire de 85 jours.", unite: "%", parts: [{ nom: "Caisse", c: "cie" }, { nom: "Contrat", c: "prix" }, { nom: "Manque", c: "cout" }], rows: [{ nom: "Sans contrat", v: [66.7, 0, 33.3] }, { nom: "Avec contrat", v: [66.7, 23.3, 10] }] }, { note: "Pourquoi 90 % et non 100 % ? Pour que l'arrêt ne rapporte jamais autant que le travail." }),
        h3("Le prix d'un groupe"),
        p("On ne tarife pas chaque personne. On regarde l'âge moyen, les métiers et les salaires. Le prix s'exprime en **pourcentage de la masse salariale**. Quarante salariés à 14 400 DT par an font 576 000 DT. À 1,5 %, la prime est de 8 640 DT, soit 18 DT par mois et par salarié."),
      ),
      section("retraite", "La retraite complémentaire : le temps travaille",
        p("Ici, plus de malheur. Le salarié arrivera à la retraite, c'est l'espoir. Il faut mettre de côté et laisser le temps agir."),
        formule("Capital à la retraite", "+", "versements nets", "intérêts de chaque année"),
        calcul("Cent dinars par mois", "L'entreprise verse 60 DT, le salarié 40 DT. Le contrat retient 3 % de frais. Il rapporte 5 % par an, par hypothèse.", [
          ["Versé en un an", "12 × 100", "1 200 DT"], ["Après les frais", "1 200 × 97 %", "1 164 DT"], ["Capital après 20 ans", "intérêts composés à 5 %", dt(Math.round(C20)), true], ["Capital après 30 ans", "mêmes versements", dt(Math.round(C30)), true],
        ], "Dix années de plus doublent le capital. Un rendement passé ou supposé n'est jamais une promesse."),
        lignes("Commencer tôt compte plus que verser beaucoup", { alt: "Capital formé par 100 DT par mois pendant 30 ans, comparé aux sommes versées.", unite: "DT", dec: 0, axe: "Années de versement", min: 0, x: [5, 10, 15, 20, 25, 30].map(String), series: [{ nom: "Capital", c: "prix", v: [5, 10, 15, 20, 25, 30].map((a) => Math.round(capitaliser(1_164, 0.05, a))) }, { nom: "Sommes versées", c: "cout", v: [5, 10, 15, 20, 25, 30].map((a) => 1_200 * a), tirets: true }] }, { note: "Hypothèses : 3 % de frais, 5 % par an." }),
        h3("Deux promesses très différentes"),
        liste("**Cotisations définies.** L'entreprise promet de verser. Le résultat dépend du placement. C'est le contrat le plus courant.", "**Prestations définies.** L'entreprise promet un niveau de pension. Si les placements déçoivent, elle doit rajouter de l'argent."),
        p("Un gérant qui signe la seconde promesse sans calcul d'actuaire signe un chèque sans montant."),
        atelier("retraitecollective", "Votre retraite complémentaire", "Changez la part de l'entreprise, la part du salarié, la durée et le rendement. Commencez par la durée."),
      ),
      section("droits", "Les droits du salarié affilié",
        p("L'entreprise signe. Mais ce sont les salariés qui sont protégés. La loi veille sur eux."),
        loi("Le contrat de groupe", "Code des assurances, article 32", "code-assurances", undefined, ["Le salarié reçoit une **notice** écrite par l'assureur : garanties, démarches, délais.", "Il est informé **par écrit** de tout changement.", "On ne peut l'exclure que si le lien avec l'entreprise est rompu, ou si la prime n'est plus payée.", "Même exclu, il garde les prestations déjà acquises."]),
        p("L'article 31 ajoute une condition simple : tous les adhérents doivent avoir le **même lien** avec celui qui signe. Les salariés d'une entreprise, oui. Les salariés et trois cousins du patron, non."),
        erreur("La notice restée dans le tiroir", "Un salarié meurt. Sa veuve ignore que l'entreprise avait un contrat de décès. Elle l'apprend trois ans plus tard, par un ancien collègue.",
          ["L'employeur pensait que « tout le monde savait »", "Il n'a aucune preuve d'avoir remis la notice. On peut lui demander de réparer la perte."],
          ["L'employeur fait signer un reçu", "La notice est remise à l'embauche, avec la fiche où le salarié nomme ses bénéficiaires."]),
        p("Un dernier point. Assurer la vie de quelqu'un d'autre exige son accord écrit, **avant** la signature (article 36). Prévoyez donc un bulletin individuel signé."),
      ),
      section("impot", "L'impôt, ami exigeant",
        p(`Le chapitre ${numero("vie")} explique la règle générale. Pour un contrat collectif, retenez quatre points.`),
        loi("Le contrat collectif et l'impôt", "Code de l'IRPP et de l'IS, articles 12, 38 et 39", "code-irpp-is", undefined, ["Les cotisations de l'employeur à ces contrats sont déductibles de son bénéfice.", "Elles ne sont pas imposées chez le salarié.", "La part du salarié est déductible de son revenu, dans la limite de 100 000 DT par an.", "L'affiliation doit durer au moins **huit ans**. Une cotisation minimale est exigée, fixée par arrêté."]),
        p("Et si l'on retire l'argent avant huit ans ? L'impôt économisé redevient dû. Les pénalités de retard s'y ajoutent, sauf après cinq ans d'épargne ou en cas d'événement imprévisible reconnu par la loi."),
        calcul("Le prix d'un retrait trop rapide", "Un salarié a versé 480 DT par an pendant trois ans. Son taux d'impôt est supposé de 25 %.", [
          ["Impôt économisé", "3 × 480 × 25 %", "360 DT"], ["À rendre en cas de retrait", "la même somme", "360 DT", true], ["En plus", "moins de cinq ans d'épargne", "pénalités"],
        ], "Taux simplifié. Le barème réel et les cas particuliers se vérifient avec un conseiller fiscal."),
      ),
      section("choisir", "Mettre le contrat en place",
        etapes("Le plan de Fethi en cinq gestes", { etapes: [
          { t: "Compter", x: "Âges, salaires, enfants, métiers. Sans noms ni maladies.", c: "prix" },
          { t: "Écouter", x: "Un atelier jeune veut l'arrêt de travail et le décès. Une équipe de cinquante ans pense à la retraite.", c: "cie" },
          { t: "Choisir le partage", x: "Souvent 60 % pour l'entreprise et 40 % pour le salarié. Quand il paie un peu, le salarié s'intéresse.", c: "taxe" },
          { t: "Comparer trois offres", x: "Mêmes garanties, même tableau. On regarde les exclusions avant le prix.", c: "cout" },
          { t: "Expliquer", x: "Une réunion, une notice, un reçu signé, un nom à appeler.", c: "prix" },
        ] }),
        p("Le marché bouge. En avril 2026, HAYETT a par exemple présenté une offre de prévoyance avec un plan pour les familles, un plan pour les entreprises et des garanties d'accident ou d'hospitalisation. Comparez toujours plusieurs compagnies : ce livre n'en recommande aucune."),
        h3("Les questions qui fâchent, à poser avant"),
        liste("Que devient le salarié en arrêt si l'entreprise change d'assureur ?", "Le capital retraite suit-il celui qui démissionne ?", "Combien coûte la sortie du contrat ?", "Quels frais sur chaque versement, et chaque année ?", "Les maladies antérieures sont-elles couvertes ?"),
      ),
    ],
    essentiel: [
      "Prévoyance : décès, invalidité, arrêt de travail. Retraite : épargne longue.",
      "La complémentaire de la CNSS ne porte que sur la part au-dessus de six SMIG.",
      "Un groupe se tarife en pourcentage de la masse salariale.",
      "Pour la retraite, la durée compte plus que le montant.",
      "La notice est un droit du salarié et une preuve pour l'employeur.",
      "Avant huit ans, un retrait fait revenir l'impôt économisé.",
    ],
    exercices: [
      exo("La prime d'une équipe", "Vingt-cinq salariés gagnent en moyenne 12 000 DT par an. La prévoyance coûte 2 % de la masse salariale. Quelle est la prime ?", [["Masse salariale", 300_000, "DT"], ["Prime annuelle", 6_000, "DT"]], "Masse salariale : 25 × 12 000 = **300 000 DT**.", "Prime : 300 000 × 2 % = **6 000 DT**."),
      exo("Le capital décès", "Un salarié gagne 1 500 DT par mois. Le contrat prévoit 24 mois de salaire. Combien reçoit sa famille ?", [["Capital", 36_000, "DT"]], "24 × 1 500 = **36 000 DT**."),
      exo("Compléter un salaire", "Pour 60 jours payés, le salaire est de 50 DT par jour. La caisse verse 2 000 DT. Le contrat garantit 80 % du salaire en tout. Que verse-t-il ?", [["Objectif", 2_400, "DT"], ["Contrat", 400, "DT"]], "Objectif : 60 × 50 × 80 % = **2 400 DT**.", "Le contrat complète : 2 400 − 2 000 = **400 DT**."),
      exo("Trois années d'épargne", "On verse 1 000 DT à la fin de chaque année, à 10 %, sans frais. Quel capital après trois ans ?", [["Capital", 3_310, "DT"]], "Premier versement : 1 000 × 1,1 × 1,1 = 1 210 DT. Deuxième : 1 100 DT. Troisième : 1 000 DT.", "Total : **3 310 DT**. Le taux est volontairement simple, pas réaliste."),
      exo("Qui cotise ?", "Un cadre gagne 4 328,416 DT par mois. Le seuil est de 3 328,416 DT. L'entreprise adhère au régime complémentaire. Quelle est la cotisation totale à 9 % ?", [["Part concernée", 1_000, "DT"], ["Cotisation", 90, "DT"]], "Part au-dessus du seuil : **1 000 DT**.", "Cotisation : 1 000 × 9 % = **90 DT**, dont 60 pour l'employeur."),
    ],
    sources: [
      CODE("articles 31, 32, 34 et 36"),
      source("Code de l'IRPP et de l'IS", "article 12 (charges de l'employeur), article 38 (exonérations), article 39 (déductions du salarié)", "reglementation/code-irpp-is"),
      source("CLEISS, cotisations en Tunisie", "retraite complémentaire : 6 % et 3 % au-delà de six fois le SMIG, fiche 2025", "https://www.cleiss.fr/docs/cotisations/tunisie.html"),
      source("SMIG de 2026", "554,736 DT par mois pour 48 heures, d'après Managers du 30 avril 2026", "https://managers.tn/2026/04/30/voici-le-nouveau-smig-en-tunisie/"),
      source("Offre citée", "présentation de Globale Prévoyance, WMC, 15 avril 2026", "https://www.webmanagercenter.com/2026/04/15/564840/hayett-assurances-lance-globale-prevoyance-une-solution-complete-pour-proteger-familles-et-entreprises-en-tunisie/"),
      source("Exemples", "entreprise, prix, frais et rendements fictifs"),
    ],
  });
}
