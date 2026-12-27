/** Chapitre 13 : le takaful. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { combler, fonds } from "@/lib/cours/takaful";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const A = { cotisations: 10_000_000, wakala: 0.28, sinistres: 5_600_000, provisions: 600_000, retakaful: 300_000, placements: 500_000, moudharaba: 0.2 };
const R = fonds(A), taux = R.distribuable / A.cotisations, D = combler(400_000, R.equilibrage);
const s3 = 500_000, reste = s3 - D.pret, eq3 = reste * 0.3;
const TAKAFUL = ["ZITOUNA TAKAFUL", "AL BARAKA", "AT-TAKAFULIA"];
const NOMS: Record<string, string> = { "ZITOUNA TAKAFUL": "Zitouna Takaful", "AL BARAKA": "Al Baraka", "AT-TAKAFULIA": "At-Takafulia" };

export function takaful(m: Marche) {
  const parts = m.parts.societes.filter((x) => TAKAFUL.some((t) => x.nom.toUpperCase().includes(t))), tot = m.dernier("primes_nettes_marche.total");
  if (parts.length !== 3) throw new Error("takaful : trois sociétés attendues");
  const somme = parts.reduce((s, x) => s + x.part, 0);
  return chapitre("takaful", {
    chapeau: "Même route, même voiture, même accident, mais une autre question : à qui appartient l'argent qui reste à la fin de l'année ?",
    objectifs: ["expliquer le takaful sans jargon à un client ;", "séparer les deux caisses : adhérents et actionnaires ;", "calculer une commission wakala et une part de moudharaba ;", "répartir un excédent selon la loi tunisienne ;", "traiter un déficit par le prêt sans intérêt."],
    ouverture: {
      titre: "La question du boulanger",
      blocs: [
        p("Lotfi assure sa boulangerie depuis douze ans. Aucun incendie, aucun vol. En signant son renouvellement, il pose la question qui le démange : « Les années où rien n'arrive, où va mon argent ? »"),
        p("Dans une compagnie classique, la réponse tient en une phrase : une partie paie les sinistres des autres, une partie les frais, et le reste, s'il en reste, revient aux actionnaires. C'est le prix du risque qu'ils ont pris."),
        p("Dans une compagnie takaful, la réponse est différente. Lotfi n'a pas acheté une garantie : il a versé une contribution dans une caisse commune. La compagnie gère cette caisse contre une commission fixée d'avance. S'il reste quelque chose, l'argent est à la caisse, donc à lui et aux autres."),
      ],
      note: FICTIF,
    },
    sections: [
      section("principe", "Donner pour s'entraider",
        p("Le [[takaful]] vient d'un mot arabe qui signifie « se porter garant les uns des autres ». Il répond à trois objections du droit musulman contre l'assurance commerciale : l'incertitude excessive d'un échange entre une prime et un sinistre qui n'arrivera peut-être pas, le pari, et l'intérêt. La solution consiste à remplacer l'échange par un **don** : chacun donne à un fonds, et le fonds aide celui que le malheur frappe."),
        loi("La définition tunisienne", "Code des assurances, article 201", "code-assurances", "L'assurance takaful est un régime contractuel :", ["des **adhérents** s'engagent à s'entraider si le risque se réalise ;", "chacun verse à titre de donation une somme appelée **cotisation** ;", "les cotisations forment le **fonds des adhérents**, totalement séparé des comptes de la compagnie ;", "la compagnie gère ce fonds contre une commission, selon les normes charaïques."]),
        tableau("Les mots changent, les rôles aussi", ["Assurance classique", "Takaful", "Ce qui change vraiment"], [
          ["Assuré", "Adhérent", "Il est à la fois assuré et membre du groupe qui assure"],
          ["Prime", "Cotisation", "Un don, et non un prix"],
          ["Compagnie qui porte le risque", "Compagnie qui gère", "Le risque reste dans le fonds"],
          ["Bénéfice technique", "Excédent", "Il revient aux adhérents"],
          ["Placements libres", "Placements conformes", "Ni intérêt, ni secteurs interdits"],
          ["Réassurance", "Retakaful", "En priorité auprès de réassureurs takaful"],
        ], { largeurs: [28, 26, 46] }),
        p("Le takaful n'est pas réservé aux musulmans, et il ne dispense de rien. La responsabilité civile automobile couvre les mêmes victimes, au même barème. Les déclarations, les délais et la prescription sont ceux du code."),
      ),
      section("caisses", "Deux caisses qui ne se mélangent jamais",
        p("Toute la mécanique tient dans cette séparation. Le [[fonds-adherents]] reçoit les cotisations et paie les sinistres. Le fonds des actionnaires contient le capital de la compagnie, encaisse les commissions et paie les salaires, les loyers et l'informatique."),
        etapes("Le voyage d'une cotisation de 100 DT", { cote: true, etapes: [
          { t: "Cotisation", x: "100 DT entrent dans le fonds des adhérents", c: "prix" }, { t: "Wakala", x: "28 DT passent à la compagnie pour sa gestion", c: "taxe" }, { t: "Sinistres", x: "56 DT aident les adhérents touchés", c: "cout" }, { t: "Reste", x: "16 DT pour les provisions, le retakaful et l'excédent", c: "cie" },
        ] }, { note: "Exemple fictif, repris dans le calcul du tableau 13.2." }),
        h3("La wakala : un mandat payé d'avance"),
        p("La [[wakala]] est un contrat de mandat. Les adhérents chargent la compagnie de gérer le fonds, et la paient par un pourcentage des cotisations. Ce pourcentage figure dans les conditions particulières. Il est fixé avant le début de l'année et ne bouge pas, même si l'année est mauvaise."),
        h3("La moudharaba : partager le fruit des placements"),
        p("La [[moudharaba]] concerne l'argent placé. Les adhérents apportent les fonds, la compagnie son savoir-faire, et ils se partagent les revenus selon une clé convenue. Si le placement ne rapporte rien, la compagnie ne touche rien."),
        loi("Deux plafonds à retenir", "Arrêté de la ministre des finances du 15 mars 2022", "arrete-2022-03-15", undefined, ["Commission wakala : **30 %** des cotisations au plus.", "Part de moudharaba : **25 %** des revenus nets des placements au plus.", "Les taux sont fixés avant le début de chaque exercice."]),
      ),
      section("excedent", "Calculer l'excédent",
        p("À la fin de l'année, on fait les comptes du fonds. La différence entre ce qui est entré et ce qui est sorti s'appelle l'[[excedent]], ou surplus d'assurance."),
        formule("Excédent", "−", "cotisations + placements", "sinistres, provisions, retakaful", "commissions"),
        tableau("Le compte du fonds des adhérents", ["Ligne", "Calcul", "Montant"], [
          ["Cotisations nettes", "", nb(A.cotisations)], ["Commission wakala", "28 % des cotisations", `− ${nb(R.commission)}`], ["Sinistres réglés", "", `− ${nb(A.sinistres)}`], ["Dotation aux provisions", "", `− ${nb(A.provisions)}`], ["Retakaful", "", `− ${nb(A.retakaful)}`], ["Revenus des placements", "", nb(A.placements)], ["Part de moudharaba", "20 % des revenus", `− ${nb(R.partGestion)}`], ["Excédent", "", nb(R.excedent)],
        ], { droite: [2], total: true, note: "Exemple fictif, en dinars." }),
        p("La compagnie, de son côté, a gagné 2 800 000 + 100 000 = 2 900 000 DT de commissions. Avec cette somme, elle paie toutes ses charges. Si elle dépense moins, la différence est son bénéfice. **Elle n'a aucun droit sur l'excédent**, et la loi le dit en toutes lettres."),
        h3("Partager l'excédent"),
        calcul("Ce qui revient aux adhérents", "La loi impose de garder au moins 30 % pour les mauvaises années.", [
          ["Provision d'équilibrage", "1 100 000 × 30 %", dt(R.equilibrage)], ["Excédent distribuable", "1 100 000 − 330 000", dt(R.distribuable), true], ["Taux de distribution", "770 000 ÷ 10 000 000", pct(taux)], ["Pour Lotfi, qui cotise 900 DT", "900 × 7,7 %", dt(900 * taux), true],
        ], "Ici, la distribution est proportionnelle à la cotisation. D'autres méthodes excluent ceux qui ont eu un sinistre ; le comité charaïque donne son avis sur la règle."),
        p("La mise en réserve de 30 % cesse d'être obligatoire quand la provision atteint la moitié des cotisations de l'année : ici, 5 000 000 DT."),
        loi("Distribuer, et dans quel délai", "Règlement du CGA n° 1 de 2022, articles 3 à 5", "reglement-2022-1", undefined, ["Le surplus se calcule **séparément** pour le takaful familial (vie et capitalisation) et le takaful général (tout le reste). Un fonds ne comble pas le déficit d'un autre.", "Après la mise en réserve, **50 % au moins** du reliquat reviennent aux adhérents, sauf accord préalable du CGA pour distribuer moins.", "La distribution a lieu **dans l'année** qui suit l'approbation des comptes."]),
        atelier("takaful", "Gérer un fonds pendant un an", "Cherchez le montant de sinistres qui fait disparaître l'excédent."),
      ),
      section("deficit", "Et si le fonds est vide ?",
        p("Une année de grêle, un incendie majeur : les sinistres dépassent les cotisations. Le fonds doit pourtant payer. La loi organise trois lignes de défense ; la dernière est un [[qard]] accordé par la compagnie."),
        etapes("Trois lignes de défense", { etapes: [
          { t: "Le retakaful", x: "Les réassureurs paient leur part des gros sinistres.", c: "prix" },
          { t: "La provision d'équilibrage", x: "Les 30 % gardés les bonnes années.", c: "cie" },
          { t: "Le prêt sans intérêt", x: "La compagnie avance l'argent, dans la limite de ses capitaux propres.", c: "cout" },
        ] }, { source: "Code des assurances, articles 212 à 214." }),
        calcul("Une mauvaise année, puis une bonne", "L'année 2 finit sur un déficit de 400 000 DT. L'année 3 dégage un excédent de 500 000 DT.", [
          ["Année 2 : provision utilisée", "tout ce qui a été gardé", dt(D.puise)], ["Année 2 : prêt sans intérêt", "400 000 − 330 000", dt(D.pret), true], ["Année 3 : remboursement d'abord", "500 000 − 70 000", dt(reste)], ["Année 3 : 30 % en réserve", "430 000 × 30 %", dt(eq3)], ["Année 3 : distribuable", "430 000 − 129 000", dt(reste - eq3), true],
        ], "Le prêt passe avant tout le reste, y compris avant la réserve."),
        erreur("« En takaful, si le fonds est vide, l'assuré n'est pas payé »", "Une crainte fréquente chez les nouveaux clients.",
          ["Pas d'argent, pas d'indemnité", "L'adhérent ne supporte pas seul le risque d'un fonds insuffisant."],
          ["La compagnie doit prêter au fonds", "Elle s'y engage dans le contrat. Son plafond est le montant de ses capitaux propres, que le CGA surveille."]),
      ),
      section("controle", "Qui vérifie la conformité ?",
        p("Une compagnie takaful obéit à deux contrôles : celui du CGA, comme toutes les autres, et celui de son [[comite-charaique]]."),
        tableau("La double surveillance", ["Organe", "Composition", "Rôle"], [
          ["Comité charaïque", "3 membres nommés par l'assemblée générale pour 3 ans, renouvelables deux fois", "Avis sur les contrats, les placements et l'excédent ; ses décisions s'imposent"],
          ["Auditeur charaïque", "Un salarié de la compagnie", "Contrôle au quotidien, rapports au comité"],
          ["CGA", "Autorité publique", "Solvabilité, contrats, protection des adhérents"],
        ], { largeurs: [22, 38, 40] }),
        liste("Une compagnie ne peut pas exercer **à la fois** le takaful et l'assurance classique.", "Un agent ne peut pas présenter les deux.", "Le portefeuille ne peut être transféré qu'à une autre compagnie takaful.", "Le recours à un réassureur classique est une exception, soumise à l'accord du comité."),
        p(`Ces deux caisses ont aussi leurs propres comptes. Le chapitre ${numero("comptabilite")} montre comment les écrire et comment lire le bilan d'une compagnie takaful.`),
        p("Du côté des placements, pas d'obligations à intérêt. Les fonds vont vers des [[sukuk]], des immeubles, des actions de sociétés admises et des dépôts dans des banques islamiques. Le choix est plus étroit, et le chapitre " + numero("placements") + " en donne les règles."),
      ),
      section("marche", "Le takaful en Tunisie",
        p(`Trois compagnies se partagent ce marché. En ${m.parts.annee}, elles ont réuni ${pct(somme / 100, 1)} des primes du secteur, soit environ ${nb((somme / 100) * tot.v, 0)} millions de dinars. La loi du 24 juillet 2014 leur a donné un cadre propre, aujourd'hui le titre VII du code.`),
        barres(`Trois compagnies, ${nb(somme, 1)} % du marché`, { alt: "Parts de marché des compagnies takaful.", unite: "%", dec: 2, items: parts.map((x) => ({ nom: NOMS[TAKAFUL.find((t) => x.nom.toUpperCase().includes(t))!]!, v: x.part, c: "cie" as const })) }, { source: `Données réelles, ${m.parts.annee}, part des primes nettes. CGA, rapport annuel.` }),
        p("Pour un conseiller, l'argument religieux ne suffit pas. Le client compare aussi le prix, la rapidité du règlement et l'excédent réellement distribué. Trois questions permettent de juger une offre takaful, quelle qu'elle soit : quel est le taux de wakala ? Un excédent a-t-il été distribué les années passées ? Combien de jours pour être indemnisé ?"),
      ),
    ],
    essentiel: [
      "L'adhérent donne à un fonds commun ; il n'achète pas une garantie.",
      "Deux caisses séparées : le fonds des adhérents et celui des actionnaires.",
      "Wakala : 30 % des cotisations au plus. Moudharaba : 25 % des revenus nets au plus.",
      "L'excédent revient aux adhérents, après une réserve d'au moins 30 %.",
      "En cas de déficit : retakaful, réserve, puis prêt sans intérêt de la compagnie.",
      "Takaful et assurance classique ne peuvent pas cohabiter dans une même compagnie.",
    ],
    exercices: [
      exo("La commission", "Un fonds reçoit 4 000 000 DT de cotisations. La wakala est de 25 %. Quelle est la commission ? Ce taux est-il permis ?", [["Commission", 1_000_000, "DT"]], `4 000 000 × 25 % = **${dt(1_000_000)}**. Oui : le plafond est de 30 %.`),
      exo("L'excédent", "Avec le même fonds : sinistres 2 300 000 DT, provisions et retakaful 400 000 DT, revenus des placements 200 000 DT, moudharaba 25 %. Quel est l'excédent ?", [["Excédent", 450_000, "DT"]], `Entrées : 4 000 000 + 200 000. Sorties : 1 000 000 + 2 300 000 + 400 000 + 50 000. Excédent : **${dt(450_000)}**.`),
      exo("La part d'un adhérent", "Sur cet excédent, la compagnie garde 30 % en réserve et distribue le reste selon les cotisations. Combien reçoit un adhérent qui cotise 1 600 DT ?", [["Part", 126, "DT"]], `450 000 × 70 % = 315 000. 315 000 ÷ 4 000 000 = 7,875 %. 1 600 × 7,875 % = **${dt(126)}**.`),
      exo("Le déficit", "Un fonds est déficitaire de 900 000 DT. Sa provision d'équilibrage est de 600 000 DT. Quel prêt la compagnie doit-elle accorder ?", [["Prêt", 300_000, "DT"]], `900 000 − 600 000 = **${dt(300_000)}**, si ses capitaux propres le permettent.`),
      exo("Rembourser d'abord", "L'année suivante, ce fonds dégage un excédent de 800 000 DT. Combien reste-t-il à distribuer, après remboursement et réserve de 30 % ?", [["Distribuable", 350_000, "DT"]], `800 000 − 300 000 = 500 000. 500 000 × 70 % = **${dt(350_000)}**.`),
    ],
    sources: [
      CODE("articles 201 à 217"),
      source("Plafonds des commissions", "arrêté de la ministre des finances du 15 mars 2022 (texte arabe)", "reglementation/arrete-2022-03-15"),
      source("Répartition du surplus", "règlement du CGA n° 1 de 2022, 24 juin 2022", "reglementation/reglement-2022-1"),
      source("Parts de marché", "CGA, rapport annuel", "marche"),
    ],
  });
}
