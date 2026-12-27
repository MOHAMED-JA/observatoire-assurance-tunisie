/** Chapitre 9 : la santé (groupe maladie). */
import type { Marche } from "@/lib/cours/marche";
import { atelier, calcul, chapitre, CODE, colonnes, erreur, etapes, exo, FICTIF, formule, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { BRANCHE25 } from "@/lib/cours/secteur2025";
import { rembourser, renouveler } from "@/lib/cours/sante";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const S = BRANCHE25.sante, A = BRANCHE25.auto;
const SOINS = [
  { nom: "Consultation", frais: 60, cnam: 25, taux: 0.8, plafond: 50 },
  { nom: "Médicaments", frais: 120, cnam: 70, taux: 0.9, plafond: 1_000 },
  { nom: "Lunettes", frais: 400, cnam: 0, taux: 0.8, plafond: 250 },
].map((a) => ({ ...a, ...rembourser(a) }));
const total = (k: "frais" | "cnam" | "contrat" | "reste") => SOINS.reduce((s, a) => s + a[k], 0);
const G = { salaries: 400, prime: 900, sinistres: 342_000, derive: 0.08, cible: 0.8 };
const ren = renouveler(G);

export function sante(m: Marche) {
  const pr = m.serie("primes_nettes_marche.sante").slice(-5), deb = pr[0]!, fin = pr.at(-1)!;
  return chapitre("sante", {
    strates: [{ nom: "Pharmacie", v: 34, c: "pure" }, { nom: "Consultations", v: 22, c: "secu" }, { nom: "Hospitalisation", v: 24, c: "cout" }, { nom: "Optique, dentaire", v: 20, c: "gain" }],
    chapeau: "C'est la branche que les salariés utilisent le plus et celle qui rapporte le moins aux compagnies. Les deux faits sont liés.",
    objectifs: ["expliquer le rôle de la CNAM et celui du contrat de groupe ;", "calculer un remboursement et le reste à charge ;", "mesurer le S/P d'une entreprise cliente ;", "proposer un renouvellement chiffré et défendable ;", "comprendre pourquoi la branche perd de l'argent."],
    ouverture: {
      titre: "Le petit bulletin bleu",
      blocs: [
        p("Chaque mois, dans l'usine textile où travaille Rim, une boîte en carton se remplit de bulletins de soins. Une ordonnance pour la petite, une paire de lunettes, une radio du genou. La responsable du personnel envoie la boîte à la compagnie d'assurance. Quelques semaines plus tard, les virements arrivent."),
        p("Un matin, la direction reçoit une autre lettre : la prime du contrat augmentera de 28 % l'an prochain. Réunion de crise. « On paie déjà 360 000 dinars par an ! » L'inspecteur de la compagnie ouvre son ordinateur et montre un seul nombre : 95. Sur 100 dinars de primes, 95 sont revenus aux salariés. Avec les frais, la compagnie a perdu de l'argent."),
        p("Qui a raison ? Les deux, et la solution se trouve dans la boîte en carton. À la fin de ce chapitre, vous saurez la lire."),
      ],
      note: FICTIF,
    },
    sections: [
      section("etages", "Deux étages : la CNAM, puis le contrat",
        p("En Tunisie, la couverture santé d'un salarié repose sur deux étages. Le premier est public et obligatoire : la Caisse nationale d'assurance maladie, créée par la loi du 2 août 2004. Le second est privé : un contrat d'assurance souscrit par l'employeur pour tout le personnel, que l'on appelle [[groupe-maladie]]."),
        tableau("Public et privé, côte à côte", ["", "CNAM", "Contrat de groupe"], [
          ["**Qui décide ?**", "La loi", "L'employeur et la compagnie, par contrat"],
          ["**Qui paie ?**", "Salarié et employeur, par cotisation sur le salaire", "Employeur et souvent salarié, par prime"],
          ["**Qui est couvert ?**", "L'assuré social et sa famille", "Le salarié, et sa famille si le contrat le dit"],
          ["**Quels soins ?**", "Une liste et des tarifs fixés par convention", "Un tableau de garanties négocié"],
          ["**Son but**", "Garantir l'accès aux soins", "Compléter le remboursement"],
        ], { largeurs: [22, 38, 40] }),
        p("À la CNAM, l'assuré choisit une filière : les structures publiques, le médecin de famille conventionné ou le remboursement des frais avancés. Le contrat de groupe intervient après, sur ce qui reste. Il ne remplace pas la CNAM. Les deux remboursements additionnés ne doivent jamais dépasser la dépense : on retrouve le principe indemnitaire du chapitre " + numero("contrat") + "."),
        loi("Le contrat collectif", "Règlement du CGA n° 3-2022, articles 2 à 4", "reglement-2022-3", "Une personne morale ou un chef d'entreprise souscrit le contrat pour un ensemble de personnes qui ont avec lui un lien de même nature. Le souscripteur doit :", ["remettre à chaque adhérent une notice d'information préparée par l'assureur ;", "transmettre sans délai les bulletins d'adhésion ;", "tenir à jour la liste des adhérents ;", "prévenir l'assureur quand un adhérent quitte le groupe."]),
        p("Pourquoi un groupe, plutôt qu'un contrat individuel ? Parce que tout le monde entre, les malades comme les bien-portants. Vendue une par une, l'assurance santé attire surtout ceux qui savent qu'ils en auront besoin : c'est l'[[antiselection]], vue au chapitre " + numero("risque") + ". Le groupe la neutralise."),
      ),
      section("bulletin", "Le bulletin de soins, ligne par ligne",
        p("Un contrat de groupe tient sur un tableau : pour chaque acte, un taux de remboursement et un [[plafond]]. Il faut donc trois nombres pour calculer un remboursement : la dépense, le taux, le plafond. Puis on vérifie que le total ne dépasse pas la facture."),
        liste("**Dépense × taux** : ce que promet le pourcentage.", "**Plafond** : ce que le contrat accepte au maximum.", "**Dépense − CNAM** : ce qui reste vraiment à payer."),
        p("On calcule ces trois montants et on retient **le plus petit**."),
        tableau("Le bulletin de Rim", ["Acte", "Dépense", "CNAM", "Contrat", "Reste à charge"], [
          ...SOINS.map((a) => [a.nom, nb(a.frais), nb(a.cnam), nb(a.contrat), nb(a.reste)]),
          ["Total", nb(total("frais")), nb(total("cnam")), nb(total("contrat")), nb(total("reste"))],
        ], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, en dinars. Taux et plafonds du contrat : consultation 80 %, 50 DT ; médicaments 90 %, 1 000 DT ; lunettes 80 %, 250 DT." }),
        calcul("La consultation, en détail", "60 DT payés au médecin, 25 DT remboursés par la CNAM.", [
          ["Dépense × taux", "60 × 80 %", dt(48)], ["Plafond", "tableau des garanties", dt(50)], ["Reste après la CNAM", "60 − 25", dt(35)], ["Le contrat verse", "le plus petit des trois", dt(35), true],
        ], "Rim ne garde rien à sa charge. Sans la troisième règle, elle aurait reçu 25 + 48 = 73 DT pour une dépense de 60."),
        p("Pour les lunettes, c'est le plafond qui décide : 80 % de 400 font 320 DT, mais le contrat s'arrête à 250."),
        h3("Les refus les plus courants"),
        liste("Ordonnance absente, illisible ou sans date.", "Bulletin envoyé après le délai prévu au contrat.", "Bénéficiaire non déclaré : un nouveau-né, un conjoint récent.", "Acte qui demandait un accord préalable, par exemple une prothèse dentaire.", "Facture sans le cachet du professionnel de santé."),
        p("Un employeur organisé affiche ces cinq lignes près de la machine à café. Les refus tombent vite."),
      ),
      section("sp", "Mesurer un groupe : le S/P",
        p("Une compagnie suit chaque entreprise cliente avec un ratio : les remboursements divisés par les primes. C'est le [[sp]], ou rapport sinistres à primes. Il se calcule par an, mais on l'observe chaque mois."),
        calcul("L'usine de Rim", `${nb(G.salaries)} salariés, ${dt(G.prime)} de prime par personne et par an, ${dt(G.sinistres)} de remboursements.`, [
          ["Primes", `${nb(G.salaries)} × ${nb(G.prime)}`, dt(ren.primes)], ["S/P", `${nb(G.sinistres)} ÷ ${nb(ren.primes)}`, pct(ren.sp), true], ["Reste pour les frais", `${nb(ren.primes)} − ${nb(G.sinistres)}`, dt(ren.primes - G.sinistres)],
        ], "Il reste 18 000 DT, soit 5 % de la prime. La gestion de milliers de petits bulletins coûte bien plus."),
        p("Comment proposer un prix juste ? La compagnie part des remboursements, ajoute la hausse attendue des dépenses, puis divise par le S/P qu'elle vise. Cette hausse, appelée dérive, vient des prix des soins et de leur nombre."),
        formule("Prime du groupe", "÷", "remboursements × (1 + dérive)", "S/P visé"),
        calcul("Le renouvellement", "La dérive attendue est de 8 % et la compagnie vise un S/P de 80 %.", [
          ["Remboursements attendus", `${nb(G.sinistres)} × 1,08`, dt(ren.attendus)], ["Prime nécessaire", `${nb(ren.attendus)} ÷ 0,80`, dt(ren.necessaire)], ["Hausse", `${nb(ren.necessaire)} ÷ ${nb(ren.primes)} − 1`, pct(ren.hausse, 2), true],
        ], "Voilà d'où viennent les 28 % de la lettre."),
        atelier("renouvellement", "Négocier un renouvellement", "Baissez la dérive ou les remboursements : la hausse fond plus vite qu'on ne le croit."),
      ),
      section("leviers", "Agir avant d'augmenter",
        p("Une hausse de 28 % se refuse souvent. L'inspecteur et l'employeur cherchent alors ensemble où passe l'argent. C'est le travail le plus intéressant de la branche."),
        tableau("Cinq leviers et leur effet", ["Levier", "Ce qui change", "À surveiller"], [
          ["Baisser un taux", "80 % au lieu de 90 % sur la pharmacie", "Touche tout le monde, y compris les malades chroniques"],
          ["Fixer un plafond annuel", "Une limite par famille et par an", "Laisse seuls les cas les plus graves"],
          ["Introduire une petite franchise", "Quelques dinars par bulletin", "Fait disparaître les micro-dossiers"],
          ["Contrôler", "Accord préalable, contrôle médical, doublons", "Demande du tact"],
          ["Prévenir", "Dépistage, posture, tabac", "Effet lent, mais durable"],
        ], { largeurs: [25, 38, 37] }),
        p("Avant de choisir, regardez la répartition des dépenses. Dans beaucoup de groupes, quelques familles concentrent une grande part des remboursements : une maladie longue, une opération. Baisser le remboursement des consultations n'y changera rien. En revanche, si la dépense vient de milliers de petites ordonnances, une franchise modeste suffit."),
        erreur("Juger un groupe sur une seule année", "Une entreprise de 30 salariés affiche un S/P de 160 %. La compagnie propose + 60 %.",
          ["160 % une année, donc le groupe est mauvais", "Dans un petit groupe, une seule hospitalisation suffit à faire doubler le ratio."],
          ["On regarde trois ans et on isole les gros dossiers", "C'est la loi des grands nombres : plus le groupe est petit, plus le hasard pèse."]),
        p("Une précaution, enfin. Un dossier médical est confidentiel. L'employeur a droit à des totaux, jamais à des noms. « Le service comptabilité dépense beaucoup en psychiatrie » est une phrase qu'on n'écrit pas et qu'on ne prononce pas."),
      ),
      section("marche", "Pourquoi la branche perd de l'argent",
        p(`Les primes de santé sont passées de ${nb(deb.v, 0)} millions de dinars en ${deb.annee} à ${nb(fin.v, 0)} en ${fin.annee}, soit une hausse de ${pct(fin.v / deb.v - 1, 0)}. C'est la troisième branche du marché, derrière l'automobile et la vie.`),
        colonnes(`Une croissance régulière depuis ${deb.annee}`, { alt: "Primes de la branche santé.", unite: "MD", dec: 0, items: pr.map((x) => ({ nom: String(x.annee), v: x.v, c: "prix" as const })) }, { source: "Données réelles, primes en millions de dinars. CGA, rapports annuels." }),
        p("La croissance ne fait pas le bénéfice. Comparons avec l'automobile."),
        lignes("En 2025, la santé rend aux assurés vingt points de plus que l'automobile", { alt: "S/P de la santé et de l'automobile.", unite: "%", dec: 1, min: 60, x: [2023, 2024, 2025], series: [{ nom: "Santé", c: "cout", v: [...S.sp] }, { nom: "Automobile", c: "prix", v: [...A.sp] }] }, { source: "Données réelles, sinistres sur primes acquises. FTUSA, rapport 2025. L'échelle commence à 60 %." }),
        reel("Le compte de la branche en 2025", "En millions de dinars.", [
          ["Solde de souscription", "primes acquises − prestations et autres charges", nb(S.souscription, 1)], ["Frais", "commissions et gestion des bulletins", `− ${nb(S.frais, 1)}`], ["Produits financiers", "placements", `+ ${nb(S.financier, 1)}`], ["Réassurance", "solde des cessions", `− ${nb(-S.reassurance, 1)}`],
          ["Résultat technique", "somme des quatre lignes", `− ${nb(-S.technique[2], 1)}`, true],
        ], "Les produits financiers sont près de vingt fois plus faibles que ceux de l'automobile : un bulletin se paie en quelques semaines, l'argent n'a pas le temps de travailler."),
        p("Alors pourquoi les compagnies restent-elles ? Le contrat santé ouvre la porte de l'entreprise. Celui qui assure le personnel propose ensuite l'usine, les camions et la retraite des cadres. Un bon commercial connaît le résultat **global** du client. Un bon technicien lui rappelle que ce calcul doit être fait, et pas seulement espéré."),
      ),
      section("gerer", "Gérer bien : la qualité de service",
        p("En automobile, un client peut passer des années sans déclarer de sinistre. En santé, il juge sa compagnie tous les mois. Trois indicateurs résument la qualité."),
        etapes("Les trois chiffres d'un bon gestionnaire", { cote: true, etapes: [
          { t: "Délai", x: "jours entre la réception et le virement", c: "prix" }, { t: "Rejet", x: "part des bulletins refusés, et pourquoi", c: "cout" }, { t: "Erreur", x: "dossiers repris après réclamation", c: "cie" },
        ] }),
        p("La gestion passe peu à peu au numérique : photo du bulletin sur le téléphone, tiers payant à la pharmacie, relevé en ligne. Les gains sont réels, à condition de garder un contrôle humain sur les cas inhabituels. Une ordonnance photographiée deux fois se repère facilement par ordinateur. Un acte médical inapproprié, non."),
      ),
    ],
    essentiel: [
      "La CNAM est obligatoire ; le contrat de groupe la complète, sans dépasser la dépense.",
      "Remboursement : le plus petit de trois montants, dépense × taux, plafond, reste après CNAM.",
      "Le S/P d'un groupe se lit sur trois ans, en isolant les gros dossiers.",
      "Prime nécessaire = remboursements attendus ÷ S/P visé.",
      "La branche perd de l'argent en 2023, 2024 et 2025 : S/P élevé, frais lourds, peu de produits financiers.",
      "L'employeur reçoit des totaux, jamais des informations médicales nominatives.",
    ],
    exercices: [
      exo("Un bulletin", "Une radio coûte 90 DT. La CNAM rembourse 40 DT. Le contrat prend 80 % avec un plafond de 100 DT. Que verse le contrat ? Que reste-t-il à payer ?", [["Contrat", 50, "DT"], ["Reste", 0, "DT"]], `80 % de 90 = 72 ; plafond 100 ; reste après CNAM 50. Le plus petit : **${dt(50)}**.`, "90 − 40 − 50 = **0**."),
      exo("Le plafond qui décide", "Un soin dentaire coûte 700 DT, sans remboursement de la CNAM. Contrat : 90 %, plafond 400 DT. Quel est le reste à charge ?", [["Reste", 300, "DT"]], `90 % de 700 = 630, plus que le plafond. Le contrat verse 400. 700 − 400 = **${dt(300)}**.`),
      exo("Le S/P d'une entreprise", "Une société de 250 salariés paie 800 DT par personne. Les remboursements atteignent 170 000 DT. Quel est le S/P ?", [["S/P", 85, "%"]], `Primes : 250 × 800 = 200 000. 170 000 ÷ 200 000 = **${pct(0.85)}**.`),
      exo("Le renouvellement", "Avec la même société, une dérive de 10 % et un S/P visé de 85 %, quelle prime totale faut-il demander ? Quelle hausse cela représente-t-il ?", [["Prime", 220_000, "DT"], ["Hausse", 10, "%"]], `170 000 × 1,10 = 187 000. 187 000 ÷ 0,85 = **${dt(220_000)}**.`, `220 000 ÷ 200 000 − 1 = **${pct(0.1)}**. Quand le S/P est déjà au niveau visé, la hausse se limite à la dérive.`),
    ],
    sources: [
      source("Contrats collectifs", "règlement du CGA n° 3-2022 du 11 novembre 2022", "reglementation/reglement-2022-3"),
      source("Régime public", "loi n° 2004-71 du 2 août 2004", "reglementation/assurance-maladie-66d5f4"),
      source("Chiffres de la branche", "FTUSA, rapport 2025, chapitre groupe maladie ; CGA, rapports annuels", "sante"),
      CODE("articles 16, 34 et 35"),
    ],
  });
}
