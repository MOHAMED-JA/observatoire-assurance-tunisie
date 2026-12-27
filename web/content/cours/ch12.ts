/** Chapitre 12 : l'assurance vie. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, calcul, chapitre, CODE, colonnes, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { BRANCHE25 } from "@/lib/cours/secteur2025";
import { actualiser, deces, epargne, l, primesPures, provisions, rente, restantDu } from "@/lib/cours/viager";
import { deduireVie } from "@/lib/cours/agence";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const V = BRANCHE25.vie;
const C = { age: 40, duree: 5, taux: 0.04, capital: 100_000 };
const PP = primesPures(C), PM = provisions(C), e = (x: number) => dt(Math.round(x));
const EP = epargne({ versement: 1_200, frais: 0.03, taux: 0.05, ans: 8 });
const PR = restantDu(50_000, 0.09, 10), RE = rente(100_000, 60, 0.04);
const a1 = PM.annees[1]!, a2 = PM.annees[2]!, q41 = deces(41) / l(41);

const F1 = deduireVie(40_000, 3_000), F2 = deduireVie(40_000, 25_000);
if (F1.gain !== 990 || F2.avec !== 4_297.5) throw new Error("Chapitre 12 : l'impôt ne correspond plus au texte.");

export function vie(m: Marche) {
  const primes = m.dernier("primes_nettes_marche.vie"), tot = m.dernier("primes_nettes_marche.total");
  const pm = [...m.vie.filter((a) => a.annee < 2025 && a.valeurs.provision_mathematique != null).map((a) => ({ annee: a.annee, v: a.valeurs.provision_mathematique! })), { annee: 2025, v: V.provisionMathematique[2] }];
  return chapitre("vie", {
    chapeau: "Ici, on ne répare rien. On promet une somme, à une date ou à un événement, et on calcule aujourd'hui ce qu'il faut mettre de côté pour tenir parole dans vingt ans.",
    objectifs: ["choisir entre décès, épargne et retraite ;", "lire une table de mortalité ;", "calculer une valeur actuelle et une prime pure ;", "suivre une provision mathématique année après année ;", "expliquer rachat et réduction ;", "calculer une économie d'impôt et son retour en cas de rachat."],
    ouverture: {
      titre: "Deux signatures à la banque",
      blocs: [
        p("Karim a 40 ans, une épouse, deux enfants et, depuis ce matin, un crédit de 50 000 DT. Le banquier lui tend un dernier formulaire. « L'assurance du prêt. Si vous mourez, elle rembourse la banque. » Karim signe sans lire. Tout le monde signe sans lire."),
        p("Le soir, sa sœur, qui travaille dans une compagnie, l'appelle. « Ton prêt est couvert, très bien. Et tes enfants ? Et ta retraite ? » Elle lui parle d'un second contrat, où chaque mois quelques dizaines de dinars s'accumulent."),
        p("Un mot, « assurance vie », désigne les deux contrats. Ils n'ont presque rien en commun. Le premier paie si Karim meurt. Le second paie surtout s'il vit."),
      ],
      note: FICTIF,
    },
    sections: [
      section("familles", "Trois promesses différentes",
        tableau("Les grandes familles de contrats", ["Contrat", "La compagnie paie…", "Pour qui ?"], [
          ["**[[temporaire-deces|Temporaire décès]]**", "un capital, si l'assuré meurt avant une date", "Emprunteur, parent de jeunes enfants"],
          ["**[[capital-differe|Capital différé]]**", "un capital, si l'assuré est vivant à une date", "Projet daté : études, départ à la retraite"],
          ["**Mixte**", "un capital dans les deux cas", "Celui qui veut protéger **et** épargner"],
          ["**[[capitalisation|Capitalisation]]**", "l'épargne accumulée, sans lien avec la vie de l'assuré", "Épargnant, entreprise"],
          ["**[[rente|Rente viagère]]**", "une somme chaque mois, tant que l'assuré vit", "Retraité"],
        ], { largeurs: [27, 42, 31] }),
        p("Quatre personnes apparaissent au contrat, et les confondre coûte cher. Le **souscripteur** signe et paie. L'**assuré** est celui dont la vie ou la mort déclenche le paiement. Le **bénéficiaire** reçoit l'argent. L'assureur le verse. Karim peut être à la fois souscripteur et assuré ; il ne sera jamais le bénéficiaire de son propre décès."),
        loi("Le bénéficiaire a un droit propre", "Code des assurances, articles 38 à 40", "code-assurances", undefined, ["La somme va directement à la personne désignée, sans passer par la succession.", "On peut désigner « mon conjoint », « mes enfants nés ou à naître » ou « mes héritiers », sans donner de noms.", "Sans bénéficiaire désigné, le capital rejoint la succession.", "Celui qui provoque volontairement la mort de l'assuré n'a droit à rien."]),
        h3("L'assurance du crédit"),
        p("Dans ce contrat, le capital assuré diminue avec la dette. Si Karim meurt la quatrième année, l'assureur rembourse à la banque ce qui reste, et rien de plus."),
        lignes("Le capital garanti suit la dette : 50 000 DT au départ, rien après dix ans", { alt: "Capital restant dû du prêt de Karim.", unite: "DT", dec: 0, axe: "Année du prêt", x: PR.soldes.map((_, i) => i), series: [{ nom: "Capital restant dû", c: "prix", v: PR.soldes.map((x) => Math.round(x)) }] }, { source: "Exemple fictif : 50 000 DT sur dix ans à 9 %, dix annuités égales." }),
        p("La loi impose à l'organisme prêteur de remettre une notice qui résume les garanties et les exclusions (article 43). Lisez-y deux lignes : l'invalidité est-elle couverte ? Faut-il un questionnaire de santé ?"),
      ),
      section("table", "La table de mortalité",
        p("Personne ne sait quand Karim mourra. Mais sur 100 000 hommes de 40 ans, on sait à peu près combien seront vivants l'an prochain. Une [[table-mortalite]] donne ce compte, âge par âge. C'est l'outil de base de tous les calculs qui suivent."),
        tableau("Extrait d'une table d'école", ["Âge", "Vivants", "Décès dans l'année", "Probabilité de décès"], [40, 41, 42, 43, 44, 45, 60, 80].map((x) => [`${x} ans`, nb(l(x)), nb(deces(x)), pct(deces(x) / l(x), 3)]), { droite: [1, 2, 3], note: "Table construite pour ce cours. Les compagnies tunisiennes utilisent les tables admises par la réglementation, TM 99 et TV 99." }),
        calcul("Lire la table", "Deux questions que l'on se pose sans cesse.", [
          [`Mourir à 40 ans`, `${nb(deces(40))} ÷ ${nb(l(40))}`, pct(deces(40) / l(40), 3)], ["Être vivant à 45 ans, quand on en a 40", `${nb(l(45))} ÷ ${nb(l(40))}`, pct(l(45) / l(40), 3), true],
        ], "On divise toujours par le nombre de vivants à l'âge de départ."),
        lignes("Sur 100 000 personnes de 40 ans, combien sont encore là ?", { alt: "Courbe de survie de la table d'école.", unite: "", dec: 0, axe: "Âge", x: Array.from({ length: 13 }, (_, i) => 40 + 5 * i), series: [{ nom: "Vivants", c: "cie", v: Array.from({ length: 13 }, (_, i) => l(40 + 5 * i)) }] }, { source: "Table d'école du cours." }),
        p("Une table qui sous-estime la mortalité ruine l'assureur en décès. Une table qui la surestime le ruine en rente, puisqu'il paie plus longtemps que prévu. Voilà pourquoi la profession utilise des tables distinctes selon le contrat : TM pour le décès, TV pour la vie."),
      ),
      section("actuelle", "Un dinar demain vaut moins qu'un dinar aujourd'hui",
        p(`Placez 1 000 DT à 4 %. Dans cinq ans, vous aurez 1 000 × 1,04 × 1,04 × 1,04 × 1,04 × 1,04 = ${dt(Math.round(1000 * 1.04 ** 5 * 1000) / 1000)}. Dans l'autre sens, combien faut-il placer aujourd'hui pour toucher 1 000 DT dans cinq ans ? Cette somme s'appelle la [[valeur-actuelle]].`),
        formule("Valeur actuelle", "÷", "somme", "(1 + taux) puissance années"),
        calcul("Deux sommes, deux dates", "Taux : 4 %.", [
          ["100 000 DT dans 1 an", "100 000 ÷ 1,04", e(actualiser(100_000, 0.04, 1))], ["100 000 DT dans 5 ans", `100 000 ÷ ${nb(1.04 ** 5, 5)}`, e(actualiser(100_000, 0.04, 5))], ["100 000 DT dans 20 ans", `100 000 ÷ ${nb(1.04 ** 20, 5)}`, e(actualiser(100_000, 0.04, 20)), true],
        ], "Résultats arrondis au dinar. À vingt ans, plus de la moitié de la promesse est payée par les intérêts."),
        p("Ce taux s'appelle le taux technique. La réglementation tunisienne le plafonne : un taux garanti trop généreux fait vendre aujourd'hui et met la compagnie en danger pendant vingt ans."),
      ),
      section("prime", "Calculer la prime pure",
        p("Tout est prêt. On combine les deux outils : la table donne la **probabilité** de payer, le taux donne la **valeur actuelle** du paiement. On multiplie, puis on additionne toutes les années."),
        h3("La garantie décès"),
        p("Karim veut laisser 100 000 DT s'il meurt dans les cinq ans. On suppose le capital versé à la fin de l'année du décès."),
        tableau("Prix d'une garantie décès de cinq ans", ["Année", "Décès sur 100 000", "Valeur actuelle de 100 000 DT", "Coût pour Karim"], [
          ...PP.annees.map((a) => [String(a.k), nb(a.deces), nb(Math.round(actualiser(C.capital, C.taux, a.k))), nb(a.valeur, 2)]),
          ["Total", nb(l(40) - l(45)), "", nb(PP.deces, 2)],
        ], { droite: [1, 2, 3], total: true, note: "Coût d'une année : décès ÷ 100 000 × valeur actuelle. En dinars, sans frais ni marge ; total calculé avant arrondi." }),
        p(`Un versement unique de ${dt(Math.round(PP.deces))} suffit donc, avant les frais. C'est peu : à 40 ans, le risque est faible et la durée courte.`),
        h3("La garantie vie"),
        calcul("100 000 DT à 45 ans, si Karim est vivant", "Même taux, même table.", [
          ["Probabilité d'être vivant", `${nb(l(45))} ÷ ${nb(l(40))}`, pct(l(45) / l(40), 3)], ["Valeur actuelle", "dans 5 ans, à 4 %", e(actualiser(C.capital, C.taux, 5))], ["Prime unique pure", "les deux multipliées", e(PP.vie), true],
        ], `Protéger coûte ${e(PP.deces)}, épargner coûte ${e(PP.vie)}. Ce ne sont pas les mêmes produits.`),
        h3("Payer chaque année"),
        p("Peu de gens versent tout d'un coup. On étale la prime, mais avec une précaution : si Karim meurt la deuxième année, il ne paiera pas les suivantes. On divise donc par la valeur actuelle de « 1 DT par an tant qu'il est vivant »."),
        calcul("De la prime unique à la prime annuelle", "Contrat mixte : décès et vie réunis.", [
          ["Prime unique", `${nb(Math.round(PP.deces))} + ${nb(Math.round(PP.vie))}`, e(Math.round(PP.deces) + Math.round(PP.vie))], ["Valeur de 1 DT par an", "cinq versements, au début de chaque année", nb(PP.annuite, 5)], ["Prime annuelle pure", `${nb(Math.round(PP.deces) + Math.round(PP.vie))} ÷ ${nb(PP.annuite, 5)}`, e(PP.primeMixte), true],
        ]),
        atelier("vie", "Le prix d'une promesse", "Changez l'âge, la durée et le taux : lequel compte le plus ?"),
      ),
      section("pm", "La provision mathématique",
        p("Chaque année, la compagnie encaisse une prime, ajoute des intérêts et paie les décès de l'année. Ce qui reste appartient aux assurés. On l'inscrit au passif sous le nom de [[pm]]. C'est la dette de la compagnie envers eux."),
        formule("Provision", "÷", "[(ancienne + prime) × (1 + taux) − décès]", "survie"),
        calcul("Les deux premières années de Karim", `Prime annuelle pure : ${e(PM.prime)}. Le calcul se fait pour un assuré, au dinar près.`, [
          ["Année 1 : prime et intérêts", `${nb(Math.round(PM.prime))} × 1,04`, e(PM.prime * 1.04)], ["Part du capital décès", `${pct(deces(40) / l(40), 3)} de 100 000`, `− ${e(a1.deces)}`], ["Partage entre les vivants", `÷ ${nb(1 - deces(40) / l(40), 5)}`, e(a1.pm), true],
          ["Année 2 : provision, prime, intérêts", `(${nb(Math.round(a1.pm))} + ${nb(Math.round(PM.prime))}) × 1,04`, e((a1.pm + PM.prime) * 1.04)], ["Part du capital décès", `${pct(q41, 3)} de 100 000`, `− ${e(a2.deces)}`], ["Partage entre les vivants", `÷ ${nb(1 - q41, 5)}`, e(a2.pm), true],
        ], "La part du capital décès est la probabilité de décès de l'année × 100 000. La survie est ce qui manque pour arriver à 1. Un écart d'un dinar vient des arrondis."),
        colonnes("La provision monte jusqu'au capital promis", { alt: "Provision mathématique à la fin de chaque année.", unite: "DT", dec: 0, axe: "Fin de l'année", items: PM.annees.slice(1).map((a) => ({ nom: String(a.annee), v: Math.round(a.pm), c: "cie" as const })) }, { source: "Contrat mixte de Karim, sans frais. La cinquième année, la provision atteint exactement 100 000 DT." }),
        p("Ce graphique est la meilleure preuve que le calcul est juste : au terme, la provision est égale à la promesse. Si elle était plus basse, la compagnie ne pourrait pas payer."),
      ),
      section("sortir", "Racheter, réduire, attendre",
        p("La vie change. Que se passe-t-il si Karim ne peut plus payer ? Contrairement à l'automobile, l'assureur ne peut pas lui réclamer les primes."),
        loi("Trois issues prévues par la loi", "Code des assurances, articles 41 et 42", "code-assurances", undefined, ["**[[rachat|Rachat]]** : l'assuré récupère son épargne. La compagnie ne peut pas refuser.", "**[[reduction|Réduction]]** : il cesse de payer, le contrat continue avec un capital plus petit, dès lors que trois primes annuelles ont été payées.", "Une temporaire décès ne donne droit ni à l'un ni à l'autre : elle n'a pas constitué d'épargne."]),
        colonnes(`Huit ans d'épargne à 1 200 DT par an donnent ${nb(Math.round(EP.soldes[7]!))} DT`, { alt: "Épargne accumulée.", unite: "DT", dec: 0, axe: "Fin de l'année", items: EP.soldes.map((v, i) => ({ nom: String(i + 1), v: Math.round(v), c: "prix" as const })) }, { source: "Exemple fictif : 3 % de frais sur chaque versement, 5 % d'intérêts par an, versement en début d'année." }),
        p(`Karim verse ${dt(EP.verse)} en huit ans. Les frais prennent ${dt(EP.verse - EP.net * 8)}, les intérêts en rapportent ${e(EP.soldes[7]! - EP.net * 8)}. Regardez la première année : ${e(EP.soldes[0]!)} pour ${dt(1_200)} versés, à peine le montant de départ. Partir tôt coûte cher.`),
        erreur("Racheter pour acheter une voiture", "« J'ai 6 000 DT qui dorment, je les reprends. »",
          ["C'est mon argent, je ne perds rien", "Avant huit ans, l'avantage fiscal peut être repris, et les frais des premiers versements sont perdus."],
          ["Je demande d'abord une avance", "Vérifiez toutefois son traitement fiscal : avant terme, elle peut avoir le même effet qu'un rachat."]),
      ),
      section("fiscalite", "L'impôt : ce que l'État donne, et peut reprendre",
        p("L'État encourage l'épargne longue. Il ne verse pas d'argent : il **oublie** une partie de votre revenu au moment de calculer l'impôt. Les primes d'assurance vie se déduisent du revenu imposable."),
        loi("Les conditions", "Code de l'impôt sur le revenu, article 39, édition 2026", "code-irpp-is", undefined, [
          "Un contrat d'assurance vie ou de capitalisation, classique ou takaful.",
          "Une épargne d'**au moins huit ans** au profit de l'assuré, de son conjoint, de ses parents ou de ses enfants ; ou un capital décès au profit de ces mêmes proches.",
          "Une déduction de **100 000 DT par an** au maximum.",
          "Un **impôt minimum** : on paie au moins 45 % de l'impôt calculé sans la déduction.",
        ]),
        tableau("Le barème de l'impôt sur le revenu", ["Part du revenu annuel", "Taux"], [["Jusqu'à 5 000 DT", "0 %"], ["De 5 000 à 10 000", "15 %"], ["De 10 000 à 20 000", "25 %"], ["De 20 000 à 30 000", "30 %"], ["De 30 000 à 40 000", "33 %"], ["De 40 000 à 50 000", "36 %"], ["De 50 000 à 70 000", "38 %"], ["Au-delà de 70 000", "40 %"]], { droite: [1], note: "Article 44 du code, revenus gagnés depuis le 1er janvier 2025. Les exemples ignorent la contribution sociale de solidarité." }),
        p("Le barème se lit par tranches. Celui qui gagne 40 000 DT ne paie pas 33 % sur tout : seulement sur les 10 000 derniers dinars. La déduction efface justement les derniers dinars, **les plus taxés**."),
        calcul("Karim verse 3 000 DT dans l'année", "Son revenu imposable est de 40 000 DT.", [["Impôt sans contrat", "barème sur 40 000", dt(F1.sans)], ["Impôt avec contrat", "barème sur 37 000", dt(F1.calcule)], ["Impôt minimum", "9 550 × 45 %", dt(F1.minimum)], ["Économie d'impôt", "9 550 − 8 560", dt(F1.gain), true], ["Effort réel", "3 000 − 990", dt(3_000 - F1.gain)]], "Une épargne de 3 000 DT lui coûte 2 010 DT. Le minimum ne joue pas : 8 560 dépasse 4 297,500."),
        calcul("Et s'il versait 25 000 DT ?", "Même revenu de 40 000 DT.", [["Impôt calculé", "barème sur 15 000", dt(F2.calcule)], ["Impôt minimum", "9 550 × 45 %", dt(F2.minimum)], ["Impôt à payer", "le plus élevé des deux", dt(F2.avec), true], ["Économie d'impôt", "9 550 − 4 297,500", dt(F2.gain)]], "Au-delà d'un certain montant, verser plus ne réduit plus l'impôt. C'est le rôle du minimum."),
        h3("Sortir avant huit ans"),
        p("Le rachat reste un droit. Mais le contrat n'a pas tenu sa durée, alors l'État reprend son cadeau."),
        tableau("Le rachat et l'impôt", ["Quand rachète-t-on ?", "Impôt économisé", "Pénalités de retard"], [["Avant 5 ans", "À rendre", "À payer"], ["Entre 5 et 8 ans", "À rendre", "Aucune"], ["À tout moment, après un événement imprévisible défini par la loi", "À rendre", "Aucune"], ["Après 8 ans", "Acquis", "Aucune"]], { largeurs: [48, 26, 26], note: "Code de l'impôt sur le revenu, article 39." }),
        p("Avant de payer un rachat anticipé, la compagnie doit recevoir une **attestation du contrôle fiscal** prouvant que l'assuré a régularisé sa situation. Si elle l'oublie, elle devient responsable de l'impôt **avec lui**. Une pièce manquante peut donc coûter cher au gestionnaire du dossier."),
        liste("**Au terme**, les sommes versées par un contrat qui respecte ces conditions sont exonérées d'impôt sur le revenu (article 38).", "**Le salarié** peut demander à son employeur d'en tenir compte chaque mois sur la fiche de paie.", "**La prime** ne supporte aucune TUA."),
        atelier("fiscvie", "Calculez votre économie d'impôt", "Augmentez les primes jusqu'à ce que l'impôt minimum bloque l'économie."),
      ),
      section("rente", "Transformer un capital en revenu",
        p("À 60 ans, un capital inquiète : comment le faire durer sans savoir combien de temps on vivra ? La rente viagère répond à cette question. La compagnie prend le capital et paie jusqu'au décès, qu'il survienne à 63 ou à 98 ans."),
        calcul("100 000 DT à 60 ans", "Table d'école, taux de 4 %, rente payée en fin d'année.", [["Valeur de 1 DT par an, à vie", "somme des paiements probables, actualisés", nb(RE.diviseur, 4)], ["Rente annuelle pure", `100 000 ÷ ${nb(RE.diviseur, 4)}`, e(RE.rente), true]], "Ceux qui vivent longtemps sont payés par ceux qui partent tôt : c'est encore de la mutualisation."),
      ),
      section("marche", "La vie, moteur du marché tunisien",
        p(`En ${primes.annee}, la vie a encaissé ${nb(primes.v, 1)} millions de dinars, soit ${pct(primes.v / tot.v, 0)} des primes du marché. Ses provisions mathématiques représentent la moitié de toutes les provisions techniques du secteur.`),
        lignes(`Les provisions mathématiques ont été multipliées par ${nb(Math.round(pm.at(-1)!.v / pm[0]!.v))} depuis ${pm[0]!.annee}`, { alt: "Provision mathématique vie.", unite: "MD", dec: 0, x: pm.map((x) => x.annee), series: [{ nom: "Provisions mathématiques", c: "cie", v: pm.map((x) => x.v) }] }, { source: "Données réelles, en millions de dinars. FTUSA, rapports annuels." }),
        reel("Un résultat qui vient des placements", "Branche vie, 2025, en millions de dinars.", [
          ["Solde de souscription", "primes − prestations et provisions", `− ${nb(-V.souscription, 1)}`], ["Frais", "commissions et gestion", `− ${nb(V.frais, 1)}`], ["Produits financiers", "placement de l'épargne", `+ ${nb(V.financier, 1)}`], ["Réassurance", "solde des cessions", `− ${nb(-V.reassurance, 1)}`], ["Résultat technique", "somme des quatre lignes", nb(V.technique[2], 1), true],
        ], "Un solde de souscription proche de zéro est normal : presque toute la prime est mise en réserve pour l'assuré."),
        liste("**La banque** est le premier canal de vente : le crédit amène l'assurance décès, le compte amène l'épargne.", "**Le taux d'intérêt** fait vivre la branche ; sa baisse brutale serait son principal danger.", "**La marge de progrès** reste grande : le chapitre " + numero("maghreb") + " compare la Tunisie à ses voisins."),
      ),
    ],
    essentiel: [
      "Décès, vie, mixte, capitalisation, rente : cinq promesses, cinq prix.",
      "Probabilité (table) × valeur actuelle (taux), additionnées année par année : voilà une prime pure.",
      "La provision mathématique est une dette envers les assurés ; au terme, elle égale le capital promis.",
      "Le rachat est un droit, sauf pour la temporaire décès.",
      "Avantage fiscal : jusqu'à 100 000 DT déduits par an, pour huit ans d'épargne au moins. L'impôt ne descend jamais sous 45 %.",
      "Désigner un bénéficiaire évite que le capital passe par la succession.",
    ],
    exercices: [
      exo("La table", `Avec le tableau 12.2, quelle est la probabilité qu'une personne de 42 ans soit vivante à 45 ans ? Arrondissez à deux décimales.`, [["Probabilité", Math.round((l(45) / l(42)) * 10000) / 100, "%"]], `${nb(l(45))} ÷ ${nb(l(42))} = **${pct(l(45) / l(42), 2)}**.`),
      exo("La valeur actuelle", "On vous promet 10 816 DT dans deux ans. Le taux est de 4 %. Quelle est la valeur actuelle ?", [["Valeur actuelle", 10_000, "DT"]], `10 816 ÷ (1,04 × 1,04) = 10 816 ÷ 1,0816 = **${dt(10_000)}**.`),
      exo("Une garantie d'un an", "Sur 100 000 assurés du même âge, 200 meurent dans l'année. Capital : 52 000 DT, payé en fin d'année. Taux : 4 %. Quelle est la prime pure ?", [["Prime pure", 100, "DT"]], `52 000 ÷ 1,04 = 50 000. 50 000 × 200 ÷ 100 000 = **${dt(100)}**.`),
      exo("Une année de provision", "Provision au début de l'année : 9 000 DT. Prime : 1 000 DT. Taux : 5 %. On néglige les décès. Quelle est la provision en fin d'année ?", [["Provision", 10_500, "DT"]], `(9 000 + 1 000) × 1,05 = **${dt(10_500)}**.`),
      exo("L'économie d'impôt", "Revenu imposable : 30 000 DT. Primes d'assurance vie de l'année : 4 000 DT. Le contrat respecte les conditions. Quel est l'impôt sans contrat ? Et l'économie ?", [["Impôt sans contrat", 6_250, "DT"], ["Économie", 1_200, "DT"]], "De 5 000 à 10 000 DT, à 15 % : 750 DT.", "De 10 000 à 20 000 DT, à 25 % : 2 500 DT.", `De 20 000 à 30 000 DT, à 30 % : 3 000 DT. Total : **${dt(6_250)}**.`, `Les 4 000 DT déduits étaient tous taxés à 30 % : **${dt(1_200)}**. Le minimum, 6 250 × 45 % = 2 812,500, n'est pas atteint.`),
      exo("Racheter ou non ?", "Ameni a payé deux primes annuelles d'un contrat mixte. Elle ne peut plus payer. La loi lui garantit-elle la réduction ? Combien de primes annuelles lui manque-t-il ?", [["Primes manquantes", 1, ""]], "Non : l'article 41 exige au moins trois primes annuelles. Il lui en manque **une**. Le rachat, lui, doit être accordé si elle le demande."),
    ],
    sources: [
      CODE("articles 34 à 47"),
      source("Provisions mathématiques, table et taux", "arrêté du 27 février 2001, articles 3 à 8", "reglementation/arrete-2001-02-27-art1"),
      source("Notes techniques des contrats vie", "règlement du CGA n° 4-2018", "reglementation/reglement-2018-4"),
      source("Déduction, rachat, barème", "code de l'IRPP et de l'IS, édition 2026, articles 38, 39 et 44", "reglementation/code-irpp-is"),
      source("Avantage fiscal", "notes communes n° 1/2021 et n° 20 sur la loi n° 2017-66", "reglementation/note-commune-1-loi-2020-46"),
      source("Chiffres de la branche", "FTUSA, rapports annuels, chapitre vie", "vie"),
      source("Table de mortalité du chapitre", "construite pour le cours ; elle ne doit pas servir à tarifer"),
    ],
  });
}
