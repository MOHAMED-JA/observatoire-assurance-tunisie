/** Chapitre 8 : l'assurance automobile. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { moral, partager } from "@/lib/cours/corporel";
import { BRANCHE25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const REVENU = 18_000, SMIG = 6_000;
const part = partager(true, 3, true), mor = moral(true, 3, 2);
const A = BRANCHE25.auto;

export function auto(m: Marche) {
  const primes = m.serie("primes_nettes_marche.auto"), total = m.serie("primes_nettes_marche.total");
  const der = primes.at(-1)!, tot = total.find((x) => x.annee === der.annee)!.v;
  return chapitre("auto", {
    strates: [{ nom: "Responsabilité civile", v: 46, c: "pure" }, { nom: "Dommages", v: 28, c: "cout" }, { nom: "Vol, incendie", v: 16, c: "taxe" }, { nom: "Assistance", v: 10, c: "gain" }],
    chapeau: "Première branche du marché, première raison d'entrer dans une agence, première source de litiges. Qui maîtrise l'automobile maîtrise la moitié du métier.",
    objectifs: ["séparer la garantie obligatoire des garanties facultatives ;", "remplir un constat amiable sans piège ;", "savoir qui paie après une collision ;", "chiffrer l'indemnité d'une famille après un décès ;", "lire le compte technique de la branche."],
    ouverture: {
      titre: "Rond-point de Bizerte, 7 h 40",
      blocs: [
        p("Selma ralentit à l'entrée du rond-point. Derrière elle, Walid regarde son téléphone. Le choc est léger : un pare-chocs, un feu, une portière qui frotte. Personne n'est blessé."),
        p("« On s'arrange entre nous », propose Walid. Il griffonne un numéro et promet de payer le garagiste. Selma refuse poliment et sort un constat amiable de la boîte à gants. Dix minutes plus tard, les deux conducteurs ont coché leurs cases, dessiné leur croquis et signé."),
        p("Elle a bien fait. Au garage, le pare-chocs cache un longeron plié et la facture atteint 2 900 DT. Walid aurait-il payé ? Peut-être. Avec le constat, la question ne se pose pas : la compagnie de Selma l'indemnise, puis se fait rembourser par celle de Walid."),
      ],
      note: FICTIF,
    },
    sections: [
      section("garanties", "Une garantie obligatoire, des garanties au choix",
        p("Tout véhicule qui circule doit être assuré en [[responsabilite]]. Cette garantie répare les dommages causés **aux autres**. Elle ne répare pas votre voiture, et elle n'indemnise pas le conducteur responsable. C'est la surprise la plus fréquente au guichet."),
        tableau("Les garanties d'un contrat automobile", ["Garantie", "Ce qu'elle paie", "Obligatoire ?"], [
          ["**Responsabilité civile**", "Blessés et biens des autres, passagers compris", "Oui"],
          ["Défense et recours", "Les frais pour vous défendre ou réclamer au responsable", "Non"],
          ["Incendie et vol", "La valeur du véhicule brûlé ou volé", "Non"],
          ["Bris de glace", "Pare-brise et vitres", "Non"],
          ["Dommages collision", "Votre véhicule, après un choc avec un autre véhicule identifié", "Non"],
          ["Tous risques", "Votre véhicule, même seul en cause", "Non"],
          ["Personnes transportées, conducteur", "Capital en cas de décès, d'invalidité, frais médicaux", "Non"],
          ["Assistance", "Remorquage, véhicule de remplacement, rapatriement", "Non"],
        ], { largeurs: [31, 51, 18], note: "Les noms et les limites des garanties facultatives changent d'une compagnie à l'autre." }),
        loi("Ce que l'assurance obligatoire laisse de côté", "Code des assurances, article 117", "code-assurances", "La garantie obligatoire ne couvre pas, notamment :", ["les dommages subis par le conducteur ;", "ceux du voleur du véhicule et de ses complices ;", "ceux des salariés de l'assuré pendant leur service, si la responsabilité de l'assuré est prouvée ;", "les dommages causés pendant le chargement ou le déchargement."]),
        p("Que conseiller ? Partez de la valeur du véhicule. Une voiture de 60 000 DT achetée à crédit mérite une formule complète. Pour une voiture de quinze ans qui vaut 9 000 DT, la prime « tous risques » peut coûter plus que ce qu'elle rapportera jamais. Dans les deux cas, ajoutez la garantie du conducteur : elle est bon marché et comble le plus grand trou de l'assurance obligatoire."),
      ),
      section("constat", "Le constat amiable, case par case",
        p("Le constat n'est pas un aveu. C'est une photographie des faits, signée par les deux conducteurs. Une fois signé, il est très difficile d'y revenir. Prenez donc votre temps, même si les klaxons s'impatientent."),
        etapes("Remplir un constat sans se tromper", { etapes: [
          { t: "Les identités", x: "Noms, permis, immatriculations, compagnies et numéros de contrat. Recopiez-les depuis les attestations.", c: "prix" },
          { t: "Le lieu, l'heure, les témoins", x: "Un témoin s'inscrit tout de suite. Trois jours plus tard, il a disparu.", c: "prix" },
          { t: "Les circonstances", x: "Cochez seulement ce qui s'est passé, puis inscrivez le nombre de cases cochées.", c: "cie" },
          { t: "Le croquis", x: "Rues, flèches, positions au moment du choc, panneaux, marquage au sol.", c: "cie" },
          { t: "Les observations", x: "Le seul endroit pour écrire un désaccord. Une phrase courte suffit.", c: "cout" },
          { t: "Les signatures", x: "Les deux, sinon le constat perd l'essentiel de sa force. Chacun garde un exemplaire.", c: "cout" },
        ] }),
        p("Appelez la police ou la garde nationale s'il y a un blessé, même léger, si l'autre conducteur n'est pas assuré ou s'il refuse de signer. Dans ces cas, le procès-verbal remplace le constat."),
      ),
      section("materiel", "Qui paie la voiture de Selma ?",
        p("Selma n'est pas responsable. En théorie, elle devrait réclamer à la compagnie de Walid, qu'elle ne connaît pas. En pratique, une convention entre compagnies simplifie tout : l'assureur de la victime paie son propre client, puis se fait rembourser."),
        etapes("L'indemnisation directe", { cote: true, etapes: [
          { t: "Selma", x: "remet son constat à sa compagnie", c: "prix" }, { t: "Sa compagnie", x: "ouvre le dossier sur la plateforme commune", c: "cie" }, { t: "Celle de Walid", x: "a six jours ouvrés pour s'opposer", c: "cie" }, { t: "Le règlement", x: "huit jours ouvrés après le rapport d'expertise", c: "cout" },
        ] }, { source: "Convention d'indemnisation directe des assurés, FTUSA, 2023." }),
        p("La convention de 2023 pose des conditions : une collision entre deux véhicules exactement, tous deux identifiés et assurés, un constat signé par les deux conducteurs, et un dommage de 7 000 DT au plus pour le véhicule de l'assuré. Jusqu'à 500 DT, une facture suffit et l'expert n'est pas nécessaire."),
        p("La responsabilité se lit dans un barème : chaque situation (choc arrière, refus de priorité, changement de file) correspond à un partage, 100 % et 0 %, ou 50 % chacun. Walid a heurté l'arrière du véhicule qui le précédait. Sa responsabilité est entière."),
        h3("Réparer ou remplacer ?"),
        p("Quand la réparation coûte plus cher que la voiture, l'expert la déclare économiquement irréparable. L'assureur paie alors la [[valeur-venale]], c'est-à-dire le prix auquel on aurait pu la vendre juste avant le choc."),
        calcul("Une réparation trop chère", "Une voiture vaut 12 000 DT avant l'accident. Le devis atteint 14 500 DT. L'épave peut se vendre 2 500 DT.", [
          ["Devis", "pièces et main-d'œuvre", dt(14_500)], ["Valeur vénale", "avis de l'expert", dt(12_000)],
          ["Si la compagnie reprend l'épave", "valeur vénale", dt(12_000), true], ["Si l'assuré garde l'épave", "12 000 − 2 500", dt(9_500), true],
        ], "Dans les deux cas, l'assuré retrouve 12 000 DT de valeur. Une franchise éventuelle reste à déduire."),
      ),
      section("blesses", "Quand il y a des blessés",
        p("Depuis la loi du 15 août 2005, les victimes de la route sont indemnisées selon un barème inscrit dans le code. Le juge applique le même barème et ne peut s'en écarter que de 15 % par préjudice. Deux dossiers semblables donnent donc des indemnités proches, à Tozeur comme à Tunis."),
        loi("La victime est presque toujours indemnisée", "Code des assurances, articles 119, 122 à 124", "code-assurances", undefined, ["On ne peut pas opposer sa faute à la victime, sauf si elle a recherché le dommage ou commis une faute grave injustifiable.", "Ni la force majeure, ni le fait d'un tiers ne peuvent lui être opposés.", "Le conducteur, lui, voit son droit réduit selon sa part de responsabilité.", "Une déchéance de l'assuré ne la concerne pas : l'assureur paie, puis se retourne contre son client."]),
        tableau("Ce que l'on indemnise", ["Préjudice", "Mode de calcul", "Article"], [
          ["Frais de soins", "Frais réels, dans la limite de tarifs cadres", "128 et 129"],
          ["Arrêt de travail", "Trois quarts de la perte de revenu", "130"],
          ["[[ipp|Incapacité permanente]]", "Taux en points × valeur du point (âge, taux et SMIG)", "133"],
          ["Préjudice professionnel", "Part de la perte de revenu, selon l'âge et la gravité", "134"],
          ["Moral et esthétique", "De 0 à 300 % du SMIG annuel, en huit degrés", "136"],
          ["Aide d'une tierce personne", "20 % du préjudice corporel, si l'incapacité atteint 80 %", "137"],
          ["Décès", "Rentes et capitaux pour la famille", "143 à 147"],
        ], { largeurs: [27, 55, 18] }),
        calcul("Trois mois d'arrêt", "Un artisan gagne 2 000 DT par mois et s'arrête trois mois. Il ne reçoit rien de son régime social.", [
          ["Perte de revenu", "3 × 2 000", dt(6_000)], ["Indemnité", `6 000 × ${pct(0.75)}`, dt(4_500), true],
        ], "Le revenu retenu est celui déclaré au fisc ou à la caisse sociale. Sans déclaration, la loi se contente du SMIG."),
        h3("Après un décès, le calcul pour la famille"),
        p("Le code partage le revenu perdu entre les proches. Le conjoint reçoit 40 % s'il y a des enfants, 50 % sinon. Avec un conjoint survivant, les enfants se partagent 20, 30 ou 40 % selon qu'ils sont un, deux, ou trois et plus. Les parents à charge et les petits-enfants se partagent 10 %. Le total ne peut pas dépasser 80 % : au-delà, chaque part est réduite dans la même proportion."),
        calcul("La famille d'un chauffeur", `Le défunt déclarait ${dt(REVENU)} par an. Il laisse une épouse, trois enfants mineurs et ses parents, qui vivaient à sa charge.`, [
          ["Cumul des parts", "40 % + 40 % + 10 %", pct(part.cumul)],
          ["Coefficient de réduction", "80 ÷ 90", nb(part.reduction, 4)],
          ["Rente annuelle de l'épouse", `${nb(REVENU)} × 40 % × 80 ÷ 90`, dt(REVENU * part.conjoint)],
          ["Rente annuelle de chaque enfant", `${nb(REVENU)} × 40 % × 80 ÷ 90 ÷ 3`, dt(Math.round(REVENU * part.parEnfant * 1000) / 1000)],
          ["Rente annuelle des parents", `${nb(REVENU)} × 10 % × 80 ÷ 90`, dt(REVENU * part.ascendants)],
          ["Total versé par an", `${nb(REVENU)} × 80 %`, dt(REVENU * part.verse), true],
        ], "Les rentes des enfants s'arrêtent en principe à 20 ans, ou à la fin des études, au plus tard à 25 ans."),
        calcul("Le préjudice moral de la même famille", `Supposons un SMIG annuel de ${dt(SMIG)}. La loi compte en années de SMIG.`, [
          ["Épouse", "2,5 × 6 000", dt(mor.conjoint * SMIG)], ["Trois enfants", "3 × 2 = 6, le maximum", dt(mor.enfants * SMIG)], ["Père et mère", "2 × 2 × 6 000", dt(mor.parents * SMIG)],
          ["Total", `${nb(mor.conjoint + mor.enfants + mor.parents, 1)} années de SMIG`, dt((mor.conjoint + mor.enfants + mor.parents) * SMIG), true],
        ], "Pour un dossier réel, prenez le SMIG annuel du régime de 40 heures en vigueur."),
        atelier("famille", "Partager l'indemnité d'une famille", "Changez la composition de la famille et observez le plafond de 80 %."),
      ),
      section("delais", "Le calendrier de la victime",
        etapes("De l'accident au paiement", { etapes: [
          { t: "Procès-verbal", x: "Établi par la police ou la garde nationale, transmis à l'assureur et à la victime.", c: "prix", quand: "1 mois" },
          { t: "Réclamation amiable", x: "La victime écrit à l'assureur, par lettre recommandée.", c: "prix", quand: "1 mois après le PV" },
          { t: "Offre de l'assureur", x: "Chiffrée préjudice par préjudice.", c: "cie", quand: "6 mois au plus" },
          { t: "Paiement", x: "Après signature de la transaction.", c: "cie", quand: "30 jours" },
          { t: "Tribunal", x: "Si l'offre manque ou ne convient pas.", c: "cout", quand: "3 ans au plus" },
        ] }, { source: "Code des assurances, articles 125, 148, 160 et 167." }),
        p("L'assureur qui oublie ce calendrier le paie cher : s'il ne fait pas d'offre, l'indemnité fixée par le juge porte des intérêts au taux légal majoré de moitié, et une amende de 10 % s'ajoute. Pour un gestionnaire, une offre tardive est donc une faute de calcul autant qu'une faute de service."),
        p("Et si le responsable a pris la fuite, ou n'était pas assuré ? Le [[fonds-victimes|fonds de garantie]] indemnise les blessés, à condition que la demande arrive dans les trois ans. Il se retourne ensuite contre le responsable, s'il le retrouve. Il ne répare pas les voitures. Depuis le 1er janvier 2025, ce fonds est régi par la loi de finances."),
        erreur("« Il n'était pas assuré, donc je n'aurai rien »", "Beaucoup de victimes renoncent à ce moment-là.",
          ["Pas d'assureur, pas d'indemnité", "Vrai pour la carrosserie, faux pour les blessures."],
          ["J'écris au fonds de garantie dans les trois ans", "Avec le procès-verbal, les certificats médicaux et la preuve des revenus."]),
      ),
      section("chiffres", "La branche en chiffres",
        p(`L'automobile a rapporté ${nb(der.v, 0)} millions de dinars de primes en ${der.annee}, soit ${pct(der.v / tot, 0)} du marché. En deux ans, sa rentabilité s'est nettement améliorée : le rapport des sinistres aux primes, le [[sp]], a perdu huit points.`),
        lignes("Sur 100 DT de primes acquises, les sinistres prennent 68 DT, contre 76 deux ans plus tôt", { alt: "S/P de la branche automobile.", unite: "%", dec: 1, min: 60, x: [2023, 2024, 2025], series: [{ nom: "Sinistres sur primes acquises", c: "cout", v: [...A.sp] }] }, { source: "Données réelles. FTUSA, rapport 2025. L'échelle commence à 60 %." }),
        reel("Du S/P au résultat technique de 2025", "En millions de dinars.", [
          ["Solde de souscription", "primes acquises − prestations et autres charges", nb(A.souscription, 1)], ["Frais", "commissions et gestion", `− ${nb(A.frais, 1)}`],
          ["Produits financiers", "placement des provisions", `+ ${nb(A.financier, 1)}`], ["Réassurance", "solde des cessions", `− ${nb(-A.reassurance, 1)}`],
          ["Résultat technique", `${nb(A.souscription, 1)} − ${nb(A.frais, 1)} + ${nb(A.financier, 1)} − ${nb(-A.reassurance, 1)}`, nb(A.technique[2], 1), true],
        ], "Sans les produits financiers, il ne resterait presque rien. Les dossiers corporels durent des années, et l'argent mis de côté travaille pendant ce temps."),
        barres("Le résultat technique a triplé en deux ans", { alt: "Résultat technique automobile.", unite: "MD", dec: 0, items: A.technique.map((v, i) => ({ nom: String(2023 + i), v, c: "cie" as const })) }, { source: "Données réelles, en millions de dinars. FTUSA, rapport 2025." }),
        p("Pourquoi cette amélioration ? Le rapport des sinistres aux primes baisse quand les primes montent plus vite que les sinistres, ou quand les anciennes provisions étaient trop prudentes. Le chapitre " + numero("ratios") + " apprend à distinguer les deux. Ne concluez pas trop vite que les Tunisiens conduisent mieux."),
        liste("**Fréquence** : elle dépend du trafic, des routes, du téléphone au volant.", "**Coût matériel** : il suit le prix des pièces importées, donc le cours du dinar.", "**Coût corporel** : il suit les revenus et le SMIG, donc le barème.", "**Tarif** : la responsabilité civile est encadrée par l'administration ; les autres garanties sont libres."),
      ),
    ],
    essentiel: [
      "La responsabilité civile répare les autres ; pour vous et votre voiture, il faut d'autres garanties.",
      "Un constat signé vaut mieux qu'une promesse, et le désaccord s'écrit dans les observations.",
      "Jusqu'à 7 000 DT, avec un constat signé, votre compagnie vous indemnise directement.",
      "Les blessés sont indemnisés selon un barème, avec un écart maximal de 15 % devant le juge.",
      "Après un décès, la famille se partage au plus 80 % du revenu perdu.",
      "Sans responsable connu ou assuré, les blessés ont trois ans pour saisir le fonds de garantie.",
    ],
    exercices: [
      exo("L'arrêt de travail", "Une salariée perd 1 600 DT par mois pendant deux mois. Sa caisse sociale lui verse 900 DT au total. Avec une indemnité égale aux trois quarts de la perte, dont on déduit ce qu'elle a reçu, combien doit l'assureur ?", [["Indemnité", 1_500, "DT"]], `Perte : 2 × 1 600 = 3 200. Trois quarts : 2 400.`, `2 400 − 900 = **${dt(1_500)}**.`),
      exo("La valeur vénale", "Une camionnette vaut 22 000 DT. Le devis de réparation est de 25 000 DT. L'assuré garde l'épave, estimée à 4 000 DT. La franchise est de 500 DT. Que reçoit-il ?", [["Indemnité", 17_500, "DT"]], `Le devis dépasse la valeur : on part de 22 000. 22 000 − 4 000 − 500 = **${dt(17_500)}**.`),
      exo("Une famille sans parents à charge", "Le défunt gagnait 24 000 DT par an. Il laisse un conjoint et deux enfants. Quelle est la rente annuelle du conjoint ? Celle de chaque enfant ?", [["Conjoint", 9_600, "DT"], ["Chaque enfant", 3_600, "DT"]], `40 % + 30 % = 70 % : pas de réduction. Conjoint : 24 000 × 40 % = **${dt(9_600)}**.`, `Enfants : 24 000 × 30 % ÷ 2 = **${dt(3_600)}** chacun.`),
      exo("Une orpheline et ses frères", "Quatre enfants perdent leur seul parent, qui gagnait 15 000 DT par an. Combien reçoit chaque enfant par an ?", [["Par enfant", 3_000, "DT"]], `Sans conjoint, quatre enfants : 80 %. 15 000 × 80 % ÷ 4 = **${dt(3_000)}**.`),
      exo("Le partage de responsabilité", "Un conducteur a droit, selon le barème, à 40 000 DT pour ses blessures. Il est responsable à 25 % de l'accident. Que reçoit-il ? Et un passager dont le préjudice est le même ?", [["Conducteur", 30_000, "DT"], ["Passager", 40_000, "DT"]], `Conducteur : 40 000 × 75 % = **${dt(30_000)}**.`, `Le passager n'est pas réduit : **${dt(40_000)}**.`),
    ],
    sources: [
      CODE("articles 110 à 171 et 173"),
      source("Fonds de garantie des victimes", "loi n° 2024-48 du 9 décembre 2024, loi de finances pour 2025", "reglementation/loi-2024-48-art1"),
      source("Indemnisation directe des dommages matériels", "FTUSA, convention de 2023 (texte arabe)", "reglementation/2023-dae6dd"),
      source("Chiffres de la branche", "FTUSA, rapport 2025, chapitre automobile", "auto"),
      source("SMIG de l'exemple", "hypothèse de calcul ; le montant officiel est fixé par décret"),
    ],
  });
}
