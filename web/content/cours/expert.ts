/** Chapitre sur le métier d'expert en assurance. Personnages et montants fictifs ; textes : code des assurances, décret 2002-544, code de procédure civile. */
import { atelier, barres, calcul, chapitre, CODE, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { stockComptable } from "@/lib/cours/sinistres";
import { numero } from "./plan";

const STOCK = Math.round(stockComptable(80_000, 140_000, 210_000, 0.3));
if (STOCK !== 73_000 || STOCK - 21_000 + 4_320 + 10_800 !== 67_120) throw new Error("expert : l'exemple ne correspond plus au texte.");

export function expert() {
  return chapitre("expert", {
    chapeau: "L'assureur connaît le contrat. L'assuré connaît sa perte. Entre les deux, une personne vient voir, mesurer et écrire. Ce chapitre suit une visite d'expert du premier pas au dernier mot.",
    objectifs: ["dire ce qu'un expert fait, et ce qu'il n'a pas le droit de décider ;", "préparer et conduire une visite ;", "chercher une cause sans accuser ;", "retrouver un stock brûlé grâce aux livres ;", "écrire un rapport utile ;", "régler un désaccord entre deux experts."],
    ouverture: {
      titre: "L'odeur de la suie",
      blocs: [
        p("Sept heures du matin, à Ksar Hellal. La boutique de tissus de Wafa a brûlé dans la nuit. Elle attend sur le trottoir, une liste à la main : « 95 000 DT de perte. »"),
        p("Nader arrive en bottes, avec une lampe et un carnet. Il ne regarde pas la liste. Il demande : « Vous avez dormi ? » Puis : « Montrez-moi d'abord la porte. »"),
        p("Quatre heures plus tard, il n'a accusé personne et n'a rien promis. Mais il sait où le feu a commencé, combien il y avait de rouleaux, et pourquoi 95 000 n'est pas le bon chiffre."),
      ],
      note: `Personnages et montants fictifs. L'expertise automobile, son barème et le procès-verbal de carence sont au chapitre ${numero("auto")}.`,
    },
    sections: [
      section("role", "Un témoin qui sait compter",
        loi("Une mission exclusivement technique", "Code des assurances, article 79", "code-assurances", "L'expert recherche les causes, la nature et l'étendue des dommages, puis les évalue. Il signe un cahier des charges et s'inscrit sur un registre tenu par l'association des compagnies."),
        p("Le mot important est **technique**. L'expert dit : « le feu est parti de cette prise ». Il ne dit pas : « le contrat ne couvre pas ». Cette phrase-là appartient à la compagnie."),
        tableau("Qui fait quoi ?", ["La question", "Qui répond"], [
          ["Que s'est-il passé ?", "l'expert"], ["Combien cela coûte-t-il ?", "l'expert"], ["Le contrat couvre-t-il ce cas ?", "la compagnie"], ["Combien paie-t-on, et quand ?", "la compagnie"], ["Qui est coupable ?", "le juge"],
        ], { largeurs: [58, 42] }),
        h3("Trois experts, trois clients"),
        tableau("Ne les confondez pas", ["L'expert…", "est choisi par", "est payé par", "travaille pour"], [
          ["de la compagnie", "la compagnie", "la compagnie", "chiffrer le dossier"], ["de l'assuré", "l'assuré", "l'assuré, sauf garantie spéciale", "vérifier et défendre ses chiffres"], ["judiciaire", "le juge", "une provision fixée par le juge", "éclairer le tribunal"],
        ], { largeurs: [20, 22, 30, 28] }),
        def("commissaire-avaries", "Il constate les dommages des marchandises transportées. Il peut aussi exercer le recours contre le responsable et prendre des mesures d'urgence. On ne peut pas être à la fois expert et commissaire d'avaries."),
        h3("Devenir expert"),
        loi("Les conditions pour s'inscrire", "Décret n° 2002-544 du 5 mars 2002, articles 1, 2 et 4", "decret-2002-543-art1", undefined, ["Être de nationalité tunisienne, sans condamnation pour une faute volontaire, ni faillite.", "Avoir réussi un premier cycle d'études supérieures dans sa spécialité.", "Prouver **cinq ans** d'expérience, au moins, dans cette spécialité.", "Choisir **deux spécialités** au plus."]),
        p("Une compagnie doit choisir ses experts sur ce registre (article 81). Pour un besoin très particulier, elle peut demander une autorisation et en appeler un autre."),
      ),
      section("visite", "La visite, minute par minute",
        p("Une bonne visite suit toujours le même ordre. On va du plus large au plus petit. Et l'on écoute avant de mesurer."),
        etapes("Quatre heures avec Nader", { etapes: [
          { t: "Avant de partir", x: "Lire la déclaration, le contrat et le plan. Noter les capitaux et la franchise. Prendre bottes, casque, lampe et mètre.", c: "cie", quand: "la veille" },
          { t: "Dehors", x: "Faire le tour. Photographier les quatre façades. Regarder les serrures et les compteurs.", c: "prix", quand: "20 minutes" },
          { t: "Écouter", x: "Laisser l'assuré raconter sans le couper. Poser ensuite des questions ouvertes.", c: "prix", quand: "30 minutes" },
          { t: "Dedans", x: "Aller de la zone intacte vers la zone la plus abîmée. Ne rien déplacer avant la photo.", c: "cout", quand: "2 heures" },
          { t: "Compter", x: "Mesurer les surfaces, compter les objets, garder des échantillons.", c: "cout", quand: "1 heure" },
          { t: "Dire la suite", x: "Lister les pièces à fournir et donner une date. Ne promettre aucun montant.", c: "cie", quand: "10 minutes" },
        ] }, { note: "Durées données pour une petite boutique." }),
        h3("Les bonnes questions"),
        tableau("Une question ouverte vaut dix accusations", ["À éviter", "À préférer"], [
          ["« Vous aviez laissé le chauffage allumé ? »", "« Racontez-moi la fermeture d'hier soir. »"], ["« Il y avait vraiment autant de tissu ? »", "« Où notez-vous vos achats ? »"], ["« C'est la faute de l'électricien, non ? »", "« Qui a travaillé ici ces derniers mois ? »"],
        ], { largeurs: [50, 50] }),
        p("Une question qui contient déjà la réponse ne sert à rien. L'assuré dira oui par fatigue, ou non par peur."),
        h3("Sauver ce qui peut l'être"),
        p("Le premier jour, l'argent se perd encore : la pluie entre, la suie ronge le métal. L'expert demande de couvrir le toit, de sécher et de trier. Ces frais raisonnables évitent des pertes plus grandes. Gardez toutes les factures."),
      ),
      section("cause", "Chercher la cause sans accuser",
        p("Une trace seule ne prouve rien. L'expert cherche plusieurs traces qui racontent la même histoire."),
        tableau("Lire une scène", ["Ce que l'on voit", "Ce que cela peut dire", "Comment le vérifier"], [
          ["Un mur plus brûlé en bas, en forme de V", "le feu a peut-être commencé là", "chercher une prise, un appareil, un déchet"],
          ["Des fils soudés en petites boules", "un court-circuit", "savoir s'il a causé le feu, ou s'il l'a suivi"],
          ["Une auréole au plafond, sèche au centre", "une fuite ancienne et répétée", "mesurer l'humidité, interroger le voisin"],
          ["Du verre brisé tombé dehors", "la vitre a cédé de l'intérieur", "comparer avec le récit du vol"],
          ["Une fissure en escalier dans les briques", "le sol a bougé", "poser un témoin et revenir dans un mois"],
        ], { largeurs: [36, 30, 34], note: "Indices du métier, jamais des preuves à eux seuls." }),
        p("Chez Wafa, le mur est creusé derrière la caisse. La multiprise a fondu. Le chauffage d'appoint, lui, est débranché : sa fiche est propre. Nader écrit « départ probable au niveau de la multiprise ». Le mot **probable** est honnête. Il n'écrit pas « certain »."),
        erreur("Commencer par la conclusion", "Un expert débutant apprend que le commerçant a des dettes. Il ne cherche plus que des signes d'incendie volontaire.",
          ["Il voit ce qu'il s'attend à voir", "Il oublie la multiprise. Son rapport tombe au premier contrôle."],
          ["Il écrit d'abord toutes les causes possibles", `Puis il les barre une par une, avec une raison. Un vrai soupçon suit la méthode du chapitre ${numero("fraude")}.`]),
      ),
      section("chiffrer", "Compter ce qui n'existe plus",
        p("Comment compter des rouleaux partis en fumée ? Dans les livres. Un stock ne disparaît jamais tout à fait : il a été acheté, et une partie a été vendue."),
        formule("Stock du jour", "−", "dernier inventaire + achats", "coût de ce qui a été vendu"),
        calcul("Le stock de Wafa", "Inventaire au 1er janvier : 80 000 DT. Achats jusqu'à l'incendie : 140 000 DT. Ventes : 210 000 DT. Elle garde 30 % du prix de vente comme marge.", [
          ["Coût des tissus vendus", "210 000 × 70 %", "147 000 DT"], ["Stock avant le feu", "80 000 + 140 000 − 147 000", "73 000 DT"], ["Tissus sauvés, comptés sur place", "inventaire de l'expert", "21 000 DT"], ["Tissus perdus", "73 000 − 21 000", "52 000 DT", true],
        ], "On compte au prix d'achat, pas au prix de vente. La marge future est une autre garantie."),
        h3("Les murs et les étagères"),
        calcul("La remise en état", "120 m² de murs à refaire, à 45 DT le mètre, avec 20 % d'usure. Des étagères neuves à 18 000 DT, qui avaient déjà servi 6 ans sur 15.", [
          ["Murs neufs", "120 × 45", "5 400 DT"], ["Murs, usure déduite", "5 400 × 80 %", "4 320 DT"], ["Usure des étagères", "6 ÷ 15", "40 %"], ["Étagères, usure déduite", "18 000 × 60 %", "10 800 DT"], ["Dommage total", "52 000 + 4 320 + 10 800", "67 120 DT", true],
        ], `La [[vetuste]], la franchise et la sous-assurance sont expliquées au chapitre ${numero("sinistre")}.`),
        barres("La liste de Wafa et le calcul de Nader", { alt: "La demande atteint 95 000 DT ; l'évaluation donne 67 120 DT, dont 52 000 DT de tissus.", unite: "DT", dec: 0, items: [{ nom: "Demande de Wafa", v: 95_000, c: "cout" }, { nom: "Évaluation de Nader", v: 67_120, c: "prix", fort: true }, { nom: "dont tissus", v: 52_000, c: "cie" }, { nom: "dont murs et étagères", v: 15_120, c: "taxe" }] }, { note: "Wafa n'a pas menti : elle avait compté au prix de vente, et au prix du neuf." }),
        atelier("stock", "Retrouver un stock disparu", "Changez les achats, les ventes et la marge. Une erreur de quelques points sur la marge déplace vite des milliers de dinars."),
        p("Et si les livres sont absents ? L'expert croise ce qui reste : factures des fournisseurs, relevés de banque, déclarations de TVA, photos anciennes, place sur les rayons. Il explique sa méthode. Il écrit aussi son doute."),
      ),
      section("rapport", "Écrire pour quelqu'un qui n'était pas là",
        p("Le rapport sera lu par un gestionnaire, un réassureur, un avocat, peut-être un juge. Aucun n'a vu la boutique. Chaque phrase doit donc tenir toute seule."),
        etapes("Les six parties d'un bon rapport", { etapes: [
          { t: "La mission", x: "Qui a demandé quoi, et à quelle date.", c: "cie" }, { t: "Les personnes et les lieux", x: "Qui était présent. Où. À quelle heure.", c: "cie" }, { t: "Les faits constatés", x: "Ce que l'expert a vu lui-même, photos numérotées.", c: "prix" },
          { t: "Les déclarations", x: "Ce que l'on lui a dit, avec le nom de chacun.", c: "prix" }, { t: "La cause", x: "Les hypothèses, celles qui sont écartées, celle qui reste.", c: "cout" }, { t: "Le chiffrage", x: "Quantité, prix, usure. Un tableau que l'on peut refaire.", c: "cout" },
        ] }, { source: "Plan d'usage dans le métier." }),
        tableau("Trois verbes à ne jamais mélanger", ["Le verbe", "Il veut dire", "Exemple"], [
          ["« Je constate »", "je l'ai vu", "la multiprise est fondue"], ["« On m'a déclaré »", "quelqu'un me l'a dit", "Wafa a fermé à 19 h 30"], ["« J'en déduis »", "c'est mon raisonnement", "le départ est probable derrière la caisse"],
        ], { largeurs: [28, 28, 44] }),
        liste("**À bannir** : « l'assuré prétend ». Écrivez « l'assuré déclare ».", "**À bannir** : « le sinistre n'est pas garanti ». Ce n'est pas votre rôle.", "**À bannir** : un total sans détail. Un chiffre que l'on ne peut pas refaire ne vaut rien.", "**À garder** : ce qui gêne votre conclusion. Un rapport honnête est plus solide."),
      ),
      section("desaccord", "Quand deux experts ne voient pas pareil",
        p("Wafa n'est pas d'accord sur la marge. Elle paie son propre expert. Il trouve 25 % au lieu de 30. Le stock vendu coûtait donc plus cher, et le stock restant est plus petit."),
        calcul("L'effet de cinq points de marge", "Mêmes livres, autre marge.", [
          ["Coût des ventes à 25 %", "210 000 × 75 %", "157 500 DT"], ["Stock avant le feu", "220 000 − 157 500", "62 500 DT"], ["Tissus perdus", "62 500 − 21 000", "41 500 DT"], ["Écart avec Nader", "52 000 − 41 500", "10 500 DT", true],
        ], "Son propre expert lui fait perdre 10 500 DT. Un expert dit la vérité, même à celui qui le paie."),
        etapes("L'escalier du désaccord", { etapes: [
          { t: "Expliquer", x: "Les deux experts comparent leurs tableaux, ligne par ligne. Beaucoup d'écarts viennent d'une simple erreur de surface.", c: "prix" },
          { t: "Appeler un troisième expert", x: "Beaucoup de contrats le prévoient. Chaque partie paie en général le sien, et la moitié du troisième.", c: "cie" },
          { t: "Demander un expert au juge", x: "Il reçoit une mission précise et convoque tout le monde.", c: "cout" },
        ] }, { note: "Lisez la clause d'expertise de votre contrat : elle fixe l'ordre et les frais." }),
        loi("L'expert éclaire, le juge décide", "Code de procédure civile et commerciale, articles 101 à 112", "https://chaexpert.com/documents/CODE%20DES%20PROCDURES%20CIV%20ET%20COMMERCIALES.pdf", undefined, ["Le juge fixe la mission, la provision et un délai de **trois mois** au plus, prolongeable une fois.", "L'expert convoque les parties par lettre recommandée.", "Son avis **ne lie pas** le tribunal : le juge peut s'en écarter."]),
        h3("Rester indépendant"),
        p("Un expert reçoit souvent ses missions des mêmes compagnies. Il connaît aussi les garagistes, les maçons, les commerçants de sa ville. Trois règles le protègent : refuser un dossier où il a un intérêt, refuser tout cadeau, et signer le même chiffre quel que soit le client."),
      ),
    ],
    essentiel: [
      "L'expert cherche la cause et chiffre ; il ne parle jamais de garantie.",
      "On visite du dehors vers le dedans, et l'on photographie avant de toucher.",
      "Toutes les causes possibles d'abord, la conclusion ensuite.",
      "Un stock brûlé se retrouve dans les livres, au prix d'achat.",
      "Je constate, on m'a déclaré, j'en déduis : trois phrases différentes.",
      "L'avis de l'expert n'oblige pas le juge.",
    ],
    exercices: [
      exo("Le magasin de chaussures", "Inventaire : 60 000 DT. Achats : 90 000 DT. Ventes : 150 000 DT, avec 40 % de marge. L'expert retrouve 12 000 DT de chaussures intactes. Quel stock avant le sinistre ? Quelle perte ?", [["Stock avant", 60_000, "DT"], ["Perte", 48_000, "DT"]], "Coût des ventes : 150 000 × 60 % = 90 000 DT. Stock : 60 000 + 90 000 − 90 000 = **60 000 DT**.", "Perte : 60 000 − 12 000 = **48 000 DT**."),
      exo("Le plafond", "80 m² de plafond à refaire, à 55 DT le mètre. L'usure est de 25 %. Quel est le dommage, usure déduite ?", [["Dommage", 3_300, "DT"]], "Neuf : 80 × 55 = 4 400 DT. Après usure : 4 400 × 75 % = **3 300 DT**."),
      exo("La marge oubliée", "Un commerçant réclame 40 000 DT, comptés au prix de vente. Sa marge est de 35 % du prix de vente. Quelle est la perte au prix d'achat ?", [["Perte", 26_000, "DT"]], "40 000 × 65 % = **26 000 DT**."),
      exo("Le troisième expert", "L'expert de la compagnie coûte 900 DT, celui de l'assuré 700 DT, le troisième 1 200 DT. Chacun paie le sien et la moitié du troisième. Combien paie l'assuré ?", [["Part de l'assuré", 1_300, "DT"]], "700 + 1 200 ÷ 2 = 700 + 600 = **1 300 DT**."),
    ],
    sources: [
      CODE("articles 79 à 81 : experts et commissaires d'avaries"),
      source("Inscription des experts", "décret n° 2002-544 du 5 mars 2002, publié avec le décret 2002-543 sur les actuaires"),
      source("Expertise judiciaire", "code de procédure civile et commerciale, articles 101 à 112, dans une version consolidée jusqu'en 2010 ; vérifier le texte en vigueur", "https://chaexpert.com/documents/CODE%20DES%20PROCDURES%20CIV%20ET%20COMMERCIALES.pdf"),
      source("Déroulé de visite, plan du rapport", "usages du métier"),
      source("Boutique de Wafa", "personnages, prix et marges fictifs"),
    ],
  });
}
