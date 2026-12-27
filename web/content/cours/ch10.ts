/** Chapitre 10 : incendie et risques divers. */
import type { Marche } from "@/lib/cours/marche";
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, FICTIF, h3, lignes, liste, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { sousAssurance } from "@/lib/cours/biens";
import { BRANCHE25, FTUSA25 } from "@/lib/cours/secteur2025";
import { dt, nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const I = BRANCHE25.incendie, D = BRANCHE25.divers;
const POSTES = [
  { nom: "Bâtiment", valeur: 1_200_000, assure: 1_200_000, dommage: 150_000 },
  { nom: "Machines", valeur: 800_000, assure: 600_000, dommage: 240_000 },
  { nom: "Stocks", valeur: 500_000, assure: 400_000, dommage: 100_000 },
].map((x) => ({ ...x, ...sousAssurance({ ...x, taux: 0.0015 }) }));
const som = (k: "valeur" | "assure" | "dommage" | "indemnite" | "perte" | "economie") => POSTES.reduce((s, x) => s + x[k], 0);
const PE = { attendu: 1_000_000, realise: 250_000, marge: 0.4, supp: 45_000, economies: 20_000 };
const perteCA = PE.attendu - PE.realise, perteMarge = perteCA * PE.marge, indemPE = perteMarge + PE.supp - PE.economies;

export function incendie(m: Marche) {
  const inc = m.dernier("primes_nettes_marche.incendie"), div = m.dernier("primes_nettes_marche.risques_divers"), tot = m.dernier("primes_nettes_marche.total");
  const ced = FTUSA25.cessions.filter((c) => ["Incendie", "Risques divers", "Automobile"].includes(c.nom)).map((c) => ({ nom: c.nom, v: (c.cedees / c.emises) * 100, c: (c.nom === "Automobile" ? "prix" : "cie") as "prix" | "cie" }));
  return chapitre("incendie", {
    chapeau: "Une maison, un magasin, une usine, un chantier : ici, l'assureur ne vend pas un tarif, il visite, il mesure et il imagine le pire.",
    objectifs: ["déclarer les bons capitaux, poste par poste ;", "chiffrer une sous-assurance avant qu'elle ne coûte cher ;", "indemniser une perte d'exploitation ;", "expliquer la garantie décennale à un promoteur ;", "comprendre pourquoi ces branches vivent de la réassurance."],
    ouverture: {
      titre: "Le menuisier de Moknine",
      blocs: [
        p("Une étincelle sur un vieux tableau électrique, un tas de copeaux, un vendredi soir. Quand les pompiers repartent, l'atelier de Hédi a perdu ses deux plus belles machines, une partie du toit et tout le bois sec."),
        p("Hédi est assuré. Il l'est même depuis dix-neuf ans. Le contrat sort du classeur, un peu jauni. Au poste « machines », on lit 600 000 DT. L'expert compte, vérifie les factures, et lève les yeux : « Vos machines en valaient 800 000. »"),
        p("Ces 200 000 DT oubliés ne lui ont jamais fait gagner que 300 DT de prime par an. Ils vont lui en coûter 60 000 d'un seul coup. Ce chapitre explique comment, et surtout comment l'éviter."),
      ],
      note: FICTIF,
    },
    sections: [
      section("feu", "Ce que couvre l'assurance incendie",
        p("Le mot paraît clair. Le code le précise tout de même : l'assureur répond des dommages causés par un embrasement. Une chemise roussie par un fer à repasser n'est pas un incendie, puisqu'il n'y a ni flamme ni commencement de feu."),
        loi("Le feu et ses suites", "Code des assurances, articles 27 à 30", "code-assurances", undefined, ["Les dommages causés par les secours, l'eau des pompiers par exemple, sont assimilés à l'incendie.", "Un objet disparu pendant le sinistre est couvert, sauf si l'assureur prouve un vol.", "L'incendie né d'un défaut de la chose elle-même est couvert."]),
        p("Autour de ce noyau, le contrat ajoute d'autres événements. On parle alors de contrat [[multirisque]] : une seule police, une seule échéance, plusieurs garanties."),
        tableau("Une multirisque commerce", ["Garantie", "Exemple", "Point à vérifier"], [
          ["Incendie, explosion, foudre", "Un court-circuit dans la réserve", "Installation électrique contrôlée"],
          ["Dégâts des eaux", "Une canalisation rompue pendant la nuit", "Recherche de fuite comprise ou non"],
          ["Vol", "Un rideau métallique forcé", "Serrures, alarme, plafond en espèces"],
          ["Bris de glace", "La vitrine", "Enseignes comprises ou non"],
          ["Responsabilité civile", "Un client glisse sur un sol mouillé", "Dommages corporels et matériels"],
          ["Perte d'exploitation", "Trois mois de fermeture", "Durée d'indemnisation"],
        ], { largeurs: [29, 36, 35] }),
        loi("L'incendie, obligatoire pour les professionnels", "Loi n° 80-88 du 31 décembre 1980, article 29", "loi-1980-88-art29", "Toute personne qui exploite une industrie, un commerce ou un hôtel doit assurer contre l'incendie :", ["les immeubles et les aménagements ;", "le mobilier et le matériel ;", "les marchandises et les stocks."]),
        p("L'amende prévue va de 100 à 1 000 DT, montant qui n'a pas changé depuis 1980. Elle ne fait peur à personne. Le vrai argument est ailleurs : après un incendie, la plupart des entreprises non assurées n'ont pas de quoi redémarrer."),
      ),
      section("capitaux", "Déclarer les bons capitaux",
        p("La prime d'incendie est un taux appliqué à une valeur. Tout dépend donc de la valeur déclarée, appelée [[capital-assure]]. Trop haute, le client paie pour rien. Trop basse, il est mal indemnisé."),
        tableau("À quelle valeur assurer ?", ["Bien", "Valeur retenue", "Justificatif"], [
          ["Bâtiment", "Coût de reconstruction, **sans le terrain**", "Devis au mètre carré, permis de bâtir"],
          ["Machines", "Prix de remplacement, moins la vétusté si le contrat le prévoit", "Factures, tableau d'amortissement"],
          ["Matières premières", "Dernier prix d'achat", "Factures fournisseurs"],
          ["Produits finis", "Coût de production", "Comptabilité analytique"],
          ["Stocks variables", "Valeur maximale de l'année, ou déclaration mensuelle", "Inventaires"],
        ], { largeurs: [21, 45, 34] }),
        p("Un terrain ne brûle pas : il ne s'assure donc pas. Une villa achetée 700 000 DT, dont 400 000 pour le terrain, s'assure pour le coût de reconstruction de ses murs, pas pour 700 000."),
        p("Quand le capital déclaré est inférieur à la valeur réelle, la règle proportionnelle du chapitre " + numero("sinistre") + " s'applique, si le contrat la prévoit. Elle s'applique **poste par poste** : un excédent sur le bâtiment ne compense pas un manque sur les machines, sauf clause contraire."),
        tableau("L'atelier de Hédi, poste par poste", ["Poste", "Valeur", "Assuré", "Dommage", "Indemnité"], [
          ...POSTES.map((x) => [x.nom, nb(x.valeur), nb(x.assure), nb(x.dommage), nb(x.indemnite)]),
          ["Total", nb(som("valeur")), nb(som("assure")), nb(som("dommage")), nb(som("indemnite"))],
        ], { droite: [1, 2, 3, 4], total: true, note: "Exemple fictif, en dinars, avant franchise. Machines : 240 000 × 600 000 ÷ 800 000. Stocks : 100 000 × 400 000 ÷ 500 000." }),
        calcul("Ce que Hédi croyait économiser", "Le taux annuel est de 1,50 DT pour 1 000 DT assurés.", [
          ["Capital non déclaré", "2 500 000 − 2 200 000", dt(som("valeur") - som("assure"))], ["Prime économisée par an", "300 000 × 1,50 ÷ 1 000", dt(som("economie"))], ["Indemnité perdue", "490 000 − 410 000", dt(som("perte")), true], ["Années pour l'amortir", "80 000 ÷ 450", `${nb(Math.round(som("perte") / som("economie")))} ans`],
        ]),
        atelier("capitaux", "Prime économisée, indemnité perdue", "Déplacez la valeur déclarée et comparez les deux montants."),
      ),
      section("visite", "Visiter, mesurer, prévenir",
        p("Avant d'assurer une usine, la compagnie envoie un inspecteur. Sa visite dure une demi-journée et produit un rapport de quelques pages. Il cherche les réponses à quatre questions."),
        etapes("Les quatre questions de l'inspecteur", { etapes: [
          { t: "Que peut-il se passer ?", x: "Tableau électrique, chaudière, soudure, produits inflammables, mégots.", c: "cout" },
          { t: "Jusqu'où le feu ira-t-il ?", x: "Murs coupe-feu, distance entre bâtiments, hauteur de stockage, toiture.", c: "cout" },
          { t: "Qui l'arrêtera ?", x: "Extincteurs vérifiés, réserve d'eau, personnel formé, distance des pompiers.", c: "cie" },
          { t: "Combien coûterait le pire ?", x: "Le montant qui servira à calculer la part à céder aux réassureurs.", c: "prix" },
        ] }),
        p("La dernière réponse porte un nom : le [[smp]]. Prenons deux bâtiments de 5 millions chacun, séparés par trente mètres de cour. Le feu ne passera pas de l'un à l'autre : le sinistre maximum est de 5 millions, et non de 10. Collez les deux bâtiments, et il double."),
        p("L'inspecteur termine par des recommandations, avec un délai : éloigner les palettes du mur, faire contrôler l'électricité, délivrer un permis de feu avant toute soudure. Leur but n'est pas de compliquer la vie du client. Un départ de feu maîtrisé avec un extincteur à 90 DT ne devient jamais un dossier."),
      ),
      section("exploitation", "La perte d'exploitation",
        p("Reconstruire un atelier prend cinq mois. Pendant ce temps, les salaires, le loyer et le crédit continuent, sans chiffre d'affaires. L'assurance des murs ne paie rien de tout cela. La garantie [[perte-exploitation]], oui."),
        p("Elle remplace la **marge brute** : ce qui reste du chiffre d'affaires une fois payées les charges qui varient avec la production, comme le bois. Elle ajoute les frais engagés pour limiter les dégâts, par exemple la location d'un local, et retire les charges économisées."),
        calcul("Cinq mois sans atelier", "Hédi aurait réalisé 1 000 000 DT de ventes. En louant un local, il en réalise 250 000. Sa marge brute est de 40 %.", [
          ["Ventes perdues", "1 000 000 − 250 000", dt(perteCA)], ["Marge perdue", "750 000 × 40 %", dt(perteMarge)], ["Frais supplémentaires", "loyer et transport", `+ ${dt(PE.supp)}`], ["Charges économisées", "électricité, entretien", `− ${dt(PE.economies)}`],
          ["Indemnité", "300 000 + 45 000 − 20 000", dt(indemPE), true],
        ], "Sans le local provisoire, la perte de marge aurait atteint 400 000 DT. Dépenser 45 000 en a sauvé 100 000."),
        erreur("Choisir une durée trop courte", "« Six mois suffisent, on reconstruira vite. »",
          ["Durée = temps des travaux", "Permis, expertise, commande des machines : le chantier commence souvent trois mois après le feu."],
          ["Durée = temps pour retrouver ses clients", "Douze mois est un choix courant ; dix-huit pour des machines sur mesure."]),
      ),
      section("divers", "Chantiers, vols, responsabilités",
        p("Les statistiques rangent sous « risques divers » tout ce qui n'entre pas ailleurs. La liste est longue, et chacune de ces garanties demande un vrai métier."),
        tableau("La famille des risques divers", ["Garantie", "Pour qui ?", "Que se passe-t-il ?"], [
          ["Tous risques chantier", "Promoteurs, entrepreneurs", "Un coffrage s'effondre pendant les travaux"],
          ["Bris de machines", "Industriels", "Une presse casse de l'intérieur"],
          ["Responsabilité civile professionnelle", "Médecins, architectes, avocats", "Une erreur cause un dommage à un client"],
          ["Responsabilité du fait des produits", "Fabricants", "Un yaourt avarié rend malade"],
          ["Vol et détournement", "Commerces, banques", "Un salarié vide la caisse"],
          ["Individuelle accidents", "Écoles, clubs sportifs", "Un élève se casse le bras"],
          ["Cyber", "Toute entreprise connectée", "Un logiciel malveillant bloque les fichiers"],
        ], { largeurs: [32, 28, 40] }),
        p("L'assurance de la construction mérite une page entière : la voici."),
      ),
      section("construction", "Du chantier aux dix ans qui suivent",
        p("Un immeuble neuf se fissure quatre ans après sa livraison. L'architecte accuse l'entrepreneur, qui accuse le sol. Pendant ce temps, vingt familles vivent avec des étais dans le salon. Une loi de 1994 a été écrite pour elles."),
        etapes("Deux assurances, une date charnière", { etapes: [
          { t: "Avant", x: "Plans, contrôleur technique, contrat d'assurance signé avant l'ouverture du chantier.", c: "prix" },
          { t: "Le chantier", x: "Un coffrage tombe, une grue recule : c'est l'affaire de la tous risques chantier.", c: "taxe" },
          { t: "La réception", x: "Le maître de l'ouvrage accepte le bâtiment, par écrit, avec ou sans réserves.", c: "cie" },
          { t: "Dix ans", x: "La garantie décennale couvre l'atteinte à la solidité.", c: "cout" },
        ] }),
        def("reception-travaux", "L'acte écrit par lequel le [[maitre-ouvrage]] accepte les travaux. Les dix ans se comptent à partir de ce jour. Sans accord, c'est un arbitre ou un juge qui la prononce."),
        loi("Qui répond, et de quoi ?", "Loi n° 94-9 du 31 janvier 1994, articles 1er et 2", "loi-1994-9-art1", undefined, ["**Tous les intervenants** répondent pendant dix ans : architecte, ingénieur, entrepreneur, bureau d'études, bureau de contrôle. Le promoteur qui vend après achèvement aussi.", "Sont visés l'effondrement, total ou partiel, la menace évidente d'effondrement et l'atteinte évidente à la solidité.", "La victime n'a **pas de faute à prouver**. L'intervenant s'en libère par la force majeure, la faute d'un tiers, ou une mise en garde faite au propriétaire par huissier."]),
        tableau("Décennale ou non ?", ["Ce que l'on constate", "Décennale", "Pourquoi"], [
          ["Un pilier s'enfonce, la dalle penche", "oui", "la solidité est atteinte"],
          ["La peinture s'écaille", "non", "rien ne menace la structure"],
          ["Une fine fissure de l'enduit", "en général non", "un expert vérifie qu'elle ne vient pas de la structure"],
          ["La toiture laisse passer l'eau", "cas à part", "l'étanchéité a ses propres règles de paiement"],
          ["Une grue abîme le voisin pendant les travaux", "non", "c'est le chantier, pas les dix ans"],
        ], { largeurs: [42, 18, 40] }),
        loi("Un seul contrat par chantier", "Code des assurances, articles 95 à 98 et 100", "code-assurances", undefined, ["Le maître de l'ouvrage souscrit **un contrat unique**, avant l'ouverture du chantier, pour le compte de tous les intervenants.", "Il retient à chacun sa part de prime.", "La franchise ne peut pas être opposée aux victimes : l'assureur paie tout, puis la récupère.", "Paiement dans les **100 jours** du constat de l'expert ; si le montant est contesté, **75 %** dans le même délai.", "Construire sans cette assurance : amende de 5 000 à 50 000 DT."]),
        calcul("Quatre ans après la réception", "Reprendre les fondations coûte 180 000 DT. Le contrat prévoit une franchise de 10 000 DT. L'assureur conteste une partie du montant.", [
          ["Avance dans les 100 jours", "180 000 × 75 %", dt(135_000)], ["Solde, une fois le montant confirmé", "180 000 − 135 000", dt(45_000)], ["Reçu par les propriétaires", "135 000 + 45 000", dt(180_000), true], ["Franchise récupérée ensuite", "auprès des responsables", dt(10_000)],
        ], "L'assureur paie d'abord et cherche le responsable après. Les vingt familles n'attendent pas la fin de la dispute."),
        h3("Le contrôleur technique"),
        p("Là où l'assurance est obligatoire, le contrôle technique l'est aussi. Le contrôleur est indépendant : il n'a ni conçu ni construit. Il remet un premier rapport avant la signature du marché de travaux, puis un rapport final avant la réception. Pour l'assureur, c'est un second regard sur le sol, les calculs et le béton."),
        p("Une seule grande exception concerne les familles : la personne qui construit **sa propre maison**, pour elle et les siens, est dispensée. Certains ouvrages publics le sont aussi, comme les routes, les ports ou les réseaux d'eau. Être dispensé ne rend pas le sol plus solide."),
        erreur("Attendre pour agir", "Une fissure apparaît la huitième année. Le propriétaire se dit qu'il lui reste deux ans.",
          ["J'attends la fin des dix ans", "L'action se prescrit par un an à compter du constat. Il peut tout perdre."],
          ["Je fais constater et j'écris tout de suite", "Expert, photos datées, lettre recommandée à l'assureur du chantier."]),
      ),
      section("chiffres", "Des branches de réassureurs",
        p(`En ${inc.annee}, l'incendie a rapporté ${nb(inc.v, 0)} millions de dinars de primes et les risques divers ${nb(div.v, 0)}. Ensemble, ces branches représentent ${pct((inc.v + div.v) / tot.v, 0)} du marché.`),
        lignes("Une seule mauvaise année suffit à doubler la sinistralité de l'incendie", { alt: "S/P incendie et risques divers.", unite: "%", dec: 1, min: 0, x: [2023, 2024, 2025], series: [{ nom: "Incendie", c: "cout", v: [...I.sp] }, { nom: "Risques divers", c: "prix", v: [...D.sp] }] }, { source: "Données réelles, sinistres sur primes acquises. FTUSA, rapport 2025." }),
        p("En 2023, l'incendie affichait 70 % ; un an plus tard, 35 %. Ces branches connaissent peu de sinistres, mais certains sont énormes. La loi des grands nombres y travaille mal. Les compagnies cèdent donc l'essentiel des primes à des réassureurs."),
        barres("Sur 100 DT de primes d'incendie, 81 partent chez les réassureurs", { alt: "Part des primes cédées en réassurance.", unite: "%", dec: 0, items: ced }, { source: "Données réelles, 2025. Primes cédées ÷ primes émises. FTUSA, rapport 2025." }),
        reel("Où passe l'argent de l'incendie ?", "Compte de 2025, en millions de dinars.", [
          ["Solde de souscription", "primes acquises − prestations et autres charges", nb(I.souscription, 1)], ["Frais", "commissions et gestion", `− ${nb(I.frais, 1)}`], ["Produits financiers", "placements", `+ ${nb(I.financier, 1)}`], ["Réassurance", "solde des cessions", `− ${nb(-I.reassurance, 1)}`],
          ["Résultat technique", "somme des quatre lignes", nb(I.technique[2], 1), true],
        ], "Un beau résultat avant réassurance, un petit après. C'est le prix de la tranquillité : le jour où une grande usine brûle, le réassureur paie. Le chapitre " + numero("reassurance") + " détaille ce mécanisme."),
      ),
    ],
    essentiel: [
      "L'assurance incendie est obligatoire pour les industries, les commerces et les hôtels.",
      "On assure le coût de reconstruction, sans le terrain, et les stocks à leur niveau le plus haut.",
      "La règle proportionnelle joue poste par poste : quelques dinars économisés peuvent en coûter des milliers.",
      "La perte d'exploitation remplace la marge, pas le chiffre d'affaires.",
      "Décennale : un seul contrat par chantier, souscrit avant l'ouverture, pour les dix ans qui suivent la réception.",
      "Peu de sinistres, mais très lourds : 81 % des primes d'incendie sont cédées en réassurance.",
    ],
    exercices: [
      exo("La règle proportionnelle", "Un stock vaut 250 000 DT. Il est assuré pour 200 000. Le feu en détruit pour 90 000. Quelle est l'indemnité ?", [["Indemnité", 72_000, "DT"]], `90 000 × 200 000 ÷ 250 000 = **${dt(72_000)}**.`),
      exo("Le bon capital", "Une villa a été achetée 620 000 DT, terrain compris (280 000). La reconstruire coûterait 390 000 DT. Quel capital faut-il déclarer pour le bâtiment ?", [["Capital", 390_000, "DT"]], `Le coût de reconstruction : **${dt(390_000)}**. Ni le prix d'achat, ni le prix d'achat moins le terrain.`),
      exo("La perte d'exploitation", "Une pâtisserie ferme deux mois. Ventes attendues : 160 000 DT. Ventes réalisées : 0. Marge brute : 55 %. Charges économisées : 8 000 DT. Quelle est l'indemnité ?", [["Indemnité", 80_000, "DT"]], `160 000 × 55 % = 88 000. 88 000 − 8 000 = **${dt(80_000)}**.`),
      exo("Le sinistre maximum", "Un site compte trois halls de 4 millions de dinars. Deux sont accolés, le troisième est isolé à cinquante mètres. Quel est le sinistre maximum possible, en millions ?", [["Montant", 8, "MD"]], "Les deux halls accolés brûlent ensemble : 2 × 4 = **8 millions**. Le troisième est à l'abri."),
      exo("La décennale contestée", "L'expert évalue les dommages à 240 000 DT. Le propriétaire conteste ce montant. Combien l'assureur doit-il verser sans attendre ?", [["Avance", 180_000, "DT"]], `75 % de 240 000 = **${dt(180_000)}**, dans les 100 jours du constat.`),
    ],
    sources: [
      CODE("articles 17, 27 à 30 et 95 à 100"),
      source("Obligation d'assurance incendie", "loi n° 80-88 du 31 décembre 1980 et décret n° 81-1595", "reglementation/loi-1980-88-art29"),
      source("Responsabilité décennale", "loi n° 94-9 du 31 janvier 1994, articles 1er à 10 ; décret n° 95-415", "reglementation/loi-1994-9-art1"),
      source("Chiffres des branches", "FTUSA, rapport 2025 ; CGA, rapports annuels"),
    ],
  });
}
