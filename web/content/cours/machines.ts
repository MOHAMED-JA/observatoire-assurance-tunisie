/** Chapitre sur les machines, l'informatique et les panneaux solaires. Imprimerie fictive ; peu de textes, surtout des usages du métier. */
import { atelier, barres, calcul, chapitre, CODE, def, empile, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const PV = 6 * 1_600;
if (PV !== 9_600 || (40_000 * 300_000) / 400_000 !== 30_000) throw new Error("machines");

export function machines() {
  return chapitre("machines", {
    chapeau: "Un moteur grille. Aucun feu, aucun voleur, aucune inondation. L'assurance incendie ne paie rien. Ce chapitre parle des contrats faits pour les choses qui tournent, calculent et captent le soleil.",
    objectifs: ["dire ce que l'assurance incendie laisse de côté ;", "choisir la bonne valeur à déclarer ;", "calculer une indemnité de bris de machine ;", "protéger l'informatique et ses données ;", "assurer un montage et des panneaux solaires ;", "chiffrer l'arrêt qui suit la panne."],
    ouverture: {
      titre: "La presse de Samia",
      blocs: [
        p("Samia imprime des étiquettes à Ben Arous. Sa presse vaut 400 000 DT. Un mardi, un boulon oublié tombe dans les rouleaux. Un bruit, puis plus rien."),
        p("Elle ouvre son contrat « multirisque professionnelle ». Incendie : oui. Vol : oui. Dégât des eaux : oui. Un boulon dans les rouleaux ? Le mot n'existe pas."),
        p("« Madame, dit l'expert, votre machine n'a pas brûlé. Elle s'est cassée. C'est un autre contrat. »"),
      ],
      note: "Personnages, prix et rendements fictifs. Ces contrats reposent surtout sur des usages : lisez toujours les conditions exactes.",
    },
    sections: [
      section("bris", "Le bris de machine",
        def("bris-machine", "Assurance des dommages soudains et imprévus d'une machine : fausse manœuvre, corps étranger, court-circuit, défaut caché."),
        p("L'idée est inversée. L'assurance incendie donne une **liste** d'événements couverts. Le bris de machine couvre **tout ce qui est soudain et imprévu**, sauf ce que le contrat exclut."),
        tableau("La même machine, deux contrats", ["Ce qui arrive", "Incendie", "Bris de machine"], [
          ["Un feu dans l'atelier", "oui", "non, en général"], ["Un boulon dans les rouleaux", "non", "**oui**"], ["Une erreur de l'opérateur", "non", "**oui**"], ["Une surtension", "parfois", "**oui**, souvent"], ["Une usure lente", "non", "non"], ["Une pièce qui se change tous les mois", "non", "non"],
        ], { largeurs: [44, 24, 32], note: "Usages du métier. Le contrat signé décide." }),
        p("Deux mots séparent le oui du non : **soudain** et **imprévu**. Un roulement qui s'use était prévisible. Un roulement qui explose un an après sa pose ne l'était pas."),
        p("L'assureur ne paie pas l'entretien. Il exige au contraire que l'entretien soit fait, et prouvé. Le carnet de maintenance est donc une pièce du dossier."),
      ),
      section("valeur", "Déclarer la bonne valeur",
        p("Presque toutes les mauvaises surprises viennent d'ici. La somme à déclarer est le prix **d'une machine neuve équivalente aujourd'hui**, avec le transport, les droits de douane et le montage. Ni le prix d'achat d'autrefois, ni la valeur dans les comptes."),
        formule("Indemnité avant franchise", "×", "dommage", "valeur déclarée ÷ valeur à neuf"),
        calcul("La presse de Samia", "Elle a déclaré 300 000 DT, son prix d'achat. La même presse coûte 400 000 DT aujourd'hui. Réparation : 40 000 DT. Franchise : 3 000 DT.", [
          ["Part assurée", "300 000 ÷ 400 000", "75 %"], ["Indemnité proportionnelle", "40 000 × 75 %", "30 000 DT"], ["Moins la franchise", "30 000 − 3 000", "27 000 DT", true], ["Reste à sa charge", "40 000 − 27 000", "13 000 DT"],
        ], `C'est la règle proportionnelle, expliquée au chapitre ${numero("incendie")}.`),
        h3("Réparer ou remplacer ?"),
        p("Si la machine se répare, on paie en général la réparation, sans déduire l'âge des pièces. Si elle est perdue, on paie sa valeur au jour du sinistre : le prix du neuf moins la vétusté. Certaines pièces subissent toujours une réduction : courroies, lames, pneus, rouleaux."),
        atelier("machine", "La panne de votre machine", "Changez la valeur déclarée, la réparation, la franchise et les jours d'arrêt. Baissez la valeur déclarée et regardez l'indemnité fondre."),
      ),
      section("arret", "La panne coûte moins cher que l'attente",
        p("La pièce vient d'Allemagne. Six semaines. Pendant ce temps, les clients de Samia vont ailleurs. Le contrat de bris paie la réparation. Il ne paie pas l'attente, sauf avec une garantie en plus : la **perte d'exploitation après bris de machine**."),
        calcul("Six semaines sans presse", "Marge : 1 500 DT par jour ouvré. Arrêt : 30 jours ouvrés. Le contrat ne paie pas les cinq premiers jours.", [
          ["Marge perdue", "30 × 1 500", "45 000 DT"], ["Jours payés", "30 − 5", "25 jours"], ["Indemnité", "25 × 1 500", "37 500 DT", true],
        ], "L'arrêt coûte ici plus que la réparation. C'est fréquent."),
        barres("Où part l'argent de Samia", { alt: "Coût de la réparation comparé au coût de l'arrêt.", unite: "DT", dec: 0, items: [{ nom: "Réparation", v: 40_000, c: "prix" }, { nom: "Marge perdue", v: 45_000, c: "cout", fort: true }] }, { note: "Avec une pièce de rechange en stock, l'arrêt tombe à une semaine." }),
        p(`Le chapitre ${numero("incendie")} explique la perte d'exploitation en détail. Ici, une seule différence : elle doit être liée à la panne, pas au feu.`),
      ),
      section("informatique", "L'informatique : la boîte et ce qu'elle contient",
        p("Un serveur vaut 12 000 DT. Les fichiers qu'il contient valent parfois l'entreprise. Un contrat **tous risques informatique** sépare donc trois choses."),
        tableau("Trois étages dans un contrat informatique", ["Étage", "Exemple", "Ce qui est payé"], [
          ["Le matériel", "un café sur le serveur", "réparation ou remplacement"], ["Les données", "la base clients à ressaisir", "le coût de la reconstitution"], ["Les frais supplémentaires", "louer des ordinateurs, payer des heures", "ce qu'il faut pour continuer"],
        ], { largeurs: [27, 38, 35] }),
        calcul("Le café du jeudi", "Un cabinet comptable perd un serveur. Dernière sauvegarde : dix jours.", [
          ["Serveur neuf", "prix du marché", "12 000 DT"], ["Ressaisie", "10 jours × 3 personnes × 80 DT", "2 400 DT"], ["Location de matériel", "forfait", "1 100 DT"], ["Total", "12 000 + 2 400 + 1 100", "15 500 DT", true],
        ], "Avec une sauvegarde de la veille, la ressaisie coûterait 240 DT."),
        p(`Un virus ou une rançon, c'est autre chose. Le contrat informatique classique les exclut souvent. Le chapitre ${numero("numerique")} traite ce risque.`),
        erreur("La sauvegarde dans la même pièce", "Un cabinet copie ses fichiers chaque soir sur un disque posé à côté du serveur. L'eau du plafond noie les deux.",
          ["Il croit que l'assureur paiera tout", "Beaucoup de contrats exigent une copie gardée ailleurs. Sinon, la reconstitution est réduite ou refusée."],
          ["Il garde une copie dehors", "Une copie dans un autre bâtiment ou en ligne. Et un essai de restauration deux fois par an."]),
      ),
      section("montage", "Pendant le montage",
        p("Une machine est fragile tant qu'elle n'est pas en place. Une grue la lève, des équipes la branchent, on la fait tourner pour la première fois. Le contrat **tous risques montage-essais** couvre cette période. Il s'arrête quand la machine est acceptée."),
        etapes("Une machine change trois fois d'assurance", { etapes: [
          { t: "En mer ou sur la route", x: `L'assurance transport, vue au chapitre ${numero("transport")}.`, c: "cie", quand: "transport" },
          { t: "Sur le site", x: "Montage, levage et essais. La période d'essai est la plus dangereuse.", c: "cout", quand: "montage" },
          { t: "En service", x: "Bris de machine et incendie. Le contrat commence le jour de l'acceptation, pas le mois suivant.", c: "prix", quand: "vie normale" },
        ] }, { note: "Les trous se cachent entre deux contrats : notez l'heure exacte du passage." }),
        p("Pour un bâtiment, le contrat voisin s'appelle tous risques chantier. Il protège les travaux, pas les murs terminés."),
      ),
      section("solaire", "Des panneaux sur le toit",
        p("Selon le secrétaire d'État chargé de la transition énergétique, près de **450 mégawatts** étaient posés sur les toits des ménages en avril 2026, avec le programme Prosol Élec lancé en 2010. Beaucoup de toits ont donc changé de valeur sans que l'assureur le sache."),
        tableau("Ce qui peut arriver là-haut", ["Événement", "Contrat à regarder", "Le piège"], [
          ["Grêle, vent, foudre", "habitation ou multirisque, avec extension", "les panneaux ne sont pas cités dans le contrat"],
          ["Onduleur grillé", "bris de machine ou garantie du fabricant", "deux garanties, deux durées différentes"],
          ["Feu parti d'un câble", "incendie", "l'installation n'a jamais été déclarée"],
          ["Panneau tombé sur un passant", "responsabilité civile", "le toit penche, les fixations rouillent"],
          ["Vol des panneaux", "vol", "les terrains isolés sont souvent exclus"],
        ], { largeurs: [28, 38, 34], note: "Nous n'avons trouvé aucun texte tunisien qui oblige un particulier à assurer ses panneaux." }),
        loi("Le toit a changé : dites-le", "Code des assurances, article 7", "code-assurances", "Si un fait nouveau rend fausses vos réponses au formulaire du risque, vous devez le déclarer par lettre recommandée, dans les **huit jours**. Relisez donc vos réponses sur le toit et l'électricité avant la pose."),
        calcul("Deux mois sans soleil", "Installation de 6 kilowatts. Hypothèse : 1 600 kWh par kilowatt et par an, à 0,300 DT le kWh. L'onduleur reste en panne 73 jours.", [
          ["Production d'un an", "6 × 1 600", "9 600 kWh"], ["Valeur d'un an", "9 600 × 0,3", "2 880 DT"], ["Part perdue", "73 ÷ 365", "20 %"], ["Perte", "2 880 × 20 %", "576 DT", true],
        ], "Pour une maison, cette perte se supporte. Pour une ferme solaire, elle s'assure."),
        empile("Une petite et une grande installation n'ont pas le même risque", { alt: "Répartition du coût d'un sinistre entre matériel et production perdue.", unite: "%", parts: [{ nom: "Matériel", c: "prix" }, { nom: "Production perdue", c: "cout" }], rows: [{ nom: "Maison", v: [85, 15] }, { nom: "Usine ou ferme solaire", v: [50, 50] }] }, { note: "Ordres de grandeur fictifs, pour montrer la différence." }),
        liste("Gardez le plan, la facture et le nom de l'installateur.", "Photographiez le toit avant et après la pose.", "Si les panneaux sont payés à crédit, vérifiez qui recevra l'indemnité.", "Prévenez les pompiers et l'expert : un panneau produit du courant même quand la maison est coupée."),
      ),
    ],
    essentiel: [
      "L'incendie couvre une liste ; le bris de machine couvre le soudain et l'imprévu.",
      "On déclare le prix d'une machine neuve équivalente, aujourd'hui.",
      "L'arrêt coûte souvent plus que la réparation : il s'assure à part.",
      "En informatique : le matériel, les données, les frais pour continuer.",
      "Transport, montage, service : trois périodes, trois contrats.",
      "Des panneaux solaires se déclarent à l'assureur.",
    ],
    exercices: [
      exo("Une machine sous-évaluée", "Valeur à neuf : 200 000 DT. Valeur déclarée : 160 000 DT. Réparation : 25 000 DT. Franchise : 2 000 DT. Quelle indemnité ?", [["Part assurée", 80, "%"], ["Indemnité", 18_000, "DT"]], "Part assurée : 160 000 ÷ 200 000 = **80 %**.", "25 000 × 80 % = 20 000, moins 2 000 de franchise : **18 000 DT**."),
      exo("Une machine perdue", "Un compresseur neuf vaut 50 000 DT. Il a six ans. La vétusté est de 5 % par an. Franchise : 1 000 DT. Combien reçoit l'assuré ?", [["Valeur au jour du sinistre", 35_000, "DT"], ["Indemnité", 34_000, "DT"]], "Vétusté : 6 × 5 % = 30 %. Valeur : 50 000 × 70 % = **35 000 DT**.", "Indemnité : 35 000 − 1 000 = **34 000 DT**."),
      exo("L'attente", "Marge : 900 DT par jour. Arrêt : 18 jours. Franchise : 3 jours. Quelle indemnité de perte d'exploitation ?", [["Indemnité", 13_500, "DT"]], "Jours payés : 18 − 3 = 15. Indemnité : 15 × 900 = **13 500 DT**."),
      exo("La sauvegarde", "Quatre employés ressaisissent six jours de travail. Une journée coûte 75 DT par personne. Combien coûte l'absence de sauvegarde ?", [["Coût", 1_800, "DT"]], "4 × 6 × 75 = **1 800 DT**."),
    ],
    sources: [
      CODE("article 7 : déclaration des changements"),
      source("Puissance installée sur les toits", "déclaration officielle rapportée par WMC avec l'agence TAP le 22 avril 2026", "https://www.webmanagercenter.com/2026/04/22/565294/energie-solaire-en-tunisie-450-mw-installes-sur-les-toits-des-menages-via-prosol-elec/"),
      source("Bris de machine, informatique, montage", "usages internationaux de ces contrats ; aucune offre tunisienne n'est décrite ici"),
      source("Exemples", "imprimerie, prix, production et tarif d'électricité fictifs"),
    ],
  });
}
