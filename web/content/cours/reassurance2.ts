/** Deuxième niveau de réassurance : étages, prix, reconstitution, événement, commission variable, sécurité, titres catastrophe, commutation. Exemples fictifs, sauf mentions. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { echelle, reconstituer } from "@/lib/cours/diriger";
import { numero } from "./plan";

const MUNICH = "https://www.munichre.com/content/dam/munichre/contentlounge/website-pieces/documents/Features-of-Non-Proportional-Reinsurance-N-Lalloo-2021.pdf";
const CAT = "https://www.artemis.bm/library/what-is-a-catastrophe-bond";
const INDEM = "https://www.artemis.bm/news/catastrophe-bond-market-shifts-further-towards-indemnity-triggers-and-per-occurrence-coverage/";
const R = reconstituer(3, 1, 4, 400_000, 1);
if (R.reassureur !== 2 || R.usage !== 0.5 || R.supplement !== 200_000 || Math.abs(echelle(0.5) - 0.35) > 1e-9 || echelle(0.9) !== 0.25 || Math.round((5 / 1.06 ** 5) * 100) !== 374) throw new Error("reassurance2 : les calculs ne correspondent plus au texte.");

export function reassurance2() {
  return chapitre("reassurance2", {
    chapeau: `Le chapitre ${numero("reassurance")} a montré comment une compagnie s'assure à son tour. Celui-ci ouvre le contrat et lit les petites lignes : combien coûte chaque étage, que se passe-t-il après le premier sinistre, et que vaut la signature d'en face ?`,
    objectifs: ["découper une protection en étages ;", "vérifier le prix d'un étage ;", "calculer une reconstitution ;", "se protéger d'un événement qui touche mille contrats ;", "lire une commission qui varie avec les sinistres ;", "contrôler la solidité de ses réassureurs."],
    ouverture: {
      titre: "Le deuxième orage",
      blocs: [
        p("Le 9 septembre, la grêle tombe sur le Cap Bon. Le réassureur de Jasmin paie en trois semaines. On ouvre des dattes et du jus. Meriem, responsable de la réassurance, ne prend pas de dattes. Elle relit son contrat."),
        p("Le 2 octobre, deuxième orage. Le directeur est tranquille : « Nous sommes réassurés. » Meriem répond doucement : « Nous l'étions **une fois**. J'ai racheté la deuxième hier matin, avant la météo. »"),
        p("Depuis ce jour, dans la salle de réunion, il y a une petite pancarte à côté du parapluie : « Est-il encore ouvert ? »"),
      ],
      note: "Compagnie, orages et montants fictifs, sauf les exemples dont la source est citée.",
    },
    sections: [
      section("etages", "Une protection en étages",
        p("Un immeuble de réassurance se construit étage par étage. Jasmin garde le rez-de-chaussée. Au-dessus, chaque étage a son prix, et parfois ses propres réassureurs."),
        def("tranche", "Étage d'une protection : il commence au-dessus d'un montant, et s'arrête à un autre."),
        tableau("L'immeuble de Jasmin", ["L'étage", "Il paie", "Prime de l'année"], [
          ["Rez-de-chaussée", "de 0 à 1 MD : Jasmin", ""],
          ["Premier étage", "4 MD au-dessus de 1 MD", "400 000 DT"],
          ["Deuxième étage", "15 MD au-dessus de 5 MD", "450 000 DT"],
          ["Le toit", "au-dessus de 20 MD : Jasmin, encore", ""],
        ], { droite: [2], largeurs: [28, 46, 26], note: "Exemple fictif. On écrit souvent « 4 xs 1 » : 4 au-dessus de 1." }),
        empile("Trois sinistres dans l'immeuble", { alt: "Partage de trois sinistres entre Jasmin et les deux étages de réassurance.", unite: "MD", dec: 0, parts: [{ nom: "Jasmin", c: "cout" }, { nom: "Premier étage", c: "prix" }, { nom: "Deuxième étage", c: "cie" }, { nom: "Au-dessus du toit", c: "taxe" }], rows: [{ nom: "Un sinistre de 3 MD", v: [1, 2, 0, 0] }, { nom: "Un sinistre de 12 MD", v: [1, 4, 7, 0] }, { nom: "Un sinistre de 23 MD", v: [1, 4, 15, 3] }] }, { note: "Exemple fictif. Ce qui dépasse le toit revient à Jasmin." }),
        p("Le troisième sinistre fait mal. Jasmin paie 1 MD en bas, puis 3 MD en haut : **4 MD** en tout. Le toit n'est pas un détail. On le choisit en regardant le plus gros risque du portefeuille, et non le prix de l'étage."),
      ),
      section("prix", "Quel est le juste prix d'un étage ?",
        p("Meriem utilise deux règles simples, avant même d'appeler un actuaire."),
        h3("Première règle : tous les combien ?"),
        def("rate-on-line", "Prime d'un étage divisée par ce que cet étage peut payer. Les professionnels disent « rate on line »."),
        formule("Taux de l'étage", "÷", "prime de l'étage", "hauteur de l'étage"),
        calcul("Que disent les deux prix ?", "", [
          ["Premier étage", "400 000 ÷ 4 000 000", "10 %"], ["Il s'use en entier tous les…", "1 ÷ 10 %", "10 ans"], ["Deuxième étage", "450 000 ÷ 15 000 000", "3 %"], ["Il s'use en entier tous les…", "1 ÷ 3 %", "33 ans", true],
        ], "Meriem se demande alors : « Est-ce crédible ? » Si un sinistre de 5 MD arrive tous les cinq ans, le premier étage est bon marché. Tous les trente ans, il est cher."),
        h3("Deuxième règle : qu'aurait-il payé hier ?"),
        def("burning-cost", "Ce qu'un étage aurait payé ces dernières années, rapporté aux primes de la compagnie."),
        tableau("Le premier étage, sur cinq ans", ["Année", "Primes de Jasmin", "Payé par l'étage"], [
          ["1", "18 MD", "0"], ["2", "19 MD", "1,2 MD"], ["3", "20 MD", "0"], ["4", "21 MD", "0,8 MD"], ["5", "22 MD", "0"], ["**Total**", "**100 MD**", "**2 MD**"],
        ], { droite: [1, 2], largeurs: [28, 36, 36], note: "Exemple fictif. En vrai, on met aussi les vieux sinistres au prix d'aujourd'hui." }),
        calcul("Du passé au prix", "Le réassureur garde 20 DT pour 100 DT, afin de payer ses frais et son risque. Jasmin prévoit 20 MD de primes.", [
          ["Coût du passé", "2 ÷ 100", "2 %"], ["Avec les frais", "2 % ÷ 80 %", "2,5 %"], ["Prime de l'étage", "20 000 000 × 2,5 %", "500 000 DT", true],
        ], "On lui propose 400 000 DT. C'est moins que le passé. Meriem signe, et note que le prix montera sans doute."),
        p("Cinq années sans gros sinistre ne prouvent rien. Le deuxième étage n'a jamais servi : son coût passé est de zéro. Personne ne le vendra pour zéro. C'est là que la règle du passé s'arrête, et que les [[actuaire|actuaires]] commencent."),
      ),
      section("reconstituer", "Le premier étage a servi. Et maintenant ?",
        p("Un étage est comme un extincteur. Après un feu, il est vide, même s'il est toujours accroché au mur."),
        def("reconstitution", "Remise en état d'un étage après un sinistre, souvent contre une prime supplémentaire, pour qu'il puisse servir une seconde fois."),
        formule("Prime de reconstitution", "×", "part de l'étage utilisée", "prime de l'étage", "taux prévu au contrat"),
        calcul("L'orage du 9 septembre", "Sinistre : 3 MD. Étage : 4 MD au-dessus de 1 MD. Prime : 400 000 DT. Reconstitution « à 100 % ».", [
          ["Le réassureur paie", "3 − 1", "2 MD"], ["Part utilisée", "2 ÷ 4", "50 %"], ["Prime de reconstitution", "400 000 × 50 % × 100 %", "200 000 DT", true],
        ], "L'étage est de nouveau plein. Le vrai coût du premier orage, pour Jasmin : 1 MD gardé, plus 0,2 MD."),
        p("Certains contrats tiennent aussi compte du **temps** qui reste. Un document de Munich Re donne cet exemple, en rands sud-africains. Étage de 500 000 au-dessus de 200 000, prime de 25 000. Un sinistre de 600 000 utilise 400 000, soit 80 % de l'étage. La reconstitution coûte 20 000. Si l'on compte seulement les quatre mois restants, elle descend à environ 6 667."),
        tableau("Trois phrases à chercher dans le contrat", ["La phrase", "Ce qu'elle veut dire"], [
          ["« Une reconstitution à 100 % »", "l'étage revient une fois, au prix de la part usée"],
          ["« Deux reconstitutions gratuites »", "l'étage revient deux fois, sans rien payer"],
          ["« Au prorata du temps »", "plus l'année avance, moins c'est cher"],
        ], { largeurs: [42, 58] }),
        atelier("reconstitution", "Recharger l'étage", "Choisissez le sinistre et l'étage. Voyez ce que paie le réassureur, puis ce que coûte la remise en état."),
      ),
      section("evenement", "Mille petits sinistres en une nuit",
        p("La grêle ne casse pas une usine. Elle casse trois cents voitures. Aucune ne dépasse le rez-de-chaussée. Et pourtant, la facture est énorme."),
        calcul("La nuit du Cap Bon", "300 voitures, 8 000 DT chacune. La protection par **événement** commence à 0,5 MD.", [
          ["Facture de la nuit", "300 × 8 000", "2,4 MD"], ["Avec une protection par voiture seule", "aucune n'atteint 1 MD", "0 DT reçu"], ["Avec une protection par événement", "2,4 − 0,5", "1,9 MD reçu", true],
        ]),
        p("La vraie question devient : qu'est-ce qu'**un** événement ? Si l'orage dure trois jours, y en a-t-il un ou trois ? Le contrat fixe une durée, souvent comptée en heures. Tout ce qui tombe dans cette durée compte pour un seul événement."),
        erreur("Le vent et l'eau", "L'orage dure quatre jours. Le contrat compte par périodes de 72 heures.",
          ["Laisser l'horloge au hasard", "On commence à compter le premier jour. Le quatrième, le pire, devient un deuxième événement, avec une deuxième part à garder."],
          ["Choisir son heure de départ", "Quand le contrat le permet, on fait démarrer la période le deuxième jour. Le pire tient alors dans une seule fenêtre."]),
        h3("La carte des additions"),
        p(`Meriem garde une carte avec un point par contrat. Elle ne regarde pas les points. Elle regarde les **paquets** : le port, la zone industrielle, les immeubles du même quartier. Le chapitre ${numero("climat")} explique ces cartes, et le chapitre ${numero("sinistregeant")} raconte la nuit elle-même.`),
      ),
      section("commission", "Une commission qui bouge",
        p("Dans un traité en quote-part, le réassureur verse une [[commission]] à la compagnie, qui a payé l'agent et la gestion. On peut fixer cette commission une fois pour toutes. On peut aussi la faire **danser** avec les sinistres."),
        def("commission-echelle", "Commission de réassurance qui monte quand les sinistres sont faibles et descend quand ils sont élevés, entre deux limites."),
        calcul("L'échelle de Jasmin", "30 % quand les sinistres valent 60 % des primes. Un demi-point de plus par point de sinistres en moins. Jamais sous 25 %, jamais au-dessus de 38 %.", [
          ["Bonne année : sinistres à 50 %", "30 % + 10 × 0,5 %", "35 %"], ["Année normale : 60 %", "", "30 %"], ["Mauvaise année : 90 %", "limite du bas", "25 %", true],
        ], "Sur 10 MD de primes cédées, l'écart entre 35 % et 25 % vaut 1 MD."),
        lignes("L'échelle, d'un bout à l'autre", { alt: "Commission selon le rapport des sinistres aux primes.", unite: "%", dec: 0, axe: "Commission", min: 20, x: ["40", "44", "50", "60", "70", "80", "90"], series: [{ nom: "Commission", c: "prix", v: [38, 38, 35, 30, 25, 25, 25] }] }, { note: "Exemple fictif. En bas : sinistres pour 100 DT de primes." }),
        def("participation-beneficiaire", "Part du bénéfice que le réassureur rend à la compagnie quand l'année a été bonne."),
        calcul("Partager une bonne année", "Le traité rend à Jasmin 20 % du bénéfice du réassureur.", [
          ["Primes cédées", "", "10 MD"], ["Sinistres, commission et frais du réassureur", "5 + 3 + 0,5", "8,5 MD"], ["Bénéfice", "10 − 8,5", "1,5 MD"], ["Rendu à Jasmin", "1,5 × 20 %", "0,3 MD", true],
        ]),
        p("Ces deux clauses ont la même idée : celui qui choisit bien ses clients doit y gagner. Elles ont aussi le même défaut. Une compagnie pressée peut sous-estimer ses sinistres en décembre pour toucher plus. Le calcul est donc refait plusieurs années de suite, et l'on rend le trop-perçu."),
      ),
      section("signature", "Que vaut la signature d'en face ?",
        p("Une réassurance n'est qu'une promesse. Le jour du grand sinistre, il faut que quelqu'un, très loin, fasse vraiment un virement."),
        calcul("Trois réassureurs, un silence", "Un sinistre donne droit à 10 MD. Trois réassureurs ont signé : 50 %, 30 % et 20 %. Le deuxième ne paie plus.", [
          ["Reçu du premier et du troisième", "10 × 70 %", "7 MD"], ["Manque", "10 × 30 %", "3 MD", true],
        ], "Les deux autres ne paient pas pour lui. Jasmin supporte les 3 MD."),
        liste("Regarder la **note** financière de chaque réassureur, chaque année, et pas seulement à la signature.", "Fixer un maximum par réassureur, même excellent.", "Prévoir une clause de sortie si sa note baisse.", "Relancer les sommes dues : une vieille créance est une créance malade."),
        def("depot-reassureur", "Somme que la compagnie garde chez elle, au nom du réassureur, pour garantir qu'il paiera sa part."),
        p("Il existe aussi la **lettre de garantie** : une banque promet de payer à la place du réassureur. L'une immobilise de l'argent, l'autre coûte une commission bancaire. Dans les deux cas, on dort mieux."),
        loi("Écrire, autoriser, suivre", "Norme comptable NC 27, paragraphes 16 et 25", "norme-27", undefined, ["La compagnie écrit sa politique de réassurance, et dit qui a le droit de signer.", "Elle tient une **liste des réassureurs autorisés**.", "Elle garde la liste de ses traités, dans l'ordre des dates."]),
        p("Une circulaire de 2010 demande aussi au commissaire aux comptes d'examiner les créances sur les réassureurs, réassureur par réassureur et année par année."),
        h3("Le compte du traité"),
        tableau("Un trimestre avec un réassureur, en milliers de dinars", ["Ligne", "Jasmin doit", "Le réassureur doit"], [
          ["Primes cédées", "2 500", ""], ["Commission", "", "750"], ["Sinistres payés", "", "1 100"], ["Dépôt gardé par Jasmin", "", "250"], ["**Solde à verser**", "**400**", ""],
        ], { droite: [1, 2], largeurs: [44, 28, 28], note: "Exemple fictif : 2 500 − 750 − 1 100 − 250 = 400." }),
      ),
      section("marches", "Quand la Bourse remplace le réassureur",
        p("Certains risques sont si grands que même les réassureurs cherchent de l'aide. Ils se tournent vers des investisseurs : des fonds, des caisses de retraite."),
        def("obligation-catastrophe", "Titre dont l'acheteur touche un bon intérêt, mais perd tout ou partie de son argent si une catastrophe précise arrive. On dit « cat bond »."),
        etapes("Le voyage de l'argent", { etapes: [
          { t: "On ouvre une boîte", x: "Une société créée pour cette seule opération.", c: "cie" },
          { t: "Les investisseurs la remplissent", x: "L'argent y est gardé, prêt à servir.", c: "prix" },
          { t: "L'assureur paie une prime", x: "Elle devient l'intérêt des investisseurs.", c: "taxe" },
          { t: "Rien n'arrive", x: "À la fin, chacun reprend son argent.", c: "prix" },
          { t: "La catastrophe arrive", x: "La boîte s'ouvre pour l'assureur.", c: "cout" },
        ] }),
        p("Son grand avantage : l'argent est **déjà là**. Personne ne peut faire défaut le jour venu. Reste à savoir ce qui ouvre la boîte."),
        tableau("Deux façons d'ouvrir la boîte", ["", "Les vraies pertes de l'assureur", "Une mesure : vent, magnitude"], [
          ["L'argent correspond-il au besoin ?", "oui", "pas toujours : c'est le [[risque-base]]"],
          ["À quelle vitesse ?", "lente, parfois des années", "rapide"],
          ["Qui préfère ?", "l'assureur", "l'investisseur pressé"],
        ], { largeurs: [32, 34, 34] }),
        p("En 2026, près de **78 %** des montants émis dans le monde utilisaient la première façon, selon Artemis, un site spécialisé. En Tunisie, nous n'avons trouvé aucune opération de ce type."),
      ),
      section("fin", "Fermer un vieux traité",
        def("commutation", "Accord pour terminer un traité avant la fin : le réassureur verse une somme, et ne doit plus rien ensuite."),
        p("Un accident corporel peut se payer pendant vingt ans. Le réassureur et la compagnie s'envoient des comptes pour un traité que plus personne n'a connu. Un jour, on préfère se quitter."),
        calcul("Combien vaut une dette lointaine ?", "Le réassureur doit encore 5 MD, à payer dans cinq ans. L'argent placé rapporte 6 % par an.", [["Valeur d'aujourd'hui", "5 ÷ 1,06⁵", "3,74 MD", true]], "Sous 3,74 MD, Jasmin y perd. Et si la dette vaut finalement 6 MD ? Jasmin paiera la différence : elle a repris le risque avec l'argent."),
        p("On accepte une commutation pour trois raisons : le réassureur s'affaiblit, les frais de suivi mangent la somme, ou l'on connaît mieux le dossier que lui. La troisième est la meilleure."),
        p("Au mois de mars, Meriem a présenté le nouveau programme. Le directeur a écouté jusqu'au bout. Puis il s'est tourné vers la pancarte, et il a posé la question lui-même : « Est-il encore ouvert ? » Meriem a enfin pris une datte."),
      ),
    ],
    essentiel: [
      "Ce qui dépasse le dernier étage revient à la compagnie.",
      "Prime ÷ hauteur : un taux de 10 % suppose un étage usé tous les dix ans.",
      "Après un sinistre, un étage se recharge, souvent en payant.",
      "Mille petits sinistres d'une même nuit demandent une protection par événement.",
      "Une commission à échelle récompense un bon choix de clients.",
      "La réassurance vaut ce que vaut la signature du réassureur.",
    ],
    exercices: [
      exo("Le taux d'un étage", "Un étage de 6 MD coûte 300 000 DT. Quel est son taux ? Tous les combien d'années serait-il usé en entier ?", [["Taux", 5, "%"], ["Une fois tous les", 20, "ans"]], "300 000 ÷ 6 000 000 = **5 %**.", "1 ÷ 5 % = **20 ans**."),
      exo("La reconstitution", "Étage de 10 MD au-dessus de 2 MD, prime de 800 000 DT, une reconstitution à 100 %. Sinistre de 6 MD. Combien paie le réassureur ? Combien coûte la reconstitution ?", [["Réassureur", 4, "MD"], ["Reconstitution", 320_000, "DT"]], "6 − 2 = **4 MD**, soit 40 % de l'étage.", "800 000 × 40 % = **320 000 DT**."),
      exo("L'événement", "Une crue touche 500 maisons, 12 000 DT chacune. La protection par événement commence à 1,5 MD. Combien reçoit la compagnie ?", [["Reçu", 4.5, "MD"]], "500 × 12 000 = 6 MD. 6 − 1,5 = **4,5 MD**."),
      exo("L'échelle", "La commission vaut 30 % à 60 % de sinistres, plus un demi-point par point en moins. Que vaut-elle à 54 % ?", [["Commission", 33, "%"]], "6 points de moins : 6 × 0,5 = 3. 30 + 3 = **33 %**."),
      exo("Le réassureur muet", "Un sinistre donne droit à 8 MD. Un réassureur, qui avait 25 %, ne paie plus. Combien manque-t-il ?", [["Manque", 2, "MD"]], "8 × 25 % = **2 MD**."),
    ],
    sources: [
      source("Reconstitution", "Munich Re, présentation sur la réassurance non proportionnelle, 2021 ; exemple en rands", MUNICH),
      source("Cat bonds", "Artemis, définition, en anglais", CAT),
      source("Déclencheurs en 2026", "Artemis, en anglais", INDEM),
      source("Contrôle de la réassurance", "norme comptable NC 27, paragraphes 16 et 25", "reglementation/norme-27"),
      source("Créances sur les réassureurs", "circulaire n° 258 de 2010", "reglementation/circulaire-2010-258"),
      source("Programme de Jasmin", "étages, primes et sinistres fictifs"),
    ],
  });
}
