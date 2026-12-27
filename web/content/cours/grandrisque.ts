/** Chapitre sur la souscription d'un grand risque industriel. Exemple suivi : une usine de meubles fictive. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, liste, loi, p, plan, section, source, tableau } from "@/lib/cours/rediger";
import { GRILLE, noter, placer } from "@/lib/cours/metier";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const CAPITAL = 24_000_000, TAUX = 0.0015, REF = CAPITAL * TAUX;
const AVANT = [2, 2, 1, 2, 3], APRES = [2, 2, 3, 4, 3], a = noter(AVANT), b = noter(APRES);
const PA = REF * a.coefficient, PB = REF * b.coefficient, L = placer(18, 2, 10), M = placer(24, 2, 10);
if (Math.abs(a.note - 1.85) > 1e-9 || Math.abs(b.note - 2.75) > 1e-9 || Math.round(PA) !== 42_210 || Math.round(PB) !== 37_350 || L.reste !== 6 || M.reste !== 12) throw new Error("Grand risque : les exemples ne correspondent plus au texte.");

export function grandrisque() {
  return chapitre("grandrisque", {
    chapeau: "Pour une voiture, un tarif suffit. Pour une usine, il faut mettre des chaussures de sécurité, regarder, poser des questions, calculer, puis trouver des partenaires. Ce chapitre suit un dossier, du premier appel à la signature.",
    objectifs: ["préparer une visite et lire un plan de site ;", "donner une note à un risque, et la défendre ;", "passer de la note au prix ;", "choisir une franchise avec le client ;", "placer un capital trop lourd pour une seule compagnie ;", "accepter, accepter sous conditions, ou refuser par écrit."],
    ouverture: {
      titre: "L'usine de meubles",
      blocs: [
        p("Un courtier appelle Amira un lundi. Une usine de meubles, 180 salariés, cherche un nouvel assureur. « Bon client, jamais de sinistre, il faut une réponse vendredi. » Les capitaux : 24 millions de dinars."),
        p("Amira est souscriptrice. Elle connaît la phrase « jamais de sinistre ». Elle sait aussi qu'une usine de bois brûle vite, et qu'elle ne brûle qu'une fois."),
        p("Elle répond : « Vendredi, vous aurez une réponse. Mais mercredi, je viens voir. »"),
      ],
      note: "Usine, personnes et montants fictifs.",
    },
    sections: [
      section("dossier", "Avant la visite : lire entre les lignes",
        p(`Le chapitre ${numero("incendie")} a donné les quatre questions de l'inspecteur et la façon de déclarer les capitaux. Amira commence donc par le papier. Elle demande six documents, et regarde surtout ce qui manque.`),
        tableau("Le dossier d'un grand risque", ["Document", "Ce qu'Amira y cherche"], [
          ["Plan du site", "les distances, les murs, les accès pour les pompiers"],
          ["Détail des capitaux", "bâtiments, machines, stocks : valeur neuve ou comptable ?"],
          ["Relevé des sinistres, cinq ans", "signé par l'assureur sortant, pas par le client"],
          ["Derniers contrôles", "électricité, extincteurs, appareils à pression"],
          ["Contrat actuel", "les garanties, et la raison du départ"],
          ["Comptes", "une entreprise en difficulté entretient moins"],
        ], { largeurs: [36, 64] }),
        p("Le relevé montre deux départs de feu en cinq ans, éteints par les ouvriers. Le courtier avait dit « jamais de sinistre ». Il ne mentait pas : personne n'avait rien déclaré. Pour Amira, ce sont pourtant les deux lignes les plus précieuses du dossier."),
        def("facultative", "Une réassurance négociée pour un seul contrat, affaire par affaire. Le réassureur reste libre de la refuser. On y recourt quand un risque dépasse les accords habituels de la compagnie."),
        p("Une dernière vérification avant de partir : combien la compagnie peut-elle porter ? Les accords de réassurance fixent une limite. S'il faudra une [[facultative]], le réassureur posera les mêmes questions qu'Amira. Autant les poser toutes mercredi."),
      ),
      section("visite", "Mercredi, neuf heures : le plan à la main",
        p("Amira ne commence pas par le bureau du directeur. Elle fait le tour du site, dehors, à pied. Elle dessine."),
        plan("Le plan d'Amira : tout tient à une porte", { alt: "Plan de l'usine. L'atelier et la finition se touchent. Le dépôt en est séparé par un mur coupe-feu avec une porte. La réserve d'eau est au fond, l'entrée des pompiers à droite." }, { note: "La porte du mur coupe-feu est bloquée par une cale, pour laisser passer les chariots." }),
        p("L'atelier et la salle de finition se touchent : le feu de l'un gagnera l'autre. Le dépôt, lui, est derrière un mur coupe-feu. S'il joue son rôle, le pire incendie détruit 18 millions, pas 24. Mais ce mercredi matin, une cale en bois tient la porte ouverte."),
        tableau("La fiche de visite, remplie sur place", ["Point observé", "Constat", "Gravité"], [
          ["Porte coupe-feu", "ouverte en permanence, fermeture automatique neutralisée", "forte"],
          ["Poussières de bois", "aspiration en marche, mais dépôts sur les poutres", "forte"],
          ["Vernis et solvants", "stockés dans la salle de finition, sans armoire", "forte"],
          ["Extincteurs", "vérifiés il y a deux ans", "moyenne"],
          ["Réserve d'eau", "pleine, accès dégagé", "bon point"],
          ["Personnel", "personne n'a fait d'exercice", "moyenne"],
        ], { largeurs: [26, 56, 18] }),
        h3("Trois questions qui valent un rapport"),
        liste("Au chef d'équipe : « Quand le feu a pris l'an dernier, qui a fait quoi ? »", "À l'électricien : « Qu'est-ce que vous répareriez si l'on vous donnait mille dinars ? »", "Au gardien : « La nuit, qui appelez-vous en premier ? »"),
        p("Ces personnes ne vendent rien. Elles décrivent. Le directeur, lui, a répondu à toutes les questions par « bien sûr »."),
      ),
      section("note", "Donner une note, et la défendre",
        p("De retour, Amira remplit une grille. Chaque critère reçoit une note de 1, mauvais, à 5, excellent. La note 3 correspond à l'usine moyenne du tarif. Chaque critère a un poids."),
        formule("Note du risque", "+", "poids × note", "poids × note", "…"),
        tableau("L'usine de meubles, avant et après travaux", ["Critère", "Poids", "Aujourd'hui", "Après travaux"], [...GRILLE.map(([n, w], i) => [n, pct(w / 100), `${AVANT[i]}`, `${APRES[i]}`]), ["Note pondérée", "100 %", nb(a.note, 2), nb(b.note, 2)]], { droite: [1, 2, 3], total: true, note: "Grille du livre, à titre d'exemple. Chaque compagnie a la sienne." }),
        p("Les travaux ne changent ni le bois ni les murs. Ils changent deux lignes : la protection et la prévention. C'est souvent là que se trouve le progrès le moins cher."),
        erreur("Laisser la moyenne cacher un défaut grave", "La note globale est de 2,75. « Presque la moyenne, on signe. »",
          ["Regarder la note finale", "Une porte bloquée peut faire passer la perte de 18 à 24 millions. Aucune moyenne ne le dit."],
          ["Regarder d'abord les notes de 1", "Un seul défaut éliminatoire suspend le dossier, quelle que soit la moyenne."]),
      ),
      section("prix", "De la note au prix",
        p(`Le tarif de référence de l'activité est de 1,5 ‰ des capitaux. Chaque point de note au-dessous de la moyenne ajoute 15 % ; chaque point au-dessus les retire.`),
        calcul("Deux prix pour la même usine", "Capitaux : 24 millions. Prime hors taxes.", [
          ["Prime de référence", "24 000 000 × 1,5 ‰", dt(REF)], ["Aujourd'hui, note 1,85", `36 000 × (1 + 1,15 × 15 %)`, dt(PA, 0), true], ["Après travaux, note 2,75", "36 000 × (1 + 0,25 × 15 %)", dt(PB, 0), true], ["Écart annuel", "42 210 − 37 350", dt(PA - PB, 0)],
        ]),
        p("Les travaux coûtent 60 000 DT. L'économie de prime est de 4 860 DT par an. Il faudrait plus de douze ans pour les rembourser ainsi. Faut-il y renoncer ? Non. Amira change d'argument."),
        p("Un incendie ne coûte pas seulement ce que l'assurance paie. Il coûte des clients perdus, des salariés partis, des mois d'arrêt au-delà de la période garantie. La prime récompense la prévention ; elle ne la finance pas. Le dire franchement au client vaut mieux qu'un faux calcul."),
        h3("La franchise, un vrai choix de gestion"),
        p(`Le chapitre ${numero("prime")} a montré l'effet d'une [[franchise]] sur une voiture. Ici, elle se négocie. Le client peut garder les petits sinistres en échange d'une baisse de prix.`),
        tableau("Trois propositions d'Amira", ["Franchise", "Remise", "Prime", "Le client garde"], [["10 000 DT", "aucune", nb(PB, 0), "les incidents"], ["50 000 DT", "8 %", nb(PB * 0.92, 0), "un petit sinistre"], ["100 000 DT", "15 %", nb(PB * 0.85, 0), "un sinistre moyen"]], { droite: [1, 2], note: "Primes en dinars. Remises fictives." }),
        calcul("À partir de quand la franchise de 50 000 DT est-elle gagnante ?", "Par rapport à celle de 10 000 DT.", [["Économie par an", "37 350 × 8 %", "2 988 DT"], ["Perte de plus à chaque sinistre", "50 000 − 10 000", "40 000 DT"], ["Point d'équilibre", "40 000 ÷ 2 988", "13,4 ans", true]], "Si l'usine a moins d'un sinistre tous les treize ans, la grande franchise est gagnante. Avec deux départs de feu en cinq ans, la réponse est non."),
        atelier("usine", "Notez votre usine", "Donnez vos cinq notes, puis regardez le prix changer."),
      ),
      section("placer", "Placer ce que l'on ne peut pas garder",
        p(`Dix-huit millions en une nuit : aucune compagnie du pays ne garde cela seule. Le chapitre ${numero("reassurance")} décrit les traités. Voici comment on s'en sert pour une affaire précise.`),
        calcul("Le partage du dossier", "[[smp|Sinistre maximum possible]] : 18 millions. La compagnie garde au plus 2 millions. Son traité en absorbe 10 de plus.", [["Gardé par la compagnie", "plafond interne", "2 MD"], ["Traité", "accord annuel", "10 MD"], ["À placer en facultative", "18 − 2 − 10", "6 MD", true]]),
        empile("Une porte ouverte, et six millions n'ont plus d'assureur", { alt: "Partage du sinistre maximum selon que la porte coupe-feu est fermée ou ouverte.", unite: "MD", dec: 0, parts: [{ nom: "Compagnie", c: "prix" }, { nom: "Traité", c: "cie" }, { nom: "Facultative", c: "taxe" }, { nom: "Non placé", c: "cout" }], rows: [{ nom: "Porte fermée : 18 MD", v: [2, 10, 6, 0] }, { nom: "Porte ouverte : 24 MD", v: [2, 10, 6, 6] }] }, { note: "Si l'estimation est fausse, la part non placée retombe sur la compagnie : 8 millions au lieu de 2." }),
        p("Voilà pourquoi Amira tient tant à cette porte. Une cale à cinquante millimes multiplie par quatre la perte de sa compagnie. L'erreur sur le sinistre maximum est la faute la plus chère du métier."),
        h3("Partager la prime comme on partage le risque"),
        calcul("Qui reçoit quoi ?", "Prime après travaux : 37 350 DT, partagée comme les 18 millions.", [["Compagnie", "37 350 × 2 ÷ 18", "4 150 DT"], ["Traité", "37 350 × 10 ÷ 18", "20 750 DT"], ["Facultative", "37 350 × 6 ÷ 18", "12 450 DT"]], "La compagnie reçoit en plus une commission des réassureurs pour son travail. C'est elle qui a mis les chaussures de sécurité."),
        etapes("L'ordre à respecter", { etapes: [
          { t: "Envoyer le même dossier à tous", x: "Plan, fiche de visite, sinistres, défauts compris. Un défaut caché libère le réassureur.", c: "cie" },
          { t: "Obtenir les accords écrits", x: "Avec la part de chacun et la date de fin de validité.", c: "cie" },
          { t: "Confirmer au client", x: "Seulement quand 100 % du capital est placé.", c: "prix" },
          { t: "Suivre les conditions", x: "Si les travaux ne sont pas faits, les réassureurs doivent le savoir.", c: "cout" },
        ] }),
        loi("Attention aux assureurs étrangers", "Code des assurances, article 44", "code-assurances", "Les risques situés en Tunisie ne peuvent être assurés que par des entreprises résidentes, sauf dérogation du ministre des Finances. La réassurance à l'étranger est une autre affaire : le client, lui, a toujours un assureur tunisien en face de lui."),
      ),
      section("decision", "Vendredi : oui, oui si, ou non",
        p("Amira a trois réponses possibles. Elle écarte d'emblée la quatrième, la pire : dire oui et espérer."),
        tableau("Trois réponses honnêtes", ["Réponse", "Quand", "Ce qu'elle écrit"], [
          ["Oui", "le risque est bon, le capital est placé", "le prix, les garanties, la date"],
          ["Oui, si", "le risque deviendra bon après des travaux précis", "chaque travail, son délai, la sanction prévue"],
          ["Non", "un défaut grave demeure, ou personne ne veut partager", "la raison, et ce qui permettrait de revenir"],
        ], { largeurs: [14, 44, 42] }),
        p("Elle choisit « oui, si ». Sa lettre tient en une page. En voici le cœur."),
        etapes("Les conditions d'Amira", { etapes: [
          { t: "Porte coupe-feu réparée", x: "Avant la prise d'effet. Sans elle, pas de contrat.", c: "cout", quand: "avant" },
          { t: "Vernis en armoire ventilée", x: "Avec une facture ou une photo.", c: "cout", quand: "30 jours" },
          { t: "Extincteurs vérifiés, poussières nettoyées", x: "Puis un nettoyage inscrit au planning.", c: "cie", quand: "30 jours" },
          { t: "Exercice d'évacuation", x: "Toutes les équipes, y compris celle de nuit.", c: "prix", quand: "90 jours" },
        ] }),
        p("Le client râle, puis répare la porte le jeudi soir. Le vendredi, à seize heures, le courtier reçoit une proposition ferme. Un concurrent avait répondu dès le mardi, sans visite, 20 % moins cher. Le directeur a choisi Amira. « C'est la seule qui a parlé à mon électricien. »"),
        barres("Où passe le temps d'un souscripteur de grands risques", { alt: "Répartition des seize heures passées sur le dossier.", unite: "", dec: 0, items: [{ nom: "Lire le dossier", v: 3, c: "prix" }, { nom: "Visiter", v: 5, c: "cout", fort: true }, { nom: "Noter et calculer", v: 2, c: "prix" }, { nom: "Placer la réassurance", v: 4, c: "cie" }, { nom: "Rédiger", v: 2, c: "prix" }] }, { note: "En heures, exemple fictif. Le calcul du prix prend deux heures sur seize." }),
      ),
    ],
    essentiel: [
      "On visite avant de coter ; on parle à ceux qui travaillent sur place.",
      "Une note pondérée ne remplace jamais l'examen des défauts éliminatoires.",
      "La prime récompense la prévention, elle ne la finance pas.",
      "Franchise : comparer l'économie annuelle à la perte de plus par sinistre.",
      "On ne confirme au client que lorsque 100 % du capital est placé.",
      "« Oui, si » se rédige avec un travail, un délai et une conséquence.",
    ],
    exercices: [
      exo("Une note pondérée", "Construction (25 %) : 4. Activité (20 %) : 3. Protection (25 %) : 2. Prévention (20 %) : 3. Voisinage (10 %) : 5. Quelle est la note ?", [["Note", 3.2, ""]], "0,25 × 4 + 0,20 × 3 + 0,25 × 2 + 0,20 × 3 + 0,10 × 5 = 1 + 0,6 + 0,5 + 0,6 + 0,5 = **3,2**."),
      exo("Le prix qui va avec", "Une conserverie vaut 10 millions. Taux de référence : 2 ‰. Sa note est de 2, soit un point au-dessous de la moyenne. Un point ajoute 15 %. Quelle est la prime ?", [["Prime", 23_000, "DT"]], "Référence : 10 000 000 × 2 ‰ = 20 000 DT.", "Avec la majoration : 20 000 × 1,15 = **23 000 DT**."),
      exo("Combien placer ?", "Le sinistre maximum possible est de 15 millions. La compagnie garde 3 millions, son traité prend 8 millions de plus. Quel montant faut-il placer en facultative, et quelle part du risque cela fait-il, en pourcentage ?", [["À placer", 4, "MD"], ["Part", 26.7, "%"]], "15 − 3 − 8 = **4** millions.", "4 ÷ 15 = **26,7 %**."),
      exo("Franchise", "Passer d'une franchise de 5 000 DT à 25 000 DT fait gagner 2 500 DT de prime par an. Au bout de combien d'années sans sinistre l'opération est-elle gagnante si un sinistre survient ensuite ?", [["Équilibre", 8, "ans"]], "Perte de plus par sinistre : 25 000 − 5 000 = 20 000 DT.", "20 000 ÷ 2 500 = **8** ans."),
      exo("La mauvaise estimation", "Reprenez l'exercice 3. Le mur coupe-feu ne tient pas, et la perte atteint 21 millions. La facultative couvrait 4 millions. Combien la compagnie paie-t-elle au total ?", [["Compagnie", 9, "MD"]], "Couverts : 3 + 8 + 4 = 15 millions. Non placés : 21 − 15 = 6 millions.", "La compagnie paie sa part et le reste : 3 + 6 = **9** millions, trois fois ce qu'elle avait prévu."),
    ],
    sources: [
      source("Code des assurances", "article 44", "reglementation/code-assurances"),
      source("Grille, taux et remises", "exemples du livre, pour expliquer la méthode. Aucun n'est le tarif d'une compagnie"),
    ],
  });
}
