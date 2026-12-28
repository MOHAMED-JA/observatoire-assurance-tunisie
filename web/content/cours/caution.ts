/** Chapitre sur la caution et les garanties de marché. Entreprise fictive ; code des obligations et des contrats, cahiers des charges publics. */
import { atelier, calcul, chapitre, colonnes, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { numero } from "./plan";

const COC = "code-obligations-contrats";
const SNIT = "https://www.marchespublics.gov.tn/storage/tender/2025/11/14/586fa35c-5ee7-4fee-97d4-4664f2b1bcfd_1763132355_caa3ebed8d978b8305f7e9c48672a6e4.pdf";
if (18_000 + 60_000 + 30_000 !== 108_000) throw new Error("caution");

export function caution() {
  return chapitre("caution", {
    chapeau: "« S'il ne paie pas, je paierai. » Cette phrase vaut de l'argent. Elle ouvre des marchés et fait tomber des familles. Ce chapitre apprend à la donner, à la vendre et à la refuser.",
    objectifs: ["expliquer les trois rôles d'une caution ;", "distinguer caution simple et caution solidaire ;", "suivre les garanties d'un marché public ;", "calculer leur coût ;", "comprendre pourquoi ce n'est pas une assurance comme les autres ;", "lire un engagement avant de signer."],
    ouverture: {
      titre: "L'école de Rached",
      blocs: [
        p("Rached a une entreprise de construction à Kairouan. Il gagne le marché d'une école : 600 000 DT. Il invite ses ouvriers à dîner. Puis il lit la page neuf du cahier des charges."),
        p("Il doit déposer 3 % du marché avant vingt jours. On lui retiendra 5 % sur chaque paiement. Et l'avance ne viendra que contre une garantie. L'argent dort partout, sauf sur le chantier."),
        p("« Il te faut un garant, lui dit son frère. — Un assureur ? — Peut-être. Mais attention : si le garant paie, c'est toi qui le rembourses. »"),
      ],
      note: "Personnages et montants fictifs. Les taux viennent d'un cahier des charges public de 2025.",
    },
    sections: [
      section("trois", "Une promesse à trois",
        def("caution", "Personne ou société qui promet au créancier de payer à la place du débiteur si celui-ci ne le fait pas."),
        tableau("Les trois rôles", ["Rôle", "Qui ?", "Ce qu'il veut"], [
          ["Le débiteur", "Rached", "travailler sans bloquer son argent"], ["Le créancier", "le maître de l'ouvrage", "être sûr que l'école sera finie"], ["La caution", "une banque ou un assureur", "une commission, et ne jamais payer"],
        ], { largeurs: [24, 36, 40] }),
        loi("Quatre règles à retenir", "Code des obligations et des contrats, articles 1478, 1485, 1490 et 1512", COC, undefined, ["La caution paie **si** le débiteur ne paie pas (article 1478).", "Elle doit être **expresse** : elle ne se devine jamais (article 1485).", "Elle ne peut pas dépasser la dette (article 1490).", "Si la dette disparaît, la caution disparaît aussi (article 1512)."]),
        h3("Pas une assurance comme les autres"),
        p("Dans une assurance incendie, l'assureur paie et la perte est pour lui. Dans une caution, il paie, puis il **se retourne contre Rached**. La loi lui donne ce recours (articles 1505 et 1509). La caution ressemble donc à un crédit que personne ne souhaite utiliser."),
        tableau("Trois métiers souvent confondus", ["", "Assurance incendie", "Assurance-crédit", "Caution"], [
          ["Qui paie la prime ?", "celui qui craint le feu", "le vendeur qui craint l'impayé", "**le débiteur** lui-même"], ["Qui reçoit l'argent ?", "l'assuré", "l'assuré", "**le créancier**"], ["Et après ?", "la perte reste à l'assureur", "recours contre l'acheteur", "le débiteur rembourse tout"],
        ], { largeurs: [22, 25, 27, 26], note: `L'assurance-crédit est expliquée au chapitre ${numero("transport")}.` }),
      ),
      section("solidaire", "Un mot qui change tout : solidaire",
        p("Une caution **simple** a deux protections. Le créancier doit d'abord mettre le débiteur en demeure (article 1496). Puis la caution peut dire : « Saisissez d'abord ses biens. » On appelle cela le **bénéfice de discussion**."),
        p("Une caution **solidaire** perd cette seconde protection (article 1499). Le créancier peut frapper directement à sa porte. Dans les affaires, c'est presque toujours la solidaire que l'on demande."),
        tableau("De la plus douce à la plus dure", ["Engagement", "Le créancier peut-il venir tout de suite ?", "Peut-on discuter ?"], [
          ["Caution simple", "non, le débiteur d'abord", "oui"], ["Caution solidaire", "oui, dès la mise en demeure", "oui, sur la dette"], ["Paiement à première demande", "oui, sur simple lettre", "**non** : payer d'abord, discuter ensuite"],
        ], { largeurs: [30, 40, 30] }),
        def("premiere-demande", "Engagement de payer dès que le bénéficiaire le demande, sans attendre ni discuter le motif."),
        erreur("La signature de politesse", "Un oncle signe « caution solidaire et indivisible » pour le crédit de son neveu. Il pense témoigner de sa bonne foi.",
          ["Il croit que la banque verra d'abord le neveu", "Le mot « solidaire » permet de lui réclamer toute la dette, sur son salaire et sa maison."],
          ["Il demande trois précisions avant de signer", "Un montant maximum, une date de fin, et le mot « simple ». Sinon, il refuse, avec affection."]),
      ),
      section("marche", "Les quatre garanties d'un marché public",
        p("Un marché public avance par étapes. À chaque étape, l'administration veut être protégée. Une caution personnelle et solidaire peut en général remplacer l'argent bloqué."),
        etapes("De l'offre à la réception", { etapes: [
          { t: "Cautionnement provisoire", x: "Il prouve que l'offre est sérieuse. De 0,5 à 1,5 % du montant estimé. Rendu aux candidats écartés.", c: "taxe", quand: "l'offre" },
          { t: "Cautionnement définitif", x: "Il garantit la bonne exécution. 3 % dans notre exemple, à déposer dans les vingt jours.", c: "cout", quand: "le marché" },
          { t: "Garantie de l'avance", x: "L'avance est de 10 %, ou 20 % pour certaines petites entreprises. Elle est garantie en entier.", c: "prix", quand: "le départ" },
          { t: "Retenue de garantie", x: "Une part de chaque paiement est gardée pour corriger les défauts. 5 % dans notre exemple.", c: "cie", quand: "les travaux" },
        ] }, { note: "Décret n° 2014-1039 du 13 mars 2014, et cahier des charges d'un projet de logements de la SNIT publié en 2025. Les taux varient d'un marché à l'autre." }),
        calcul("L'argent bloqué de Rached", "Marché de 600 000 DT. Définitif 3 %, avance 10 %, retenue 5 %.", [
          ["Cautionnement définitif", "600 000 × 3 %", "18 000 DT"], ["Avance garantie", "600 000 × 10 %", "60 000 DT"], ["Retenue, à la fin", "600 000 × 5 %", "30 000 DT"], ["Garanties demandées au maximum", "18 000 + 60 000 + 30 000", "108 000 DT", true],
        ], "L'avance est remboursée peu à peu : sa garantie baisse donc avec le temps."),
        p("Qui peut se porter garant ? Les modèles officiels demandent un établissement **agréé par le ministre des Finances** pour ces cautions (article 113 du décret). Notre cahier des charges parle d'une banque. Avant de promettre une caution d'assureur, vérifiez deux choses : l'agrément, et ce qu'accepte l'acheteur public."),
      ),
      section("cout", "Combien coûte une promesse ?",
        formule("Commission", "×", "montant garanti", "taux annuel", "durée en années"),
        calcul("Le choix de Rached", "Il peut bloquer 18 000 DT pendant 18 mois, ou payer une caution à 2 % par an. Son argent lui rapporte 12 % par an sur ses chantiers.", [
          ["Commission", "18 000 × 2 % × 1,5", "540 DT"], ["Gain perdu si l'argent dort", "18 000 × 12 % × 1,5", "3 240 DT"], ["Avantage de la caution", "3 240 − 540", "2 700 DT", true],
        ], "Taux fictifs. Le garant peut aussi demander un dépôt : il faut alors le compter."),
        colonnes("Pourquoi les entreprises paient une caution", { alt: "Coût de la commission comparé au coût de l'argent bloqué.", unite: "DT", dec: 0, axe: "Sur dix-huit mois, pour 18 000 DT", items: [{ nom: "Argent bloqué", v: 3_240, c: "cout" }, { nom: "Caution", v: 540, c: "prix" }] }),
        atelier("caution", "Le coût de vos garanties", "Changez le montant du marché, les taux, la durée et le rendement de votre argent."),
      ),
      section("garant", "Dans la tête du garant",
        p("Le garant ne parie pas sur un hasard. Il juge une personne et une entreprise. Son but est de **ne jamais payer**. Il regarde donc trois choses, comme un banquier."),
        liste("**La capacité.** L'entreprise a-t-elle déjà fini un chantier de cette taille ?", "**Les comptes.** Peut-elle absorber un retard de paiement de trois mois ?", "**Le caractère.** Les anciens clients la rappelleraient-ils ?"),
        p("Puis il se protège : un dépôt, la signature des associés, une garantie sur un bien. Et il fixe un plafond total. Si Rached a déjà 400 000 DT de cautions en cours pour un plafond de 450 000 DT, il ne reste que 50 000 DT, même pour un beau marché."),
        calcul("Un mauvais dossier efface beaucoup de bons", "Un garant accorde 200 cautions de 50 000 DT, à 2 % par an. Une seule tourne mal. Il récupère 40 % auprès du débiteur.", [
          ["Commissions", "200 × 50 000 × 2 %", "200 000 DT"], ["Paiement au créancier", "1 dossier", "50 000 DT"], ["Récupéré", "50 000 × 40 %", "20 000 DT"], ["Perte finale", "50 000 − 20 000", "30 000 DT", true],
        ], "Trois dossiers perdus sur deux cents mangeraient déjà près de la moitié des commissions."),
        h3("Une réserve pour les mauvaises années"),
        p(`Les faillites arrivent en grappes, quand l'économie va mal. La réglementation prévoit donc une **provision d'équilibrage** pour l'assurance-crédit et la caution : les bonnes années remplissent un réservoir, les mauvaises le vident. Le chapitre ${numero("provisions")} présente les provisions d'une compagnie.`),
      ),
      section("signer", "Avant de signer",
        tableau("Dix minutes qui évitent dix ans de regrets", ["Question", "Bonne réponse"], [
          ["Pour quelle dette ?", "une dette nommée, pas « toutes les dettes présentes et futures »"], ["Jusqu'à combien ?", "un montant écrit, intérêts compris"], ["Jusqu'à quand ?", "une date, ou un événement clair comme la réception"], ["Simple ou solidaire ?", "le mot est lu, compris et choisi"], ["Que se passe-t-il si je paie ?", "un recours écrit contre le débiteur"], ["Comment cela finit-il ?", "une lettre de libération, appelée mainlevée"],
        ], { largeurs: [34, 66] }),
        def("mainlevee", "Document par lequel le créancier libère la caution. Sans lui, le garant continue souvent à facturer."),
        p("Rached a fini l'école en onze mois. Il a oublié de demander la mainlevée. Son garant lui a facturé deux trimestres de trop. Un papier, une date dans l'agenda : la caution se termine comme elle commence, par écrit."),
      ),
    ],
    essentiel: [
      "La caution protège le créancier, et c'est le débiteur qui la paie.",
      "Si le garant paie, il se retourne contre le débiteur.",
      "« Solidaire » permet au créancier de venir directement chez vous.",
      "Un marché public demande jusqu'à quatre garanties successives.",
      "La caution coûte souvent moins cher que l'argent bloqué.",
      "Pas de signature sans montant, sans date et sans mainlevée.",
    ],
    exercices: [
      exo("Les garanties d'un marché", "Marché de 900 000 DT. Définitif 3 %, avance 20 %, retenue 5 %. Quel total faut-il garantir au maximum ?", [["Définitif", 27_000, "DT"], ["Avance", 180_000, "DT"], ["Total", 252_000, "DT"]], "Définitif : 900 000 × 3 % = **27 000 DT**. Avance : 900 000 × 20 % = **180 000 DT**.", "Retenue : 45 000 DT. Total : **252 000 DT**."),
      exo("La commission", "Une caution de 40 000 DT coûte 1,5 % par an pendant deux ans. Combien paie l'entreprise ?", [["Commission", 1_200, "DT"]], "40 000 × 1,5 % × 2 = **1 200 DT**."),
      exo("Bloquer ou garantir ?", "On peut bloquer 30 000 DT pendant un an, ou payer une caution à 2 %. L'argent rapporte 9 % dans l'entreprise. Quel est l'avantage de la caution ?", [["Gain perdu", 2_700, "DT"], ["Avantage", 2_100, "DT"]], "Gain perdu : 30 000 × 9 % = **2 700 DT**. Commission : 600 DT.", "Avantage : 2 700 − 600 = **2 100 DT**."),
      exo("Le plafond du garant", "Un garant accorde 500 000 DT au total. L'entreprise a déjà des cautions de 120 000, 90 000 et 210 000 DT. Combien reste-t-il ?", [["Disponible", 80_000, "DT"]], "Utilisé : 120 000 + 90 000 + 210 000 = 420 000 DT.", "Reste : 500 000 − 420 000 = **80 000 DT**."),
      exo("Le recours", "Un garant paie 60 000 DT. Le débiteur rembourse 25 % et la vente d'une machine donne 18 000 DT. Quelle est la perte finale ?", [["Remboursé", 15_000, "DT"], ["Perte", 27_000, "DT"]], "Remboursé : 60 000 × 25 % = **15 000 DT**.", "Perte : 60 000 − 15 000 − 18 000 = **27 000 DT**."),
    ],
    sources: [
      source("Code des obligations et des contrats", "articles 1478, 1485, 1490, 1496, 1499, 1505, 1509 et 1512", `reglementation/${COC}`),
      source("Guide d'accès aux marchés publics", "chambre de commerce et d'industrie de Bizerte : cautionnements et avances selon le décret n° 2014-1039", "https://www.ccibizerte.org/tiny_mce/plugins/filemanager/files/Guide-dacces-aux-marches-publics-Version-Francaise.pdf"),
      source("Cahier des charges de la SNIT", "projet de 144 logements publié en 2025 : 3 %, 5 %, délai de vingt jours et modèles de caution", SNIT),
      source("Provision d'équilibrage", "arrêté du 27 février 2001, article 24", "reglementation/arrete-2001-02-27-art1"),
      source("Exemples", "entreprise, commissions et rendements fictifs"),
    ],
  });
}
