/** Chapitre 2 : le risque et la mutualisation. */
import { auDela, binomiale, ecartType, frequences } from "@/lib/cours/hasard";
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, colonnes, def, erreur, exo, FICTIF, formule, h3, lignes, liste, p, section, source, tableau } from "@/lib/cours/rediger";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const b = { n: 100, p: 0.05, valeur: 40_000 };
const moyenne = b.n * b.p, sigma = ecartType(b.n, b.p), pure = b.valeur * b.p;
const groupes = [20, 100, 1_000, 10_000];
const parTete = (n: number) => (ecartType(n, b.p) * b.valeur) / n;
const tolerance = 8;

export function risque(m: Marche) {
  const annees = [2021, 2022, 2023, 2024, 2025];
  const indice = (k: string) => { const s = m.serie(`indemnisations_marche.${k}`).filter((x) => annees.includes(x.annee)); return s.map((x) => (100 * x.v) / s[0]!.v); };
  const auto = indice("auto"), transport = indice("transport");
  const f = frequences(1_000, b.p, 11), reperes = Array.from({ length: 40 }, (_, i) => 25 * (i + 1));
  const loi = binomiale(b.n, b.p);
  return chapitre("risque", {
    strates: [{ nom: "Bateaux 1 à 40", v: 40, c: "pure" }, { nom: "41 à 70", v: 30, c: "secu" }, { nom: "71 à 95", v: 25, c: "frais" }, { nom: "Perdus", v: 5, c: "cout" }],
    chapeau: "Personne ne sait si votre maison brûlera cette année. Mais sur dix mille maisons, on sait à peu près combien brûleront. Toute l'assurance repose sur cette différence.",
    objectifs: ["décrire un risque par sa fréquence et sa gravité ;", "calculer une perte moyenne et un écart-type ;", "expliquer la loi des grands nombres avec vos mots ;", "dire quand un risque peut être assuré, et quand il ne le peut pas ;", "reconnaître l'antisélection et l'accumulation."],
    ouverture: {
      titre: "Les cent bateaux de Mahdia",
      blocs: [
        p(`Cent pêcheurs de Mahdia possèdent chacun un bateau de ${dt(b.valeur)}. Les anciens tiennent le compte depuis longtemps : en moyenne, ${nb(moyenne)} bateaux sur cent sont perdus chaque hiver. Personne ne sait lesquels.`),
        p(`Un soir, au café du port, Hédi propose un pacte : « Que chacun verse ${dt(pure)} dans une caisse. Celui qui perd son bateau reçoit ${dt(b.valeur)}. » Un voisin sort son téléphone et vérifie : cent fois ${nb(pure)}, cela fait ${dt(pure * b.n)}, soit exactement le prix de ${nb(moyenne)} bateaux.`),
        p("Le pacte semble parfait. Pourtant, l'une des trois questions posées ce soir-là va le mettre en danger : et si l'hiver est plus dur que la moyenne ? Et si seuls les vieux bateaux s'inscrivent ? Et si la même tempête les prend tous ? Ce chapitre répond aux trois."),
      ],
      note: FICTIF,
    },
    sections: [
      section("mesurer", "Mesurer un risque",
        def("risque", "Un événement possible mais incertain, qui cause une perte s'il se réalise."),
        p("Dans le langage courant, « risque » veut dire danger. En assurance, le mot désigne aussi la chose assurée : on dit « ce risque est mauvais » en parlant d'un entrepôt. Pour éviter la confusion, décrivez toujours un risque avec deux nombres."),
        liste("La [[frequence]] : combien de fois l'événement arrive, pour cent ou mille assurés et par an.", "La [[gravite]] : combien il coûte en moyenne quand il arrive."),
        tableau("Même coût moyen, deux risques opposés", ["", "Bris de glace", "Incendie d'usine"], [
          ["Fréquence annuelle", `${nb(10)} pour 100`, `${nb(1)} pour 10 000`],
          ["Coût d'un sinistre", dt(300), dt(300_000)],
          ["Coût moyen par assuré", `${pct(0.1)} × 300 = ${dt(30)}`, `${pct(0.0001, 2)} × 300 000 = ${dt(30)}`],
          ["Ce que ressent l'assureur", "Beaucoup de petits dossiers, aucun suspense", "Des années vides, puis une perte énorme"],
        ], { largeurs: [26, 35, 39], note: "Chiffres fictifs." }),
        p(`Les deux colonnes coûtent ${dt(30)} par assuré en moyenne. Elles ne se gèrent pas pareil. La première demande des gestionnaires rapides, la seconde des ingénieurs, des réserves et un réassureur. La moyenne seule ne suffit donc jamais.`),
      ),
      section("moyenne", "La perte moyenne",
        p("Reprenons les bateaux. Chaque pêcheur a cinq chances sur cent de perdre le sien. Sa perte moyenne, que les mathématiciens nomment [[esperance]], est le produit de la probabilité par le montant."),
        formule("Perte moyenne", "×", "probabilité", "montant de la perte"),
        p("C'est ce qu'on appelle la [[mutualisation]] : chacun apporte sa perte moyenne, et la caisse paie les pertes réelles de quelques-uns. L'argent des chanceux répare le malheur des autres. L'an prochain, les rôles changeront peut-être."),
        calcul("La cotisation du pacte", "Un bateau vaut 40 000 DT et la probabilité de le perdre dans l'hiver est de 5 %.", [
          ["Perte moyenne par pêcheur", `${pct(b.p)} × ${nb(b.valeur)}`, dt(pure), true],
          ["Caisse du groupe", `${b.n} × ${nb(pure)}`, dt(pure * b.n)],
          ["Bateaux que la caisse peut payer", `${nb(pure * b.n)} ÷ ${nb(b.valeur)}`, nb(moyenne)],
        ], `Aucun pêcheur ne perdra jamais ${dt(pure)}. Il perdra 0 ou ${dt(b.valeur)}. La moyenne n'a de sens que pour le groupe.`),
      ),
      section("ecart", "S'écarter de la moyenne",
        p(`« En moyenne ${nb(moyenne)} bateaux » ne veut pas dire « ${nb(moyenne)} bateaux chaque hiver ». Certaines années en perdront deux, d'autres neuf. La figure 2.1 donne la probabilité de chaque résultat, si les bateaux coulent indépendamment les uns des autres.`),
        colonnes(`Cinq bateaux perdus est le résultat le plus probable, mais il n'arrive que ${nb(Math.round(loi[5]! * 100))} hivers sur 100`, { alt: "Probabilité du nombre de bateaux perdus sur cent.", unite: "%", dec: 0, axe: "Nombre de bateaux perdus dans l'hiver", items: loi.slice(0, 13).map((v, k) => ({ nom: String(k), v: v * 100, c: k > moyenne ? "cout" as const : "prix" as const })) }, { note: `Loi binomiale, 100 bateaux et 5 % de probabilité. En orange, les hivers où la caisse de ${nb(pure * b.n)} DT ne suffit pas.` }),
        p(`Additionnons les colonnes orange : la caisse est vide avant la fin de l'hiver dans **${pct(auDela(b.n, b.p, moyenne))}** des cas. Un pacte qui échoue plus d'une année sur trois ne protège personne.`),
        h3("L'écart-type"),
        p("Pour mesurer cette dispersion, on utilise l'[[ecart-type]]. C'est la distance habituelle entre une année ordinaire et la moyenne. Pour un nombre de sinistres, on calcule d'abord son carré, puis on prend la racine. Ici, n est le nombre d'assurés et p la probabilité."),
        formule("Écart-type²", "×", "n", "p", "(1 − p)"),
        calcul("L'écart-type des bateaux", "Cent bateaux, une probabilité de 5 %.", [
          ["Carré de l'écart-type", `100 × ${nb(b.p, 2)} × ${nb(1 - b.p, 2)}`, nb(b.n * b.p * (1 - b.p), 2)],
          ["Écart-type", `√${nb(b.n * b.p * (1 - b.p), 2)}`, `${nb(sigma, 2)} bateaux`, true],
          ["Année ordinaire", `5 ± ${nb(sigma, 1)}`, `${nb(Math.ceil(moyenne - sigma))} à ${nb(Math.floor(moyenne + sigma))} bateaux`],
        ], "Environ deux années sur trois tombent dans l'intervalle « moyenne plus ou moins un écart-type »."),
      ),
      section("grands-nombres", "La loi des grands nombres",
        p("Voici l'idée la plus importante du cours. Plus le groupe est grand, plus la fréquence observée se rapproche de la probabilité. La figure 2.2 suit mille bateaux, l'un après l'autre. Au début, un seul naufrage change tout. À la fin, la courbe ne bouge presque plus."),
        lignes("La fréquence observée se calme quand le groupe grandit", { alt: "Fréquence observée des naufrages selon le nombre de bateaux suivis.", unite: "%", dec: 1, min: 0, axe: "Nombre de bateaux observés", x: reperes, series: [{ nom: "Fréquence observée", c: "cout", v: reperes.map((n) => f[n - 1]! * 100) }, { nom: "Probabilité vraie", c: "prix", tirets: true, v: reperes.map(() => b.p * 100) }] }, { note: "Tirage simulé par ordinateur avec une probabilité de 5 %. Un autre tirage donnerait une autre courbe, avec la même fin." }),
        def("grands-nombres", "Quand on répète un événement un grand nombre de fois, la fréquence observée se rapproche de la probabilité."),
        p("Attention à ce que cette loi ne dit pas. En nombre, l'écart ne diminue pas : dix mille bateaux s'écartent plus de leur moyenne que cent bateaux. C'est l'écart **par assuré** qui fond, parce qu'il se partage entre plus de monde."),
        tableau("Plus le groupe est grand, moins chacun paie pour l'incertitude", ["Groupe", "Perdus en moyenne", "Écart-type", "Écart-type par pêcheur"],
          groupes.map((n) => [nb(n), nb(n * b.p), nb(ecartType(n, b.p), 1), dt(Math.round(parTete(n)))]), { droite: [1, 2, 3], note: `Chaque pêcheur verse ${nb(pure)} DT en moyenne. Avec 20 bateaux, l'incertitude vaut presque autant que la cotisation ; avec 10 000, elle devient petite.` }),
        p(`Multipliez le groupe par cent, l'incertitude par personne est divisée par dix : ${nb(Math.round(parTete(100)))} DT pour cent bateaux, ${nb(Math.round(parTete(10_000)))} DT pour dix mille. C'est toujours une affaire de racine carrée. Voilà pourquoi une petite compagnie demande plus de prudence qu'une grande, à risques identiques.`),
        erreur("« Trois hivers calmes, le prochain sera terrible »", "Un pêcheur attend une mauvaise année parce que les précédentes étaient bonnes.",
          ["Le hasard rattrape son retard", "Il croit que la mer se souvient. Une pièce tombée trois fois sur face n'a pas plus de chances de tomber sur pile."],
          ["Chaque hiver repart de zéro", `La probabilité reste de ${pct(b.p)}. La loi des grands nombres dilue le passé dans un grand nombre d'années ; elle ne le corrige pas.`]),
      ),
      section("marge", "La marge de sécurité",
        p(`Pour que le pacte tienne, la caisse doit pouvoir payer plus que la moyenne. Supposons que les pêcheurs veuillent couvrir ${tolerance} bateaux au lieu de ${nb(moyenne)}.`),
        calcul("Une caisse plus solide", `La caisse doit contenir le prix de ${tolerance} bateaux.`, [
          ["Caisse nécessaire", `${tolerance} × ${nb(b.valeur)}`, dt(tolerance * b.valeur)],
          ["Cotisation par pêcheur", `${nb(tolerance * b.valeur)} ÷ ${b.n}`, dt((tolerance * b.valeur) / b.n), true],
          ["Marge de sécurité", `${nb((tolerance * b.valeur) / b.n)} − ${nb(pure)}`, dt((tolerance * b.valeur) / b.n - pure)],
          ["Risque que la caisse ne suffise pas", `plus de ${tolerance} bateaux perdus`, pct(auDela(b.n, b.p, tolerance), 1)],
        ], `La probabilité d'échec passe de ${pct(auDela(b.n, b.p, moyenne))} à ${pct(auDela(b.n, b.p, tolerance), 1)}. Les années calmes, l'argent reste en caisse pour les années dures.`),
        p(`Une compagnie fait exactement ce calcul. Elle ajoute un chargement de sécurité à la prime pure (chapitre ${numero("prime")}), garde des fonds propres pour les années exceptionnelles (chapitre ${numero("solvabilite")}) et transmet les pertes trop lourdes à un réassureur (chapitre ${numero("reassurance")}).`),
        atelier("mutuelle", "Construisez votre mutuelle", "Changez la taille du groupe et la marge. Cherchez la cotisation qui rend l'échec rare sans devenir trop chère."),
      ),
      section("assurable", "Quand un risque peut-il être assuré ?",
        p("Tous les risques ne passent pas par la mutualisation. Un assureur vérifie six conditions avant d'accepter."),
        tableau("Les six conditions d'un risque assurable", ["Condition", "Question à poser", "Contre-exemple"], [
          ["Futur", "L'événement est-il encore à venir ?", "Assurer une maison qui a déjà brûlé"],
          ["Incertain", "Peut-il ne pas arriver, ou arriver à une date inconnue ?", "L'usure d'un pneu"],
          ["Involontaire", "Échappe-t-il à la volonté de l'assuré ?", "Mettre le feu à son propre stock"],
          ["Licite", "La loi permet-elle de l'assurer ?", "Une amende pour excès de vitesse"],
          ["Mesurable", "A-t-on une fréquence et un coût ?", "Un risque tout nouveau, sans aucune statistique"],
          ["Dispersé", "Les assurés sont-ils touchés séparément ?", "Tous les hangars du même quai"],
        ], { largeurs: [18, 44, 38] }),
        p("Le décès mérite un mot. Il est certain, donc il semble violer la deuxième condition. Mais sa date est inconnue, et c'est cette date qui porte l'incertitude."),
      ),
      section("ennemis", "Les trois ennemis de la mutualisation",
        h3("L'accumulation"),
        p("La loi des grands nombres suppose que les bateaux coulent séparément. Si les cent bateaux dorment dans le même port, une seule tempête peut les prendre tous. Le groupe de cent se comporte alors comme un seul très gros bateau. La réponse consiste à disperser les risques : plusieurs ports, plusieurs régions, plusieurs branches, et la réassurance."),
        h3("L'antisélection"),
        p(`Le pacte demande ${dt(pure)} à tout le monde. Or la moitié des bateaux est neuve, avec ${pct(0.02)} de naufrages, et l'autre moitié est vieille, avec ${pct(0.08)}. Le propriétaire d'un bateau neuf perd ${dt(0.02 * b.valeur)} en moyenne : il paie trop et s'en va. Restent les vieux bateaux.`),
        calcul("La spirale", `Cotisation unique, puis départ des bateaux neufs.`, [
          ["Moyenne du groupe complet", `(${pct(0.02)} + ${pct(0.08)}) ÷ 2`, pct(0.05)],
          ["Cotisation équilibrée", `${pct(0.05)} × ${nb(b.valeur)}`, dt(pure)],
          ["Après le départ des neufs", `${pct(0.08)} × ${nb(b.valeur)}`, dt(0.08 * b.valeur), true],
        ], `La cotisation augmente de ${pct(0.6)}. Les moins mauvais des vieux bateaux partent à leur tour, et ainsi de suite.`),
        p("Ce mécanisme s'appelle l'[[antiselection]]. Pour l'éviter, l'assureur pose des questions avant de signer, fait payer chacun selon son risque ou assure un groupe entier d'un coup, comme en santé d'entreprise. La loi peut aussi rendre l'assurance obligatoire : personne ne part, le groupe reste complet."),
        h3("L'aléa moral"),
        p("Nous l'avons rencontré au chapitre 1 : celui qui se sait couvert fait moins attention. L'antisélection agit **avant** la signature, l'aléa moral **après**. On combat la première par la sélection, le second par la franchise et le contrôle."),
      ),
      section("reel", "Ce que montrent les vrais chiffres",
        p(`La théorie se voit dans les comptes du marché tunisien. La figure 2.3 compare les indemnités versées par une très grande branche, l'automobile, et par une petite, le transport. Les deux partent de 100 en ${annees[0]}.`),
        lignes("L'automobile avance d'un pas régulier, le transport fait des bonds", { alt: "Indices des indemnités automobile et transport.", unite: "", dec: 0, min: 0, x: annees, series: [{ nom: "Transport", c: "cout", v: transport }, { nom: "Automobile", c: "prix", v: auto }] }, { source: "Données réelles. CGA, rapport annuel 2025, indemnisations réglées ; indice 100 en 2021, calcul de l'Observatoire." }),
        p(`Des centaines de milliers de voitures produisent chaque année une masse de petits sinistres : le total bouge peu. En transport, une seule cargaison perdue pèse sur l'année entière. Les indemnités y ont chuté de ${nb(100 - transport[1]!, 0)} % en un an, sans que le métier ait changé.`),
        barres("Primes de 2025 : une branche peut être cent fois plus grande qu'une autre", { alt: "Primes par branche en 2025.", unite: "MD", dec: 0, items: [["Automobile", "auto"], ["Santé", "sante"], ["Incendie", "incendie"], ["Transport", "transport"], ["Agricole", "agricole"]].map(([nom, k]) => ({ nom: nom!, v: m.dernier(`primes_nettes_marche.${k}`).v, c: "prix" as const })) }, { source: "Données réelles, millions de dinars. CGA, rapport annuel 2025, primes nettes." }),
        p("Retenez le réflexe. Devant un chiffre qui saute d'une année à l'autre, demandez d'abord combien de contrats il y a derrière. Souvent, la réponse suffit."),
      ),
    ],
    essentiel: [
      "Un risque se décrit par sa fréquence et sa gravité. Le produit des deux donne la perte moyenne.",
      "Mutualiser, c'est remplacer une perte incertaine par une part de la perte du groupe.",
      "Plus le groupe est grand, plus le résultat par assuré est prévisible.",
      "L'écart-type mesure la dispersion ; il guide la marge de sécurité.",
      "Un risque assurable est futur, incertain, involontaire, licite, mesurable et dispersé.",
      "L'antisélection agit avant la signature, l'aléa moral après, et l'accumulation casse l'indépendance.",
    ],
    exercices: [
      exo("La perte moyenne", "Sur 2 500 magasins, 10 sont cambriolés chaque année, pour 8 000 DT en moyenne. Calculez la fréquence et la perte moyenne par magasin.", [["Fréquence", 0.4, "%"], ["Perte moyenne", 32, "DT"]], `10 ÷ 2 500 = **${pct(0.004, 1)}**.`, `${pct(0.004, 1)} × 8 000 = **${dt(32)}**.`),
      exo("L'écart-type", "Un groupe compte 400 assurés. Chacun a 10 % de risque de sinistre. Combien de sinistres attend-on, et quel est l'écart-type ?", [["Sinistres attendus", 40, ""], ["Écart-type", 6, ""]], "400 × 10 % = **40**.", `√(400 × ${nb(0.1, 1)} × ${nb(0.9, 1)}) = √36 = **6**.`),
      exo("La caisse des oliviers", "200 agriculteurs ont chacun une récolte de 15 000 DT, avec 4 % de risque de la perdre. Quelle est la cotisation moyenne ? Quelle cotisation permet de payer 12 récoltes ?", [["Cotisation moyenne", 600, "DT"], ["Cotisation pour 12 récoltes", 900, "DT"]], `${pct(0.04)} × 15 000 = **${dt(600)}**.`, `12 × 15 000 ÷ 200 = **${dt(900)}**.`),
      exo("Le départ des bons risques", "Un groupe compte 300 jeunes conducteurs à 900 DT de coût moyen et 700 conducteurs expérimentés à 400 DT. Quelle cotisation unique équilibre le groupe ? Que devient-elle si 500 conducteurs expérimentés partent ?", [["Au départ", 550, "DT"], ["Après le départ", 700, "DT"]], `(300 × 900 + 700 × 400) ÷ 1 000 = **${dt(550)}**.`, `(300 × 900 + 200 × 400) ÷ 500 = **${dt(700)}**.`),
      exo("Quatre fois plus grand", "Dans un groupe de 1 000 assurés, l'incertitude par personne vaut 60 DT. Combien vaut-elle dans un groupe de 4 000 assurés identiques ?", [["Incertitude par personne", 30, "DT"]], `Le groupe est 4 fois plus grand, donc l'incertitude par personne est divisée par √4 = 2 : 60 ÷ 2 = **${dt(30)}**.`),
    ],
    sources: [
      source("Indemnisations et primes par branche", "CGA, rapport annuel 2025", "marche"),
      source("Calculs de probabilité", "loi binomiale exacte ; simulation reproductible, écrite pour ce cours"),
      source("Faute intentionnelle et aléa", "Code des assurances, articles 1, 4 et 19", "reglementation/code-assurances"),
    ],
  });
}
