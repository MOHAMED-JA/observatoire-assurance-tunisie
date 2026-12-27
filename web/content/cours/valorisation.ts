/** Chapitre sur la valeur d'une compagnie. Sociétés cotées : lib/cours/bourse2025.ts. */
import { atelier, barres, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, liste, p, section, source, tableau } from "@/lib/cours/rediger";
import { COTEES, mediane } from "@/lib/cours/bourse2025";
import { gordon, portefeuille } from "@/lib/cours/metier";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const PF = portefeuille(2, 0.85, 0.12, 10), PER = mediane(COTEES.map((x) => x.per)), PBR = mediane(COTEES.map((x) => x.pbr));
const ACTIF = 60 + 12 - 4, BENEF = 8 * PER, DIV = gordon(5, 0.13, 0.05), AVECPF = ACTIF + PF.valeur;
if (PER !== 7.9 || PBR !== 1.352 || nb(PF.valeur, 1) !== "5,9" || nb(BENEF, 1) !== "63,2" || Math.abs(DIV - 62.5) > 1e-9) throw new Error("Valorisation : les exemples ne correspondent plus au texte.");
const tri = <K extends "per" | "pbr">(k: K) => [...COTEES].sort((a, b) => a[k] - b[k]);

export function valorisation() {
  return chapitre("valorisation", {
    chapeau: "Combien vaut une compagnie d'assurance ? Il n'existe pas une bonne réponse, mais il y en a beaucoup de mauvaises. Ce chapitre en compare quatre méthodes, avec leurs angles morts, puis regarde les sociétés cotées à Tunis.",
    objectifs: ["distinguer un prix et une valeur ;", "estimer une compagnie par son patrimoine, ses bénéfices, ses dividendes ;", "donner une valeur à un portefeuille de clients ;", "lire les ratios boursiers des sociétés cotées ;", "négocier une fourchette au lieu d'un chiffre ;", "repérer ce qui se cache dans les provisions."],
    ouverture: {
      titre: "Deux sœurs, une compagnie",
      blocs: [
        p("Leur père a fondé une petite compagnie d'assurance. Il la laisse à ses deux filles. Nour veut vendre sa moitié, Dorra veut la racheter. Elles s'entendent bien. Elles aimeraient que cela dure."),
        p("Nour a demandé à un ami banquier : « Huit fois les bénéfices. » Dorra a demandé à la comptable : « Ce qui est écrit au bilan. » Les deux réponses diffèrent de plusieurs millions."),
        p("« Il y en a forcément une de fausse », dit Nour. Pas forcément. Elles ne répondent pas à la même question."),
      ],
      note: "Famille, compagnie et montants fictifs. Les chiffres des sociétés cotées, eux, sont réels.",
    },
    sections: [
      section("valeur", "Le prix, la valeur, et la raison de l'achat",
        p("La **valeur** est une estimation, avec ses hypothèses. Le **prix** est ce qu'un acheteur et un vendeur ont accepté ce jour-là. La Bourse donne un prix. Un rapport d'évaluation donne une valeur."),
        tableau("La même compagnie, trois acheteurs", ["L'acheteur", "Ce qu'il achète", "Ce qu'il regarde d'abord"], [
          ["Un épargnant", "un revenu", "le dividende"], ["Un concurrent", "des clients, des agences", "le portefeuille et les économies possibles"], ["Un groupe étranger", "une porte d'entrée dans le pays", "l'agrément, l'équipe, la réputation"],
        ], { largeurs: [24, 38, 38] }),
        p("Avant de calculer, il faut donc demander : pour qui, et pour quoi faire ? Dorra veut diriger la compagnie pendant vingt ans. Elle ne la regarde pas comme un placement de six mois."),
        h3("La fiche de la compagnie familiale"),
        tableau("Ce que l'on sait", ["Élément", "Montant"], [["Capitaux propres au bilan", "60"], ["Plus-value sur l'immeuble du siège, après impôt", "12"], ["Provisions trop faibles, selon l'actuaire, après impôt", "− 4"], ["Bénéfice net, année normale", "8"], ["Dividende versé chaque année", "5"]], { droite: [1], largeurs: [72, 28], note: "En millions de dinars. Exemple fictif, repris dans tout le chapitre." }),
      ),
      section("patrimoine", "Première méthode : ce qu'elle possède",
        def("actif-net", "Ce qui resterait aux propriétaires si l'on vendait tout et que l'on payait toutes les dettes, au vrai prix de chaque chose. On part des capitaux propres, puis on corrige."),
        calcul("L'actif net corrigé", "En millions de dinars.", [["Capitaux propres", "bilan", "60"], ["Immeuble acheté il y a trente ans", "plus-value, après impôt", "+ 12"], ["Provisions trop faibles", "manque, après impôt", "− 4"], ["Actif net corrigé", "60 + 12 − 4", "68", true]]),
        p(`Dans une compagnie d'assurance, la dernière correction est la plus importante. Les provisions pèsent souvent plusieurs fois les capitaux propres. Une erreur de 5 % sur 120 millions de provisions efface 6 millions. Le chapitre ${numero("actuariat")} explique comment la chercher.`),
        erreur("Croire le bilan sur parole", "Capitaux propres : 60 millions. Le vendeur propose « le prix du bilan ».",
          ["Signer à 60 millions", "Un an plus tard, les vieux dossiers coûtent 10 millions de plus que prévu. L'acheteur les paie."],
          ["Faire refaire les provisions", "Un actuaire choisi par l'acheteur, dix années de données, et une clause de garantie dans le contrat."]),
        p("Cette méthode dit ce qu'on a. Elle ne dit rien de ce qu'on gagne. Deux compagnies au même bilan, l'une rentable, l'autre endormie, obtiennent la même note."),
      ),
      section("benefices", "Deuxième méthode : ce qu'elle gagne",
        def("per", "Le nombre d'années de bénéfice que l'on paie pour acheter une société. On divise son prix en Bourse par son bénéfice annuel. En français, on dit aussi multiple de capitalisation des bénéfices."),
        formule("Valeur", "×", "bénéfice net normal", "multiple observé sur des sociétés comparables"),
        p("Où trouver ce multiple ? Chez les sociétés d'assurance cotées à Tunis. Elles étaient sept dans nos données à la fin de 2026."),
        barres("De 6 à 23 fois les bénéfices : l'écart est énorme", { alt: "PER 2025 des sociétés d'assurance cotées à la Bourse de Tunis.", unite: "", dec: 1, items: tri("per").map((x) => ({ nom: x.nom, v: x.per, c: x.per === PER ? "cout" as const : "prix" as const })) }, { source: "Données réelles, exercice 2025. Bourse de Tunis, fiches des sociétés, lues le 27 décembre 2026. En rouge : la médiane." }),
        calcul("La compagnie des deux sœurs", "Médiane des sept sociétés : 7,9. Bénéfice normal : 8 millions.", [["Valeur par les bénéfices", "8 × 7,9", "63,2 millions", true]]),
        p("Pourquoi la **médiane** et non la moyenne ? Parce qu'une seule valeur très haute tire la moyenne. La médiane est la société du milieu : trois en dessous, trois au-dessus."),
        h3("Un bénéfice « normal »"),
        p("Le mot compte plus que le multiple. Si la compagnie a vendu un terrain cette année, son bénéfice a gonflé une seule fois. Si une tempête l'a frappée, il s'est effondré une seule fois. On corrige ces accidents, puis on prend une moyenne sur plusieurs années. Multiplier par huit une année exceptionnelle, c'est payer huit fois un coup de chance."),
      ),
      section("dividendes", "Troisième méthode : ce qu'elle verse",
        p("Un actionnaire minoritaire ne dirige rien. Il ne touche que le dividende. Pour lui, la valeur est la somme de tous les dividendes futurs, ramenés à aujourd'hui."),
        formule("Valeur", "÷", "dividende de l'an prochain", "(rendement exigé − croissance du dividende)"),
        calcul("Si le dividende grandit toujours au même rythme", "Dividende : 5 millions. Rendement exigé : 13 %. Croissance : 5 % par an.", [["Valeur", "5 ÷ (13 % − 5 %)", "62,5 millions", true], ["Avec une croissance de 7 %", "5 ÷ (13 % − 7 %)", "83,3 millions"], ["Avec une croissance de 3 %", "5 ÷ (13 % − 3 %)", "50 millions"]], "Deux points de croissance en plus ajoutent un tiers de valeur. Voilà un modèle qui obéit un peu trop bien à celui qui le tient."),
        colonnes("Une petite hypothèse, un grand effet", { alt: "Valeur selon la croissance supposée du dividende.", unite: "MD", dec: 1, axe: "Croissance annuelle supposée", items: [0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08].map((c) => ({ nom: pct(c), v: gordon(5, 0.13, c), c: c === 0.05 ? "cout" as const : "prix" as const })) }, { note: "En millions de dinars. Dividende de 5 millions, rendement exigé de 13 %." }),
        p("Quel rendement exiger ? Un placement sans risque rapporte déjà quelque chose. Une action peut perdre la moitié de sa valeur. On demande donc plus : une prime de risque. Elle ne se lit nulle part, elle se discute."),
        def("rendement-dividende", "Le dividende divisé par le prix de l'action. Il dit ce que l'actionnaire touche chaque année, en part de ce qu'il a payé."),
        barres("Ce que versaient les sociétés cotées", { alt: "Rendement du dividende 2025.", unite: "%", dec: 1, items: COTEES.filter((x) => x.rendement !== null).sort((x, y) => (y.rendement ?? 0) - (x.rendement ?? 0)).map((x) => ({ nom: x.nom, v: x.rendement ?? 0, c: "cie" as const })) }, { source: "Données réelles, exercice 2025. Bourse de Tunis. BNA Assurances : non disponible." }),
      ),
      section("portefeuille", "Quatrième méthode : ce que valent les clients",
        p("La comptable de Dorra soulève un point : « Vos 60 000 clients renouvelleront en janvier. Où sont-ils dans le bilan ? » Nulle part. Un portefeuille acheté y figure. Un portefeuille construit patiemment, non."),
        def("valeur-portefeuille", "Ce que rapporteront encore les contrats déjà signés, année après année, en tenant compte des clients qui partent et du temps qui passe."),
        calcul("Le portefeuille s'éteint doucement", "Il rapporte 2 millions par an. Chaque année, 15 % des clients partent. Taux : 12 %. On compte dix ans.", [["Première année", "2 × 85 %", "1,70"], ["Deuxième année", "1,70 × 85 %", nb(PF.annees[1]!, 2)], ["Cinquième année", "et ainsi de suite", nb(PF.annees[4]!, 2)], ["Valeur aujourd'hui des dix années", "somme actualisée", `${nb(PF.valeur, 1)} millions`, true]]),
        colonnes("Garder un client vaut mieux qu'en chasser un nouveau", { alt: "Résultat annuel du portefeuille qui s'éteint.", unite: "MD", dec: 2, axe: "Résultat par année, en millions", items: PF.annees.map((v, i) => ({ nom: `${i + 1}`, v, c: "prix" as const })) }, { note: `Si 10 % des clients partaient au lieu de 15 %, la valeur passerait de ${nb(PF.valeur, 1)} à ${nb(portefeuille(2, 0.9, 0.12, 10).valeur, 1)} millions.` }),
        p("On ajoute cette valeur à l'actif net corrigé : 68 + 5,9 = 73,9 millions. En assurance vie, où les contrats durent vingt ans, ce morceau devient parfois le plus gros."),
        p("Prudence : on ne l'ajoute jamais à la méthode des bénéfices. Ces clients produisent déjà les 8 millions de l'année. Les compter deux fois est l'erreur favorite des vendeurs."),
        atelier("valoriser", "Quatre valeurs pour une compagnie", "Changez les hypothèses et regardez laquelle des méthodes s'affole."),
      ),
      section("bourse", "Lire les sociétés cotées",
        def("pbr", "Le prix en Bourse divisé par les capitaux propres. À 1, le marché paie exactement ce qui est inscrit au bilan. En dessous, il paie moins."),
        tableau("Les sept sociétés d'assurance cotées", ["Société", "Capitaux propres", "Résultat net", "PER", "PBR"], COTEES.map((x) => [x.nom, nb(x.cp, 1), nb(x.rn, 1), nb(x.per, 1), nb(x.pbr, 2)]), { droite: [1, 2, 3, 4], largeurs: [36, 20, 18, 13, 13], note: "Données réelles, exercice 2025, telles que la Bourse de Tunis les affiche. Montants en millions de dinars. Pour certaines sociétés, elles peuvent venir des comptes du groupe. Lues le 27 décembre 2026." }),
        barres("Payer un dinar de capitaux propres : 0,75 DT ou 3,31 DT", { alt: "PBR 2025.", unite: "", dec: 2, items: tri("pbr").map((x) => ({ nom: x.nom, v: x.pbr, c: x.pbr < 1 ? "cie" as const : "prix" as const })) }, { source: "Données réelles, exercice 2025. Bourse de Tunis." }),
        h3("Trois lectures possibles d'un PBR inférieur à 1"),
        liste("**La société est bon marché** : le marché la néglige.", "**Le marché doute du bilan** : créances fragiles, immeubles difficiles à vendre, provisions courtes.", "**La rentabilité est trop faible** : un dinar qui rapporte moins que ce qu'exige l'actionnaire vaut moins d'un dinar."),
        p(`Le chiffre seul ne dit pas laquelle est la bonne. Il faut ouvrir les comptes, comme au chapitre ${numero("comptes")}. Notez aussi que peu d'actions s'échangent chaque jour : un prix peut bouger sans qu'aucune nouvelle ne l'explique.`),
        p("Ces tableaux servent à apprendre. Ils ne conseillent d'acheter ni de vendre aucun titre."),
      ),
      section("fourchette", "De quatre chiffres à une poignée de main",
        barres("Quatre méthodes, quatre réponses", { alt: "Valeur de la compagnie familiale selon la méthode.", unite: "MD", dec: 1, items: [{ nom: "Dividendes", v: DIV, c: "prix" }, { nom: "Bénéfices", v: BENEF, c: "prix" }, { nom: "Actif net corrigé", v: ACTIF, c: "cie" }, { nom: "Actif net et portefeuille", v: AVECPF, c: "cie" }] }, { note: "En millions de dinars. Exemple fictif." }),
        p("Les quatre valeurs vont de 62,5 à 73,9 millions. Elles se ressemblent plus qu'on ne le craignait. Leur désordre raconte même une histoire : le patrimoine vaut plus que les bénéfices ne le justifient. L'immeuble du siège dort."),
        etapes("La négociation des deux sœurs", { etapes: [
          { t: "S'accorder sur les faits", x: "Un seul actuaire et un seul expert immobilier, payés à deux.", c: "cie" },
          { t: "Échanger les hypothèses, pas les prix", x: "« Quelle croissance ? Quel bénéfice normal ? » Le désaccord devient précis.", c: "prix" },
          { t: "Écrire la fourchette", x: "De 62 à 74 millions pour la compagnie, donc de 31 à 37 pour la moitié.", c: "prix" },
          { t: "Traiter le doute par une clause", x: "Dorra paie 33 millions, puis 2 de plus dans trois ans si les anciens dossiers se terminent comme prévu.", c: "taxe" },
        ] }),
        p("La clause a résolu ce que le calcul ne pouvait pas trancher. Nour croit aux provisions, Dorra en doute. Le temps donnera raison à l'une, et le contrat a prévu les deux cas."),
        p("En pratique, une prise de contrôle demande aussi l'accord de l'autorité. Avant de parler prix, on vérifie les règles du CGA et de la Bourse avec un juriste."),
      ),
    ],
    essentiel: [
      "La valeur est une estimation ; le prix est un accord.",
      "Actif net corrigé : capitaux propres, plus-values, moins les provisions manquantes.",
      "Bénéfice normal × multiple : corriger d'abord les années exceptionnelles.",
      "Le modèle des dividendes est très sensible à la croissance supposée.",
      "La valeur du portefeuille s'ajoute à l'actif net, jamais aux bénéfices.",
      "On conclut par une fourchette et une clause, pas par un chiffre magique.",
    ],
    exercices: [
      exo("L'actif net", "Capitaux propres : 45 millions. Plus-values après impôt : 9 millions. Provisions insuffisantes, après impôt : 6 millions. Quel est l'actif net corrigé ?", [["Actif net", 48, "MD"]], "45 + 9 − 6 = **48** millions."),
      exo("Le bénéfice normal", "Bénéfice de l'année : 12 millions, dont 3 millions venus de la vente d'un terrain. Multiple : 8. Quelle est la valeur ? Et combien paierait-on de trop en oubliant le terrain ?", [["Valeur", 72, "MD"], ["Erreur", 24, "MD"]], "Bénéfice normal : 12 − 3 = 9. Valeur : 9 × 8 = **72** millions.", "Sans correction : 12 × 8 = 96, soit **24** millions de trop."),
      exo("Le dividende", "Dividende attendu : 3 DT par action. Rendement exigé : 14 %. Croissance : 4 %. Quelle est la valeur de l'action ?", [["Valeur", 30, "DT"]], "3 ÷ (14 % − 4 %) = 3 ÷ 10 % = **30 DT**."),
      exo("Lire un PBR", "Une société vaut 90 millions en Bourse. Ses capitaux propres sont de 120 millions, son bénéfice de 12 millions. Quels sont son PBR et son PER ?", [["PBR", 0.75, ""], ["PER", 7.5, ""]], "PBR : 90 ÷ 120 = **0,75**. PER : 90 ÷ 12 = **7,5**."),
    ],
    sources: [
      source("Bourse de Tunis", "fiches des sociétés d'assurance cotées, exercice 2025, lues le 27 décembre 2026", "https://tunis-stockexchange.com/"),
      source("Analyse financière de l'Observatoire", "les mêmes données, tenues à jour", "bourse"),
      source("Compagnie familiale", "exemple fictif"),
    ],
  });
}
