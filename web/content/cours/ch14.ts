/** Chapitre 14 : la distribution. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { COMPTE25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const LIGNES = [
  { nom: "Automobile", prime: 600_000, taux: 0.12 }, { nom: "Santé", prime: 200_000, taux: 0.08 }, { nom: "Incendie et divers", prime: 150_000, taux: 0.2 }, { nom: "Vie", prime: 50_000, taux: 0.1 },
];
const PRIMES = LIGNES.reduce((s, x) => s + x.prime, 0), COM = LIGNES.reduce((s, x) => s + x.prime * x.taux, 0), CHARGES = 78_000;

export function distribution(m: Marche) {
  const a = (m.lire("agents") as { intermediaires: { annees: { annee: number; agents: number | null; courtiers: number | null; producteurs_vie: number | null }[] } }).intermediaires.annees.filter((x) => x.annee >= 2012);
  const d = a.at(-1)!, d0 = a[0]!;
  if (d.annee !== 2025 || d.agents !== 1171) throw new Error("distribution : le texte cite les chiffres 2025, à relire");
  const acq = COMPTE25.map((b) => ({ nom: b.nom, v: (b.acquisition / b.emises) * 100 })).sort((x, y) => y.v - x.v);
  return chapitre("distribution", {
    strates: [{ nom: "Agents", v: 48, c: "pure" }, { nom: "Courtiers", v: 18, c: "secu" }, { nom: "Banques", v: 24, c: "gain" }, { nom: "Numérique", v: 10, c: "frais" }],
    chapeau: "Personne ne se réveille avec l'envie d'acheter une assurance. Quelqu'un doit expliquer, comparer, rassurer, puis répondre au téléphone le jour de l'accident.",
    objectifs: ["distinguer agent, courtier, producteur et banque ;", "savoir pour qui chacun travaille ;", "calculer une commission et le résultat d'une agence ;", "conduire un entretien de vente honnête ;", "mesurer la fidélité d'un portefeuille."],
    ouverture: {
      titre: "La vitrine de Nour",
      blocs: [
        p("Nour a 29 ans, une maîtrise de gestion et une vitrine toute neuve à Msaken. Au-dessus de la porte, le nom d'une compagnie. Dedans, deux bureaux, une employée et un téléphone qui ne sonne pas encore."),
        p("Le premier client pousse la porte. Il veut « l'assurance la moins chère ». Nour pourrait taper trois chiffres et imprimer un contrat en quatre minutes. À la place, une question : « Vous vous servez de la voiture pour travailler ? » Il livre du pain, tous les matins."),
        p("Un contrat de promenade n'aurait pas convenu. Il coûte moins cher, jusqu'au jour de l'accident. Ce jour-là, le client ne se souviendra pas de la compagnie. Il se souviendra de Nour."),
      ],
      note: FICTIF,
    },
    sections: [
      section("canaux", "Qui vend, et pour qui ?",
        p("Tous les vendeurs ne sont pas du même côté de la table. La question à poser est simple : **qui l'a mandaté ?**"),
        tableau("Les canaux de distribution", ["Canal", "Il représente", "Ce qu'il peut faire", "Point à surveiller"], [
          ["**[[agent|Agent]]**", "Une ou plusieurs compagnies", "Conclure des contrats en leur nom", "Son offre est celle de ses mandants"],
          ["**[[courtier|Courtier]]**", "Le client", "Chercher chez toutes les compagnies", "Il répond de ses erreurs envers le client"],
          ["**[[producteur-vie|Producteur vie]]**", "Une compagnie", "Présenter vie et capitalisation", "Il ne vend pas d'automobile"],
          ["**[[bancassurance|Banque, Poste, microfinance]]**", "Une compagnie, par convention", "Présenter les branches permises", "Le crédit ne doit pas étouffer le conseil"],
          ["**Compagnie**", "Elle-même", "Vendre au siège, en agence directe, en ligne", "Le service après-vente"],
        ], { largeurs: [22, 23, 28, 27] }),
        loi("Carte obligatoire", "Code des assurances, articles 69 à 76", "code-assurances", undefined, ["Agents, courtiers et producteurs doivent détenir une **carte professionnelle** et figurer sur un registre du CGA.", "Une personne ne peut avoir qu'une seule carte.", "Le nom de l'intermédiaire doit apparaître sur le contrat.", "La carte est retirée à celui qui utilise les primes encaissées à des fins personnelles."]),
        p("Pour obtenir la carte, il faut notamment un casier vierge, un mandat écrit et une capacité professionnelle : diplôme et formation dans un organisme agréé. Le chapitre " + numero("metiers") + " décrit ces parcours."),
      ),
      section("reseau", "Un réseau dense, inégalement réparti",
        p(`En ${d.annee}, le CGA recense **${nb(d.agents!)} agents, ${d.courtiers} bureaux de courtage et ${d.producteurs_vie} producteurs vie**. L'agent reste le visage de l'assurance tunisienne.`),
        lignes(`Le nombre d'agents est passé de ${d0.agents} à ${nb(d.agents!)} depuis ${d0.annee}`, { alt: "Nombre d'agents d'assurance.", unite: "", dec: 0, min: 0, x: a.map((x) => x.annee), series: [{ nom: "Agents", c: "cie", v: a.map((x) => x.agents) }] }, { source: "Données réelles. CGA, rapports annuels." }),
        p("Mais la carte n'est pas uniforme. Le Grand Tunis réunit 507 agents, soit 43 % du total. Les trois gouvernorats les moins équipés en comptent 7 chacun. Pour un jeune agent, une ville moins équipée peut être une chance ; pour l'habitant, c'est parfois une heure de route."),
        barres("Quatre réseaux dépassent 120 agents", { alt: "Agents par compagnie.", unite: "", dec: 0, items: [["STAR", 170], ["COMAR", 129], ["GAT", 122], ["BNA Assurances", 121], ["Assurances Maghrebia", 100]].map(([n, v]) => ({ nom: String(n), v: Number(v), c: "cie" as const })) }, { source: "Données réelles, 2025 : les cinq premiers réseaux. CGA, rapport annuel, annexe 2." }),
      ),
      section("commission", "Comment se gagne la vie d'un intermédiaire",
        p("L'intermédiaire ne facture pas son conseil. Il reçoit une [[commission]], comprise dans la prime commerciale : le client la paie sans la voir."),
        formule("Commission", "×", "prime nette", "taux"),
        tableau("Une année dans l'agence de Nour", ["Branche", "Primes nettes", "Taux", "Commission"], [...LIGNES.map((x) => [x.nom, nb(x.prime), pct(x.taux, 0), nb(x.prime * x.taux)]), ["Total", nb(PRIMES), pct(COM / PRIMES, 1), nb(COM)]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars. Les taux réels dépendent du traité de nomination signé avec la compagnie." }),
        calcul("De la commission au revenu", "Troisième année d'activité.", [["Commissions", "tableau précédent", dt(COM)], ["Loyer, salaires, informatique", "charges de l'année", `− ${dt(CHARGES)}`], ["Résultat avant impôt", `${nb(COM)} − ${nb(CHARGES)}`, dt(COM - CHARGES), true]], "Un million de dinars de primes, et 45 000 DT pour Nour, avant l'impôt. L'argent des primes appartient à la compagnie, jamais à l'agence."),
        p("Combien de primes faut-il pour seulement payer les charges ? On divise les charges par le taux moyen : 78 000 ÷ 12,3 % ≈ 634 000 DT. En dessous, l'agence perd de l'argent."),
        barres("Vendre coûte plus cher dans les risques divers", { alt: "Frais d'acquisition rapportés aux primes émises, par branche.", unite: "%", dec: 1, items: acq.map((x) => ({ nom: x.nom, v: x.v, c: "taxe" as const })) }, { source: "Données réelles, 2025 : frais d'acquisition ÷ primes émises, affaires directes. Calcul d'après la FTUSA, rapport annuel, p. 85." }),
        p("Ces frais comprennent les commissions et les autres coûts pour obtenir le contrat. Une petite prime demande autant de travail qu'une grande : son taux est donc plus élevé."),
        atelier("agence", "Ouvrez votre agence", "Trouvez le volume de primes qui fait vivre une équipe de trois personnes."),
      ),
      section("vendre", "Conduire une vente honnête",
        p("Une bonne vente ne commence pas par un tarif. Elle commence par des questions."),
        p("Avant même de proposer, il faut savoir à qui l'on vend. La loi contre le blanchiment et le financement du terrorisme oblige à identifier le client et le bénéficiaire réel, à se méfier des versements inhabituels et à garder les documents. L'assurance vie est la plus exposée, parce qu'elle permet de faire entrer puis sortir de grosses sommes."),
        etapes("Un entretien en cinq temps", { etapes: [
          { t: "Écouter", x: "« Racontez-moi : qui conduit, où dort la voiture, que transportez-vous ? »", c: "prix" },
          { t: "Reformuler", x: "« Si je comprends bien, une semaine sans camionnette vous coûterait cher. »", c: "prix" },
          { t: "Proposer", x: "Deux solutions, pas huit. Dire ce que chacune ne couvre pas.", c: "cie" },
          { t: "Vérifier", x: "Relire ensemble les réponses, la franchise et les exclusions.", c: "cie" },
          { t: "Suivre", x: "Rappeler avant l'échéance, et le jour du sinistre.", c: "taxe" },
        ] }, { note: "Méthode proposée par le cours." }),
        erreur("Remplir le questionnaire à la place du client", "« Je coche non partout, ça ira plus vite. »",
          ["Gagner cinq minutes", "Une réponse fausse peut réduire ou annuler la garantie, et engager la responsabilité du vendeur."],
          ["Poser chaque question à voix haute", "Écrire la réponse du client, lui faire relire, lui faire signer."]),
        h3("Le cas de la banque"),
        p("La banque connaît les revenus, les projets et les crédits de son client. C'est un avantage puissant, et un risque : vendre une assurance que personne n'a comprise. Depuis 2022, un règlement du CGA impose de remettre une notice à chaque adhérent d'un contrat collectif, et la preuve de cette remise incombe au souscripteur."),
      ),
      section("portefeuille", "Garder ses clients",
        p("Trouver un client coûte plus de temps que le garder. Deux chiffres suffisent pour suivre la santé d'une agence."),
        calcul("Le tableau de bord de Nour", "500 clients en janvier ; 440 d'entre eux ont renouvelé ; 680 contrats en tout.", [["Taux de fidélité", "440 ÷ 500", pct(0.88)], ["Contrats par client", "680 ÷ 500", nb(1.36, 2), true]], "Un client qui possède trois contrats part moins facilement qu'un client qui n'en a qu'un."),
        lignes("Dix points de fidélité changent tout en cinq ans", { alt: "Clients restants selon le taux de fidélité.", unite: "", dec: 0, axe: "Années", x: [0, 1, 2, 3, 4, 5], series: [{ nom: "Fidélité 90 %", c: "prix", v: [0, 1, 2, 3, 4, 5].map((k) => Math.round(500 * 0.9 ** k)) }, { nom: "Fidélité 80 %", c: "cout", v: [0, 1, 2, 3, 4, 5].map((k) => Math.round(500 * 0.8 ** k)) }] }, { source: "Calcul du cours : 500 clients au départ, aucun nouveau client." }),
        p("Le [[portefeuille]] de l'agent, c'est-à-dire l'ensemble des contrats, appartient à la compagnie (article 78). Un agent qui s'en va ne vend donc pas ses clients. Il peut avoir droit à une indemnité compensatrice, calculée sur ses commissions."),
      ),
    ],
    essentiel: [
      "L'agent est mandaté par une ou plusieurs compagnies ; le courtier par son client.",
      "La carte professionnelle et l'inscription au registre du CGA sont obligatoires.",
      "Commission = prime nette × taux ; elle est déjà comprise dans la prime.",
      "Les primes encaissées appartiennent à la compagnie : y toucher coûte la carte.",
      "Écouter, reformuler, proposer, vérifier, suivre.",
      "La fidélité d'un portefeuille vaut plus qu'une campagne de publicité.",
    ],
    exercices: [
      exo("La commission", "Un agent place un contrat incendie de 8 500 DT de prime nette. Son taux est de 18 %. Quelle est sa commission ?", [["Commission", 1_530, "DT"]], `8 500 × 18 % = **${dt(1_530)}**.`),
      exo("Le point mort", "Une agence dépense 60 000 DT par an. Son taux moyen de commission est de 12 %. Quel volume de primes nettes doit-elle réaliser pour ne rien perdre ?", [["Primes nettes", 500_000, "DT"]], `60 000 ÷ 12 % = **${dt(500_000)}**.`),
      exo("La fidélité", "Une agence avait 800 clients. Un an après, 680 sont toujours là. Quel est le taux de fidélité ? Avec le même taux, combien en restera-t-il un an plus tard ?", [["Fidélité", 85, "%"], ["Clients restants", 578, ""]], `680 ÷ 800 = **${pct(0.85)}**.`, "680 × 85 % = **578**."),
      exo("Le bon canal", "Un hôtel veut comparer les offres de six compagnies. Un agent représente deux compagnies. Combien d'offres l'agent ne pourra-t-il pas présenter ? Quel intermédiaire convient mieux ?", [["Offres manquantes", 4, ""]], "6 − 2 = **4**. Le courtier convient mieux : il est mandaté par le client et n'est pas tenu dans le choix des compagnies."),
      exo("Vendre deux fois mieux", "Une agence a 1 000 clients et 1 200 contrats. La commission moyenne est de 90 DT par contrat. Combien gagne-t-elle de plus si elle passe à 1,5 contrat par client ?", [["Commission supplémentaire", 27_000, "DT"]], `1 000 × 1,5 = 1 500 contrats, soit 300 de plus. 300 × 90 = **${dt(27_000)}**.`),
    ],
    sources: [
      CODE("articles 69 à 78"),
      source("Contrats collectifs et conventions bancaires", "règlement du CGA n° 3-2022", "reglementation/reglement-2022-3"),
      source("Lutte contre le blanchiment", "loi organique n° 2015-26 du 7 août 2015", "reglementation/loi-2015-26"),
      source("Réseau et répartition géographique", "CGA, rapports annuels, structure du marché et annexe 2", "agents"),
      source("Frais d'acquisition par branche", "FTUSA, rapport annuel 2025, p. 85", "marche"),
    ],
  });
}
