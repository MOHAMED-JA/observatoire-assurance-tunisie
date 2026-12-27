/** Chapitre 3 : les acteurs du secteur. */
import type { Marche } from "@/lib/cours/marche";
import { barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { CGA25, FTUSA25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

interface Inter { annee: number; agents: number | null; courtiers: number | null; producteurs_vie: number | null }

export function acteurs(m: Marche) {
  const s = CGA25.societes, i = CGA25.intermediaires;
  const inter = (m.lire("agents") as { intermediaires: { annees: Inter[] } }).intermediaires.annees.filter((x) => x.annee >= 2012 && x.agents && x.courtiers && x.producteurs_vie);
  const parts = m.parts.societes, trois = parts.slice(0, 3), an = m.parts.annee;
  const cr3 = trois.reduce((a, x) => a + x.part, 0), hhi = parts.reduce((a, x) => a + x.part ** 2, 0);
  const prem = inter[0]!, der = inter.at(-1)!;
  return chapitre("acteurs", {
    strates: [{ nom: "Assurés", v: 50, c: "pure" }, { nom: "Agents", v: 24, c: "frais" }, { nom: "Compagnies", v: 16, c: "gain" }, { nom: "Réassureurs", v: 10, c: "taxe" }],
    chapeau: "Derrière une simple attestation d'assurance, une dizaine de métiers travaillent ensemble. Savoir qui fait quoi évite de frapper à la mauvaise porte.",
    objectifs: ["dire qui porte le risque, qui vend, qui évalue et qui contrôle ;", "distinguer un agent, un courtier et un producteur ;", "expliquer le rôle du réassureur ;", "décrire les pouvoirs du CGA ;", "calculer une part de marché et un indice de concentration."],
    ouverture: {
      titre: "Un camion, onze personnes",
      blocs: [
        p("Un camion chargé de carrelage quitte Nabeul à l'aube. À l'entrée de Kairouan, il freine trop tard et percute une camionnette. Personne n'est gravement blessé, mais les deux véhicules sont immobilisés et la moitié du carrelage est en miettes."),
        p("Dans les semaines qui suivent, onze personnes vont travailler sur ce dossier : l'agent qui a vendu le contrat, la gestionnaire de sinistres, l'expert automobile, le commissaire d'avaries pour la marchandise, le garagiste, le médecin, l'avocat, l'inspecteur, le comptable, l'actuaire qui met de l'argent de côté et, à l'étranger, un réassureur qui paiera une partie de la facture."),
        p("Le chauffeur n'en rencontrera que deux. Ce chapitre présente les neuf autres, ainsi que ceux qui veillent à ce que tout ce monde tienne parole."),
      ],
      note: FICTIF,
    },
    sections: [
      section("carte", "La carte du secteur",
        p("Quatre fonctions résument le secteur. Quelqu'un porte le risque. Quelqu'un relie l'assuré à la compagnie. Quelqu'un évalue. Quelqu'un contrôle. Une même personne ne doit pas tout faire : la séparation des rôles protège l'assuré."),
        etapes("Le chemin d'un risque, de l'assuré jusqu'au réassureur", { cote: true, etapes: [
          { t: "L'assuré", x: "transfère son risque et paie la prime", c: "prix" }, { t: "L'intermédiaire", x: "conseille, vend, accompagne", c: "cie" }, { t: "La compagnie", x: "porte le risque et paie les sinistres", c: "cie" }, { t: "Le réassureur", x: "reprend une partie du risque", c: "cout" },
        ] }),
        tableau(`Le marché tunisien en 2025, en nombres`, ["Acteur", "Nombre", "Rôle en une phrase"], [
          ["Compagnies résidentes", nb(s.total), "Portent les risques, ou les réassurent"],
          ["Agents d'assurance", nb(i.agents), "Vendent au nom d'une compagnie"],
          ["Bureaux de courtage", nb(i.courtiers), "Cherchent un contrat pour leur client"],
          ["Producteurs vie", nb(i.producteurs), "Présentent les contrats d'assurance vie"],
          ["Experts", nb(CGA25.experts), "Estiment les dommages"],
          ["Commissaires d'avaries", nb(CGA25.commissaires), "Constatent les dommages aux marchandises"],
          ["Experts actuaires", nb(CGA25.actuaires), "Calculent tarifs et provisions"],
          ["Salariés des compagnies", nb(CGA25.employes), "Souscrivent, gèrent, placent, comptent"],
        ], { droite: [1], largeurs: [32, 16, 52], note: "Données réelles. CGA, rapport annuel 2025, pages 20, 21 et 36." }),
      ),
      section("compagnies", "Les compagnies",
        p(`Fin 2025, ${nb(s.total)} compagnies résidentes composent le marché. On les classe de deux façons : par leur forme juridique et par ce qu'elles vendent.`),
        h3("Par la forme"),
        p(`${nb(s.anonymes)} compagnies sont des sociétés anonymes : elles appartiennent à des actionnaires, qui apportent le capital et reçoivent les bénéfices. Les ${nb(s.mutuelles)} autres sont des sociétés à [[mutuelle|forme mutuelle]] : elles appartiennent à leurs adhérents. Il n'y a pas d'actionnaires à rémunérer ; un bon résultat renforce le fonds commun ou profite aux adhérents.`),
        h3("Par l'activité"),
        liste(`**${nb(s.multi)} compagnies multibranches** vendent plusieurs types d'assurance. Parmi elles, ${nb(s.takaful)} pratiquent le takaful (chapitre ${numero("takaful")}).`, `**${nb(s.vie)} compagnies spécialisées en assurance vie** et capitalisation.`, "**1 compagnie d'assurance-crédit** à l'exportation, la COTUNACE.", "**1 réassureur**, Tunis Re."),
        p(`S'ajoutent ${nb(s.offshore)} structures de réassurance non résidentes, qui travaillent avec l'étranger.`),
        loi("Pour ouvrir une compagnie", "Code des assurances, articles 48 à 54", "code-assurances", undefined, ["un agrément, donné catégorie par catégorie ;", "une forme prévue par le code : société anonyme, société à forme mutuelle ou caisse mutuelle agricole ;", "un capital d'au moins 10 millions de dinars, ramené à 3 millions pour une société qui n'exerce qu'une seule catégorie."]),
        barres(`Une compagnie sur les vingt-trois dépasse 10 % du marché en ${an}`, { alt: `Parts de marché en ${an}.`, unite: "%", dec: 1, items: [...parts.slice(0, 10).map((x) => ({ nom: x.nom, v: x.part, c: "cie" as const })), { nom: `Les ${parts.length - 10} autres`, v: parts.slice(10).reduce((a, x) => a + x.part, 0), c: "taxe" as const }] }, { source: `Données réelles, part des primes émises. FTUSA, rapport ${an}, page 34.` }),
        h3("Mesurer la concentration"),
        p("Un marché est concentré quand quelques compagnies prennent presque tout. Deux mesures simples existent. La première additionne les parts des trois premières. La seconde, l'[[hhi|indice de Herfindahl-Hirschman]], additionne les carrés de toutes les parts."),
        reel(`La concentration du marché en ${an}`, "Parts de marché en pourcentage des primes émises.", [
          ["Trois premières", trois.map((x) => nb(x.part, 2)).join(" + "), `${nb(cr3, 2)} %`, true],
          ["Carré de la première part", `${nb(trois[0]!.part, 2)} × ${nb(trois[0]!.part, 2)}`, nb(trois[0]!.part ** 2, 0)],
          ["Indice, toutes compagnies", "somme des carrés", nb(hhi, 0), true],
        ], "L'indice va de presque 0 à 10 000, valeur d'un monopole. Sous 1 000, un marché est généralement considéré comme peu concentré."),
      ),
      section("intermediaires", "Ceux qui relient l'assuré à la compagnie",
        p("La plupart des Tunisiens ne rencontrent jamais leur compagnie. Ils rencontrent un intermédiaire. Le mot cache trois métiers, et la différence tient en une question : pour qui travaille-t-il ?"),
        tableau("Agent, courtier, producteur", ["", "[[agent|Agent]]", "[[courtier|Courtier]]", "Producteur vie"], [
          ["**Pour qui ?**", "La compagnie, dont il est mandataire", "L'assuré, dont il est mandataire", "La compagnie, dont il est mandataire"],
          ["**Choix proposé**", "Les contrats de la compagnie qui l'a mandaté, parfois de plusieurs", "Ceux du marché, sans être lié à une compagnie", "Les contrats d'assurance vie de sa compagnie"],
          ["**Quand le choisir ?**", "Besoin de proximité et d'un interlocuteur stable", "Risque complexe, appel d'offres d'entreprise", "Projet d'épargne ou de prévoyance"],
          ["**Rémunération**", "Commission de la compagnie", "Commission de la compagnie", "Commission de la compagnie"],
        ], { largeurs: [19, 27, 27, 27] }),
        loi("La carte professionnelle", "Code des assurances, articles 69 à 75", "code-assurances", "Pour présenter des contrats au public, il faut une carte professionnelle délivrée par le CGA et une inscription au registre des intermédiaires. Une même personne ne peut détenir qu'une seule carte : on n'est pas à la fois agent et courtier."),
        lignes(`Le nombre d'agents a augmenté de ${pct(der.agents! / prem.agents! - 1, 0)} entre ${prem.annee} et ${der.annee}`, { alt: "Nombre d'intermédiaires par an.", unite: "", dec: 0, min: 0, x: inter.map((x) => x.annee), series: [{ nom: "Agents", c: "cie", v: inter.map((x) => x.agents!) }, { nom: "Producteurs vie", c: "cout", v: inter.map((x) => x.producteurs_vie!) }, { nom: "Courtiers", c: "prix", v: inter.map((x) => x.courtiers!) }] }, { source: "Données réelles. CGA, rapports annuels." }),
        p("Les banques, la Poste et les institutions de microfinance vendent aussi des contrats, dans des limites fixées par la réglementation. Un arrêté de 2002 autorise les banques et la Poste à distribuer quatre catégories : les risques agricoles, le crédit et la caution, l'assistance, la vie et la capitalisation. Une assurance automobile ne s'achète donc pas au guichet d'une banque, sauf si un agent ou un courtier s'en charge."),
        erreur("« Mon agent travaille pour moi »", "Une entreprise cherche le meilleur contrat du marché et consulte un seul agent.",
          ["Il va comparer toutes les offres", "L'agent représente la compagnie qui l'a mandaté. Il propose sa meilleure formule, pas forcément celle du marché."],
          ["Pour comparer, je consulte un courtier", "Ou plusieurs agents de compagnies différentes. L'agent reste le bon choix pour un suivi de proximité."]),
      ),
      section("reassureurs", "Le réassureur, l'assureur des assureurs",
        p(`Une usine assurée pour ${nb(80)} millions de dinars peut ruiner une compagnie moyenne si elle brûle. La compagnie garde donc une partie du risque et cède le reste à un [[reassureur]], contre une partie de la prime. En 2025, les compagnies tunisiennes ont cédé ${nb(FTUSA25.cessionTotal.cedees, 0)} millions de dinars de primes, soit ${pct(FTUSA25.cessionTotal.cedees / FTUSA25.cessionTotal.emises, 1)} de leurs affaires directes.`),
        p("Trois points à retenir :"),
        liste("Le réassureur est invisible pour l'assuré. Aucun contrat ne les relie.", "La compagnie reste seule responsable envers l'assuré, même si son réassureur ne paie pas (article 10 du code).", "Les réassureurs travaillent dans le monde entier. Un tremblement de terre au Japon peut donc renchérir une prime à Bizerte."),
        p(`Tunis Re est le réassureur tunisien. Il a réalisé 243 millions de dinars de chiffre d'affaires en 2025, dont 58 % à l'étranger. Le chapitre ${numero("reassurance")} montre comment les risques se partagent, calculs à l'appui.`),
      ),
      section("evaluer", "Ceux qui évaluent et qui calculent",
        tableau("Quatre métiers techniques", ["Métier", "Sa question", "Quand intervient-il ?"], [
          ["[[expert|Expert]]", "Combien coûte la réparation, et quelle est la cause ?", "Après le sinistre, sur les biens"],
          ["Médecin expert", "Quel est le taux d'incapacité ?", "Après un accident corporel"],
          ["[[commissaire-avaries|Commissaire d'avaries]]", "Dans quel état la marchandise est-elle arrivée ?", "Au port, à l'entrepôt ou au déchargement"],
          ["[[actuaire|Actuaire]]", "Quel prix demander, et combien mettre de côté ?", "Avant la vente et à chaque arrêté des comptes"],
        ], { largeurs: [25, 42, 33] }),
        p("Les experts et les commissaires d'avaries sont inscrits sur un registre tenu par la fédération des compagnies. Près d'un tiers des experts travaillent sur l'automobile. L'expert ne décide pas de l'indemnité : il donne un avis technique. La compagnie décide ensuite, et l'assuré peut demander une contre-expertise."),
        p("Un autre contrôleur travaille dans l'ombre : le commissaire aux comptes. Il certifie les états financiers. S'il découvre des faits qui menacent la compagnie, le code l'oblige à prévenir le CGA."),
      ),
      section("cga", "Le gendarme : le CGA",
        p("Quand vous achetez du pain, vous payez et vous repartez avec le pain. Quand vous achetez une assurance, vous payez aujourd'hui une promesse qui sera peut-être tenue dans vingt ans. Il faut quelqu'un pour vérifier que la compagnie pourra encore la tenir. C'est la mission du [[cga|Comité Général des Assurances]]."),
        loi("La mission du CGA", "Code des assurances, articles 177 à 187", "code-assurances", "Le comité veille à la protection des droits des assurés et des bénéficiaires, à la solidité financière des compagnies et à leur capacité à honorer leurs engagements. Il est dirigé par un collège : son président et dix membres, dont trois magistrats, des représentants de l'administration, de la Banque centrale et du Conseil du marché financier, et trois personnalités compétentes, parmi lesquelles un actuaire."),
        p("Ses pouvoirs vont du plus doux au plus fort. Il reçoit des états chaque trimestre et un compte rendu chaque année. Il envoie des contrôleurs sur place. Il publie des règlements. Il étudie les demandes d'agrément. Il peut enfin sanctionner."),
        etapes("L'échelle des sanctions", { etapes: [
          { t: "Avertissement ou blâme", x: "La compagnie doit corriger l'infraction relevée.", c: "prix" },
          { t: "Surveillance", x: "Le CGA suit la compagnie de près.", c: "prix" },
          { t: "Administrateur provisoire", x: "Le juge, saisi par le ministre des Finances, remplace les dirigeants.", c: "cout" },
          { t: "Retrait d'agrément ou transfert d'office", x: "Décision du ministre des Finances : les contrats peuvent passer à une autre compagnie.", c: "cout" },
        ] }, { source: "Code des assurances, articles 86 et 87 ; présentation simplifiée." }),
        h3("Se plaindre au CGA"),
        p("Un assuré, un bénéficiaire ou un tiers lésé peut adresser une requête au CGA quand aucune solution amiable n'a été trouvée. La compagnie doit répondre au comité dans les quinze jours ouvrables, et motiver tout refus. Le CGA n'intervient plus si un tribunal est déjà saisi."),
      ),
      section("autres", "Les autres institutions",
        tableau("Qui fait quoi", ["Institution", "Rôle"], [
          ["**FTUSA**, la fédération des compagnies", "Représente la profession, signe des accords, tient le registre des experts, publie des statistiques"],
          ["**Ministère des Finances**", "Accorde et retire les agréments, signe les arrêtés"],
          ["**[[fonds-victimes|Fonds de garantie des victimes]]** des accidents de la circulation", "Indemnise les blessés quand le responsable est inconnu ou non assuré"],
          ["**[[bct|Bureau central de tarification]]**", "Fixe le tarif quand une compagnie refuse d'assurer un véhicule"],
          ["**CNAM**", "Régime public d'assurance maladie ; les contrats de groupe le complètent"],
          ["**CNSS**", "Gère les accidents du travail depuis 1995"],
          ["**CMF et Bourse de Tunis**", "Surveillent l'information financière des compagnies cotées"],
        ], { largeurs: [42, 58] }),
        p("Terminons par une liste de portes. Elle répond à la question la plus fréquente des débutants : « à qui dois-je m'adresser ? »"),
        tableau("La bonne porte", ["Votre situation", "La première porte", "Et si cela ne suffit pas"], [
          ["Je veux déclarer un sinistre", "Votre agent ou votre courtier", "Le service sinistres de la compagnie"],
          ["Mon indemnité me paraît trop faible", "Le service réclamations de la compagnie", "Contre-expertise, puis CGA ou tribunal"],
          ["On refuse d'assurer ma voiture", "Une autre compagnie", "Le bureau central de tarification"],
          ["Un chauffard non assuré m'a blessé", "Police ou garde nationale, pour le procès-verbal", "Le fonds de garantie des victimes"],
          ["Je doute qu'un vendeur soit agréé", "Demander sa carte professionnelle", "Les listes publiées par le CGA"],
        ], { largeurs: [32, 34, 34] }),
      ),
    ],
    essentiel: [
      `Le marché compte ${nb(s.total)} compagnies résidentes et ${nb(i.total)} intermédiaires en 2025.`,
      "L'agent représente une compagnie ; le courtier représente l'assuré.",
      "Le réassureur assure la compagnie, jamais directement l'assuré.",
      "L'expert donne un avis, la compagnie décide, l'assuré peut contester.",
      "Le CGA protège les assurés : contrôle, règlements, agréments et sanctions.",
      "La FTUSA représente les compagnies ; elle ne les contrôle pas.",
    ],
    exercices: [
      exo("Une part de marché", "Une compagnie émet 340 MD de primes sur un marché de 4 250 MD. Quelle est sa part de marché ?", [["Part de marché", 8, "%"]], `340 ÷ 4 250 = **${pct(0.08)}**.`),
      exo("Deux marchés, même nombre de compagnies", "Marché A : quatre compagnies à 25 % chacune. Marché B : 70 %, 10 %, 10 % et 10 %. Calculez l'indice de concentration de chacun.", [["Marché A", 2_500, ""], ["Marché B", 5_200, ""]], `A : 4 × 25² = 4 × 625 = **${nb(2500)}**.`, `B : 70² + 3 × 10² = 4 900 + 300 = **${nb(5200)}**. À nombre égal de compagnies, B est bien plus concentré.`),
      exo("Combien d'habitants par agent ?", `Un pays compte 12 millions d'habitants et 1 200 agents. Combien d'habitants par agent ? Combien d'agents faudrait-il ajouter pour descendre à 8 000 ?`, [["Habitants par agent", 10_000, ""], ["Agents à ajouter", 300, ""]], `12 000 000 ÷ 1 200 = **${nb(10000)}**.`, `12 000 000 ÷ 8 000 = 1 500, donc 1 500 − 1 200 = **300**.`),
      exo("Ce que garde la compagnie", "Une usine est assurée pour 30 MD et la prime est de 60 000 DT. La compagnie cède 75 % au réassureur, sans commission. Que garde-t-elle comme prime ? Après un sinistre de 4 MD, combien paie-t-elle elle-même ?", [["Prime gardée", 15_000, "DT"], ["Sinistre à sa charge", 1, "MD"]], `60 000 × ${pct(0.25)} = **${dt(15_000)}**.`, `4 × ${pct(0.25)} = **1 MD**. L'assuré reçoit pourtant ses 4 MD de la compagnie.`),
    ],
    sources: [
      CODE("articles 10, 48 à 54, 61, 69 à 91, 112 et 177 à 200"),
      source("Structure du marché", "CGA, rapport annuel 2025, pages 20, 21 et 36", "agents"),
      source("Parts de marché, cessions, Tunis Re", "FTUSA, rapport 2025, pages 30, 32 et 34", "marche"),
      source("Vente par les banques et la Poste", "arrêté du ministre des Finances du 8 août 2002", "reglementation/arrete-2002-08-08-art1"),
      source("Requêtes au CGA", "règlement CGA n° 2023-01", "reglementation/reglement-2023-1"),
    ],
  });
}
