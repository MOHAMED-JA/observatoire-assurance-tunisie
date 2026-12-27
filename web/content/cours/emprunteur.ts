/** Chapitre sur l'assurance emprunteur. Table de mortalité d'école (chapitre vie) ; formulaires FTUSA de la convention « temporaire décès ». */
import { atelier, barres, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { emprunteur as assurer } from "@/lib/cours/metier";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const PRET = 120_000, TAUX = 0.1, ANS = 20, AGE = 35, FRAIS = 0.25;
const W = assurer({ pret: PRET, taux: TAUX, ans: ANS, age: AGE });
const d0 = (x: number) => dt(x, 0);
const DU8 = W.soldes[7]!, facteur = W.annuite / PRET, sup = W.unique * facteur;
/** Prix, frais compris, de ce qui reste à couvrir au début de l'année k. */
const RESTE = (k: number) => { const s = W.annees.slice(k - 1); let vie = 1, v = 0; s.forEach((a, i) => { v += (a.du * a.q * vie) / 1.04 ** (i + 1); vie *= 1 - a.q; }); return v / (1 - FRAIS); };
const R11 = RESTE(11);
if (Math.round(W.annuite) !== 14_095 || Math.round(DU8) !== 100_123 || Math.round(W.unique) !== 2_591 || Math.round(sup) !== 304) throw new Error("Emprunteur : les exemples ne correspondent plus au texte.");
const X = Array.from({ length: ANS + 1 }, (_, k) => k), LIN = X.map((k) => PRET * (1 - k / ANS));
const AGES = [25, 30, 35, 40, 45, 50].map((a) => [a, assurer({ pret: PRET, taux: TAUX, ans: ANS, age: a }).unique] as const);

export function emprunteur() {
  return chapitre("emprunteur", {
    chapeau: "On signe un crédit en une heure et on le rembourse pendant vingt ans. L'assurance emprunteur répond à une question que personne n'aime poser à la banque : et si je ne suis plus là pour payer ?",
    objectifs: ["expliquer qui est protégé, la banque ou la famille ;", "lire une courbe de capital restant dû ;", "calculer le prix d'une assurance de prêt, année par année ;", "choisir une quotité pour un couple ;", "distinguer décès, invalidité et incapacité ;", "poser les bonnes questions avant un remboursement anticipé."],
    ouverture: {
      titre: "L'appartement de Walid et Emna",
      blocs: [
        p("Walid a 35 ans. Avec Emna, il achète un appartement à Sousse. La banque prête 120 000 DT sur vingt ans, à 10 %. Dans la pile de papiers, un formulaire de deux pages demande sa taille, son poids et ses maladies passées. Il le remplit vite, sans y penser."),
        p("Huit ans plus tard, Walid meurt d'un accident. Emna ouvre le dossier du crédit, la peur au ventre. Il reste 100 123 DT à payer. Son salaire n'y suffirait pas."),
        p("La compagnie règle les 100 123 DT à la banque. L'appartement reste à Emna et aux enfants. Les deux pages remplies à la hâte étaient les plus importantes de la pile."),
      ],
      note: "Personnages et montants fictifs. Tous les calculs du chapitre reprennent ce prêt.",
    },
    sections: [
      section("trois", "Une dette, trois intéressés",
        p(`Le chapitre ${numero("vie")} a présenté la [[temporaire-deces]] : un capital versé si la personne meurt pendant une durée fixée. L'assurance emprunteur en est une cousine, avec deux particularités. Le capital garanti baisse chaque année. Et le bénéficiaire est d'abord la banque.`),
        tableau("Qui gagne quoi", ["Qui", "Son rôle", "Ce que l'assurance lui apporte"], [
          ["La banque", "elle prête, puis elle est payée", "elle récupère son argent sans procès ni saisie"],
          ["L'emprunteur", "il est l'assuré : le contrat repose sur sa vie", "il s'endette sans exposer les siens"],
          ["La famille", "elle hérite du logement", "elle hérite du logement sans la dette"],
          ["La compagnie", "elle reçoit la prime", "un risque étalé sur des milliers de prêts"],
        ], { largeurs: [18, 38, 44] }),
        p("Le code des assurances n'oblige pas l'emprunteur à prendre cette garantie. C'est la banque qui la demande, dans le contrat de prêt. Elle passe souvent par un accord signé d'avance avec une compagnie : une convention cadre. La loi protège alors l'emprunteur sur un point précis."),
        loi("La notice que la banque doit vous remettre", "Code des assurances, article 43", "code-assurances", "Celui qui propose une assurance à son propre profit, par une convention cadre, remet à l'assuré une notice. Elle indique au moins :", ["le nom et l'adresse de l'assureur ;", "la durée de l'assurance ;", "les risques couverts ;", "les risques exclus."]),
        p("Gardez cette notice avec le titre de propriété. Le jour où elle servira, ce n'est pas vous qui la chercherez."),
      ),
      section("restant", "Le capital restant dû : une pente qui tarde à descendre",
        def("capital-restant-du", "Ce que l'emprunteur doit encore à la banque à une date donnée, sans compter les intérêts futurs. C'est ce montant que l'assurance rembourse."),
        p("Walid paie la même somme chaque année. Au début, presque tout part en intérêts. La dette ne bouge guère. Puis le mouvement s'inverse."),
        calcul("La première année de Walid", "Pour simplifier, le prêt se rembourse une fois par an.", [
          ["Paiement de l'année", "calcul de la banque", d0(W.annuite)], ["Part des intérêts", "120 000 × 10 %", "12 000 DT"], ["Part qui réduit la dette", "14 095 − 12 000", "2 095 DT"], ["Reste dû après un an", "120 000 − 2 095", "117 905 DT", true],
        ], "Il a payé 14 095 DT, et sa dette n'a baissé que de 2 095 DT. Rien d'anormal : c'est le prix du temps."),
        lignes("À mi-chemin, il reste encore plus de 70 % de la dette", { alt: "Capital restant dû du prêt de Walid, selon deux modes de remboursement.", unite: "DT", dec: 0, axe: "Années écoulées", min: 0, x: X, series: [{ nom: "Paiements égaux chaque année", c: "cout", v: W.soldes }, { nom: "Capital remboursé en parts égales", c: "cie", tirets: true, v: LIN }] }, { note: `Prêt de 120 000 DT à 10 % sur 20 ans. Après 10 ans : ${nb(W.soldes[10]!, 0)} DT avec des paiements égaux, 60 000 DT avec des parts égales de capital.` }),
        p("Le formulaire de la profession distingue ces deux cas. Il parle de dégressivité « linéaire » et de dégressivité « non linéaire », ou remboursement constant. Cocher la mauvaise case change la somme garantie. Si l'assureur croit la dette à 60 000 DT quand elle est à 86 609 DT, la famille devra trouver la différence."),
      ),
      section("prix", "Calculer le prix, année par année",
        p("Chaque année, la compagnie prend un risque simple : payer ce qui reste dû, si l'assuré meurt cette année-là."),
        formule("Prime pure d'une année", "×", "capital restant dû", "probabilité de décès dans l'année"),
        tableau("Le risque de Walid, à cinq moments du prêt", ["Année", "Âge", "Capital restant dû", "Décès pour 1 000", "Prime pure"], [1, 5, 10, 15, 20].map((k) => { const a = W.annees[k - 1]!; return [`${k}`, `${a.age} ans`, nb(a.du, 0), nb(a.q * 1000, 2), nb(a.prime, 0)]; }), { droite: [2, 3, 4], note: "Montants en dinars. Table de mortalité d'école du chapitre sur l'assurance vie, et non une table officielle." }),
        colonnes("Deux forces se battent : l'âge monte, la dette descend", { alt: "Prime pure de chaque année du prêt.", unite: "DT", dec: 0, axe: "Prime pure par année du prêt", items: W.annees.map((a) => ({ nom: `${a.annee}`, v: a.prime, c: a.annee === 12 || a.annee === 13 ? "cout" as const : "prix" as const })) }, { note: "L'âge l'emporte jusqu'à la treizième année, puis la dette fond et le risque avec elle." }),
        p("Beaucoup de contrats demandent la prime en une seule fois, le jour du crédit. On additionne alors les vingt primes pures, en tenant compte des intérêts gagnés entre-temps et du nombre de personnes encore en vie. Puis on ajoute les frais."),
        calcul("La prime unique de Walid", "Intérêt technique : 4 %. Frais et commission : 25 % du prix final.", [
          ["Somme des vingt risques, valeur d'aujourd'hui", "table et intérêt de 4 %", d0(W.pure)], ["Prix, frais compris", `${nb(W.pure, 0)} ÷ 0,75`, d0(W.unique), true], ["Rapporté au prêt", "2 591 ÷ 120 000", pct(W.unique / PRET, 1)],
        ]),
        barres("Le même prêt coûte bien plus cher à assurer à 50 ans", { alt: "Prime unique selon l'âge à la signature.", unite: "DT", dec: 0, items: AGES.map(([a, v]) => ({ nom: `${a} ans`, v, c: a === 35 ? "cout" as const : "prix" as const, fort: a === 35 })) }, { note: "Prêt de 120 000 DT à 10 % sur 20 ans. Table d'école, frais de 25 %." }),
        h3("Payer la prime avec le crédit"),
        p("La banque propose souvent d'ajouter la prime au prêt. C'est commode. Ce n'est pas gratuit : on paie alors des intérêts sur l'assurance pendant vingt ans."),
        calcul("Le vrai coût d'une prime empruntée", "La prime de 2 591 DT est ajoutée au prêt.", [["Supplément par an", "2 591 × 14 095 ÷ 120 000", "304 DT"], ["Sur vingt ans", "304 × 20", "6 080 DT", true], ["Payée comptant", "une seule fois", "2 591 DT"]], "Celui qui peut payer comptant économise plus de la moitié."),
        atelier("emprunteur", "Assurer votre prêt", "Changez le montant, la durée, le taux et l'âge. Regardez ce qui pèse le plus."),
      ),
      section("quotite", "À deux : quelle part sur chaque tête ?",
        def("quotite", "La part du prêt couverte sur chaque emprunteur. Une quotité de 100 % signifie que tout le capital restant dû est payé si cette personne meurt."),
        p("Reprenons la huitième année. La dette est de 100 123 DT. Tout dépend du choix fait à la signature."),
        tableau("Walid meurt la huitième année : que reste-t-il à payer ?", ["Choix du couple", "Payé par l'assurance", "Reste pour Emna"], [
          ["100 % sur Walid, rien sur Emna", nb(DU8, 0), "0"], ["50 % sur chacun", nb(DU8 * 0.5, 0), nb(DU8 * 0.5, 0)], ["70 % sur Walid, 30 % sur Emna", nb(DU8 * 0.7, 0), nb(DU8 * 0.3, 0)], ["100 % sur chacun", nb(DU8, 0), "0"],
        ], { droite: [1, 2], note: "En dinars, dette arrondie." }),
        p("La règle de bon sens : chacun est couvert pour la part que l'autre ne pourrait pas payer seul. Si un seul salaire fait vivre la maison, une quotité de 50 % sur celui-là est une illusion."),
        erreur("« Nous sommes assurés à 100 % »", "Le couple a choisi 50 % sur chaque tête. Le total fait bien 100 %.",
          ["100 % au total, donc tout est couvert", "Au premier décès, la moitié de la dette reste due, avec un salaire en moins."],
          ["Je lis la quotité de chaque personne", "Je calcule ce que le survivant paierait, puis je compare avec son salaire."]),
      ),
      section("garanties", "Décès, invalidité : des mots à lire de près",
        p("Le formulaire de la profession prévoit trois cases : le décès, l'invalidité absolue et définitive, et « autres garanties »."),
        def("invalidite-absolue", "L'état d'une personne qui ne pourra plus jamais exercer aucun travail. Beaucoup de contrats exigent aussi qu'elle ait besoin d'aide pour les gestes de tous les jours. La définition exacte est dans le contrat."),
        tableau("Quatre situations, quatre réponses", ["Ce qui arrive", "La garantie concernée", "Ce qu'elle paie en général"], [
          ["L'emprunteur meurt", "décès", "le capital restant dû"],
          ["Il ne peut plus jamais travailler, ni se débrouiller seul", "invalidité absolue et définitive", "le capital restant dû"],
          ["Il perd l'usage d'une main, mais peut changer de métier", "invalidité partielle, si elle est au contrat", "souvent une partie, ou rien"],
          ["Il est arrêté six mois", "incapacité de travail, si elle est au contrat", "les mensualités, après un délai"],
        ], { largeurs: [40, 32, 28], note: "Usage général de la branche. Seul le contrat signé fait foi." }),
        p("Le mot « invalidité » trompe donc souvent. Un maçon qui ne peut plus porter une charge a perdu son métier. Pour le contrat, il peut encore en exercer un autre."),
        loi("Deux règles à connaître", "Code des assurances, articles 36 et 37", "code-assurances", undefined, ["**Le consentement.** Une assurance décès prise par un tiers sur la vie d'une personne est nulle si cette personne n'a pas donné son accord par écrit, avant la signature.", "**Le suicide.** Volontaire, il rend la garantie sans effet ; l'assureur verse alors la provision mathématique. Inconscient, la garantie joue. L'assureur prouve le suicide, le bénéficiaire prouve l'inconscience."]),
        h3("Le questionnaire de santé"),
        p(`Une réponse fausse, même pour gagner du temps, peut coûter la maison. Le chapitre ${numero("contrat")} explique la différence entre l'oubli et le mensonge. Si l'état de santé augmente le risque, la compagnie peut refuser, exclure une maladie ou demander une [[surprime]]. Mieux vaut une surprime connue qu'un refus découvert par la veuve.`),
      ),
      section("sinistre", "Le jour où il faut s'en servir",
        etapes("Du décès à la fin de la dette", { etapes: [
          { t: "Prévenir la banque et la compagnie", x: "Un acte de décès suffit pour ouvrir le dossier.", c: "cout" },
          { t: "Arrêter le montant", x: "La banque donne le tableau de remboursement et la dette au jour du décès.", c: "prix" },
          { t: "Faire remplir le constat médical", x: "Le médecin indique la cause, la date de la maladie, les antécédents, s'il s'agit d'un accident ou d'un suicide.", c: "cie" },
          { t: "L'envoyer sous pli fermé", x: "Il est adressé au médecin-conseil de la compagnie, et à personne d'autre.", c: "cie" },
          { t: "Payer la banque", x: "La compagnie règle le capital restant dû. S'il y a un surplus prévu, il va aux bénéficiaires.", c: "prix" },
          { t: "Libérer le logement", x: "La famille demande la fin de l'hypothèque. Cette étape ne se fait pas toute seule.", c: "prix" },
        ] }, { source: "Formulaires de la FTUSA pour les contrats de prêt, août 2018 ; usage de la branche." }),
        p("Le secret médical n'est pas une politesse. Le conseiller de la banque, l'agent, le gestionnaire n'ont pas à savoir de quoi Walid est mort. Ils reçoivent une seule information : le dossier est accepté, ou non, et pourquoi en termes de contrat."),
        p("Pendant l'instruction, les mensualités continuent parfois d'être prélevées. Demandez par écrit leur suspension, et le remboursement de ce qui a été payé après le décès."),
        p("Un désaccord entre la banque et l'assureur ? Depuis mai 2018, une convention entre leurs deux associations professionnelles prévoit une commission pour rapprocher les points de vue. La famille n'a pas à servir d'arbitre."),
      ),
      section("anticipe", "Rembourser plus tôt, changer de banque",
        p(`Après dix ans, Walid touche un héritage et solde son prêt. Il avait payé d'avance vingt ans d'assurance. Les dix dernières années n'ont plus d'objet. Que devient cet argent ?`),
        loi("Pas de rachat pour une assurance décès temporaire", "Code des assurances, article 42", "code-assurances", "Les assurances temporaires en cas de décès ne donnent lieu ni à la réduction du capital ni au rachat du contrat."),
        p("La loi ne donne donc pas de droit automatique au rachat. Mais un contrat peut prévoir une ristourne si le prêt s'éteint. Nous n'avons pas trouvé de règle publique générale sur ce point : la réponse est dans votre contrat."),
        calcul("Quelle part de la prime reste « inutilisée » ?", "Walid rembourse au bout de dix ans, la moitié de la durée.", [["Prix payé pour vingt ans", "prime unique", d0(W.unique)], ["Prix des dix années restantes, à 45 ans", "même calcul, à partir de la onzième année", d0(R11), true], ["Part du prix de départ", `${nb(R11, 0)} ÷ ${nb(W.unique, 0)}`, pct(R11 / W.unique, 0)]], "La moitié du temps ne représente pas la moitié de la valeur. Un calcul au prorata des jours serait faux, dans un sens ou dans l'autre."),
        h3("Cinq questions à poser avant de signer"),
        liste("La prime me sera-t-elle rendue en partie si je rembourse plus tôt ? Selon quelle formule ?", "La garantie couvre-t-elle la dette exacte, ou un tableau prévu au départ ?", "À quel âge s'arrête-t-elle ? Le prêt finit-il avant ?", "Puis-je apporter l'assurance d'une autre compagnie ?", "Qui prévient l'assureur si je renégocie le crédit : la banque, ou moi ?"),
        p("La dernière est la plus oubliée. Un prêt rallongé de cinq ans sans prévenir l'assureur laisse cinq années sans protection, les plus risquées puisque l'assuré est plus âgé."),
      ),
    ],
    essentiel: [
      "L'assurance emprunteur rembourse à la banque le capital restant dû ; la famille garde le logement.",
      "Avec des paiements égaux, la dette baisse lentement au début.",
      "Prime pure d'une année = capital restant dû × probabilité de décès.",
      "La quotité se lit personne par personne, jamais au total.",
      "Invalidité absolue et invalidité partielle n'ont rien à voir : lire la définition.",
      "La temporaire décès n'a pas de valeur de rachat ; une ristourne dépend du contrat.",
    ],
    exercices: [
      exo("La prime d'une année", "Au début de l'année, il reste 80 000 DT à rembourser. La probabilité de décès dans l'année est de 2 pour 1 000. Quelle est la prime pure de cette année ?", [["Prime pure", 160, "DT"]], "80 000 × 2 ÷ 1 000 = **160 DT**.", "Ce prix ne comprend ni les frais ni la commission."),
      exo("La première année d'un prêt", "Un prêt de 60 000 DT à 9 % se rembourse par des paiements annuels de 9 349 DT. Combien reste-t-il dû après un an ?", [["Capital restant dû", 56_051, "DT"]], "Intérêts : 60 000 × 9 % = 5 400 DT.", "Capital remboursé : 9 349 − 5 400 = 3 949 DT.", "Reste dû : 60 000 − 3 949 = **56 051 DT**."),
      exo("Deux conjoints, deux quotités", "Un couple doit encore 90 000 DT. La quotité est de 60 % sur Olfa et de 40 % sur Nizar. Nizar meurt. Combien l'assurance paie-t-elle, et combien reste-t-il à Olfa ?", [["Payé à la banque", 36_000, "DT"], ["Reste dû", 54_000, "DT"]], "Assurance : 90 000 × 40 % = **36 000 DT**.", "Reste : 90 000 − 36 000 = **54 000 DT**.", "Le total des quotités fait 100 %, et pourtant plus de la moitié de la dette demeure."),
      exo("La mauvaise case", "Un prêt a été assuré comme s'il baissait en parts égales : 100 000 DT sur 20 ans. Au bout de 5 ans, la dette réelle est de 89 000 DT. Que paie l'assurance, et que manque-t-il ?", [["Capital garanti", 75_000, "DT"], ["Manque", 14_000, "DT"]], "Capital garanti : 100 000 × 15 ÷ 20 = **75 000 DT**.", "Manque : 89 000 − 75 000 = **14 000 DT**.", "Le tableau de l'assureur doit être celui de la banque."),
      exo("La prime empruntée", "Une prime de 3 000 DT est ajoutée au crédit. Elle augmente chaque paiement annuel de 390 DT pendant 15 ans. Quel est le coût total, et le surcoût par rapport au paiement comptant ?", [["Coût total", 5_850, "DT"], ["Surcoût", 2_850, "DT"]], "Coût total : 390 × 15 = **5 850 DT**.", "Surcoût : 5 850 − 3 000 = **2 850 DT**."),
    ],
    sources: [
      source("Code des assurances", "articles 36, 37, 42 et 43", "reglementation/code-assurances"),
      source("FTUSA, imprimés « temporaire décès »", "fiche d'information, constatation médicale de décès (août 2018)", "http://ftusanet.org/wp-content/uploads/2015/10/Imp-FTUSA-version-Aout.pdf"),
      source("Convention du 15 mai 2018", "association des banques (APTBEF) et FTUSA, assurance temporaire décès adossée à un crédit, d'après Atlas Magazine", "https://atlas-mag.net/fr/articles/assurance-temporaire-deces-adossee-un-credit-bancaire"),
      source("Calculs", `table d'école du chapitre ${numero("vie")}, intérêt technique de 4 %, frais de 25 %. Ces hypothèses servent à expliquer : elles ne sont le tarif d'aucune compagnie`),
    ],
  });
}
