/** Chapitre sur l'homme-clé, les associés et la responsabilité des dirigeants. Entreprise fictive ; règles du code des sociétés commerciales. */
import { atelier, calcul, chapitre, CODE, colonnes, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const CSC = "https://chaexpert.com/documents/Code%20des%20soci%C3%A9t%C3%A9s%20commerciales%202022.pdf";
const MOIS = 20_000, PERTE = 6 * MOIS + 12 * MOIS * 0.5;
if (PERTE + 30_000 !== 270_000) throw new Error("homme-clé");

export function dirigeants() {
  return chapitre("dirigeants", {
    chapeau: "Une usine s'assure contre le feu. Mais que vaut-elle sans la personne qui connaît la recette ? Et que risque son gérant s'il se trompe ? Ce chapitre assure les têtes, pas les murs.",
    objectifs: ["repérer une personne-clé ;", "calculer le capital à assurer ;", "obtenir le bon accord écrit ;", "protéger les associés et la famille ;", "expliquer la responsabilité personnelle d'un gérant ;", "savoir ce qu'un contrat ne couvrira jamais."],
    ouverture: {
      titre: "Le nez de la savonnerie",
      blocs: [
        p("À Sfax, une petite savonnerie vend à l'huile d'olive jusqu'en Europe. Quarante employés, deux associées : Monia et Houda. Et Ridha, le chimiste. Il dose tout à l'odeur. Rien n'est écrit."),
        p("Un matin, Ridha fait un malaise grave. Il ne reviendra pas avant longtemps. En trois semaines, deux clients refusent les livraisons : le savon n'est plus le même."),
        p("Les murs sont intacts, les machines aussi. Pourtant, l'entreprise perd 20 000 DT de marge chaque mois. « On avait assuré les chaudières, dit Monia. Pas lui. »"),
      ],
      note: "Personnages et montants fictifs. Les règles de droit sont réelles.",
    },
    sections: [
      section("cle", "Qui est la personne-clé ?",
        def("homme-cle", "Personne dont l'absence ferait chuter les résultats de l'entreprise : fondateur, technicien rare, commercial qui tient les clients."),
        p("On dit souvent « homme-clé », même pour une femme. Le titre sur la porte ne compte pas. Un test suffit : **si cette personne disparaît lundi, que se passe-t-il vendredi ?**"),
        tableau("Le test du vendredi, à la savonnerie", ["Personne", "Vendredi sans elle", "Personne-clé ?"], [
          ["Ridha, chimiste", "les lots sont refusés", "**oui**"], ["Houda, ventes à l'export", "trois clients appellent son portable, pas la société", "**oui**"], ["Monia, gérante", "la banque attend sa signature", "**oui**"], ["Le directeur administratif", "un cabinet peut le remplacer en deux semaines", "non"],
        ], { largeurs: [30, 48, 22] }),
        p("Le contrat verse un capital ou une indemnité **à l'entreprise** si cette personne meurt, devient invalide ou ne peut plus travailler. En Tunisie, la STAR a annoncé un produit de ce type en juin 2024. HAYETT a présenté un plan semblable en 2026. Demandez aussi aux autres compagnies."),
        p("Attention à ne pas confondre. La prévoyance protège la **famille** de Ridha. L'assurance homme-clé protège la **savonnerie**. Il faut souvent les deux."),
      ),
      section("capital", "Combien vaut une tête ?",
        p("Ni le salaire, ni l'affection ne donnent la réponse. On assure ce que l'entreprise perd, le temps de se relever."),
        formule("Capital à assurer", "+", "marge perdue", "coût du remplacement", "dettes exigibles"),
        calcul("Le cas de Ridha", "Marge perdue : 20 000 DT par mois. La perte est totale pendant six mois, puis de moitié pendant un an.", [
          ["Six premiers mois", "6 × 20 000", "120 000 DT"], ["Douze mois suivants", "12 × 20 000 × 50 %", "120 000 DT"], ["Recruter et former", "chimiste, voyages, essais", "30 000 DT"], ["Capital à assurer", "120 000 + 120 000 + 30 000", "270 000 DT", true],
        ], "La marge est ce qui reste des ventes après les matières premières et les frais variables. Ce n'est pas le chiffre d'affaires."),
        colonnes("La perte se referme avec le temps", { alt: "Marge perdue par trimestre après l'absence du chimiste.", unite: "DT", dec: 0, axe: "Trimestres après l'absence", items: [60_000, 60_000, 30_000, 30_000, 30_000, 30_000].map((v, i) => ({ nom: `T${i + 1}`, v, c: "cout" as const })) }, { note: "Écrire la recette et former un second réduit la durée, donc le capital et la prime." }),
        atelier("homme-cle", "Chiffrez votre personne-clé", "Changez la marge, la part qui dépend de la personne et la durée du remplacement."),
        erreur("Assurer le chiffre d'affaires", "Une société réalise 1 000 000 DT de ventes grâce à un commercial. Sa marge est de 25 %.",
          ["Elle demande un capital d'un million", "La prime est quatre fois trop chère. L'assureur demandera de toute façon une justification."],
          ["Elle assure la marge", "Une année de marge perdue vaut 250 000 DT. C'est le bon point de départ."]),
      ),
      section("accord", "Signer sans se tromper",
        loi("L'accord écrit d'abord", "Code des assurances, article 36", "code-assurances", "L'assurance décès souscrite sur la vie d'une autre personne est nulle si celle-ci n'a pas donné son accord par écrit **avant** la signature."),
        etapes("Cinq papiers dans le dossier", { etapes: [
          { t: "La décision", x: "Le gérant ou le conseil décide, et l'écrit dans un procès-verbal.", c: "prix" },
          { t: "L'accord de la personne", x: "Signé avant le contrat, avec le montant et le nom du bénéficiaire : la société.", c: "cie" },
          { t: "Le questionnaire de santé", x: "Rempli par la personne, envoyé au médecin de l'assureur. L'employeur ne le lit pas.", c: "cout" },
          { t: "Le calcul du capital", x: "Une page, avec les comptes à l'appui. Il servira le jour du sinistre.", c: "taxe" },
          { t: "La clause de départ", x: "Que devient le contrat si la personne démissionne ? À régler le premier jour.", c: "prix" },
        ] }),
        p("Et l'impôt ? La prime et l'indemnité ont un effet sur le résultat de l'entreprise. Nous n'avons pas trouvé de texte tunisien propre à ce contrat. Demandez une réponse écrite à votre expert-comptable avant de signer."),
      ),
      section("associes", "Quand un associé meurt",
        p("Monia et Houda possèdent chacune la moitié de la société, estimée à 800 000 DT. Si Houda meurt, ses parts vont à ses héritiers. Ses enfants ont peut-être besoin d'argent, pas d'une savonnerie. Monia veut garder l'entreprise, mais n'a pas 400 000 DT."),
        p("La solution s'appelle l'**assurance croisée entre associés**. Chacune assure l'autre. Au décès, le capital permet de racheter les parts."),
        calcul("Deux contrats qui se regardent", "Valeur de la société : 800 000 DT. Deux associées à parts égales.", [
          ["Part de chacune", "800 000 × 50 %", "400 000 DT"], ["Capital sur la tête de Houda", "versé à Monia", "400 000 DT", true], ["Capital sur la tête de Monia", "versé à Houda", "400 000 DT", true],
        ]),
        p("Un contrat ne suffit pas. Il faut aussi un **pacte** : une promesse écrite de vendre et d'acheter à un prix calculé selon une méthode choisie d'avance. Sans pacte, l'argent arrive, mais personne n'est obligé de vendre. Faites-le rédiger par un juriste, et refaites l'estimation tous les deux ans."),
      ),
      section("responsable", "Le gérant répond de ses fautes",
        p("On croit souvent qu'une société protège son gérant de tout. C'est vrai pour les dettes normales. C'est faux pour ses propres fautes."),
        loi("Ce que risque celui qui dirige", "Code des sociétés commerciales, articles 117, 118, 120, 207, 214 et 220", CSC, undefined, ["**Gérant de SARL.** Il répond des violations de la loi, des statuts et de ses fautes de gestion (article 117). Le dirigeant « de fait », sans titre, aussi.", "**Conseil d'une SA.** Ses membres répondent ensemble, sauf s'ils prouvent la diligence d'un entrepreneur avisé et d'un mandataire loyal (article 207).", "**Caisse vide.** Si les biens de la société ne suffisent pas, le tribunal peut mettre des dettes à la charge des dirigeants (article 214).", "**Délai.** L'action s'éteint en général après trois ans (articles 120 et 220)."]),
        p("Qui peut attaquer ? Un associé, la société elle-même, parfois ses créanciers. Une clause des statuts qui interdirait ces actions serait nulle (article 119)."),
        tableau("Trois erreurs qui coûtent cher à titre personnel", ["Le geste", "Pourquoi c'est une faute", "Le réflexe"], [
          ["Signer un contrat énorme sans en parler", "imprudence, statuts dépassés", "faire voter, garder le procès-verbal"],
          ["Ne pas assurer les locaux", "l'assurance incendie est obligatoire pour une industrie", "vérifier les contrats chaque année"],
          ["Continuer à commander quand on ne peut plus payer", "les dettes grossissent aux dépens des fournisseurs", "consulter dès les premiers impayés"],
        ], { largeurs: [33, 36, 31] }),
        def("rc-dirigeants", "Contrat qui paie la défense d'un dirigeant et les dommages qu'il doit réparer pour une faute de gestion non intentionnelle."),
        p("Ce contrat est courant à l'étranger. Pour la Tunisie, nous n'avons pas trouvé d'offre publiée par une compagnie. Cela ne veut pas dire qu'il n'en existe pas : posez la question à plusieurs assureurs ou à un courtier."),
      ),
      section("limites", "Ce qu'aucun contrat ne paiera",
        p("L'article 4 du code des assurances fixe la limite : l'assureur ne répond pas de la **faute intentionnelle**. On n'assure pas une tricherie."),
        loi("Des fautes qui mènent en prison", "Code des sociétés commerciales, article 223", CSC, "Un à cinq ans de prison et une amende de 2 000 à 10 000 DT, notamment pour :", ["la distribution de dividendes fictifs ;", "la publication d'un bilan volontairement faux ;", "l'usage des biens de la société à des fins personnelles."]),
        p("Une amende punit une personne. Par usage, elle ne s'assure pas : sinon, elle ne punirait plus. Un contrat peut en revanche payer un avocat, jusqu'au jour où le juge retient la faute voulue."),
        h3("La meilleure assurance reste gratuite"),
        liste("**Écrire la recette.** Un savoir partagé vaut mieux qu'un capital.", "**Un second pour chaque clé.** Même formé à moitié.", "**Des comptes à jour.** Ils protègent le gérant honnête.", "**Des décisions écrites.** Un procès-verbal prouve la diligence.", `**Une carte des risques.** Le chapitre ${numero("risques")} montre comment la dessiner.`),
      ),
    ],
    essentiel: [
      "La personne-clé se trouve avec une question : que se passe-t-il vendredi ?",
      "On assure la marge perdue, pas le chiffre d'affaires.",
      "Sans accord écrit préalable, l'assurance décès sur autrui est nulle.",
      "Entre associés, il faut un contrat croisé et un pacte.",
      "Un gérant peut payer ses fautes de gestion avec ses biens.",
      "La faute intentionnelle ne s'assure jamais.",
    ],
    exercices: [
      exo("Une commerciale indispensable", "Elle apporte 600 000 DT de ventes par an. La marge est de 30 %. Il faut un an pour la remplacer, et 20 000 DT de recrutement. Quel capital ?", [["Marge annuelle", 180_000, "DT"], ["Capital", 200_000, "DT"]], "Marge : 600 000 × 30 % = **180 000 DT**.", "Capital : 180 000 + 20 000 = **200 000 DT**."),
      exo("Une perte qui diminue", "Marge perdue : 10 000 DT par mois pendant quatre mois, puis 40 % de cette somme pendant cinq mois. Quelle est la perte totale ?", [["Première période", 40_000, "DT"], ["Total", 60_000, "DT"]], "Première période : 4 × 10 000 = **40 000 DT**.", "Seconde : 5 × 10 000 × 40 % = 20 000 DT. Total : **60 000 DT**."),
      exo("Trois associés", "Une société vaut 900 000 DT. Trois associés ont 50 %, 30 % et 20 %. Quel capital faut-il pour racheter la part du troisième ?", [["Capital", 180_000, "DT"]], "900 000 × 20 % = **180 000 DT**, à partager entre les deux autres."),
      exo("La prime dans le compte", "Capital assuré : 270 000 DT. Prix : 0,6 % par an. Quelle est la prime, et combien par mois ?", [["Prime annuelle", 1_620, "DT"], ["Par mois", 135, "DT"]], "Prime : 270 000 × 0,6 % = **1 620 DT**.", "Par mois : 1 620 ÷ 12 = **135 DT**. Le taux est fictif."),
    ],
    sources: [
      CODE("articles 4 et 36"),
      source("Code des sociétés commerciales", "articles 117 à 120, 207, 214, 220 et 223, édition de 2022", CSC),
      source("Produit de la STAR", "annonce rapportée par Atlas Magazine le 17 juin 2024", "https://atlas-mag.net/fr/articles/assurance-homme-cle-nouveau-produit-de-la-star"),
      source("Plan de HAYETT", "présentation de Globale Prévoyance, WMC, 15 avril 2026", "https://www.webmanagercenter.com/2026/04/15/564840/hayett-assurances-lance-globale-prevoyance-une-solution-complete-pour-proteger-familles-et-entreprises-en-tunisie/"),
      source("Exemples", "savonnerie, marges et prix fictifs"),
    ],
  });
}
