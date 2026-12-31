/** Chapitre 6 : le sinistre et l'indemnisation. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { indemniser } from "@/lib/cours/sinistre";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const PRESSE = { neuf: 12_000, age: 4, duree: 10 };
const usure = PRESSE.age / PRESSE.duree, usage = PRESSE.neuf * (1 - usure);
const SOUS = { assure: 45_000, valeur: 60_000 };
const dossier = indemniser({ dommage: usage, assure: SOUS.assure, valeur: SOUS.valeur, franchise: 0.1, minimum: 300, plafond: 20_000 });
const X = Array.from({ length: 41 }, (_, i) => i * 1_000);
const net = (d: number, f: number, pl: number) => Math.min(pl, Math.max(0, d - f));

export function sinistre(m: Marche) {
  const val = (c: string) => m.dernier(`indemnisations_marche.${c}`).v;
  const an = m.dernier("indemnisations_marche.total").annee, total = val("total");
  return chapitre("sinistre", {
    chapeau: "Le sinistre est le moment où la promesse devient de l'argent. Voici le trajet d'un dossier, et le calcul exact du chèque.",
    objectifs: ["déclarer un sinistre complet, dans les délais ;", "suivre un dossier de l'ouverture au paiement ;", "calculer une vétusté, une franchise et une règle proportionnelle ;", "appliquer ces corrections dans le bon ordre ;", "comprendre un refus, et répondre à une réclamation."],
    ouverture: {
      titre: "« Je suis assuré, et il me manque sept mille dinars »",
      blocs: [
        p(`Dans l'atelier d'imprimerie de Mounir, à Ben Arous, un court-circuit détruit une presse. Une presse neuve du même modèle coûte ${dt(PRESSE.neuf)}. Mounir est assuré contre l'incendie, il a payé toutes ses primes et déclaré le sinistre le lendemain.`),
        p(`Trois semaines plus tard, il reçoit un chèque de ${dt(dossier.indemnite)}. Il croit à une erreur, puis à une injustice. Son agent prend une feuille et refait le calcul avec lui, ligne par ligne. Trois corrections expliquent toute la différence, et chacune figure dans le contrat.`),
        p("Mounir ne sort pas ravi de ce rendez-vous. Mais il sait désormais ce qu'il aurait pu changer avant le feu. C'est aussi l'objet de ce chapitre : refaire le calcul de Mounir, sans agent."),
      ],
      note: FICTIF,
    },
    sections: [
      section("premiers", "Les premiers gestes",
        p("Quatre actions comptent dans les premières heures. Elles ont l'air évidentes, et pourtant l'une d'elles manque dans beaucoup de dossiers."),
        etapes("Les quatre premiers gestes", { etapes: [
          { t: "Protéger", x: "Les personnes d'abord, puis les biens : couper l'eau, bâcher un toit, éloigner les marchandises.", c: "cout", quand: "tout de suite" },
          { t: "Prouver", x: "Photos, vidéos, témoins, numéros de série. Garder les objets abîmés.", c: "prix", quand: "avant de ranger" },
          { t: "Prévenir les autorités", x: "Plainte en cas de vol, procès-verbal en cas de blessés, protection civile en cas d'incendie.", c: "prix", quand: "le jour même" },
          { t: "Déclarer à l'assureur", x: "Par écrit, avec la date, le lieu, les faits et le numéro du contrat.", c: "cie", quand: "5 jours ouvrés" },
        ] }),
        loi("Déclarer à temps", "Code des assurances, article 7", "code-assurances", "Le sinistre se déclare dès qu'on en a connaissance, et au plus tard dans les cinq jours ouvrés. Le délai tombe à deux jours ouvrés pour un vol et à vingt-quatre heures pour la mort du bétail. Le contrat peut prévoir une déchéance en cas de retard, mais elle ne s'applique pas si l'assuré a été empêché par un cas fortuit ou de force majeure."),
        p("Décrivez les faits, sans désigner de coupable et sans évaluer vous-même le montant si vous n'êtes pas sûr. « L'eau est venue du plafond vers 14 heures » vaut mieux que « le voisin a laissé son robinet ouvert ». L'expert établira la cause."),
      ),
      section("parcours", "Le parcours d'un dossier",
        p("À la compagnie, le dossier passe entre plusieurs mains. Le gestionnaire se pose toujours les mêmes questions, dans le même ordre."),
        etapes("De la déclaration au paiement", { etapes: [
          { t: "Ouvrir", x: "Un numéro de dossier et une première estimation du coût.", c: "cie" },
          { t: "Vérifier la garantie", x: "Le contrat était-il en vigueur ? La prime payée ? L'événement couvert ?", c: "cie" },
          { t: "Expertiser", x: "Cause, étendue des dommages, coût de réparation.", c: "prix" },
          { t: "Calculer", x: "Vétusté, sous-assurance, franchise, plafond.", c: "prix" },
          { t: "Proposer et payer", x: "L'assuré accepte, conteste ou demande une contre-expertise.", c: "cout" },
          { t: "Exercer le recours", x: "La compagnie réclame sa dépense au responsable, s'il existe.", c: "cie" },
        ] }),
        p(`Dès le premier jour, la compagnie inscrit dans ses comptes une estimation du coût. Elle n'attend pas de payer. Cette somme réservée s'appelle une provision pour sinistre à payer ; le chapitre ${numero("provisions")} lui est consacré.`),
        p("L'[[expert]] mérite un mot. Le code précise que sa mission est exclusivement technique : rechercher les causes, la nature et l'étendue des dommages, puis les évaluer. Il ne dit pas si le contrat s'applique. Si son chiffre vous paraît faux, vous pouvez mandater votre propre expert. En cas de désaccord, un troisième départage souvent les deux premiers, selon la procédure écrite au contrat."),
      ),
      section("vetuste", "Première correction : la vétusté",
        p("La loi interdit d'indemniser au-delà de la valeur du bien au moment du sinistre. Or une machine de quatre ans ne vaut plus le prix du neuf. La différence s'appelle la [[vetuste]]."),
        formule("Valeur d'usage", "×", "valeur à neuf", "(1 − taux de vétusté)"),
        calcul("La presse de Mounir", "La presse devait servir dix ans. Elle en avait quatre. L'expert retient une usure régulière.", [
          ["Valeur à neuf", "prix du même modèle", dt(PRESSE.neuf)],
          ["Taux de vétusté", `${PRESSE.age} ÷ ${PRESSE.duree}`, pct(usure)],
          ["Valeur d'usage", `${nb(PRESSE.neuf)} × ${pct(1 - usure)}`, dt(usage), true],
        ], "Première explication de l'écart : 4 800 DT d'usure restent à la charge de Mounir."),
        p("Le taux réel dépend de l'entretien et du métier : l'expert ne divise pas mécaniquement un âge par une durée. Certains contrats proposent une garantie « valeur à neuf », qui rembourse tout ou partie de la vétusté, le plus souvent si le bien est vraiment remplacé. Elle coûte un peu plus cher. Pour une entreprise qui ne peut pas s'arrêter, c'est souvent l'option la plus utile."),
      ),
      section("sous", "Deuxième correction : la sous-assurance",
        p("Un an avant l'incendie, Mounir avait déclaré 45 000 DT de matériel pour alléger sa prime. En réalité, son atelier contenait 60 000 DT de machines. Il a donc payé la prime des trois quarts de son risque. Le contrat contient une clause de [[regle-capitaux]], et l'assureur paie les trois quarts du dommage."),
        formule("Indemnité", "×", "dommage", "capital assuré ÷ valeur réelle"),
        calcul("La règle appliquée à la presse", "La règle joue même si le dommage est bien inférieur au capital assuré.", [
          ["Rapport", `${nb(SOUS.assure)} ÷ ${nb(SOUS.valeur)}`, pct(dossier.rapport)],
          ["Indemnité réduite", `${nb(usage)} × ${pct(dossier.rapport)}`, dt(dossier.reduite), true],
        ]),
        loi("Une clause qui doit être expliquée", "Code des assurances, article 17", "code-assurances", "La règle proportionnelle n'est pas automatique. Il faut qu'elle soit stipulée au contrat et qu'une notice explicative ait été remise à l'assuré en même temps que le contrat."),
        erreur("« Je n'ai perdu que 7 200 DT, et je suis assuré pour 45 000 »", "C'est l'objection la plus fréquente. Elle oublie que la prime a été calculée sur tout l'atelier.",
          ["45 000 est plus grand que 7 200, donc tout est payé", "Ce serait vrai pour une garantie « au premier risque », sans règle proportionnelle."],
          [`7 200 × 45 000 ÷ 60 000 = ${nb(dossier.reduite)}`, "L'assuré reste son propre assureur pour le quart qu'il n'a pas déclaré."]),
        p("Comment l'éviter ? En révisant les capitaux chaque année, surtout quand les prix montent. Une machine achetée 20 000 DT il y a cinq ans coûte parfois 30 000 DT aujourd'hui. Certains contrats prévoient une indexation ou une marge de tolérance : demandez-la."),
      ),
      section("franchise", "Troisième correction : franchise et plafond",
        p("La [[franchise]] est la part que l'assuré garde. Elle prend trois formes, et la différence n'est pas un détail."),
        tableau("Trois franchises, un même dommage de 2 000 DT", ["Type", "Exemple", "Indemnité"], [
          ["**Absolue, en dinars**", "Franchise de 300 DT, toujours déduite", dt(1_700)],
          ["**Proportionnelle**", "10 % du dommage, minimum 300 DT", dt(1_700)],
          ["**Relative** (simple)", "Rien sous 300 DT ; tout au-delà", dt(2_000)],
        ], { droite: [2], largeurs: [28, 50, 22], note: "Exemples fictifs. Avec 10 %, la part serait de 200 DT ; le minimum de 300 DT s'applique." }),
        p("Le [[plafond]] fonctionne à l'autre bout : l'assureur ne paie jamais plus, par sinistre ou par année. La figure suivante montre les deux ensemble."),
        lignes("La franchise coupe le bas, le plafond coupe le haut", { alt: "Indemnité selon le dommage.", unite: "DT", dec: 0, min: 0, axe: "Dommage, en dinars", x: X, series: [{ nom: "Dommage", c: "taxe", tirets: true, v: X }, { nom: "Indemnité", c: "cie", v: X.map((d) => net(d, 5_000, 25_000)) }] }, { note: "Exemple fictif : franchise de 5 000 DT, plafond de 25 000 DT." }),
        p("Entre les deux coudes, chaque dinar de dommage est remboursé. Après le second, tout retombe sur l'assuré. Un bon conseiller vérifie donc le plafond avant la franchise : une franchise trop haute est un désagrément, un plafond trop bas est une catastrophe."),
      ),
      section("ordre", "Tout assembler, dans le bon ordre",
        p("L'ordre des opérations change le résultat. Le contrat le fixe. L'usage le plus répandu est le suivant : valeur d'usage, puis règle proportionnelle, puis franchise, puis plafond."),
        calcul("Le chèque de Mounir", "Franchise de 10 % du montant dû, minimum 300 DT. Plafond de 20 000 DT par sinistre.", [
          ["Valeur d'usage", `${nb(PRESSE.neuf)} × ${pct(1 - usure)}`, dt(usage)],
          ["Règle proportionnelle", `${nb(usage)} × ${pct(dossier.rapport)}`, dt(dossier.reduite)],
          ["Franchise", `${nb(dossier.reduite)} × 10 %`, `− ${dt(dossier.franchise)}`],
          ["Plafond", `${nb(dossier.indemnite)} < 20 000`, "sans effet"],
          ["Indemnité versée", `${nb(dossier.reduite)} − ${nb(dossier.franchise)}`, dt(dossier.indemnite), true],
        ]),
        barres(`Sur ${nb(PRESSE.neuf)} DT, où est passé le reste ?`, { alt: "Répartition du prix de la presse.", unite: "DT", items: [
          { nom: "Vétusté", v: PRESSE.neuf - usage, c: "taxe" }, { nom: "Sous-assurance", v: usage - dossier.reduite, c: "cout" }, { nom: "Franchise", v: dossier.franchise, c: "cout" }, { nom: "Indemnité versée", v: dossier.indemnite, c: "cie", fort: true },
        ] }, { note: "Exemple fictif. Les quatre barres additionnées donnent le prix d'une presse neuve." }),
        atelier("indemnite", "Calculez un chèque d'indemnité", "Refaites le dossier de Mounir, puis corrigez son capital assuré à 60 000 DT et ajoutez la garantie « valeur à neuf ». Ensuite, écrivez les chiffres de votre propre dossier : chaque ligne vous dit pourquoi le montant baisse."),
        p("Avec un capital bien déclaré et une garantie valeur à neuf, Mounir aurait touché 10 800 DT au lieu de 4 860. Les deux options lui auraient coûté quelques dizaines de dinars par an."),
      ),
      section("litige", "Refus, désaccord et recours",
        p("Un refus n'est pas forcément injuste, mais il doit être motivé. Avant de répondre, retrouvez la clause invoquée dans votre contrat et posez-vous trois questions : est-elle bien écrite dans la version que j'ai signée ? Décrit-elle vraiment ma situation ? L'assureur apporte-t-il la preuve de ce qu'il avance ?"),
        tableau("Répondre à un désaccord", ["Le désaccord porte sur…", "La bonne réponse"], [
          ["le montant des dommages", "Contre-expertise, avec devis et factures"],
          ["la cause du sinistre", "Contre-expertise, témoignages, rapport de la protection civile"],
          ["l'interprétation d'une clause", "Courrier au service réclamations, puis au CGA"],
          ["un retard de paiement", "Mise en demeure écrite ; l'article 10 prévoit des intérêts"],
          ["la mauvaise foi reprochée à l'assuré", "C'est à l'assureur de la prouver"],
        ], { largeurs: [40, 60] }),
        loi("Payer à l'heure", "Code des assurances, article 10", "code-assurances", "L'assureur doit exécuter sa prestation dans le délai convenu. S'il tarde, il doit des intérêts au taux légal. Il ne doit jamais plus que la somme assurée."),
        p(`Et si l'assureur soupçonne une fraude ? Il vérifie, il prouve, puis il décide. Le chapitre ${numero("fraude")} détaille chaque étape.`),
        h3("Combien le marché verse-t-il ?"),
        p(`En ${an}, les compagnies tunisiennes ont versé ${nb(total, 0)} millions de dinars d'indemnités et de prestations. Près de la moitié vient d'une seule branche.`),
        barres(`L'automobile reçoit ${pct(val("auto") / total, 0)} des indemnisations de ${an}`, { alt: "Indemnisations par branche.", unite: "MD", dec: 0, items: [["Automobile", "auto"], ["Vie", "vie"], ["Santé", "sante"], ["Incendie", "incendie"], ["Risques divers", "risques_divers"], ["Transport", "transport"], ["Agricole", "agricole"], ["Crédit et export", "credit_export"]].map(([nom, c]) => ({ nom: nom!, v: val(c!), c: "cout" as const })) }, { source: `Données réelles, en millions de dinars. CGA et FTUSA, rapports ${an}. Accidents du travail (anciens dossiers) et acceptations non représentés.` }),
      ),
      section("reclamation", "Recevoir une réclamation, et y répondre",
        def("reclamation", "Le désaccord qu'un client exprime sur la façon dont on l'a traité. Une question n'en est pas une ; une colère polie, si."),
        p("Pour cent clients mécontents, quelques-uns seulement écrivent. Les autres partent sans rien dire. Celui qui réclame rend donc service : il montre où cela fait mal, et il espère encore une solution."),
        etapes("De la plainte à la réponse", { etapes: [
          { t: "Recevoir", x: "Un numéro, une date, un nom. Le client sait qui s'occupe de lui.", c: "prix" },
          { t: "Comprendre", x: "Relire tout le dossier, puis l'appeler : « Que souhaitez-vous ? »", c: "prix" },
          { t: "Vérifier", x: "Une personne qui n'a pas traité le dossier le reprend.", c: "cie" },
          { t: "Répondre", x: "Par écrit : les faits, le contrat, la décision, la suite.", c: "cie" },
          { t: "Corriger", x: "Si l'erreur peut se répéter, on change la procédure.", c: "cout" },
        ] }),
        loi("Le CGA fixe la règle", "Règlement du CGA n° 2023-01 du 15 septembre 2023", "reglement-2023-1", undefined, ["Chaque compagnie a une **structure** chargée des réclamations, des procédures écrites et un interlocuteur désigné.", "Elle répond aux demandes du CGA sous **15 jours ouvrables** au plus, pièces à l'appui. Un refus est motivé.", "Elle lui adresse chaque année, avant la fin du premier trimestre, un rapport avec ses statistiques."]),
        h3("Quand le client peut-il saisir le CGA ?"),
        tableau("Recevable ou non ?", ["Situation", "Le CGA l'examine", "Pourquoi"], [
          ["Refus maintenu après une réclamation écrite", "oui", "aucune solution amiable n'a été trouvée"],
          ["Tiers blessé, sans réponse de la compagnie", "oui", "la victime d'un dommage peut saisir, elle aussi"],
          ["Simple demande de renseignement", "non", "ce n'est pas un litige"],
          ["Affaire déjà devant le juge", "non", "c'est au juge de trancher"],
          ["Agent en conflit avec sa compagnie", "non", "c'est une relation commerciale"],
        ], { largeurs: [42, 20, 38] }),
        p("Le dossier se dépose au bureau d'ordre, contre un reçu. Il peut aussi partir par la poste, par télécopie ou par courriel, à bo.cga@cga.gov.tn. Il se compose d'un formulaire signé, un modèle pour la vie, un autre pour le reste, et de copies des pièces."),
        h3("Un modèle de réponse"),
        p("« Madame, vous nous avez écrit le 6 mai au sujet du dégât des eaux du 12 avril. Vous contestez la somme de 1 400 DT. J'ai repris votre dossier, que je n'avais pas traité. L'expert avait oublié le meuble de cuisine, dont vous joignez la facture. Nous ajoutons 620 DT, versés cette semaine. La peinture du salon reste écartée : elle n'a pas été touchée par l'eau, comme le montre la photo 3. Si vous n'êtes pas d'accord, vous pouvez demander une contre-expertise ou saisir le CGA. Je reste votre interlocuteur au numéro ci-dessous. »"),
        p("Cinq idées, dans l'ordre : ce que j'ai compris, ce que j'ai vérifié, ce que j'accepte, ce que je refuse et pourquoi, ce que vous pouvez faire. Pas une formule de regret à la chaîne, pas un sigle."),
        erreur("Répondre au ton plutôt qu'au fond", "Le courrier est désagréable. Le gestionnaire est vexé.",
          ["« Votre courrier est inacceptable »", "Le client n'a toujours pas sa réponse. Le litige vient de changer de taille."],
          ["« Vous attendez depuis 47 jours, voici où en est votre dossier »", "Le fait qui fâche est reconnu, et la réponse suit."]),
        calcul("Compter pour comprendre", "Une compagnie reçoit 240 réclamations dans l'année pour 60 000 contrats. 96 portent sur un délai.", [
          ["Pour 1 000 contrats", "240 ÷ 60", "4 réclamations", true], ["Part des délais", "96 ÷ 240", "40 %"],
        ], "Quatre réclamations pour mille contrats, ce n'est ni bien ni mal. Mais si quatre sur dix parlent d'attente, on sait par où commencer. Et si le chiffre tombe à zéro, méfiez-vous : personne n'enregistre plus rien."),
        p("Le temps joue contre le client : une réclamation orale n'arrête pas la prescription. Une lettre recommandée, oui. L'agent honnête le lui dit."),
      ),
    ],
    essentiel: [
      "Protéger, prouver, prévenir, déclarer : par écrit et sous cinq jours ouvrés.",
      "L'expert évalue, la compagnie décide, l'assuré peut contester.",
      "La vétusté ramène le prix du neuf à la valeur du bien le jour du sinistre.",
      "Un capital sous-évalué réduit l'indemnité, même pour un petit dommage.",
      "Ordre habituel : vétusté, règle proportionnelle, franchise, plafond.",
      "Un refus doit être motivé et se conteste par écrit.",
      "Une bonne réponse dit ce que l'on accepte, ce que l'on refuse, pourquoi, et la suite.",
    ],
    exercices: [
      exo("La vétusté d'un réfrigérateur", "Un réfrigérateur professionnel neuf coûte 5 000 DT. Il a 3 ans, pour une durée de vie de 12 ans. Quel est le taux de vétusté ? Quelle est la valeur d'usage ?", [["Vétusté", 25, "%"], ["Valeur d'usage", 3_750, "DT"]], `3 ÷ 12 = **${pct(0.25)}**.`, `5 000 × ${pct(0.75)} = **${dt(3_750)}**.`),
      exo("La sous-assurance", "Un stock vaut 200 000 DT et il est assuré pour 160 000 DT. Un dégât des eaux en détruit pour 30 000 DT. Quelle est l'indemnité avant franchise ?", [["Indemnité", 24_000, "DT"]], `160 000 ÷ 200 000 = ${pct(0.8)}. 30 000 × ${pct(0.8)} = **${dt(24_000)}**.`),
      exo("Trois franchises", "Le dommage est de 6 000 DT. Calculez l'indemnité avec : une franchise absolue de 500 DT ; une franchise de 10 %, minimum 500 DT ; une franchise relative de 500 DT.", [["Absolue", 5_500, "DT"], ["10 %", 5_400, "DT"], ["Relative", 6_000, "DT"]], `6 000 − 500 = **${dt(5_500)}**.`, `10 % de 6 000 = 600, au-dessus du minimum : 6 000 − 600 = **${dt(5_400)}**.`, `6 000 dépasse 500 : rien n'est déduit, **${dt(6_000)}**.`),
      exo("Le dossier complet", "Une machine neuve vaut 40 000 DT, sa vétusté est de 20 %. Capital assuré 90 000 DT, valeur réelle 100 000 DT. Franchise fixe de 800 DT, plafond de 25 000 DT. Que verse l'assureur ?", [["Avant plafond", 28_000, "DT"], ["Versement", 25_000, "DT"]], `40 000 × 80 % = 32 000. 32 000 × 90 % = 28 800. 28 800 − 800 = **${dt(28_000)}**.`, `Le plafond s'applique : **${dt(25_000)}**.`),
      exo("Le recours", "Une compagnie paie 9 200 DT à son assuré, qui a gardé 800 DT de franchise. Le responsable, identifié, rembourse la totalité du dommage. Combien revient à la compagnie ? Et à l'assuré ?", [["Compagnie", 9_200, "DT"], ["Assuré", 800, "DT"]], `Dommage total : 9 200 + 800 = 10 000 DT.`, `La compagnie récupère ce qu'elle a versé, **${dt(9_200)}**. L'assuré récupère sa franchise, **${dt(800)}**.`),
      exo("Le tableau des réclamations", "Une compagnie a 45 000 contrats et 270 réclamations, dont 81 sur les délais. Combien de réclamations pour 1 000 contrats ? Quelle part porte sur les délais ?", [["Pour 1 000", 6, ""], ["Délais", 30, "%"]], "270 ÷ 45 = **6**.", "81 ÷ 270 = **30 %**."),
    ],
    sources: [CODE("articles 7, 8, 10, 15, 16, 17, 21, 79 et 81"), source("Réclamations", "CGA, règlement n° 2023-01 du 15 septembre 2023, articles 2 à 7", "reglementation/reglement-2023-1"), source("Indemnisations du marché", `CGA et FTUSA, rapports ${an}`, "marche"), source("Ordre des calculs", "usage professionnel ; le contrat peut en fixer un autre")],
  });
}
