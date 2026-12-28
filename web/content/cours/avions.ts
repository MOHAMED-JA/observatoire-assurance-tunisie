/** Chapitre sur les avions et les drones. Exemples fictifs ; règles du code de l'aéronautique civile (loi n° 99-58 du 29 juin 1999). */
import { atelier, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, lignes, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const CAC = "https://www.transport.tn/uploads/Loi/aeronacivile.pdf";
if (40 * 250 * 0.004 !== 40) throw new Error("drones");

export function avions() {
  return chapitre("avions", {
    chapeau: "Un avion tombe rarement. Un drone tombe souvent. Entre les deux, la même question : qui paie ce qui arrive en dessous ?",
    objectifs: ["nommer les contrats de l'aviation ;", "expliquer la responsabilité de l'exploitant au sol ;", "savoir ce qu'une compagnie aérienne doit assurer ;", "situer le drone dans la loi actuelle ;", "chiffrer le risque d'un drone ;", "utiliser un drone dans un dossier de sinistre."],
    ouverture: {
      titre: "Le drone du mariage",
      blocs: [
        p("À La Marsa, Aymen filme un mariage avec un drone. L'image est belle. Puis une rafale, une branche, une chute. L'appareil finit sur le pare-brise d'une voiture. Un éclat blesse un invité à la main."),
        p("« C'est le vent », dit Aymen. Le propriétaire de la voiture ne discute pas du vent. Il demande un nom, une assurance et une autorisation de vol."),
        p("Aymen cherche dans son téléphone. Il trouve une facture d'achat. C'est tout."),
      ],
      note: "Personnages et montants fictifs. Les règles citées sont réelles ; celles des drones sont en cours d'évolution.",
    },
    sections: [
      section("sol", "Ce qui tombe du ciel se paie",
        p("Une personne qui marche dans la rue n'a rien accepté. Elle ne peut pas se protéger d'un avion. La loi la traite donc très bien."),
        loi("La règle la plus protectrice", "Code de l'aéronautique civile, articles 83 à 85", CAC, undefined, ["L'exploitant répond **de plein droit** des dommages causés au sol par l'appareil ou par ce qui s'en détache.", "La victime n'a pas à prouver une faute.", "L'exploitant ne peut se libérer qu'en prouvant la **faute de la victime**. Le vent n'est pas une excuse.", "En cas de location, le propriétaire et l'exploitant sont tenus ensemble, sauf si la location est inscrite au registre."]),
        def("responsabilite-plein-droit", "Responsabilité qui existe sans qu'il faille prouver une faute : le dommage et son lien avec l'activité suffisent."),
        p(`Comparez avec le chapitre ${numero("responsabilites")} : d'habitude, la victime doit montrer une faute, un dommage et un lien. Ici, la première marche disparaît.`),
        p("Entre deux aéronefs qui se heurtent en vol, la règle change. On revient au droit commun, et chacun discute ses fautes (article 82)."),
      ),
      section("contrats", "Les contrats d'un avion",
        tableau("Quatre risques en vol", ["Contrat", "Il protège", "Particularité"], [
          ["Corps", "l'appareil", "prix différent en vol et au sol"], ["Responsabilité au sol", "les personnes et les biens survolés", "montants énormes"], ["Responsabilité envers les passagers", "les voyageurs et leurs bagages", "règles internationales"], ["Accidents de l'équipage", "pilotes et personnel de cabine", "capitaux fixés d'avance"],
        ], { largeurs: [30, 38, 32] }),
        p("Une compagnie aérienne n'a pas le choix. Le cahier des charges du ministère du Transport l'oblige à s'assurer auprès d'une compagnie **tunisienne**, pour sa responsabilité de transporteur et pour les tiers au sol."),
        p("Aucune compagnie d'assurance ne garde seule un tel risque. Un avion de ligne vaut des centaines de millions de dinars. L'assureur local garde une part infime. Le reste part chez des réassureurs du monde entier."),
        calcul("Qui porte vraiment le risque ?", "Un appareil est assuré pour 150 millions de dinars. L'assureur local garde 1 %.", [
          ["Part gardée", "150 000 000 × 1 %", "1 500 000 DT"], ["Part cédée", "150 000 000 − 1 500 000", "148 500 000 DT", true],
        ], `Exemple fictif. Le mécanisme est expliqué au chapitre ${numero("reassurance")}.`),
        h3("Les passagers"),
        p("La responsabilité envers les voyageurs suit la convention de Varsovie de 1929 et les textes ratifiés qui l'ont modifiée ou remplacée. En Tunisie, cette règle vaut même pour un vol intérieur (article 118). Le passager a **deux ans** pour agir en justice (article 119). Ensuite, son droit est perdu."),
        p("Un avion peut aussi être hypothéqué, comme une maison. Avant de payer, l'assureur doit donc demander la liste des hypothèques. S'il paie sans le faire, il risque de payer deux fois (article 28)."),
      ),
      section("drone", "Le drone est-il un avion ?",
        p("Le code définit l'aéronef comme tout appareil qui peut se soutenir dans l'air grâce aux réactions de l'air. À la lettre, un drone y ressemble beaucoup. Mais le texte date de 1999. Personne ne pensait alors au cadeau d'anniversaire qui vole."),
        def("drone", "Appareil volant sans personne à bord, commandé à distance ou programmé."),
        etapes("Où en est la règle en Tunisie ?", { etapes: [
          { t: "Un arrêté ancien", x: "D'après la presse, l'arrêté interministériel du 6 avril 1995 sert encore de base. Il exige une autorisation avant de voler et de filmer.", c: "cie", quand: "1995" },
          { t: "Un projet de décret", x: "Le ministère du Transport a publié un projet propre aux drones. Nous n'avons pas trouvé la preuve de son adoption.", c: "taxe", quand: "2021" },
          { t: "Aujourd'hui", x: "Une demande d'autorisation passe par plusieurs administrations. La presse décrivait encore cette procédure en novembre 2026.", c: "cout", quand: "2026" },
        ] }, { note: "Règle à vérifier auprès du ministère avant tout vol. Ce livre ne remplace pas une réponse officielle." }),
        p("Et l'assurance ? Nous n'avons trouvé **aucun texte** tunisien qui impose un contrat propre aux drones. La responsabilité, elle, existe toujours. Aymen paiera la voiture et la main, assuré ou non."),
        erreur("« Ma responsabilité civile familiale suffit »", "Un particulier filme un mariage contre de l'argent. Le drone tombe. Il envoie le dossier à son assureur habitation.",
          ["Il croit que le contrat suit tous ses gestes", "Les engins volants et les activités payées sont souvent exclus. Le refus est probable."],
          ["Il demande un contrat adapté", "Il décrit l'appareil, l'usage, les lieux et l'autorisation. Il garde la réponse écrite."]),
      ),
      section("prix", "Quel prix pour un drone ?",
        p("Un drone de film ressemble à un bon exercice de tarification. Prenons une petite société de quarante drones qui volent 250 fois par an."),
        formule("Coût moyen d'un an", "×", "nombre de vols", "probabilité de chute", "coût d'une chute"),
        calcul("La flotte de quarante drones", "Hypothèses : 4 chutes pour 1 000 vols. Une chute sur dix touche quelqu'un ou quelque chose, pour 5 000 DT en moyenne. Chaque chute abîme le drone, pour 600 DT.", [
          ["Vols par an", "40 × 250", "10 000"], ["Chutes attendues", "10 000 × 4 ÷ 1 000", "40"], ["Dommages aux drones", "40 × 600", "24 000 DT"], ["Dommages aux autres", "4 × 5 000", "20 000 DT"], ["Coût pur", "24 000 + 20 000", "44 000 DT", true], ["Par drone", "44 000 ÷ 40", "1 100 DT"],
        ], "La casse du drone est fréquente et prévisible : la société peut la garder. Le blessé est rare et cher : c'est lui qu'il faut assurer."),
        atelier("drone", "Le risque de votre drone", "Changez le nombre de vols, le taux de chute et le coût d'un blessé. Regardez ce qui pèse le plus."),
        lignes("Plus on vole, plus l'accident devient certain", { alt: "Probabilité d'au moins une chute selon le nombre de vols, pour 4 chutes pour 1 000 vols.", unite: "%", dec: 0, axe: "Nombre de vols", min: 0, x: ["0", "100", "200", "300", "400", "500"], series: [{ nom: "Au moins une chute", c: "cout", v: [0, 100, 200, 300, 400, 500].map((n) => Math.round((1 - 0.996 ** n) * 100)) }] }, { note: `Calcul : 1 − 0,996 multiplié par lui-même à chaque vol. Voir le chapitre ${numero("risque")}.` }),
      ),
      section("questions", "Les questions de l'assureur",
        p("Avant de donner un prix, l'assureur pose des questions. Elles sont aussi la meilleure liste de sécurité."),
        tableau("Le formulaire d'un pilote de drone", ["Question", "Pourquoi elle compte"], [
          ["Quel poids ?", "l'énergie du choc augmente avec le poids et la vitesse"], ["Au-dessus de qui ?", "une foule n'est pas un champ"], ["Quelle autorisation ?", "un vol interdit peut priver de garantie"], ["Que transporte-t-il ?", "un produit agricole peut brûler le champ du voisin"], ["Quelles images ?", "filmer un jardin privé pose une question de vie privée"],
        ], { largeurs: [34, 66] }),
        p(`Le dernier point n'est pas un détail. Peu de contrats couvrent une atteinte à la vie privée. Le chapitre ${numero("conformite")} rappelle les règles sur les données personnelles.`),
      ),
      section("utile", "Quand le drone travaille pour l'assureur",
        p("Le même appareil peut aider. Après une grêle, il survole cinquante hectares en une heure. Après un incendie, il montre un toit que personne n'ose gravir."),
        liste("**Mesurer et prouver** : images datées, prises avant et après.", "**Prévenir** : chaleur anormale sur des panneaux solaires.", "**Protéger** : l'expert reste au sol."),
        calcul("Expertiser un champ", "Un verger de 50 hectares. À pied, un expert visite 5 hectares par jour, pour 200 DT la journée. Le drone coûte 700 DT, plus une journée d'expert.", [
          ["À pied", "50 ÷ 5 × 200", "2 000 DT"], ["Avec le drone", "700 + 200", "900 DT"], ["Gain", "2 000 − 900", "1 100 DT", true],
        ], "Tarifs fictifs. Le gain de temps compte souvent plus que l'argent."),
        p("L'image ne remplace pas l'expert. Et l'autorisation de vol s'impose à l'assureur comme aux autres."),
      ),
    ],
    essentiel: [
      "Au sol, l'exploitant répond de plein droit ; seule la faute de la victime le libère.",
      "Une compagnie aérienne doit assurer ses passagers et les tiers au sol.",
      "Le passager a deux ans pour agir.",
      "Un drone demande une autorisation ; sa réglementation propre reste à confirmer.",
      "La casse du drone se garde, le blessé s'assure.",
      "Le contrat habitation exclut souvent les engins volants.",
    ],
    exercices: [
      exo("La facture d'Aymen", "Pare-brise et capot : 3 800 DT. Soins et arrêt de l'invité : 1 900 DT. Son contrat aurait eu une franchise de 500 DT. Combien doit-il, et combien aurait payé l'assureur ?", [["Total dû", 5_700, "DT"], ["Payé par l'assureur", 5_200, "DT"]], "Total : 3 800 + 1 900 = **5 700 DT**.", "Assureur : 5 700 − 500 = **5 200 DT**."),
      exo("Les chutes d'une année", "Une société fait 3 000 vols par an. On compte 5 chutes pour 1 000 vols. Une chute coûte 800 DT. Quel budget prévoir ?", [["Chutes attendues", 15, ""], ["Budget", 12_000, "DT"]], "Chutes : 3 000 × 5 ÷ 1 000 = **15**.", "Budget : 15 × 800 = **12 000 DT**."),
      exo("La part gardée", "Un avion est assuré pour 80 000 000 DT. L'assureur garde 0,5 %. Un dommage de 6 000 000 DT survient. Combien paie-t-il sur son propre argent ?", [["Part gardée", 30_000, "DT"]], "6 000 000 × 0,5 % = **30 000 DT**. Les réassureurs paient le reste."),
      exo("Voler ou marcher", "Un champ de 30 hectares se visite à pied en 6 jours, à 150 DT par jour. Un drone fait le travail pour 600 DT, tout compris. Quel est le gain ?", [["Visite à pied", 900, "DT"], ["Gain", 300, "DT"]], "À pied : 6 × 150 = **900 DT**.", "Gain : 900 − 600 = **300 DT**, et cinq jours de moins."),
    ],
    sources: [
      source("Code de l'aéronautique civile", "loi n° 99-58 du 29 juin 1999, articles 28, 82 à 85, 118 et 119", CAC),
      source("Cahier des charges des exploitants", "ministère du Transport, paragraphe 10.2 sur l'assurance", "https://www.transport.tn/uploads/CahierCharges/11.pdf"),
      source("Projet de décret sur les drones", "article de L'Économiste maghrébin du 17 février 2021", "https://www.leconomistemaghrebin.com/2021/02/17/tunisie-reglementation-utilisation-drones/"),
      source("Autorisation de vol", "article de Tuniscope, en arabe, novembre 2026", "https://www.tuniscope.com/article/444869/actu-arabe/arabe/drone-autorisation-tunisie-4304212"),
      CODE("article 4 : ce que l'on peut assurer"),
      source("Exemples", "taux de chute, prix et montants fictifs"),
    ],
  });
}
