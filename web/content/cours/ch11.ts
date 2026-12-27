/** Chapitre 11 : transport, crédit, agricole. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, colonnes, erreur, etapes, exo, FICTIF, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { avarieCommune } from "@/lib/cours/biens";
import { BRANCHE25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const T = BRANCHE25.transport, C = BRANCHE25.credit, G = BRANCHE25.agricole;
const VA = (200_000 + 14_000) * 1.1, MANQ = (VA * 40) / 500, FR = VA * 0.005;
const NAV = avarieCommune([8_000_000, 1_200_000, 800_000], [0, 0, 300_000], 200_000);

export function transport(m: Marche) {
  const tr = m.dernier("primes_nettes_marche.transport"), cr = m.dernier("primes_nettes_marche.credit_export"), ag = m.dernier("primes_nettes_marche.agricole"), tot = m.dernier("primes_nettes_marche.total");
  return chapitre("transport", {
    strates: [{ nom: "Transport", v: 58, c: "pure" }, { nom: "Crédit", v: 24, c: "gain" }, { nom: "Agricole", v: 18, c: "cout" }],
    chapeau: "Trois petites branches par la taille, trois grandes par l'utilité : sans elles, pas d'importation sereine, pas d'exportation à crédit, pas de prêt au céréalier.",
    objectifs: ["calculer la valeur assurée d'une marchandise ;", "distinguer avarie particulière et avarie commune ;", "répartir une avarie commune entre les intéressés ;", "suivre une facture impayée jusqu'à l'indemnité ;", "expliquer à un agriculteur ce que couvre la grêle."],
    ouverture: {
      titre: "Radès, quai numéro 7",
      blocs: [
        p("Le conteneur est arrivé avec deux jours de retard. Nadia, qui importe du matériel de cuisine, signe le bon de sortie puis s'arrête : la porte est cabossée et le plomb a disparu. À l'intérieur, 460 cartons. Il devrait y en avoir 500."),
        p("« Signez, madame, il y a la queue. » Nadia ne signe pas. Elle photographie la porte, écrit des réserves sur le bon et appelle sa compagnie, qui dépêche un commissaire d'avaries dans l'après-midi."),
        p("Ces dix minutes valent 17 655 DT. Sans réserves ni constat, personne n'aurait pu prouver que les cartons avaient disparu en mer plutôt que dans son entrepôt."),
      ],
      note: FICTIF,
    },
    sections: [
      section("facultes", "Assurer une marchandise",
        p("L'assurance transport distingue deux objets. Les **corps**, c'est-à-dire le navire, l'avion ou le camion. Les **[[facultes]]**, c'est-à-dire la marchandise qu'ils portent. Le vocabulaire est ancien, le besoin ne l'est pas : une grande partie de ce que la Tunisie consomme et exporte traverse la mer."),
        loi("Importer oblige à s'assurer en Tunisie", "Loi n° 80-88 du 31 décembre 1980, article 30", "loi-1980-88-art30", "Le transport maritime, aérien et terrestre des marchandises importées doit être assuré auprès d'une compagnie agréée en Tunisie. Sont notamment dispensés :", ["les importations occasionnelles, sans caractère commercial ;", "les colis postaux ;", "les importations des entreprises totalement exportatrices."]),
        h3("Quelle valeur déclarer ?"),
        p("Un importateur qui perd sa marchandise a perdu davantage que la facture : il a aussi payé le transport, et il a manqué une vente. L'usage est donc d'ajouter le fret au prix d'achat, puis 10 % pour les frais et le profit espéré."),
        calcul("Le conteneur de Nadia", "Facture : 200 000 DT. Fret : 14 000 DT. Taux de prime : 0,30 %.", [
          ["Facture et fret", "200 000 + 14 000", dt(214_000)], ["Valeur assurée", "214 000 × 1,10", dt(VA), true], ["Prime nette", "235 400 × 0,30 %", dt(VA * 0.003)],
        ], "Une assurance à 706 DT pour 235 400 DT de marchandise. C'est souvent le poste le moins cher de l'importation."),
        tableau("Trois manières de souscrire", ["Contrat", "Pour qui ?", "Comment ça marche ?"], [
          ["Police au voyage", "Importateur occasionnel", "Un contrat par expédition"],
          ["Police à alimenter", "Un gros marché livré en plusieurs fois", "Un capital global, qui diminue à chaque envoi"],
          ["Police d'abonnement, dite flottante", "Importateur régulier", "Tous les envois sont couverts, à condition de tous les déclarer"],
        ], { largeurs: [30, 32, 38] }),
        p("La police flottante repose sur la confiance. Le code de commerce maritime est sévère avec ceux qui la trahissent : l'assuré qui oublie volontairement de déclarer un envoi peut voir son contrat résilié, et devoir rembourser des indemnités déjà reçues."),
      ),
      section("avaries", "Avarie particulière, avarie commune",
        p("En langage maritime, une [[avarie]] est un dommage ou une dépense, pas seulement une panne. L'**avarie particulière** reste à la charge de celui qui la subit, et donc de son assureur. Les cartons volés de Nadia en sont une."),
        calcul("Quarante cartons manquants", "500 cartons assurés pour 235 400 DT. Franchise : 0,5 % de la valeur assurée.", [
          ["Part manquante", "40 ÷ 500", pct(0.08)], ["Dommage", "235 400 × 8 %", dt(MANQ)], ["Franchise", "235 400 × 0,5 %", `− ${dt(FR)}`], ["Indemnité", "18 832 − 1 177", dt(MANQ - FR), true],
        ]),
        p("L'[[avarie-commune]] est plus surprenante. Un navire prend feu ou s'échoue. Pour sauver l'ensemble, le capitaine fait jeter des conteneurs à la mer. Le propriétaire de ces conteneurs a perdu les siens pour sauver ceux des autres. La loi répond par une règle très ancienne : **tout le monde participe**."),
        loi("Un sacrifice volontaire, pour le salut de tous", "Code de commerce maritime, articles 255, 256 et 284", "code-commerce-maritime", "Il y a avarie commune quand un sacrifice ou une dépense est :", ["extraordinaire ;", "intentionnel et raisonnable ;", "engagé pour préserver d'un péril tous les biens de l'expédition."]),
        p("Chacun contribue en proportion de la valeur qu'il avait à bord. La marchandise sacrifiée contribue aussi, sinon son propriétaire sortirait de l'aventure mieux loti que les autres."),
        calcul("Qui paie les conteneurs jetés ?", "Navire : 8 000 000 DT. Marchandise A : 1 200 000. Marchandise B : 800 000, dont 300 000 jetés à la mer. Remorquage : 200 000.", [
          ["À partager", "300 000 + 200 000", dt(NAV.aPartager)], ["Valeurs qui contribuent", "8 + 1,2 + 0,8 millions", dt(NAV.masse)], ["Taux de contribution", "500 000 ÷ 10 000 000", pct(NAV.taux), true],
          ["Le navire paie", "8 000 000 × 5 %", dt(NAV.parts[0]!)], ["Le propriétaire de A paie", "1 200 000 × 5 %", dt(NAV.parts[1]!)], ["Le propriétaire de B doit", "800 000 × 5 %", dt(NAV.parts[2]!)], ["B reçoit donc", "300 000 − 40 000", dt(NAV.soldes[2]!), true],
        ], "A n'a rien perdu et paie pourtant 60 000 DT. Son assurance transport prend cette contribution en charge."),
        atelier("avarie", "Répartir une avarie commune", "Modifiez les valeurs à bord et le sacrifice."),
      ),
      section("quai", "Les bons gestes au déchargement",
        etapes("Du quai au règlement", { etapes: [
          { t: "Regarder avant de signer", x: "Compter les colis, vérifier le plomb, photographier.", c: "prix" },
          { t: "Écrire des réserves précises", x: "« 40 cartons manquants, plomb absent », et non « sous réserve de déballage ».", c: "prix" },
          { t: "Appeler le commissaire d'avaries", x: "Son rapport vaut expertise entre l'assuré et l'assureur.", c: "cie" },
          { t: "Réunir le dossier", x: "Facture, connaissement, liste de colisage, réserves, rapport.", c: "cie" },
          { t: "Laisser l'assureur se retourner", x: "Une fois l'assuré payé, il réclame au transporteur à sa place.", c: "cout" },
        ] }),
        p("Attention au délai. En assurance maritime, on agit en justice dans **un an**, et non deux comme pour les autres branches (code de commerce maritime, article 364)."),
        erreur("« Le transporteur est responsable, l'assurance ne sert à rien »", "On l'entend chez de nombreux importateurs.",
          ["Le transporteur rembourse tout", "Sa responsabilité est plafonnée, discutée, parfois exclue. Et il faut l'attaquer, souvent à l'étranger."],
          ["L'assureur paie, puis se débrouille", "C'est la subrogation du chapitre " + numero("contrat") + " : l'importateur est payé, le juriste de la compagnie fait le reste."]),
      ),
      section("credit", "L'assurance-crédit : vendre sans trembler",
        p("Un fabricant de Sfax expédie pour 120 000 DT d'huile d'olive à un client étranger, payable à 90 jours. Les 90 jours passent. Rien. Ce risque se couvre par l'[[assurance-credit]], dont la version la plus connue est l'assurance à l'exportation."),
        tableau("Deux familles de risques", ["", "Risque commercial", "Risque non commercial"], [
          ["**Qui ne paie pas ?**", "Une entreprise privée", "Une administration, ou une entreprise empêchée de payer"],
          ["**Pourquoi ?**", "Faillite, mauvaise foi, trésorerie vide", "Guerre, émeute, blocage des transferts, catastrophe naturelle"],
          ["**Article du code**", "105", "104"],
        ], { largeurs: [22, 36, 42] }),
        p("Avant de garantir, l'assureur étudie l'acheteur étranger et fixe une **limite** : le montant maximal qu'il accepte sur ce client. Il laisse toujours une part à la charge de l'exportateur. Un vendeur garanti à 100 % vendrait à n'importe qui."),
        calcul("La facture d'huile d'olive", "Facture : 120 000 DT, garantie à 80 %. Un an plus tard, l'assureur récupère 30 000 DT auprès de l'acheteur. Le contrat partage cette somme dans la même proportion.", [
          ["Indemnité", "120 000 × 80 %", dt(96_000), true], ["Part de l'exportateur sur la récupération", "30 000 × 20 %", dt(6_000)], ["L'exportateur a reçu", "96 000 + 6 000", dt(102_000)], ["Perte finale de l'exportateur", "120 000 − 102 000", dt(18_000), true],
        ], "Sans assurance, il aurait dû récupérer seul, et n'aurait eu au mieux que 30 000 DT."),
        p("Le plus précieux de cette assurance n'est pas l'indemnité. C'est le renseignement : quand l'assureur baisse une limite, il vous dit que votre client va mal, plusieurs mois avant l'impayé. En Tunisie, quatre compagnies pratiquent la branche et la COTUNACE, spécialisée, encaisse 65 % des primes. Un fonds public, le fonds de garantie des risques à l'exportation, réassure les risques non commerciaux."),
      ),
      section("agricole", "L'assurance agricole",
        p("La grêle dure dix minutes et peut détruire une année de travail. L'assurance agricole couvre surtout la grêle et l'incendie des récoltes, la mortalité du bétail et le matériel. Le calcul se fait à l'hectare."),
        calcul("Un verger grêlé", "10 hectares de pommiers assurés pour 4 000 DT l'hectare. L'expert estime la perte à 35 %. La franchise est de 10 points.", [
          ["Capital assuré", "10 × 4 000", dt(40_000)], ["Taux indemnisé", "35 % − 10 %", pct(0.25)], ["Indemnité", "40 000 × 25 %", dt(10_000), true],
        ], "L'expert passe souvent deux fois : juste après la grêle, puis avant la récolte."),
        p("Et la sécheresse ? Elle frappe tout le monde la même année : aucune mutualisation possible à l'échelle d'une région, comme on l'a vu au chapitre " + numero("risque") + ". Les compagnies privées la couvrent peu. L'État intervient par un fonds public d'indemnisation des dommages dus aux calamités naturelles, alimenté notamment par une taxe."),
        p("Une piste se développe dans le monde : l'assurance **indicielle**. On ne mesure plus la perte de chaque champ, mais la pluie, par satellite. En dessous d'un seuil fixé à l'avance, tous les assurés de la zone sont payés, sans expert. C'est rapide et peu coûteux, avec un défaut : l'indice peut dire « il a plu » alors que votre champ est sec."),
      ),
      section("chiffres", "Les trois branches en chiffres",
        p(`En ${tr.annee}, le transport a rapporté ${nb(tr.v, 0)} millions de dinars, le crédit ${nb(cr.v, 1)} et l'agricole ${nb(ag.v, 1)}. Au total, ${pct((tr.v + cr.v + ag.v) / tot.v, 1)} des primes du marché.`),
        colonnes("Le résultat technique du transport s'est effacé en deux ans", { alt: "Résultat technique du transport.", unite: "MD", dec: 1, items: T.technique.map((v, i) => ({ nom: String(2023 + i), v, c: "cie" as const })) }, { source: "Données réelles, en millions de dinars. FTUSA, rapport 2025." }),
        barres("L'agricole rend aux assurés plus de la moitié des primes, le transport un quart", { alt: "S/P des trois branches en 2025.", unite: "%", dec: 1, items: [{ nom: "Agricole", v: G.sp[2], c: "cout" }, { nom: "Crédit", v: C.sp[2], c: "cout" }, { nom: "Transport", v: T.sp[2], c: "cout" }] }, { source: "Données réelles, 2025, sinistres sur primes acquises. FTUSA, rapport 2025." }),
        p("Le transport semble très rentable, avec 24 DT de sinistres pour 100 DT de primes. Pourtant, son résultat technique n'atteint que 1,2 million de dinars : 53 millions sont partis en réassurance et 37 en frais. Un S/P bas ne prouve pas qu'une branche gagne de l'argent."),
        liste("**Transport** : il suit le commerce extérieur et le prix des marchandises.", "**Crédit** : très irrégulier, 72 % de S/P en 2023, 22 % en 2024, 43 % en 2025.", "**Agricole** : 93 % en 2023, 44 % en 2024, 53 % en 2025. La météo décide."),
      ),
    ],
    essentiel: [
      "Une marchandise importée s'assure en Tunisie, pour sa facture, son fret et 10 % en plus.",
      "Sans réserves écrites au déchargement, la preuve disparaît.",
      "Avarie commune : chacun contribue selon sa valeur à bord, même celui qui n'a rien perdu.",
      "Assurance maritime : un an pour agir en justice.",
      "L'assurance-crédit laisse toujours une part à l'exportateur, et le prévient avant l'impayé.",
      "La sécheresse touche tout le monde en même temps : elle relève surtout d'un fonds public.",
    ],
    exercices: [
      exo("La valeur assurée", "Une machine est facturée 85 000 DT, avec 5 000 DT de fret. Quelle valeur faut-il assurer, avec 10 % en plus ?", [["Valeur", 99_000, "DT"]], `(85 000 + 5 000) × 1,10 = **${dt(99_000)}**.`),
      exo("La contribution", "Un navire et sa cargaison valent ensemble 20 000 000 DT. Le sacrifice et les dépenses atteignent 600 000 DT. Votre marchandise vaut 500 000 DT et est intacte. Combien devez-vous ?", [["Contribution", 15_000, "DT"]], `600 000 ÷ 20 000 000 = 3 %. 500 000 × 3 % = **${dt(15_000)}**.`),
      exo("La marchandise jetée", "Dans le même navire, une marchandise de 400 000 DT a été entièrement jetée à la mer. Que reçoit son propriétaire, contribution déduite ?", [["Somme reçue", 388_000, "DT"]], `Sa contribution : 400 000 × 3 % = 12 000. 400 000 − 12 000 = **${dt(388_000)}**.`),
      exo("L'impayé", "Une facture de 50 000 DT est garantie à 85 %. L'acheteur fait faillite et rien n'est récupéré. Quelle est la perte de l'exportateur ?", [["Perte", 7_500, "DT"]], `Indemnité : 42 500. 50 000 − 42 500 = **${dt(7_500)}**.`),
      exo("La grêle", "6 hectares de vigne assurés pour 5 000 DT l'hectare, perte de 60 %, franchise de 10 points. Quelle est l'indemnité ?", [["Indemnité", 15_000, "DT"]], `6 × 5 000 = 30 000. 30 000 × (60 % − 10 %) = **${dt(15_000)}**.`),
    ],
    sources: [
      source("Transport maritime et avaries", "code de commerce maritime, articles 255 à 291 et 305 à 364", "reglementation/code-commerce-maritime"),
      source("Assurance des importations", "loi n° 80-88, article 30, et décret n° 81-1596", "reglementation/loi-1980-88-art30"),
      CODE("articles 101 à 109"),
      source("Calamités agricoles", "loi n° 2017-66, article 17, modifiée par la loi n° 2024-48", "reglementation/loi-2024-48-art1"),
      source("Chiffres des branches", "FTUSA, rapport 2025"),
    ],
  });
}
