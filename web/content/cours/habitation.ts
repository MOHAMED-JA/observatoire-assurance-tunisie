/** Chapitre sur l'assurance habitation. Exemple fictif ; articles du code des assurances et du code des obligations et des contrats. */
import { atelier, barres, calcul, chapitre, def, empile, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau, CODE } from "@/lib/cours/rediger";
import { dt } from "@/lib/cours/typo";
import { numero } from "./plan";

const PIECES = [["Salon", 13_000], ["Cuisine et électroménager", 10_500], ["Chambres", 13_500], ["Téléphones, ordinateurs, télévision", 9_000], ["Vêtements et linge", 8_000], ["Bijoux et montres", 6_000]] as const;
const TOTAL = PIECES.reduce((s, x) => s + x[1], 0);
if (TOTAL !== 60_000) throw new Error("Habitation : l'inventaire ne correspond plus au texte.");

export function habitation() {
  return chapitre("habitation", {
    chapeau: "Un logement se protège contre quatre ennemis : le feu, l'eau, le voleur et la facture du voisin. Le dernier est le plus oublié, et souvent le plus cher.",
    objectifs: ["dire ce que couvre une assurance habitation ;", "faire l'inventaire d'un logement en vingt minutes ;", "calculer une indemnité après un vol ;", "distinguer ce qui revient au propriétaire et au locataire ;", "comprendre la responsabilité envers les voisins ;", "réagir à un dégât des eaux."],
    ouverture: {
      titre: "La machine à laver du troisième étage",
      blocs: [
        p("Un samedi d'août, Rym part à la plage. Elle habite au troisième étage d'un immeuble de l'Ariana. Dans la cuisine, la machine à laver tourne. Un tuyau lâche. L'eau coule pendant cinq heures."),
        p("Le soir, le parquet de Rym est gonflé et son meuble de cuisine est perdu. Au deuxième étage, le plafond de monsieur Taïeb est tombé sur le canapé. Le voisin tend une facture de 5 200 DT."),
        p("« Mais c'est un accident ! » dit Rym. C'est vrai. Et pourtant, c'est à elle de payer. Heureusement, trois mots figurent dans son contrat : responsabilité civile familiale."),
      ],
      note: "Personnages et montants fictifs. Nous suivrons Rym et son appartement dans tout le chapitre.",
    },
    sections: [
      section("quatre", "Un seul contrat, plusieurs protections",
        p(`L'assurance habitation est une [[multirisque]] : un seul contrat réunit plusieurs garanties. Le chapitre ${numero("incendie")} a montré la même idée pour un commerce. Pour un logement, on trouve en général ceci.`),
        tableau("Les garanties d'un contrat habitation", ["Garantie", "Exemple", "À vérifier avant de signer"], [
          ["Incendie, explosion, foudre", "une friteuse prend feu", "la valeur déclarée des murs et des meubles"],
          ["Dégât des eaux", "un tuyau lâche, une baignoire déborde", "la recherche de la fuite est-elle payée ?"],
          ["Vol", "la porte est forcée pendant les vacances", "serrures exigées, bijoux, durée d'absence"],
          ["Bris de glaces", "une baie vitrée casse", "la vitre seule, ou aussi le cadre ?"],
          ["Appareils électriques", "une surtension grille le réfrigérateur", "l'âge maximal des appareils"],
          ["Responsabilité civile familiale", "l'eau descend chez le voisin", "le plafond de la garantie"],
          ["Assistance à domicile", "un serrurier un dimanche soir", "le nombre d'interventions par an"],
        ], { largeurs: [28, 34, 38], note: "Garanties le plus souvent proposées, d'après les offres publiques d'assureurs tunisiens. Séisme, inondation et vandalisme sont parfois en option." }),
        p("Nous n'avons trouvé aucun texte tunisien qui oblige un particulier à assurer son logement. La banque, elle, demande souvent une garantie incendie avant de prêter. Attention : cette garantie protège les murs, donc le gage de la banque. Elle ne protège ni vos meubles, ni votre voisin."),
        loi("Ce que l'assurance incendie comprend, d'après la loi", "Code des assurances, articles 27 à 30", "code-assurances", undefined, [
          "**Le feu, pas la simple chaleur.** Une chemise brûlée par le fer n'est pas un incendie, sauf si le contrat le prévoit.",
          "**Les dégâts des secours.** L'eau des pompiers et la porte enfoncée comptent comme des dommages d'incendie.",
          "**Les objets disparus pendant le feu.** L'assureur les paie, sauf s'il prouve un vol.",
          "**Le défaut de l'objet.** Le feu parti d'un appareil défectueux reste garanti."]),
      ),
      section("inventaire", "L'inventaire : vingt minutes qui valent des milliers de dinars",
        p("Combien valent vos meubles ? Presque tout le monde répond trop bas. On pense au canapé et à la télévision. On oublie les vêtements, la vaisselle, les rideaux. La bonne méthode : passer pièce par pièce, ouvrir les placards et noter."),
        barres("L'appartement de Rym contient 60 000 DT de biens", { alt: "Valeur des biens de Rym, par groupe.", unite: "DT", dec: 0, items: PIECES.map(([nom, v]) => ({ nom, v, c: "prix" as const })) }, { note: "Exemple fictif. Rym avait déclaré 45 000 DT, de mémoire." }),
        p(`L'écart a un prix. Si le contrat prévoit la règle proportionnelle, l'assureur paie dans la même proportion que la valeur déclarée. Le chapitre ${numero("sinistre")} explique cette règle ; voici ce qu'elle donne chez Rym.`),
        formule("Indemnité", "×", "dommage", "capital déclaré ÷ valeur réelle"),
        calcul("Un vol chez Rym", "La porte est forcée. Il manque pour 12 000 DT d'objets. Franchise du contrat : 300 DT.", [
          ["Part assurée", "45 000 ÷ 60 000", "75 %"], ["Dommage pris en compte", "12 000 × 75 %", "9 000 DT"], ["Franchise", "prévue au contrat", "− 300 DT"], ["Indemnité", "9 000 − 300", "8 700 DT", true],
        ], "Il manque 3 300 DT, dont 3 000 à cause d'un inventaire trop rapide."),
        loi("Une règle qui doit être écrite et expliquée", "Code des assurances, article 17", "code-assurances", "La règle proportionnelle ne joue que si le contrat la prévoit. L'assureur doit alors remettre une notice qui l'explique, en même temps que le contrat."),
        p("Filmez votre logement avec votre téléphone, placards ouverts. Gardez les factures importantes en photo. Envoyez le tout à votre propre adresse électronique : un inventaire rangé dans le tiroir brûle avec le tiroir."),
        atelier("inventaire", "Faites votre inventaire", "Donnez une valeur à chaque groupe de biens, puis le capital de votre contrat. Le calcul montre ce qui vous manquerait."),
      ),
      section("valeur", "Vieux canapé, canapé neuf",
        p("La télévision de Rym a cinq ans. Elle l'avait payée 2 400 DT. La même coûte aujourd'hui 2 000 DT. Combien reçoit-elle après le vol ? Tout dépend de deux mots."),
        def("valeur-neuf", "Mode de calcul où l'assureur paie le prix d'un bien équivalent neuf, sans retirer l'usure. Le contrat limite souvent cet avantage aux biens récents."),
        tableau("Une même télévision, deux indemnités", ["Clause du contrat", "Calcul", "Indemnité"], [
          ["Vétusté déduite, 10 % par an", "2 000 − 50 %", "1 000 DT"], ["Valeur à neuf", "prix d'aujourd'hui", "2 000 DT"],
        ], { droite: [2], note: "La vétusté se compte sur le prix de remplacement. Franchise non comprise." }),
        p("La valeur à neuf coûte un peu plus cher. Elle se justifie surtout pour l'électroménager, qui perd vite sa valeur et qu'il faut remplacer tout de suite."),
        h3("Les biens qui ont leurs propres règles"),
        liste("**Les bijoux** : plafond séparé, souvent bas, parfois un coffre exigé.", "**L'argent liquide** : rarement couvert, ou pour une petite somme.", "**Les objets hors du logement** : le vélo dans la cage d'escalier n'est pas toujours « chez vous ».", "**Le matériel de travail** : l'ordinateur d'une entreprise relève en général du contrat de l'entreprise."),
      ),
      section("voisins", "L'eau descend, la facture remonte",
        def("rc-chef-famille", "Garantie qui paie les dommages causés aux autres par l'assuré, sa famille, ses animaux ou les objets de la maison. On dit aussi « responsabilité civile chef de famille »."),
        p("Rym n'a rien fait de mal. Alors pourquoi doit-elle payer ? Parce que la machine est à elle. La loi rend chacun responsable des choses qu'il a sous sa garde."),
        loi("Les quatre articles qui font payer une famille", "Code des obligations et des contrats, articles 83, 94, 96 et 97", "code-obligations-contrats", undefined, [
          "**Article 83.** Chacun répond du dommage causé par sa faute, même sans le vouloir.",
          "**Article 94.** Chacun répond de l'animal qu'il garde, même égaré ou échappé.",
          "**Article 96.** Chacun répond des choses qu'il a sous sa garde, sauf s'il a tout fait pour empêcher le dommage et si la cause lui est étrangère.",
          "**Article 97.** Le propriétaire répond de son bâtiment qui s'écroule par vétusté, défaut d'entretien ou vice de construction."]),
        calcul("La facture du samedi d'août", "Un tuyau de quelques dinars a cédé.", [
          ["Parquet et meuble de Rym", "ses propres biens", "3 800 DT"], ["Plafond et canapé de monsieur Taïeb", "biens d'un tiers", "5 200 DT"], ["Peinture de la cage d'escalier", "parties communes", "1 400 DT"], ["Total du sinistre", "3 800 + 5 200 + 1 400", "10 400 DT", true],
        ], "Deux garanties différentes travaillent : le dégât des eaux paie Rym, la responsabilité civile paie les deux autres."),
        empile("Les deux tiers de la facture concernent les autres", { alt: "Partage du sinistre de Rym entre ses biens et ceux des tiers.", unite: "DT", parts: [{ nom: "Biens de Rym", c: "prix" }, { nom: "Dommages aux autres", c: "cout" }], rows: [{ nom: "Dégât des eaux", v: [3_800, 6_600] }] }, { note: "Exemple fictif. 6 600 DT ÷ 10 400 DT : environ 63 %." }),
        p("Sans la garantie de responsabilité, Rym aurait payé 6 600 DT de sa poche. C'est l'une des garanties les moins chères du contrat. C'est aussi la seule dont le montant ne dépend pas de ce que vous possédez : un feu peut détruire trois étages."),
        erreur("« Le voisin n'a qu'à faire jouer son assurance »", "Monsieur Taïeb est assuré, lui aussi.",
          ["Son assurance paie, l'affaire est close", "Son assureur se retourne ensuite contre Rym : c'est la subrogation."],
          ["Rym déclare aussi à son propre assureur", "Les deux compagnies règlent la question entre elles, et Rym garde ses économies."]),
      ),
      section("locataire", "Propriétaire ou locataire : qui assure quoi ?",
        tableau("Le partage des rôles", ["Ce qui est abîmé", "Le propriétaire assure", "Le locataire assure"], [
          ["Les murs, le toit, les canalisations", "oui", "non, mais il répond des dégâts qu'il cause"], ["Les meubles du locataire", "non", "oui"], ["Les meubles d'une location meublée", "oui", "il répond de ce qu'il casse"], ["Les biens des voisins", "oui, si le bâtiment est en cause", "oui, si son usage est en cause"],
        ], { largeurs: [32, 32, 36] }),
        loi("Ce que le locataire doit, et ne doit pas", "Code des obligations et des contrats, articles 782 et 783", "code-obligations-contrats", undefined, ["Il répond de la perte et des dégradations causées par son fait, sa faute ou l'abus du logement.", "Il ne répond pas de l'usage normal, de la vétusté, du vice de construction, ni d'un cas fortuit étranger à sa faute."]),
        p("Un incendie part du chauffage laissé allumé par le locataire ? Le propriétaire peut lui réclamer les murs. Un incendie part d'une installation électrique ancienne ? Le locataire n'a pas à payer. L'expert cherche donc d'abord **où** et **pourquoi** le feu a pris."),
        p("Le logement vide a ses propres pièges. Une fuite y coule des semaines, un voleur y prend son temps. Beaucoup de contrats limitent le vol après une certaine durée d'absence. Une maison de vacances ou un appartement non loué se déclare comme tel."),
      ),
      section("eau", "Un dégât des eaux, heure par heure",
        etapes("Que faire quand l'eau coule", { etapes: [
          { t: "Couper l'eau, puis l'électricité", x: "Le robinet général d'abord. Chaque membre de la famille doit savoir où il est.", c: "cout" },
          { t: "Prévenir les voisins", x: "Celui du dessous peut encore sauver ses meubles.", c: "cout" },
          { t: "Photographier avant de nettoyer", x: "Le tuyau, le sol, le plafond du voisin. Garder la pièce cassée.", c: "cie" },
          { t: "Noter les faits à deux", x: "Un papier daté, signé par les deux voisins, avec la cause et les noms des assureurs.", c: "cie" },
          { t: "Déclarer vite", x: "Par écrit, dans le délai du contrat. Joindre photos et devis.", c: "prix" },
          { t: "Attendre l'accord avant les travaux", x: "Seules les réparations urgentes se font tout de suite. Garder les factures.", c: "prix" },
        ] }, { source: "Usage de la branche. Le délai de déclaration est écrit dans chaque contrat." }),
        p("La réparation du tuyau lui-même n'est souvent pas payée : c'est de l'entretien. L'assurance paie les conséquences de l'accident, pas l'usure."),
        h3("Avant le sinistre : cinq gestes gratuits"),
        liste("Fermer l'arrivée d'eau de la machine après chaque usage.", "Changer les tuyaux souples dès qu'ils durcissent.", "Ne jamais laisser une friteuse sans surveillance ; étouffer l'huile en feu, sans eau.", "Ne pas brancher plusieurs multiprises l'une sur l'autre.", "Couper l'eau et le gaz avant un départ de plusieurs jours."),
      ),
      section("choisir", "Comparer deux offres sans se tromper",
        p("Deux contrats affichent le même prix. L'un vaut le double de l'autre. Le secret est dans les limites, pas dans la liste des garanties."),
        tableau("Deux offres à 180 DT par an", ["Point comparé", "Offre A", "Offre B"], [
          ["Contenu garanti", "30 000 DT", "60 000 DT"], ["Franchise vol", "10 %, minimum 500 DT", "300 DT"], ["Bijoux", "exclus", "3 000 DT"], ["Responsabilité civile", "20 000 DT", "150 000 DT"], ["Électroménager", "vétusté déduite", "valeur à neuf, 3 ans"], ["Assistance", "4 fois par an", "aucune"],
        ], { largeurs: [30, 35, 35], note: "Offres fictives." }),
        p("Pour Rym, l'offre B est la bonne. Pour un étudiant qui possède une valise et un ordinateur, l'offre A peut suffire. Mais son plafond de responsabilité est trop bas : l'eau d'un studio descend aussi vite que celle d'une villa."),
        p(`Dernier conseil : relisez le contrat après un achat important, une naissance ou des travaux. Une piscine, un chauffe-eau solaire ou une location à des touristes changent le risque. Le chapitre ${numero("contrat")} rappelle ce qu'il faut déclarer, et sous quel délai.`),
      ),
    ],
    essentiel: [
      "Une assurance habitation réunit incendie, eau, vol et responsabilité envers les voisins.",
      "La garantie incendie demandée par la banque protège les murs, pas vos meubles.",
      "Un inventaire trop bas peut réduire toutes les indemnités.",
      "Valeur à neuf : prix d'aujourd'hui, sans retirer l'usure.",
      "On répond des choses que l'on garde, même sans avoir commis d'erreur.",
      "Comparez les plafonds et les franchises, pas seulement le prix.",
    ],
    exercices: [
      exo("Un inventaire oublié", "Le contenu d'un appartement vaut 80 000 DT. Le contrat indique 60 000 DT et prévoit la règle proportionnelle. Un incendie détruit 20 000 DT de meubles. Quelle est l'indemnité, sans franchise ?", [["Part assurée", 75, "%"], ["Indemnité", 15_000, "DT"]], "Part assurée : 60 000 ÷ 80 000 = **75 %**.", "Indemnité : 20 000 × 75 % = **15 000 DT**."),
      exo("Le réfrigérateur de quatre ans", "Un réfrigérateur grillé par une surtension coûte 1 800 DT neuf. Il a quatre ans, et la vétusté est de 10 % par an. Combien reçoit l'assuré avec déduction de la vétusté, puis en valeur à neuf ?", [["Vétusté déduite", 1_080, "DT"], ["Valeur à neuf", 1_800, "DT"]], "Vétusté : 4 × 10 % = 40 %, soit 720 DT.", "Avec déduction : 1 800 − 720 = **1 080 DT**.", "En valeur à neuf : **1 800 DT**."),
      exo("La facture des voisins", "Une baignoire déborde. Dégâts chez l'assuré : 2 500 DT. Chez le voisin : 4 300 DT. Dans l'escalier : 900 DT. Quelle somme relève de la responsabilité civile ?", [["Responsabilité civile", 5_200, "DT"]], "Dommages aux autres : 4 300 + 900 = **5 200 DT**.", "Les 2 500 DT relèvent de la garantie dégât des eaux."),
      exo("Un plafond trop bas", "Un feu de cuisine cause 46 000 DT de dégâts aux voisins. Le plafond de responsabilité est de 20 000 DT. Que reste-t-il à la charge de la famille ?", [["Reste à payer", 26_000, "DT"]], "46 000 − 20 000 = **26 000 DT**.", "La victime peut réclamer cette somme à la famille : le plafond limite l'assureur, pas la responsabilité."),
      exo("Vol et franchise en pourcentage", "Un vol coûte 7 000 DT. La franchise est de 10 % du dommage, avec un minimum de 500 DT. Quelle est l'indemnité ?", [["Franchise", 700, "DT"], ["Indemnité", 6_300, "DT"]], "10 % de 7 000 = **700 DT**, plus que le minimum de 500 DT.", "Indemnité : 7 000 − 700 = **6 300 DT**."),
    ],
    sources: [
      CODE("articles 17 et 27 à 30"),
      source("Code des obligations et des contrats", "articles 83, 94, 96, 97, 782 et 783", "reglementation/code-obligations-contrats"),
      source("GAT Assurances", "page publique « assurance habitation » : garanties proposées et couverture incendie demandée pour un crédit, lue en décembre 2026", "https://www.gat.com.tn/particulier/assurances-habitation"),
      source("BH Assurance", "page publique « multirisque habitation » : garanties proposées, lue en décembre 2026", "https://bh-assurance.com/assurance-multirisque-habitation"),
      source("Exemples", `inventaire, vol et dégât des eaux fictifs ; les montants (${dt(TOTAL)} de biens, par exemple) ne sont le tarif d'aucune compagnie`),
    ],
  });
}
