/** Chapitre-guide : douze activités, leurs risques et leurs contrats. Fiches courtes ; renvois vers les chapitres détaillés. */
import { atelier, barres, calcul, chapitre, CODE, erreur, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const n = numero;
const L = [27, 40, 33];
const COLS = ["Le risque", "Le contrat qui répond", "La question à poser"];

export function activites() {
  return chapitre("activites", {
    chapeau: "Un café et une clinique n'ont pas peur des mêmes choses. Voici douze métiers, douze fiches et, pour chacun, la question que le client oublie. Ouvrez à la page du vôtre.",
    objectifs: ["trouver en une minute les risques d'un métier ;", "poser la question que personne ne pose ;", "éviter les garanties inutiles ;", "comparer le coût moyen et le pire jour ;", "préparer un rendez-vous avec un client ;", "construire la fiche d'un nouveau métier."],
    ouverture: {
      titre: "La tournée d'Ines",
      blocs: [
        p("Ines débute dans une agence de Béja. Son premier jour, elle visite quatre clients : un agriculteur, une pharmacienne, un garagiste et une directrice de crèche."),
        p("Au premier, elle récite la brochure. Il bâille. À la deuxième, elle demande : « Que se passe-t-il si votre réfrigérateur s'arrête la nuit ? » La pharmacienne pose son stylo. « Personne ne m'avait demandé cela. »"),
        p("Le soir, Ines jette la brochure. Elle ouvre un carnet et écrit un métier par page. Ce chapitre est son carnet."),
      ],
      note: "Personnages et montants fictifs. Chaque fiche donne des pistes, pas une liste officielle : le contrat et la situation du client décident.",
    },
    sections: [
      section("methode", "Avant les fiches : quatre questions",
        p("Tous les métiers se laissent lire de la même façon."),
        liste("**Que possède-t-il ?** Des murs, des machines, un stock, des données.", "**À qui peut-il faire du mal ?** Des clients, des passants, des salariés.", "**Qu'est-ce qui l'arrêterait ?** Un feu, une panne, une fermeture, une personne absente.", "**Qu'est-ce que la loi exige ?** Véhicules, incendie, caisse, chantier."),
        loi("Le socle commun", "Loi n° 80-88 du 31 décembre 1980, article 29", "loi-1980-88-art29", "Une industrie, un commerce ou un hôtel doit assurer ses biens d'exploitation contre l'incendie. Nous ne le répétons pas dans chaque fiche. Il en va de même pour les véhicules et pour l'affiliation des salariés à la caisse."),
        p("Pour savoir quoi assurer d'abord, comparez deux nombres : ce que le risque coûte **en moyenne**, et ce qu'il coûte **le pire jour**."),
        formule("Coût moyen d'un an", "×", "probabilité dans l'année", "coût le jour où cela arrive"),
        atelier("trier-risque", "Garder ou assurer ?", "Changez la probabilité, le coût, la prime et la réserve de l'entreprise. La réponse dépend surtout de la réserve."),
      ),
      section("table", "Nourrir et accueillir",
        h3("Le café et le restaurant"),
        tableau("Fiche 1 : le restaurant", COLS, [
          ["Un client malade", "responsabilité du produit servi", "La livraison à domicile est-elle comprise ?"], ["La hotte prend feu", "incendie, avec perte d'exploitation", "Quand la hotte a-t-elle été nettoyée ?"], ["La chambre froide s'arrête", "marchandises sous température", "À partir de combien d'heures ?"],
        ], { largeurs: L }),
        h3("L'hôtel"),
        tableau("Fiche 2 : l'hôtel", COLS, [
          ["Un enfant dans la piscine", "responsabilité envers les clients", "Le surveillant est-il salarié ou sous-traitant ?"], ["Un bagage disparu", "biens confiés", "Quel plafond par chambre ?"], ["Une saison perdue", "perte d'exploitation", "Que se passe-t-il si seule la route est coupée ?"],
        ], { largeurs: L }),
        p("Le point commun : **le calendrier**. Un hôtel brûlé en août ne perd pas la même chose qu'un hôtel brûlé en janvier. La marge se déclare mois par mois."),
        calcul("Le même feu, deux saisons", "Un hôtel réalise 600 000 DT de marge par an, dont 60 % en trois mois d'été. Un feu le ferme trois mois.", [
          ["Fermé l'été", "600 000 × 60 %", "360 000 DT", true], ["Un mois hors saison", "600 000 × 40 % ÷ 9", "26 666,667 DT"], ["Fermé l'hiver, trois mois", "3 × 26 666,667", "80 000 DT", true],
        ], "Un contrat qui paie « un quart de la marge annuelle » verserait 150 000 DT dans les deux cas. Trop peu l'été, trop l'hiver."),
      ),
      section("soigner", "Soigner et garder",
        h3("La pharmacie"),
        tableau("Fiche 3 : la pharmacie", COLS, [
          ["Le réfrigérateur s'arrête", "marchandises sous température, bris de machine", "Y a-t-il une alarme et un relevé ?"], ["Une boîte pour une autre", "responsabilité professionnelle", "Le remplaçant est-il couvert ?"], ["Un vol la nuit", "vol, avec les médicaments chers", "Quel plafond par produit ?"],
        ], { largeurs: L }),
        h3("Le cabinet médical et la clinique"),
        p(`La responsabilité médicale est traitée au chapitre ${n("responsabilites")}. La fiche ajoute trois oublis : les données des patients, l'appareil d'imagerie, le revenu du médecin arrêté.`),
        h3("La crèche et l'école"),
        tableau("Fiche 4 : la crèche", COLS, [
          ["Un enfant se blesse seul", "individuelle accident pour chaque enfant", "Les sorties sont-elles comprises ?"], ["Un défaut de surveillance", "responsabilité de l'établissement", "Combien d'enfants par adulte ?"], ["Un repas contaminé", "responsabilité du produit servi", "Le traiteur est-il assuré ?"],
        ], { largeurs: L }),
        erreur("Une seule garantie pour les enfants", "Une directrice a une responsabilité civile. Un enfant tombe en courant et se casse une dent. Personne n'a commis de faute.",
          ["Elle pense que tout accident est couvert", "Sans faute, la responsabilité ne joue pas. Les parents paient le dentiste."],
          ["Elle ajoute une individuelle accident", "Quelques dinars par enfant et par an. Le contrat paie sans chercher de coupable."]),
      ),
      section("produire", "Produire et construire",
        h3("L'agriculteur"),
        tableau("Fiche 5 : l'exploitation agricole", COLS, [
          ["La grêle ou la sécheresse", `assurance grêle, fonds des calamités (chapitre ${n("climat")})`, "L'inscription au fonds est-elle à jour ?"], ["Une bête malade", "mortalité du bétail", "Quel vaccin est exigé ?"], ["Le tracteur sur la route", "responsabilité du véhicule", "La remorque est-elle déclarée ?"],
        ], { largeurs: L, note: "La remorque entre aussi dans l'obligation d'assurance : article 110 du code des assurances." }),
        h3("L'artisan du bâtiment"),
        tableau("Fiche 6 : le maçon, l'électricien, le peintre", COLS, [
          ["Le mur se fissure après la remise", `décennale (chapitre ${n("incendie")})`, "Le chantier est-il soumis à l'obligation ?"], ["Une tuile sur un passant", "responsabilité civile", "Le travail en hauteur est-il déclaré ?"], ["L'argent d'une garantie", `caution (chapitre ${n("caution")})`, "Quel plafond reste disponible ?"],
        ], { largeurs: L }),
        h3("L'atelier textile"),
        tableau("Fiche 7 : le sous-traitant textile", COLS, [
          ["Le tissu du donneur d'ordre brûle", "biens confiés", "À qui appartient le stock ?"], ["Une machine à coudre s'arrête", "bris de machine", "Combien de machines identiques ?"], ["Un seul client représente 80 % des ventes", "assurance-crédit", "Que se passe-t-il s'il ne paie pas ?"],
        ], { largeurs: L }),
        p("La question du tissu est la meilleure de cette page. Un atelier assure ses murs et ses machines. Il oublie souvent que l'étoffe posée sur ses tables appartient à quelqu'un d'autre, et vaut parfois plus que les machines."),
      ),
      section("rouler", "Réparer, transporter, vendre",
        h3("Le garage"),
        tableau("Fiche 8 : le garage", COLS, [
          ["La voiture d'un client est volée", "biens confiés", "Et si elle dort dans la rue ?"], ["Un essai finit dans un mur", "contrat des garagistes", "Qui a le droit de conduire ?"], ["Un frein mal remonté", "responsabilité après travaux", "Combien de temps après la livraison ?"],
        ], { largeurs: L }),
        h3("Le transporteur"),
        tableau("Fiche 9 : le transporteur routier", COLS, [
          ["La marchandise arrive cassée", "responsabilité du transporteur", "Quel plafond par camion ?"], ["Le camion se renverse", "dommages au véhicule", "Le chargement est-il inclus ?"], ["Un vol sur une aire", "vol pendant le transport", "Où le contrat permet-il de s'arrêter ?"],
        ], { largeurs: L, note: `La marchandise appartient au client : son assurance transport est un autre contrat (chapitre ${n("transport")}).` }),
        h3("La boutique en ligne"),
        tableau("Fiche 10 : le commerce en ligne", COLS, [
          ["Le site est bloqué", `cyber (chapitre ${n("numerique")})`, "Combien perdez-vous par jour ?"], ["Un produit blesse", "responsabilité du produit", "Qui est le fabricant ? Et l'importateur ?"], ["Un colis perdu", "transport", "Qui porte le risque : vous ou le livreur ?"],
        ], { largeurs: L }),
      ),
      section("penser", "Vendre au loin, vendre ses idées",
        h3("L'exportateur d'huile d'olive ou de dattes"),
        tableau("Fiche 11 : l'exportateur", COLS, [
          ["Le client ne paie pas", `assurance-crédit à l'export (chapitre ${n("transport")})`, "Le pays est-il couvert ?"], ["La cargaison chauffe en mer", "facultés maritimes", "La température est-elle garantie ?"], ["Un lot refusé à l'arrivée", "frais de retrait et de rappel", "Qui paie le retour ?"],
        ], { largeurs: L }),
        h3("Le bureau d'études et la jeune entreprise informatique"),
        tableau("Fiche 12 : le métier du conseil", COLS, [
          ["Une erreur dans un logiciel", "responsabilité professionnelle", "Les pertes sans dommage matériel sont-elles couvertes ?"], ["Des données volées", "cyber", "Où sont les sauvegardes ?"], ["Le fondateur tombe malade", `personne-clé (chapitre ${n("dirigeants")})`, "Qui a les mots de passe ?"],
        ], { largeurs: L }),
        p("Ces entreprises n'ont presque rien à brûler. Leur fortune tient dans des têtes et des fichiers. Un contrat incendie parfait ne les protège presque pas."),
        barres("Le métier change le budget", { alt: "Part du budget consacrée à la protection des biens selon l'activité, exemple fictif.", unite: "%", dec: 0, items: [{ nom: "Usine de biscuits", v: 60, c: "prix" }, { nom: "Hôtel", v: 55, c: "prix" }, { nom: "Transporteur", v: 45, c: "prix" }, { nom: "Bureau d'études", v: 15, c: "cout", fort: true }] }, { note: "Part des biens dans le budget d'assurance. Ordres de grandeur fictifs." }),
      ),
      section("fiche", "Écrire la treizième fiche",
        p("Votre client est apiculteur, coiffeuse ou fabricant de glace ? Écrivez la fiche avec lui. Quinze minutes suffisent."),
        calcul("Exemple : la glace artisanale", "Une panne de froid a une chance sur dix d'arriver dans l'année. Elle détruit 8 000 DT de glace. La prime demandée est de 1 100 DT. L'artisan a 3 000 DT de réserve.", [
          ["Coût moyen", "10 % × 8 000", "800 DT"], ["Écart avec la prime", "1 100 − 800", "300 DT"], ["Pire jour comparé à la réserve", "8 000 contre 3 000", "réserve insuffisante", true],
        ], "La prime dépasse le coût moyen, comme toujours : elle paie aussi les frais et la sécurité. Mais un seul mauvais jour fermerait la boutique. Il s'assure."),
        p("Un bon rendez-vous finit rarement par « Voulez-vous signer ? ». Il finit par : « Nous avons oublié quelque chose, qu'est-ce que c'est ? » Taisez-vous dix secondes. La réponse vaut souvent un contrat."),
        p(`Pour assembler les contrats d'une entreprise entière, passez au chapitre ${n("pme")}.`),
      ),
    ],
    essentiel: [
      "Quatre questions : ce qu'il possède, à qui il peut nuire, ce qui l'arrête, ce que la loi exige.",
      "Le bien d'un client confié au professionnel s'assure à part.",
      "Une responsabilité ne joue pas sans faute : pensez aux accidents sans coupable.",
      "La marge se déclare selon la saison.",
      "Un métier d'idées s'assure sur les têtes et les données, pas sur les murs.",
      "On assure le pire jour, pas le coût moyen.",
    ],
    exercices: [
      exo("La glace", "Une panne a 5 % de chances d'arriver et coûte 12 000 DT. Quel est le coût moyen par an ?", [["Coût moyen", 600, "DT"]], "12 000 × 5 % = **600 DT**."),
      exo("La crèche", "Soixante enfants. L'individuelle accident coûte 4 DT par enfant et par an. La responsabilité civile coûte 700 DT. Quel budget total ?", [["Accident", 240, "DT"], ["Total", 940, "DT"]], "Accident : 60 × 4 = **240 DT**.", "Total : 240 + 700 = **940 DT**."),
      exo("Le tissu des autres", "Un atelier possède 90 000 DT de machines. Il garde en moyenne 140 000 DT de tissu qui appartient à ses clients. Quel total faut-il protéger, et quelle part n'est pas à lui ?", [["Total", 230_000, "DT"], ["Part confiée", 60.9, "%"]], "Total : 90 000 + 140 000 = **230 000 DT**.", "Part confiée : 140 000 ÷ 230 000 = **60,9 %**."),
      exo("La saison du restaurant", "Un restaurant de plage gagne 90 000 DT de marge par an, dont 70 % en trois mois d'été. Un feu le ferme un mois en été. Quelle perte ?", [["Marge d'été", 63_000, "DT"], ["Perte d'un mois", 21_000, "DT"]], "Marge d'été : 90 000 × 70 % = **63 000 DT**.", "Un mois : 63 000 ÷ 3 = **21 000 DT**."),
      exo("Garder ou assurer", "Vol de matériel : une chance sur cinq, 1 000 DT de perte. Prime : 350 DT. Quel est l'écart entre la prime et le coût moyen ?", [["Coût moyen", 200, "DT"], ["Écart", 150, "DT"]], "Coût moyen : 1 000 × 20 % = **200 DT**.", "Écart : 350 − 200 = **150 DT**. Avec une petite réserve, ce risque se garde."),
    ],
    sources: [
      CODE("article 110 : véhicules et remorques"),
      source("Assurance incendie des professionnels", "loi n° 80-88 du 31 décembre 1980, article 29", "reglementation/loi-1980-88-art29"),
      source("Fiches de métier", "synthèse des usages de l'assurance d'entreprise, sans valeur officielle"),
      source("Exemples", "clients, probabilités et prix fictifs"),
    ],
  });
}
