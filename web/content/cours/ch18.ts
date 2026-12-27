/** Chapitre 18 : la comptabilité de l'assurance. */
import { atelier, calcul, chapitre, CODE, empile, erreur, etapes, exo, FICTIF, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { CONTRAT as D, tenir } from "@/lib/cours/ecritures";
import { combine, combler, fonds } from "@/lib/cours/takaful";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const R = tenir(D), n1 = (x: number) => nb(x, 1);
const CLES = [["Service production", 400_000, 0.7, 0.3, 0, 0], ["Service sinistres", 300_000, 0, 0, 1, 0], ["Informatique", 200_000, 0.3, 0.4, 0.25, 0.05], ["Placements", 100_000, 0, 0, 0, 1]] as const;
const DEST = [2, 3, 4, 5].map((k) => CLES.reduce((s, c) => s + c[1] * (c[k] as number), 0));
/** Le fonds du chapitre 13, et l'entreprise qui le gère. */
const F = { cotisations: 10_000_000, wakala: 0.28, sinistres: 5_600_000, provisions: 600_000, retakaful: 300_000, placements: 500_000, moudharaba: 0.2 };
const E = { capital: 5_000_000, charges: 2_300_000, resteDu: 400_000 }, K = combine(F, E), W = fonds(F), PRET = combler(400_000, W.equilibrage).pret;
const m = (x: number) => (x / 1e6).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function comptabilite() {
  return chapitre("comptabilite", {
    chapeau: "Un contrat signé, une prime encaissée, un accident : chaque événement laisse une trace dans les comptes. Ce chapitre suit un seul contrat, de la signature au 31 décembre, écriture par écriture.",
    objectifs: ["situer les six normes comptables du secteur ;", "enregistrer une prime, une commission et un sinistre ;", "passer les écritures de fin d'année ;", "comprendre les charges par destination ;", "lire les comptes d'une compagnie takaful ;", "vérifier qu'un petit bilan est équilibré."],
    ouverture: {
      titre: "La caisse est pleine, et l'on perd de l'argent",
      blocs: [
        p("Hatem a ouvert son agence à la fin de l'été. Le 1er octobre, il signe l'assurance automobile d'une petite entreprise. La prime est payée le jour même. Le 20 décembre, l'entreprise a un accident, et la compagnie verse une première avance."),
        p(`Début janvier, Hatem regarde le compte en banque : sur ce contrat, il reste ${dt(R.banque)}. « On a gagné de l'argent », dit-il à Dorra, la comptable. Elle secoue la tête et tourne son écran : **perte de ${dt(-R.brut)}**.`),
        p("Les deux ont bien lu. Le compte en banque montre ce qui est passé. La comptabilité montre aussi ce qui est dû. À la fin de ce chapitre, vous referez le calcul de Dorra."),
      ],
      note: FICTIF,
    },
    sections: [
      section("normes", "Six normes, neuf classes",
        p("Toutes les entreprises tunisiennes suivent le système comptable des entreprises. L'assurance y ajoute ses propres règles, car elle vend d'abord et connaît ses coûts ensuite. Six normes sectorielles, de NC 26 à NC 31, s'appliquent depuis les comptes de 2001. Deux autres, NCT 43 et NCT 44, approuvées en 2018, traitent du takaful ; elles ont leur section plus loin."),
        tableau("Le rôle de chaque norme", ["Norme", "Sujet", "La question à laquelle elle répond"], [["NC 26", "États financiers", "Quels tableaux faut-il publier ?"], ["NC 27", "Contrôle interne et plan de comptes", "Qui enregistre, qui vérifie, dans quel compte ?"], ["NC 28", "Revenus", "Quand une prime devient-elle un revenu ?"], ["NC 29", "Provisions techniques", "Combien doit-on aux assurés ?"], ["NC 30", "Charges techniques", "Quand et où inscrire un sinistre ou une dépense ?"], ["NC 31", "Placements", "À quelle valeur les inscrire ?"]], { largeurs: [14, 34, 52] }),
        p("Le [[plan-comptable]] range les comptes en neuf classes. Remarquez la classe 3 : les provisions techniques ont leur propre famille. Dans une usine, la classe 3 contient les stocks. L'assureur, lui, stocke des promesses."),
        tableau("Les neuf classes du plan comptable de l'assurance", ["Classe", "Contenu", "Où la retrouve-t-on ?"], [["1", "Capitaux permanents", "passif du bilan"], ["2", "Placements", "actif du bilan"], ["3", "Provisions techniques", "passif du bilan"], ["4", "Comptes de tiers et de régularisation", "actif ou passif"], ["5", "Autres actifs, dont la banque", "actif du bilan"], ["6", "Charges par destination", "résultat"], ["7", "Produits", "résultat"], ["8", "Comptes spéciaux", "suivi à part"], ["9", "Charges par nature", "soldée à chaque arrêté des comptes"]], { largeurs: [12, 48, 40], note: "Norme NC 27, annexe 1. Une compagnie détient aussi des provisions cédées aux réassureurs, présentées à l'actif du bilan." }),
        p("Une règle suffit pour lire la suite. Chaque opération s'écrit deux fois, pour le même montant : au **débit**, où va la valeur ; au **crédit**, d'où elle vient. Une charge s'inscrit au débit, un produit au crédit."),
      ),
      section("prime", "Le jour de la signature",
        p(`Le contrat de l'entreprise commence le 1er octobre. Prime hors taxe : ${dt(D.prime)}. Taxe : 12 %. Commission de l'agent : 15 %.`),
        calcul("Les montants à enregistrer", "Trois sommes, trois destinataires.", [["Prime, pour la compagnie", "", dt(D.prime)], ["Taxe, pour l'État", "1 460 × 12 %", dt(R.taxe)], ["Prime totale, payée par le client", "1 460 + 175,200", dt(R.ttc)], ["Commission, pour l'agent", "1 460 × 15 %", dt(R.com)]]),
        tableau("Écritures du 1er octobre", ["Compte", "Classe", "Débit", "Crédit"], [["Assurés, primes à recevoir", "4", n1(R.ttc), ""], ["Primes émises", "7", "", n1(D.prime)], ["État, taxes à payer", "4", "", n1(R.taxe)], ["Frais d'acquisition, commission", "6", n1(R.com), ""], ["Agent, commission à payer", "4", "", n1(R.com)]], { droite: [2, 3], largeurs: [48, 12, 20, 20], note: "Exemple fictif, en dinars. Intitulés simplifiés." }),
        loi("Quand la prime devient-elle un revenu ?", "Norme NC 28, paragraphes 8 à 13", "norme-28", undefined, ["**Dès la prise d'effet du contrat**, même si le client n'a pas encore payé.", "Pour l'année entière, même si le paiement est fractionné.", "Sans la taxe, collectée pour le compte de l'État."]),
        p("Voilà pourquoi un chiffre d'affaires n'est pas de l'argent encaissé. Une prime impayée figure déjà dans les ventes, et dans les créances."),
      ),
      section("sinistre", "Le jour de l'argent",
        p("Le client paie l'agent. L'agent garde sa commission et transfère le reste. La compagnie reverse la taxe. En décembre, elle paie une avance de 400 DT sur l'accident."),
        tableau("Écritures d'octobre à décembre", ["Compte", "Classe", "Débit", "Crédit"], [["Banque, versement de l'agent", "5", n1(R.ttc - R.com), ""], ["Agent, commission réglée", "4", n1(R.com), ""], ["Assurés, primes à recevoir", "4", "", n1(R.ttc)], ["État, taxes à payer", "4", n1(R.taxe), ""], ["Banque, paiement de la taxe", "5", "", n1(R.taxe)], ["Sinistres payés", "6", n1(D.paye), ""], ["Banque, avance à l'assuré", "5", "", n1(D.paye)]], { droite: [2, 3], largeurs: [48, 12, 20, 20], note: "Exemple fictif, en dinars." }),
        calcul("Le compte en banque au 31 décembre", "Ce que voit Hatem.", [["Reçu de l'agent", "1 635,2 − 219", dt(R.ttc - R.com)], ["Taxe reversée", "", `− ${dt(R.taxe)}`], ["Avance sur sinistre", "", `− ${dt(D.paye)}`], ["Solde", "", dt(R.banque), true]]),
        p("Un sinistre s'enregistre au moment où la compagnie **émet le paiement**, dit la norme NC 30. Et tout ce qui n'est pas encore payé ? C'est le rôle de l'inventaire."),
      ),
      section("inventaire", "Le 31 décembre",
        p("À la clôture, la comptable pose trois questions. Quelle part de la prime concerne l'an prochain ? Que reste-t-il à payer ? Quelle part de la commission concerne l'an prochain ?"),
        calcul("Trois sommes à mettre de côté", `Il reste 273 jours de garantie sur 365. L'expert estime encore ${dt(D.reste)} à payer.`, [["Prime non acquise", "1 460 × 273 ÷ 365", dt(R.ppna)], ["Sinistre à payer, frais compris", "500 + 5 %", dt(R.sap)], ["Commission reportée", "219 × 273 ÷ 365", dt(R.far)]], "La commission a payé une année entière de contrat : seule la part de l'année écoulée est une charge de l'exercice."),
        tableau("Écritures du 31 décembre", ["Compte", "Débit", "Crédit"], [["Variation des primes non acquises (7)", n1(R.ppna), ""], ["Provision pour primes non acquises (3)", "", n1(R.ppna)], ["Variation des sinistres à payer (6)", n1(R.sap), ""], ["Provision pour sinistres à payer (3)", "", n1(R.sap)], ["[[frais-reportes|Frais d'acquisition reportés]], à l'actif", n1(R.far), ""], ["Variation des frais reportés (6)", "", n1(R.far)]], { droite: [1, 2], largeurs: [56, 22, 22], note: "Exemple fictif, en dinars. Entre parenthèses, la classe du compte." }),
        calcul("Le résultat du contrat", "Ce que voit Dorra.", [["Prime acquise", "1 460 − 1 092", dt(R.acquise)], ["Sinistres", "400 + 525", `− ${dt(R.sinistres)}`], ["Commission de l'exercice", "219 − 163,8", `− ${dt(R.frais)}`], ["Résultat", "", `− ${dt(-R.brut)}`, true]], "Trois mois de prime ne suffisent pas à payer l'accident. C'est normal pour un seul contrat : les autres, sans sinistre, compenseront."),
        h3("La preuve par le bilan"),
        tableau("Un bilan pour un seul contrat", ["Actif", "DT", "Passif", "DT"], [["Banque", n1(R.banque), "Primes non acquises", n1(R.ppna)], ["Frais d'acquisition reportés", n1(R.far), "Sinistres à payer", n1(R.sap)], ["", "", "Résultat", `− ${n1(-R.brut)}`], ["Total", n1(R.banque + R.far), "Total", n1(R.ppna + R.sap + R.brut)]], { droite: [1, 3], total: true, largeurs: [34, 16, 34, 16], note: "Exemple fictif, en dinars. Les deux totaux sont égaux : aucune écriture n'a été oubliée." }),
        atelier("ecritures", "Tenez les comptes d'un contrat", "Changez la date de signature ou le coût du sinistre : le résultat et la banque se séparent."),
      ),
      section("cession", "La part du réassureur",
        p(`La compagnie avait cédé 40 % de ce contrat, avec une commission de 30 % (chapitre ${numero("reassurance")}). La norme NC 26 demande trois colonnes : les opérations **brutes**, les **cessions**, les opérations **nettes**. On voit ainsi ce que la compagnie a fait, puis ce qui lui reste.`),
        tableau("Le même contrat en trois colonnes", ["", "Brut", "Cessions", "Net"], [["Prime acquise", n1(R.acquise), `− ${n1(R.cede.acquise)}`, n1(R.acquise - R.cede.acquise)], ["Sinistres", `− ${n1(R.sinistres)}`, n1(R.cede.sinistres), `− ${n1(R.sinistres - R.cede.sinistres)}`], ["Commission de l'agent", `− ${n1(R.frais)}`, "", `− ${n1(R.frais)}`], ["Commission du réassureur", "", n1(R.cede.commission), n1(R.cede.commission)], ["Résultat", `− ${n1(-R.brut)}`, n1(R.reassurance), `− ${n1(-R.net)}`]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars. Le réassureur paie 40 % des 900 DT du sinistre, sans les frais de gestion. Sa commission est comptée en entier, par simplification." }),
        p("La commission versée par le réassureur vient en **déduction des frais**, et non en recette : elle rembourse une partie du travail de l'assureur."),
      ),
      section("destination", "À quoi a servi le salaire ?",
        p("Une entreprise ordinaire classe ses dépenses par **nature** : salaires, loyers, électricité. L'assureur doit aussi les classer par [[destination]], c'est-à-dire par métier servi. La norme NC 30 en retient cinq."),
        liste("**Acquisition** : vendre et établir les contrats ; commissions, publicité.", "**Administration** : faire vivre le portefeuille ; encaissement, avenants.", "**Gestion des sinistres** : ouvrir, évaluer et régler les dossiers.", "**Gestion des placements** : faire travailler les provisions.", "**Autres charges techniques** : ce qui ne peut être rattaché à rien d'autre."),
        tableau("Répartir un million de dinars", ["Dépense", "Montant", "Acquisition", "Administration", "Sinistres", "Placements"], [...CLES.map((c) => [c[0], nb(c[1]), ...[2, 3, 4, 5].map((k) => nb(c[1] * (c[k] as number)))]), ["Total", nb(1_000_000), ...DEST.map((x) => nb(x))]], { droite: [1, 2, 3, 4, 5], total: true, note: "Exemple fictif, en dinars. Les clés : 70 % et 30 % pour la production ; 30 %, 40 %, 25 % et 5 % pour l'informatique." }),
        empile("La même dépense, vue par destination", { alt: "Répartition de chaque dépense par destination.", unite: "DT", dec: 0, parts: [{ nom: "Acquisition", c: "prix" }, { nom: "Administration", c: "cie" }, { nom: "Sinistres", c: "cout" }, { nom: "Placements", c: "taxe" }], rows: CLES.map((c) => ({ nom: c[0], v: [2, 3, 4, 5].map((k) => c[1] * (c[k] as number)) })) }, { note: "Exemple fictif, en dinars." }),
        p("La clé doit être objective et contrôlable, dit la norme : un temps passé, un nombre de dossiers, une surface. Changer de clé déplace les frais d'une branche à l'autre, et transforme une branche rentable en branche déficitaire. Lisez donc toujours la note qui l'explique."),
      ),
      section("vie", "Deux particularités de la vie",
        p("En assurance vie, le contrat dure vingt ans et l'épargne produit des intérêts. Les comptes en tiennent compte."),
        etapes("Vie et non-vie : ce qui change dans les comptes", { etapes: [
          { t: "Provision", x: "Non-vie : la prime est étalée dans le temps. Vie : la provision mathématique mesure l'engagement restant.", c: "prix" },
          { t: "Revenus des placements", x: "Vie : ils entrent dans le résultat technique. Non-vie : ils passent par l'état de résultat, qui en reverse une partie.", c: "cie" },
          { t: "Frais d'acquisition", x: "Non-vie : reportés comme la prime. Vie : étalés sur la durée moyenne des contrats.", c: "cout" },
        ] }, { source: "Normes NC 26, paragraphes 19, 20 et 29 ; NC 28, paragraphes 23 et 30." }),
        erreur("Prendre la banque pour le résultat", "Une compagnie double ses ventes en novembre et décembre. Sa trésorerie explose.",
          ["Quelle belle année", "Les primes encaissées paieront surtout les accidents de l'année suivante."],
          ["Je regarde la prime acquise", "La hausse des ventes gonfle d'abord la provision, puis, mois après mois, le revenu."]),
      ),
      section("takaful", "Le takaful : deux comptabilités, un bilan",
        p(`Une compagnie takaful gère deux caisses (chapitre ${numero("takaful")}) : le fonds des adhérents et le sien. Chacune a donc ses comptes. L'arrêté du 27 mars 2018 a approuvé deux normes pour ces compagnies : **NCT 43**, la présentation des états financiers, et **NCT 44**, le contrôle interne et l'organisation comptable. Elles s'appliquent depuis les comptes de 2018. Pour tout ce qu'elles ne règlent pas, les normes NC 26 à NC 31 restent valables.`),
        loi("Des comptes séparés", "Règlement du CGA n° 1 de 2022, article 2", "reglement-2022-1", "La compagnie takaful tient séparément :", ["un compte pour le **capital des actionnaires** et ses placements ;", "un compte, ou plusieurs, pour le **takaful familial**, c'est-à-dire la vie et la capitalisation ;", "un compte, ou plusieurs, pour le **takaful général**, c'est-à-dire les autres branches."]),
        tableau("Ce que publie une compagnie takaful", ["État", "Ce qu'il montre"], [["Bilan combiné", "Trois colonnes : le fonds des adhérents, l'entreprise, le total"], ["Surplus ou déficit du fonds familial", "Le résultat des adhérents, pour la vie"], ["Surplus ou déficit du fonds général", "Le résultat des adhérents, pour les autres branches"], ["État de résultat de l'entreprise", "Le résultat des actionnaires : commissions gagnées moins charges"], ["Flux de trésorerie combiné", "L'argent entré et sorti, caisse par caisse"], ["Variation des actifs nets du fonds", "Réserve d'équilibrage, surplus distribué, prêt non remboursé"]], { largeurs: [40, 60], note: "D'après les états financiers 2025 de Zitouna Takaful et d'At-Takafulia, établis selon la norme NCT 43." }),
        h3("La même commission, écrite deux fois"),
        p(`Reprenons le fonds du chapitre ${numero("takaful")} : 10 millions de dinars de cotisations, une wakala de 28 %, une moudharaba de 100 000 DT. Ce que le fonds dépense, l'entreprise le gagne.`),
        tableau("La wakala et la moudharaba dans les deux comptabilités", ["Compte", "Classe", "Débit", "Crédit"], [["Fonds : charge de wakala", "6", nb(W.commission), ""], ["Fonds : charge de moudharaba", "6", nb(W.partGestion), ""], ["Fonds : dette envers l'entreprise", "4", "", nb(K.commissions)], ["Entreprise : créance sur le fonds", "4", nb(K.commissions), ""], ["Entreprise : commission wakala", "7", "", nb(W.commission)], ["Entreprise : commission moudharaba", "7", "", nb(W.partGestion)]], { droite: [2, 3], largeurs: [48, 12, 20, 20], note: "Exemple fictif, en dinars, hors TVA. Intitulés simplifiés." }),
        p(`Le prêt sans intérêt suit la même logique. L'année où il manque ${dt(PRET)} au fonds, l'argent quitte la banque de l'entreprise et entre dans celle du fonds. L'entreprise inscrit une créance, sans aucun intérêt. Le fonds suit ce prêt parmi ses actifs nets, sur une ligne à part, jusqu'au remboursement.`),
        h3("Lire un bilan combiné"),
        p(`L'entreprise a apporté ${nb(E.capital)} DT de capital et dépensé ${nb(E.charges)} DT. À la clôture, le fonds lui doit encore ${nb(E.resteDu)} DT de commissions.`),
        tableau("Le bilan combiné de l'exemple", ["", "Fonds", "Entreprise", "Combiné"], [["Banque et placements", m(K.banqueFonds), m(K.banqueEntreprise), m(K.banqueFonds + K.banqueEntreprise)], ["Créance sur le fonds", "", m(E.resteDu), m(E.resteDu)], ["**Total de l'actif**", m(K.totalFonds), m(K.totalEntreprise), m(K.totalFonds + K.totalEntreprise)], ["Surplus du fonds", m(K.surplus), "", m(K.surplus)], ["Capital", "", m(E.capital), m(E.capital)], ["Résultat de l'entreprise", "", m(K.resultat), m(K.resultat)], ["Provisions techniques", m(F.provisions), "", m(F.provisions)], ["Dette envers l'entreprise", m(E.resteDu), "", m(E.resteDu)], ["Total du passif", m(K.passifFonds), m(K.passifEntreprise), m(K.passifFonds + K.passifEntreprise)]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en millions de dinars, avant impôt. La dette du fonds et la créance de l'entreprise figurent toutes les deux dans le total, comme dans les comptes publiés." }),
        p(`Il y a donc **deux résultats** : ${nb(K.surplus)} DT de surplus pour les adhérents et ${nb(K.resultat)} DT de bénéfice pour les actionnaires. Les additionner n'a pas de sens, car ils n'ont pas le même propriétaire.`),
        tableau("Deux compagnies réelles, fin 2025", ["Millions de dinars", "Zitouna Takaful", "At-Takafulia"], [["Actif du fonds des adhérents", m(401_193_629), m(177_159_790)], ["Actif de l'entreprise", m(86_014_479), m(42_161_959)], ["Total combiné", m(487_208_108), m(219_321_749)], ["Actifs nets des adhérents", m(8_980_029), m(4_654_992)], ["Capitaux propres des actionnaires", m(74_990_248), m(34_928_876)], ["Surplus des fonds, 2025", m(1_792_332), m(2_884_335)], ["Résultat net de l'entreprise, 2025", m(7_379_895), m(1_596_242)]], { droite: [1, 2], largeurs: [44, 28, 28], note: "Données réelles : états financiers au 31 décembre 2025, publiés par le CMF. Surplus d'At-Takafulia après une modification comptable de 3,0 millions de dinars." }),
        p("Dernière différence, précisée dans les notes d'At-Takafulia : aucune clé de répartition ne peut partager une dépense entre les deux caisses. Dès l'origine, une charge appartient au fonds ou à l'entreprise. Les frais de gestion du fonds restent à la charge de l'entreprise. C'est justement ce que la wakala rémunère."),
      ),
      section("controle", "Qui vérifie ?",
        p("Le conseil d'administration arrête les comptes. Les [[commissaire-comptes|commissaires aux comptes]] les examinent. Ils remettent aussi un rapport au CGA dans les six mois après la clôture, et doivent lui signaler immédiatement tout fait dangereux pour la compagnie ou les assurés."),
        loi("Publier", "Code des assurances, article 60", "code-assurances", undefined, ["Le compte rendu annuel et ses états parviennent au CGA **au plus tard le 31 juillet**.", "Le bilan, les résultats et les flux de trésorerie sont publiés au Journal officiel et dans deux quotidiens au moins, dont un en langue arabe."]),
        p(`Vous savez maintenant d'où viennent les chiffres. Le chapitre ${numero("comptes")} ouvre les comptes complets d'une compagnie réelle.`),
      ),
    ],
    essentiel: [
      "La prime est un revenu dès la prise d'effet, encaissée ou non, et sans la taxe.",
      "La prime non acquise et les sinistres à payer s'inscrivent au 31 décembre.",
      "Banque et résultat ne racontent pas la même histoire.",
      "Brut, cessions, net : trois colonnes, trois informations.",
      "Les frais se classent par destination, selon une clé contrôlable.",
      "Si l'actif et le passif diffèrent, une écriture manque.",
      "Takaful : un bilan combiné, mais deux résultats, celui des adhérents et celui des actionnaires.",
    ],
    exercices: [
      exo("La prime totale", "Prime hors taxe : 2 000 DT, taxe de 12 %, commission de 15 % calculée hors taxe. Combien le client paie-t-il ? Combien l'agent transfère-t-il ?", [["Prime totale", 2_240, "DT"], ["Transféré", 1_940, "DT"]], `2 000 + 240 = **${dt(2_240)}**.`, `Commission : 300 DT. 2 240 − 300 = **${dt(1_940)}**.`),
      exo("Le résultat d'un contrat", "Prime : 1 200 DT, dont 300 non acquis. Sinistre payé : 200 DT ; reste à payer : 250 DT. Commission de l'exercice : 135 DT. Quel est le résultat ?", [["Résultat", 315, "DT"]], "Prime acquise : 1 200 − 300 = 900.", `900 − 200 − 250 − 135 = **${dt(315)}**.`),
      exo("La commission reportée", "Une commission de 292 DT a été payée pour un contrat d'un an. Il reste 150 jours au 31 décembre. Quelle part reporter ?", [["Commission reportée", 120, "DT"]], `292 × 150 ÷ 365 = **${dt(120)}**.`),
      exo("Trouver le chiffre manquant", "Actif : banque 5 200 DT, frais reportés 300 DT. Passif : primes non acquises 3 100 DT, sinistres à payer 1 900 DT. Quel est le résultat ?", [["Résultat", 500, "DT"]], `5 200 + 300 = 5 500. 5 500 − 3 100 − 1 900 = **${dt(500)}**.`),
      exo("Une clé de répartition", "Le loyer coûte 180 000 DT. La production occupe 45 % de la surface, les sinistres 35 %, le reste sert à l'administration. Combien revient à l'administration ?", [["Administration", 36_000, "DT"]], `100 % − 45 % − 35 % = 20 %. 180 000 × 20 % = **${dt(36_000)}**.`),
      exo("Deux résultats", "Un fonds takaful reçoit 6 000 000 DT de cotisations. Wakala : 25 %. Sinistres : 3 500 000 DT. Provisions : 400 000 DT. Placements : 300 000 DT, moudharaba de 20 %. L'entreprise dépense 1 300 000 DT. Quel est le surplus du fonds ? Et le résultat de l'entreprise, avant impôt ?", [["Surplus du fonds", 840_000, "DT"], ["Résultat de l'entreprise", 260_000, "DT"]], "Wakala : 1 500 000. Moudharaba : 300 000 × 20 % = 60 000.", `Fonds : 6 000 000 + 300 000 − 3 500 000 − 400 000 − 1 500 000 − 60 000 = **${dt(840_000)}**.`, `Entreprise : 1 500 000 + 60 000 − 1 300 000 = **${dt(260_000)}**.`),
    ],
    sources: [
      source("Normes comptables de l'assurance", "NC 26 à NC 31, arrêté du 26 juin 2000", "reglementation/norme-26"),
      source("Plan de comptes et contrôle interne", "norme NC 27, annexe 1", "reglementation/norme-27"),
      source("Revenus et charges", "normes NC 28 et NC 30", "reglementation/norme-28"),
      source("Normes comptables du takaful", "NCT 43 et NCT 44, arrêté du 27 mars 2018, d'après les états financiers qui les appliquent"),
      source("Comptes séparés du takaful", "règlement du CGA n° 1 de 2022", "reglementation/reglement-2022-1"),
      source("Zitouna Takaful", "états financiers 2025, publiés par le CMF", "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/rapports-societes/zitouna_takaful_efd311225.pdf"),
      source("At-Takafulia", "états financiers 2025, publiés par le CMF", "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/rapports-societes/attakafulia_efd311225.pdf"),
      CODE("articles 60 et 61"),
    ],
  });
}
