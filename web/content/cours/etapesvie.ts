/** Chapitre sur les étapes d'une vie. Code des assurances, prestations CNSS d'après la fiche CLEISS 2025. */
import { atelier, barres, calcul, chapitre, def, erreur, exo, formule, frise, h3, lignes, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { numero } from "./plan";

/** Taux de la pension de vieillesse CNSS : 40 % à 120 mois, 0,5 point par trimestre de plus, 80 % au maximum. */
const taux = (mois: number) => Math.min(80, 40 + Math.floor((mois - 120) / 3) * 0.5);
if (taux(312) !== 72 || taux(360) !== 80) throw new Error("Étapes d'une vie : la pension ne correspond plus au texte.");
const ANS = [10, 14, 18, 22, 26, 30, 34];

export function etapesvie() {
  return chapitre("etapesvie", {
    chapeau: "Le meilleur contrat du monde devient mauvais s'il ne suit pas la vie de celui qui l'a signé. Mariage, enfant, achat, divorce, retraite, héritage : à chaque étape, un quart d'heure de relecture évite une catastrophe.",
    objectifs: ["dire quelles assurances comptent à chaque âge ;", "estimer le capital décès dont une famille a besoin ;", "écrire et mettre à jour une clause bénéficiaire ;", "calculer une pension de retraite de la CNSS ;", "savoir ce que deviennent les contrats après un décès ou une vente ;", "faire le point une fois par an."],
    ouverture: {
      titre: "Le nom de la première épouse",
      blocs: [
        p("Karima range les papiers de son mari, mort au printemps. Dans une chemise bleue, elle trouve une assurance décès de 80 000 DT, signée il y a dix-neuf ans. Elle respire enfin : les études des enfants sont payées."),
        p("Puis elle lit la ligne « bénéficiaire ». Un nom et un prénom y figurent. Ce ne sont pas les siens. Ce sont ceux de la première épouse, dont il avait divorcé en 2011."),
        p("Il avait changé de maison, de voiture, de travail et de vie. Il avait oublié de changer une ligne."),
      ],
      note: "Personnages et montants fictifs. Les prestations sociales citées sont celles de 2025.",
    },
    sections: [
      section("frise", "Une vie, sept rendez-vous",
        frise("Les moments où il faut rouvrir ses contrats", { alt: "Les étapes d'une vie et l'assurance qui compte à chacune.", items: [
          { an: "20 ans", t: "Études, premier logement", x: "Responsabilité civile, contenu du studio, assistance en voyage.", c: "cie" },
          { an: "25 ans", t: "Premier salaire, première voiture", x: "Assurance automobile, santé de l'entreprise, protection contre l'accident.", c: "cie" },
          { an: "30 ans", t: "Mariage, crédit", x: "Assurance du prêt, bénéficiaires à écrire.", c: "prix" },
          { an: "33 ans", t: "Premier enfant", x: "Capital décès ou rente d'éducation : le besoin est au plus haut.", c: "cout" },
          { an: "45 ans", t: "Carrière, parfois divorce", x: "Revoir toutes les clauses, commencer l'épargne retraite.", c: "prix" },
          { an: "60 ans", t: "Retraite", x: "La santé de l'entreprise peut s'arrêter. Choisir entre capital et rente.", c: "taxe" },
          { an: "75 ans", t: "Transmettre, être aidé", x: "Adapter le logement, partager les informations avec un proche.", c: "taxe" },
        ] }, { note: "Âges donnés comme repères. Chaque vie a son ordre." }),
        p("Le besoin de protection ne monte pas toute la vie. Il grimpe avec les personnes à charge et les dettes. Il redescend quand les enfants travaillent et que le crédit est payé. Beaucoup de familles font l'inverse : peu assurées à 33 ans, trop à 60."),
      ),
      section("famille", "Se marier, avoir un enfant : combien faut-il assurer ?",
        p("Une question suffit : si je disparais demain, de combien d'argent ma famille aura-t-elle besoin, et combien aura-t-elle déjà ?"),
        formule("Capital à assurer", "−", "besoins de la famille", "ressources déjà acquises"),
        calcul("Le besoin d'une famille avec deux enfants", "Le parent apporte 1 000 DT par mois au foyer. Le plus jeune enfant sera autonome dans douze ans.", [
          ["Revenu à remplacer", "12 × 12 × 1 000", "144 000 DT"], ["Dettes hors crédit assuré", "voiture, famille", "20 000 DT"], ["Épargne", "déjà disponible", "− 15 000 DT"], ["Capital décès de la CNSS", "calculé plus bas", "− 32 400 DT"], ["Capital à assurer", "164 000 − 47 400", "116 600 DT", true],
        ], "Ce calcul ignore les intérêts et la hausse des prix. Il donne un ordre de grandeur, ce qui est déjà mieux que « 50 000, ça ira »."),
        def("rente-education", "Somme versée chaque mois ou chaque année à un enfant après le décès du parent assuré, jusqu'à un âge fixé."),
        p("Un gros capital peut fondre en deux ans. Une rente d'éducation arrive chaque mois, comme un salaire. Certaines familles prennent les deux : un petit capital pour les premiers frais, puis une rente."),
        h3("Ce que verse la CNSS au décès d'un salarié"),
        calcul("Le capital décès", "Salaire moyen : 1 500 DT par mois. Huit ans de cotisation, deux enfants à charge.", [
          ["Une année de salaire", "12 × 1 500", "18 000 DT"], ["Ajout pour l'ancienneté", "8 mois, limité à 18 mois en tout", "9 000 DT"], ["Ajout pour deux enfants", "27 000 × 20 %", "5 400 DT"], ["Capital décès", "27 000 + 5 400", "32 400 DT", true], ["Part du conjoint, un tiers", "32 400 ÷ 3", "10 800 DT"], ["Part des enfants, deux tiers", "32 400 − 10 800", "21 600 DT"],
        ], "Règles de la fiche CLEISS 2025. L'ordre des ajouts est notre lecture : la CNSS seule fixe le montant."),
        p("La famille peut aussi recevoir une pension chaque mois. Le conjoint seul touche 75 % de la pension du défunt. Avec un enfant : 70 % pour le conjoint et 30 % pour l'orphelin. Avec deux enfants ou plus : 50 % et 50 %."),
        atelier("besoin", "Combien assurer pour les miens ?", "Entrez le revenu à remplacer, les années, les dettes et l'épargne."),
      ),
      section("clause", "La ligne la plus importante du contrat",
        p("La clause bénéficiaire dit qui recevra l'argent. Elle tient sur une ligne. Elle décide de tout."),
        loi("Trois règles du code", "Code des assurances, articles 39 et 40", "code-assurances", undefined, [
          "**Un droit direct.** La personne désignée reçoit l'argent en son nom propre.", "**Pas besoin de nom.** « Mon conjoint », « mes descendants nés ou à naître » ou « mes héritiers » sont des désignations valables.", "**Sans bénéficiaire**, le capital entre dans la succession. Il est alors partagé avec le reste, et plus lentement."]),
        tableau("Quatre façons d'écrire la même intention", ["Clause", "Ce qui se passe", "Notre avis"], [
          ["« Madame A. B. »", "elle reçoit, même après un divorce si rien n'est changé", "risquée si on l'oublie"], ["« Mon conjoint »", "vise la qualité de conjoint, pas une personne précise", "suit mieux la vie"], ["« Mes enfants nés ou à naître »", "un enfant né plus tard est compris", "à préférer à une liste de prénoms"], ["« Mon conjoint, à défaut mes enfants, à défaut mes héritiers »", "il y a toujours quelqu'un", "la plus sûre"],
        ], { largeurs: [36, 38, 26], note: "Explications générales. Pour une famille recomposée ou un enfant handicapé, demandez conseil à un notaire." }),
        erreur("Écrire les prénoms des enfants", "En 2015, un père désigne « mes enfants Yassine et Farah ». Une troisième, Ines, naît en 2018.",
          ["La clause paraît précise, donc sûre", "Ines ne figure nulle part : elle peut être oubliée."],
          ["« Mes enfants nés ou à naître, à parts égales »", "Les trois enfants sont compris, sans rien changer."]),
        p("Dites aussi à une personne de confiance que le contrat existe, et où il se trouve. Un capital que personne ne réclame ne protège personne."),
      ),
      section("divorce", "Divorcer, vendre, hériter",
        p("Un changement de vie change la personne assurée ou la chose assurée. Le contrat ne le devine pas."),
        tableau("Qui prévenir, et pourquoi", ["Événement", "Contrat à revoir", "Le risque si on ne fait rien"], [
          ["Divorce", "assurance vie, santé, habitation", "l'ancien conjoint reste bénéficiaire, ou perd sa couverture sans le savoir"], ["Vente de la voiture", "automobile", "le contrat se suspend dix jours après la vente"], ["Vente de la maison", "habitation", "le contrat continue au profit de l'acheteur"], ["Décès d'un proche", "tous", "le contrat des biens passe aux héritiers, avec ses primes"], ["Déménagement", "habitation, automobile", "la valeur et l'adresse déclarées sont fausses"],
        ], { largeurs: [22, 30, 48] }),
        loi("Le contrat suit la chose", "Code des assurances, article 22", "code-assurances", "En cas de décès de l'assuré ou de vente du bien, l'assurance continue au profit de l'héritier ou de l'acheteur, qui doit remplir les obligations du contrat. Pour un véhicule, elle est suspendue de plein droit dix jours après la vente."),
        p("Un héritier découvre souvent cette règle par une lettre de relance. La maison du père est toujours assurée, mais la prime n'est plus payée. Trois frères, trois villes, personne ne répond. Choisissez vite **une** personne pour ouvrir le courrier du défunt."),
        p(`Si votre situation modifie le risque, le délai pour prévenir l'assureur est court : huit jours, par lettre recommandée (article 7). Le chapitre ${numero("contrat")} explique la règle.`),
      ),
      section("retraite", "Préparer la retraite sans deviner",
        p("La pension de la CNSS suit une formule simple. À 60 ans, dix ans de cotisation donnent 40 % du salaire moyen des dix dernières années. Chaque trimestre de plus ajoute 0,5 point. Le maximum est de 80 %."),
        lignes("Trente ans de cotisation pour atteindre le maximum", { alt: "Taux de la pension CNSS selon le nombre d'années de cotisation.", unite: "%", dec: 0, axe: "Années de cotisation", min: 0, x: ANS, series: [{ nom: "Part du salaire moyen", c: "prix", v: ANS.map((a) => taux(a * 12)) }] }, { source: "Régime général des salariés du privé, fiche CLEISS 2025" }),
        calcul("La pension de Leïla", "Salaire moyen des dix dernières années : 1 600 DT. Elle a cotisé 26 ans, soit 312 mois.", [
          ["Les 120 premiers mois", "taux de base", "40 %"], ["Trimestres suivants", "(312 − 120) ÷ 3", "64"], ["Ajout", "64 × 0,5", "32 %"], ["Pension mensuelle", "1 600 × 72 %", "1 152 DT", true], ["Baisse de revenu", "1 600 − 1 152", "448 DT"],
        ], "Le salaire retenu est revalorisé et plafonné à six fois le SMIG."),
        p("Une bonne question à 45 ans : combien dois-je épargner pour combler ces 448 DT ? Sur vingt ans de retraite, sans intérêts, il faudrait 448 × 12 × 20, soit 107 520 DT. Commencer tôt laisse les intérêts faire une partie du travail."),
        barres("Commencer dix ans plus tôt : un effort plus de deux fois plus faible", { alt: "Effort mensuel pour réunir 107 520 DT à 60 ans, sans intérêts puis avec 5 % par an.", unite: "DT", dec: 0, items: [45, 35].flatMap((a) => { const n = 60 - a, i = 0.05, f = ((1 + i) ** n - 1) / i; return [{ nom: `Dès ${a} ans, sans intérêts`, v: Math.round(107_520 / n / 12), c: "cout" as const }, { nom: `Dès ${a} ans, à 5 % par an`, v: Math.round(107_520 / f / 12), c: "prix" as const }]; }) }, { note: "Effort par mois, versé en une fois à la fin de chaque année. Le taux de 5 % est une hypothèse. En comptant les intérêts, l'écart va de 415 à 188 DT." }),
        p(`Le chapitre ${numero("vie")} décrit les contrats d'épargne et leur avantage fiscal. Avant 60 ans, vérifiez aussi votre relevé de cotisations. Un trimestre manquant se corrige plus facilement tant que l'entreprise existe encore.`),
      ),
      section("bilan", "Le quart d'heure annuel",
        p("Choisissez une date facile à retenir : l'anniversaire d'un enfant, la rentrée, le premier jour de l'an. Sortez les contrats, un café, et répondez à dix questions."),
        liste("Qui dépend de mon revenu aujourd'hui ?", "Les noms des bénéficiaires sont-ils encore les bons ?", "Ma dette a-t-elle changé ?", "Ai-je acheté, vendu ou loué quelque chose ?", "Ai-je changé d'adresse, de métier ou de sport ?", "Combien valent mes meubles ?", "Ai-je deux contrats pour la même chose ?", "Que se passe-t-il si je ne travaille pas pendant trois mois ?", "Un proche sait-il où sont mes contrats ?", "Quelle garantie ne me sert plus ?"),
        p("Pour un agent, ces dix questions valent mieux que dix brochures. Elles montrent un besoin réel, et parfois un contrat à **supprimer**. Le client s'en souvient, et il revient."),
      ),
    ],
    essentiel: [
      "Le besoin de protection est au plus haut quand les enfants et les dettes sont là.",
      "Capital à assurer = besoins de la famille − ressources déjà acquises.",
      "Écrire « mes enfants nés ou à naître », et toujours prévoir un « à défaut ».",
      "Après un divorce, relire chaque clause bénéficiaire.",
      "Un bien vendu ou hérité garde son assurance ; un véhicule vendu, dix jours seulement.",
      "Pension CNSS : 40 % après dix ans, 0,5 point par trimestre, 80 % au maximum.",
    ],
    exercices: [
      exo("Le besoin d'un couple", "Un conjoint apporte 800 DT par mois. L'enfant sera autonome dans 10 ans. Dettes : 9 000 DT. Épargne : 25 000 DT. Quel capital assurer, sans compter la CNSS ?", [["Revenu à remplacer", 96_000, "DT"], ["Capital à assurer", 80_000, "DT"]], "Revenu : 800 × 12 × 10 = **96 000 DT**.", "Capital : 96 000 + 9 000 − 25 000 = **80 000 DT**."),
      exo("Vingt ans de cotisation", "Un salarié a cotisé 240 mois. Son salaire moyen est de 1 400 DT. Quel est le taux de sa pension, et son montant mensuel ?", [["Taux", 60, "%"], ["Pension", 840, "DT"]], "Trimestres au-delà de 120 mois : (240 − 120) ÷ 3 = 40.", "Taux : 40 + 40 × 0,5 = **60 %**.", "Pension : 1 400 × 60 % = **840 DT**."),
      exo("La pension de la famille", "Un retraité recevait 1 000 DT par mois. Il laisse une épouse et un enfant de 12 ans. Combien touche chacun ?", [["Épouse", 700, "DT"], ["Enfant", 300, "DT"]], "Épouse : 1 000 × 70 % = **700 DT**.", "Orphelin : 1 000 × 30 % = **300 DT**."),
      exo("Le capital partagé", "Un capital décès de la CNSS est de 24 000 DT. Le défunt laisse une épouse et deux enfants. Un tiers revient à l'épouse, deux tiers aux enfants. Combien reçoit chaque enfant ?", [["Épouse", 8_000, "DT"], ["Chaque enfant", 8_000, "DT"]], "Épouse : 24 000 ÷ 3 = **8 000 DT**.", "Enfants : 16 000 DT, soit **8 000 DT** chacun."),
      exo("La voiture vendue", "Une voiture est vendue le 5 mars. L'assurance est suspendue de plein droit dix jours après. Quel jour de mars tombe cette date ?", [["Jour de mars", 15, ""]], "5 + 10 = **15** mars.", "L'acheteur doit avoir sa propre assurance avant de rouler."),
    ],
    sources: [
      CODE("articles 7, 22, 39 et 40"),
      source("CLEISS, régime tunisien de sécurité sociale (salariés)", "fiche 2025 : capital décès, pensions de vieillesse et de survivants", "https://www.cleiss.fr/docs/regimes/regime_tunisie_salaries.html"),
      source("Exemples", "familles, revenus et taux d'intérêt fictifs"),
    ],
  });
}
