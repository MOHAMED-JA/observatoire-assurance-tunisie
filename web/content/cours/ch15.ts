/** Chapitre 15 : la réassurance. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, def, empile, erreur, etapes, exo, FICTIF, formule, h3, liste, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { plein, quotePart, stopLoss, xl } from "@/lib/cours/reassurance";
import { COMPTE25, TOTAL25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const M = 1_000_000;
const QP = quotePart({ capital: 0, prime: 10 * M, sinistre: 6 * M }, 0.4), COMM = 0.3;
const RISQUES = [
  { nom: "Épicerie", capital: 0.5 * M, prime: 1_000, sinistre: 0.1 * M }, { nom: "Atelier", capital: 2 * M, prime: 5_000, sinistre: 1 * M }, { nom: "Usine", capital: 8 * M, prime: 24_000, sinistre: 4 * M }, { nom: "Raffinerie", capital: 15 * M, prime: 60_000, sinistre: 3 * M },
].map((r) => ({ ...r, ...{ p: plein(r, M, 9) } }));
const A = [{ nom: "Feu d'atelier", v: 0.8 * M }, { nom: "Incendie d'usine", v: 4 * M }, { nom: "Très gros incendie", v: 12 * M }].map((x) => ({ ...x, re: xl(x.v, 1 * M, 9 * M) }));

export function reassurance() {
  const taux = COMPTE25.map((b) => ({ nom: b.nom, v: (b.cedees / b.emises) * 100 })).sort((a, b) => b.v - a.v);
  const T = TOTAL25, inc = COMPTE25.find((b) => b.nom === "Incendie")!;
  return chapitre("reassurance", {
    chapeau: "Qui assure l'assureur ? Une usine à quarante millions de dinars peut brûler ce soir. La compagnie qui l'a assurée dort pourtant tranquille, parce qu'elle a partagé ce risque bien avant l'incendie.",
    objectifs: ["expliquer pourquoi une compagnie cède des primes ;", "calculer un quote-part et sa commission ;", "appliquer un excédent de plein ;", "faire jouer un excédent de sinistre ;", "lire un solde de réassurance."],
    ouverture: {
      titre: "Le contrat trop grand",
      blocs: [
        p("Vendredi, 16 heures. Un courtier appelle : une usine de câbles cherche un assureur. Capital à garantir, 40 millions de dinars. La prime est belle. Le directeur technique regarde les fonds propres de sa compagnie : 60 millions."),
        p("S'il accepte et que l'usine brûle, deux tiers de l'entreprise partent en fumée avec elle. S'il refuse, il perd le client, et son courtier."),
        p("Il décroche un second téléphone. Au bout du fil, un réassureur. Une heure plus tard, la compagnie signe. Elle gardera un million pour elle. Le reste sera porté par d'autres, à Tunis, à Munich ou à Casablanca. Le client, lui, ne verra qu'une seule signature."),
      ],
      note: FICTIF,
    },
    sections: [
      section("pourquoi", "L'assurance de l'assureur",
        p("La réassurance est un contrat entre deux professionnels. La [[cedante]] transmet une partie de ses primes à un [[reassureur]], qui lui rembourse une partie de ses sinistres. L'assuré n'est pas partie à ce contrat. S'il a un sinistre, il ne connaît que son assureur, « seul responsable » envers lui selon l'article 10 du code, même si le réassureur ne paie pas."),
        liste("**Accepter plus grand** : signer un risque qui dépasse ses propres forces.", "**Lisser les résultats** : une mauvaise année fait moins mal.", "**Résister aux catastrophes** : tempête, inondation, séisme.", "**Apprendre** : le réassureur apporte ses tarifs, ses ingénieurs, son expérience."),
        tableau("Deux façons de céder", ["", "Traité", "Facultative"], [["Objet", "Tous les contrats d'une branche", "Un seul contrat"], ["Décision", "Automatique : cédés et acceptés d'avance", "Au cas par cas"], ["Moment", "Négocié une fois par an", "Avant d'accepter le risque"], ["Usage", "Le quotidien", "L'usine de 40 millions"]], { largeurs: [18, 42, 40] }),
        p("Les traités se rangent en deux familles. Dans les traités **proportionnels**, on partage primes et sinistres selon un même pourcentage. Dans les traités **non proportionnels**, le réassureur ne paie que lorsque la perte dépasse un seuil."),
      ),
      section("quote-part", "Le quote-part : partager tout, toujours",
        p("Le [[quote-part]] est le plus simple des traités. On fixe un pourcentage, et il s'applique à chaque contrat, petit ou grand, et à chaque sinistre."),
        calcul("Un quote-part de 40 %", "La compagnie émet 10 millions de primes et subit 6 millions de sinistres. Le réassureur verse une commission de 30 %.", [
          ["Primes cédées", "10 000 000 × 40 %", dt(QP.prime)], ["Commission reçue", "4 000 000 × 30 %", dt(QP.prime * COMM)], ["Sinistres remboursés", "6 000 000 × 40 %", dt(QP.sinistre)], ["Résultat du réassureur", "4 000 000 − 1 200 000 − 2 400 000", dt(QP.prime * (1 - COMM) - QP.sinistre), true],
        ], "La commission rembourse à la cédante les frais qu'elle a engagés pour vendre des contrats dont elle cède une partie."),
        p("Simple, donc, mais peu sélectif. La compagnie cède 40 % des petites épiceries qu'elle aurait pu garder entièrement, et conserve 60 % de l'usine géante, ce qui reste énorme. On l'utilise surtout pour une jeune compagnie ou une nouvelle branche."),
      ),
      section("plein", "L'excédent de plein : céder selon la taille",
        p("Ici, la compagnie décide de la somme maximale qu'elle veut garder sur un risque : son [[plein|plein de conservation]]. Au-dessous, elle garde tout. Au-dessus, elle cède l'excédent, dans la limite d'un certain nombre de pleins."),
        formule("Taux de cession", "÷", "(capital − plein)", "capital"),
        tableau("Un plein de 1 million, neuf pleins cédés", ["Risque", "Capital", "Taux cédé", "Prime cédée", "Sinistre", "Part du réassureur"], RISQUES.map((r) => [r.nom, `${nb(r.capital / M, 1)} M`, pct(r.p.taux, 1), nb(r.p.prime), `${nb(r.sinistre / M, 1)} M`, `${nb(r.p.sinistre / M, r.nom === "Usine" || r.nom === "Atelier" ? 1 : r.p.sinistre ? 1 : 0)} M`]), { droite: [1, 2, 3, 4, 5], note: "Exemple fictif. M : million de dinars. Primes en dinars." }),
        p("Suivez l'usine. Capital 8 millions, plein 1 million : on cède 7 ÷ 8 = 87,5 %. Ce taux s'applique ensuite **à tout** : à la prime, et à n'importe quel sinistre, même petit. Un feu de 4 millions coûte 3,5 millions au réassureur et 500 000 DT à la compagnie."),
        p("Regardez maintenant la raffinerie. Le traité peut absorber 9 millions au-delà du plein, donc 10 millions en tout. Il en manque 5. Sans une cession facultative, la compagnie garderait 1 + 5 = 6 millions. **C'est l'erreur la plus dangereuse du métier : accepter avant d'avoir vérifié sa capacité.**"),
      ),
      section("excedent", "L'excédent de sinistre : payer au-delà d'un seuil",
        p("Changement de logique. L'[[excedent-sinistre]] ne regarde plus la taille du contrat, mais celle de la perte. La compagnie supporte chaque sinistre jusqu'à la [[priorite]]. Le réassureur paie au-delà, dans la limite de la [[portee]]."),
        empile("« 9 millions en excédent de 1 million »", { alt: "Partage de trois sinistres.", unite: "MD", dec: 1, parts: [{ nom: "Compagnie, priorité", c: "cie" }, { nom: "Réassureur", c: "prix" }, { nom: "Compagnie, au-delà", c: "cout" }], rows: A.map((x) => ({ nom: x.nom, v: [Math.min(x.v, M) / M, x.re / M, Math.max(0, x.v - 10 * M) / M] })) }, { source: "Exemple fictif, en millions de dinars : priorité 1, portée 9." }),
        calcul("Trois feux, trois règlements", "Priorité 1 million, portée 9 millions.", A.map((x) => [`${x.nom}, ${nb(x.v / M, 1)} M`, x.v <= M ? "sous la priorité" : x.v > 10 * M ? "limité à la portée" : `${nb(x.v / M, 0)} − 1`, `${nb(x.re / M, 0)} M`, x.v > 10 * M ? true : undefined] as [string, string, string, true?]), "Pour le dernier, la compagnie paie 1 + 2 = 3 millions. Une seconde tranche aurait pris le relais."),
        p("Comme le réassureur n'intervient que rarement, la prime est une petite part des primes de la branche, sans commission le plus souvent. Il existe aussi un excédent de sinistre **par événement** : une grêle qui touche huit cents voitures compte alors pour un seul sinistre."),
        h3("Protéger l'année entière"),
        calcul("Un excédent de perte annuelle", "Primes : 5 millions. Le réassureur paie la part du S/P comprise entre 90 % et 120 %. Les sinistres atteignent 5,5 millions.", [["S/P de l'année", "5 500 000 ÷ 5 000 000", pct(1.1, 0)], ["Seuil d'intervention", "5 000 000 × 90 %", dt(4.5 * M)], ["Payé par le réassureur", "5 500 000 − 4 500 000", dt(stopLoss(5 * M, 5.5 * M, 0.9, 1.2)), true]], "Ce traité, appelé aussi stop loss, protège surtout les branches capricieuses comme la grêle."),
      ),
      section("programme", "Assembler un programme",
        p("Une compagnie n'achète pas un traité : elle construit un programme. Les couches s'empilent, de la plus fréquente à la plus rare."),
        etapes("Le trajet d'un gros sinistre", { cote: true, etapes: [
          { t: "Facultative", x: "La part de l'usine placée avant la signature.", c: "taxe" }, { t: "Proportionnel", x: "Quote-part ou excédent de plein sur le reste.", c: "prix" }, { t: "Excédent par risque", x: "Il plafonne ce que la compagnie garde.", c: "cie" }, { t: "Par événement", x: "Il couvre l'accumulation : séisme, inondation.", c: "cout" },
        ] }, { note: "Ordre d'application habituel ; chaque programme précise le sien." }),
        atelier("reassurance", "Trois traités, un incendie", "Même sinistre, trois façons de le partager. Laquelle protège le mieux la compagnie ?"),
        erreur("« Je suis réassuré, donc je ne risque rien »", "La compagnie a cédé 80 % d'un gros contrat.",
          ["Le réassureur paiera", "S'il fait faillite ou conteste, la compagnie doit quand même toute l'indemnité à l'assuré."],
          ["Je choisis et je surveille mes réassureurs", "Plusieurs signatures, une bonne notation, des dépôts ou des lettres de garantie."]),
      ),
      section("coassurance", "La coassurance : se partager le client",
        p("Un hôtel de 60 millions de dinars, c'est trop pour une seule compagnie. Il y a la réassurance. Il y a aussi une autre voie : signer **à plusieurs**. C'est la [[coassurance]]."),
        def("coassurance", "Plusieurs assureurs garantissent le même risque, par le même contrat. Chacun prend un pourcentage, et ne répond que de sa part."),
        p("L'une des compagnies mène la danse : l'[[aperiteur]]. Il fixe les conditions, parle au client, gère les sinistres et informe les autres. Il est souvent payé pour ce travail par une petite commission, prise sur la part des autres."),
        tableau("L'hôtel, à trois", ["Compagnie", "Part", "Prime nette", "Sinistre de 300 000 DT"], [["Alpha, apériteur", "50 %", nb(20_000), nb(150_000)], ["Bêta", "30 %", nb(12_000), nb(90_000)], ["Gamma", "20 %", nb(8_000), nb(60_000)], ["Total", "100 %", nb(40_000), nb(300_000)]], { droite: [1, 2, 3], total: true, note: "Exemple fictif, en dinars." }),
        calcul("Ce que gagne l'apériteur", "Commission d'apérition de 5 %, fixée entre les trois compagnies.", [["Prime des deux autres", "12 000 + 8 000", dt(20_000)], ["Commission", "20 000 × 5 %", dt(1_000), true]]),
        p("Et si Gamma ne peut pas payer ses 60 000 DT ? Alpha et Bêta **ne paient pas à sa place**. Le client supporte ce manque. La solidité de chaque compagnie compte donc autant que le prix."),
        tableau("Coassurance ou réassurance ?", ["", "Coassurance", "Réassurance"], [
          ["**Qui le client connaît-il ?**", "Toutes les compagnies du contrat", "Une seule : la sienne"],
          ["**Qui lui doit l'indemnité ?**", "Chacune, pour sa part", "Son assureur, pour le tout"],
          ["**Si l'une ne paie pas ?**", "Le client perd cette part", "Son assureur paie quand même"],
          ["**Comment lire le contrat ?**", "La liste des parts y figure", "Rien n'y apparaît"],
        ], { largeurs: [30, 36, 34] }),
        erreur("Déclarer le sinistre une fois et attendre 300 000 DT d'Alpha", "« C'est l'apériteur, il paiera tout. »",
          ["Alpha doit 300 000 DT", "L'apériteur gère le dossier. Il ne garantit pas les autres."],
          ["Alpha doit 150 000 DT", "Le client reçoit trois parts. Un mandat écrit peut confier à l'apériteur le soin de les réunir."]),
        p(`Ne confondez pas non plus avec deux contrats séparés sur le même bien : c'est un cumul d'assurances (chapitre ${numero("contrat")}). L'agent, lui, doit savoir que sa commission peut baisser quand la compagnie fait appel à des coassureurs : le traité type le prévoit.`),
        atelier("coassurance", "Partagez un gros contrat", "Choisissez les parts et voyez ce que chacun encaisse et paie."),
      ),
      section("tunisie", "Ce que cède le marché tunisien",
        barres("L'incendie cède plus de 80 % de ses primes, la vie 5 %", { alt: "Taux de cession par branche.", unite: "%", dec: 1, items: taux.map((x) => ({ nom: x.nom, v: x.v, c: "prix" as const })) }, { source: "Données réelles, 2025, affaires directes. FTUSA, rapport annuel, p. 30." }),
        p("La logique saute aux yeux. L'automobile et la santé sont faites de milliers de petits sinistres : la mutualisation suffit. L'incendie, le transport et les risques divers concentrent des capitaux énormes sur peu de contrats : il faut partager."),
        reel("Combien coûte la protection ?", "Tout le marché, 2025, en millions de dinars, rétrocessions comprises.", [
          ["Primes cédées", "", `− ${nb(T.cedees, 1)}`], ["Sinistres remboursés", "", `+ ${nb(T.sinistresCedes, 1)}`], ["Commissions reçues", "", `+ ${nb(T.commissionsRecues, 1)}`], ["Autres mouvements", "provisions et participations", `+ ${nb(T.reassurance + T.cedees - T.sinistresCedes - T.commissionsRecues, 1)}`], ["Solde", "coût net pour les compagnies", `− ${nb(-T.reassurance, 1)}`, true],
        ], "Un solde négatif n'est pas une perte inutile : c'est le prix payé une année sans catastrophe."),
        p(`Dans l'incendie, les compagnies ont cédé ${nb(inc.cedees, 1)} millions et gardé ${nb(inc.emises - inc.cedees, 1)} millions. Une part de ces primes reste dans le pays grâce à **Tunis Re**, le réassureur national. Son chiffre d'affaires 2025 atteint 243,2 millions de dinars, dont 58 % réalisés à l'étranger : la Tunisie vend donc aussi de la réassurance.`),
        p("Le reste part vers les grandes places internationales, en devises. Voilà pourquoi le prix mondial de la réassurance, qui monte après chaque grande catastrophe, finit par toucher le tarif d'une usine de Sfax. Le chapitre " + numero("solvabilite") + " montre comment la réassurance réduit aussi l'exigence de marge."),
      ),
    ],
    essentiel: [
      "L'assureur reste seul débiteur de l'assuré.",
      "Quote-part : même pourcentage sur tout, avec commission.",
      "Excédent de plein : taux cédé = (capital − plein) ÷ capital.",
      "Excédent de sinistre : le réassureur paie entre la priorité et la portée.",
      "Coassurance : chacun ne doit que sa part ; l'apériteur gère, il ne garantit pas les autres.",
      "Vérifier sa capacité **avant** d'accepter ; au-delà, placer une facultative.",
      "En 2025, le marché tunisien cède 15 % de ses primes directes, et l'incendie 81 %.",
    ],
    exercices: [
      exo("Le quote-part", "Un traité cède 25 % d'un portefeuille. Primes : 8 millions. Sinistres : 5 millions. Commission : 28 %. Calculez la prime cédée, la commission et la part des sinistres.", [["Prime cédée", 2 * M, "DT"], ["Commission", 560_000, "DT"], ["Sinistres remboursés", 1.25 * M, "DT"]], `8 000 000 × 25 % = **${dt(2 * M)}** ; × 28 % = **${dt(560_000)}** ; 5 000 000 × 25 % = **${dt(1.25 * M)}**.`),
      exo("Le plein", "Plein de 500 000 DT. Un entrepôt est assuré pour 4 000 000 DT, dans la limite du traité. Quel est le taux de cession ? Un feu coûte 800 000 DT : que garde la compagnie ?", [["Taux de cession", 87.5, "%"], ["Part conservée", 100_000, "DT"]], `3 500 000 ÷ 4 000 000 = **${pct(0.875, 1)}**.`, `800 000 × 12,5 % = **${dt(100_000)}**.`),
      exo("La priorité", "Traité : 4 millions en excédent de 600 000 DT. Que paie le réassureur pour un sinistre de 500 000 DT ? de 3 millions ? de 6 millions ?", [["Sinistre de 500 000", 0, "DT"], ["Sinistre de 3 millions", 2.4 * M, "DT"], ["Sinistre de 6 millions", 4 * M, "DT"]], "Le premier reste sous la priorité : **0**.", `3 000 000 − 600 000 = **${dt(2.4 * M)}**.`, `6 000 000 − 600 000 = 5 400 000, limité à **${dt(4 * M)}**.`),
      exo("La capacité", "Plein de 2 millions, traité de 6 pleins. Un complexe hôtelier vaut 20 millions. Quelle somme faut-il placer en facultative ?", [["Facultative", 6 * M, "DT"]], `Capacité : 2 + 6 × 2 = 14 millions. 20 − 14 = **${dt(6 * M)}**.`),
      exo("Trois assureurs", "Une usine est assurée en coassurance : A 60 %, B 25 %, C 15 %. Un incendie coûte 800 000 DT. Que doit B ? C ne peut pas payer : combien le client reçoit-il de A et B ?", [["Part de B", 200_000, "DT"], ["Reçu de A et B", 680_000, "DT"]], `800 000 × 25 % = **${dt(200_000)}**.`, `800 000 × (60 % + 25 %) = **${dt(680_000)}**. Les 120 000 DT de C manquent.`),
      exo("Le taux de cession", "Une branche émet 40 millions de primes et en cède 26. Quel est le taux de cession ? Combien garde-t-elle ?", [["Taux de cession", 65, "%"], ["Primes conservées", 14, "MD"]], `26 ÷ 40 = **${pct(0.65)}**.`, "40 − 26 = **14 millions**."),
    ],
    sources: [
      source("Coassurance et apériteur", "norme comptable NC 28, paragraphes 6, 7, 15 et 25 ; traité de nomination type, article 15", "reglementation/norme-28"),
      CODE("articles 10 et 48"),
      source("Cessions, commissions et solde par branche", "FTUSA, rapport annuel 2025, p. 28 à 33 et 85", "marche"),
      source("Tunis Re", "FTUSA, rapport annuel 2025, p. 32 et 33"),
    ],
  });
}
