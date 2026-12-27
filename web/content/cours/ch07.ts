/** Chapitre 7 : le cadre juridique. */
import type { Marche } from "@/lib/cours/marche";
import { barres, calcul, chapitre, CODE, erreur, etapes, exo, FICTIF, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { dt, nb } from "@/lib/cours/typo";
import { numero } from "./plan";

const T = (slug: string, x: string) => `[${x}](reglementation/${slug})`;

export function droit(m: Marche) {
  const docs = (m.lire("reglementation") as { documents: { type: string }[] }).documents;
  const n = (...t: string[]) => docs.filter((d) => t.includes(d.type)).length;
  return chapitre("droit", {
    strates: [{ nom: "Lois et code", v: 34, c: "pure" }, { nom: "Décrets", v: 24, c: "secu" }, { nom: "Arrêtés", v: 24, c: "frais" }, { nom: "Règlements", v: 18, c: "gain" }],
    chapeau: "Personne ne connaît tous les textes par cœur. Les professionnels savent où chercher, dans quel ordre, et comment lire un article sans se tromper.",
    objectifs: ["classer une loi, un décret, un arrêté et un règlement du CGA ;", "vous repérer dans le code des assurances ;", "lire un article avec une méthode en cinq questions ;", "citer les assurances obligatoires ;", "vérifier qu'un texte est toujours en vigueur."],
    ouverture: {
      titre: "La réponse était dans l'article 17",
      blocs: [
        p("Premier mois de stage pour Yasmine, dans une compagnie de Tunis. Un client conteste une indemnité réduite pour sous-assurance. Le dossier circule depuis trois semaines et chacun a un avis."),
        p("Yasmine ouvre le code des assurances. Elle ne lit pas ses deux cents articles : elle cherche le titre sur les assurances de dommages et y trouve l'article 17. Deux phrases. La règle proportionnelle est permise si le contrat la prévoit, et une notice explicative doit accompagner le contrat. Elle demande au service production une copie de la notice. Il n'y en a pas."),
        p("En dix minutes, la discussion a changé de nature. On ne débat plus d'opinions, on regarde une pièce manquante. Voilà ce qu'apporte le droit dans ce métier, et vous n'avez pas besoin d'être juriste pour vous en servir."),
      ],
      note: FICTIF,
    },
    sections: [
      section("etages", "Qui écrit la règle ?",
        p("Les textes sont rangés par étages. Un texte ne peut pas contredire celui du dessus : il le précise. Quand deux textes semblent s'opposer, commencez par regarder leur étage."),
        etapes("Du plus fort au plus précis", { etapes: [
          { t: "Constitution et conventions internationales", x: "Les principes. Rarement cités dans un dossier d'assurance.", c: "prix" },
          { t: "Loi", x: "Votée par le Parlement. Le code des assurances est une loi. Un décret-loi a la même force.", c: "prix" },
          { t: "Décret", x: "Signé par le chef de l'État ou du gouvernement. Il fixe les conditions d'application d'une loi.", c: "cie" },
          { t: "Arrêté", x: "Signé par un ministre. Souvent technique : calcul des provisions, tarifs, formulaires.", c: "cie" },
          { t: "Règlement, décision et circulaire du CGA", x: "Écrits par le régulateur pour les compagnies et les intermédiaires.", c: "cout" },
          { t: "Contrat", x: "La loi des parties, tant qu'il respecte tout ce qui précède.", c: "taxe" },
        ] }),
        p("Un exemple relie quatre étages. Le code oblige la compagnie à constituer des provisions (article 59). Un arrêté de 2001 explique comment les calculer. Un règlement du CGA de 2018 détaille la gestion des sinistres à payer. Et la norme comptable NC 29 indique où les inscrire. Le comptable a besoin des quatre."),
        barres(`${nb(docs.length)} textes utiles à l'assurance, classés par nature`, { alt: "Nombre de documents par type.", unite: "", dec: 0, items: [
          { nom: "Lois, codes, décrets-lois", v: n("loi", "code", "decret_loi"), c: "prix" }, { nom: "Décrets", v: n("decret"), c: "cie" }, { nom: "Arrêtés", v: n("arrete"), c: "cie" },
          { nom: "Règlements, décisions, circulaires", v: n("reglement", "decision", "circulaire"), c: "cout" }, { nom: "Notes communes fiscales", v: n("note_commune"), c: "taxe" }, { nom: "Normes comptables", v: n("norme"), c: "taxe" }, { nom: "Autres documents", v: n("autre", "avenant", "avis"), c: "taxe" },
        ] }, { source: "Données réelles : textes rassemblés par l'Observatoire, rubrique Réglementation. Cette liste n'est pas un recensement officiel." }),
      ),
      section("code", "Le code des assurances, titre par titre",
        p("Le code a été promulgué par la loi n° 92-24 du 9 mars 1992. Il compte un peu plus de deux cents articles. Retenez son plan plutôt que ses numéros : il vous mènera toujours au bon endroit."),
        tableau("La carte du code", ["Articles", "Sujet", "Chapitre du cours"], [
          ["**1 à 47**", "Le contrat : obligations, prime, prescription, assurances de dommages et de personnes", `${numero("contrat")}, ${numero("prime")}, ${numero("sinistre")}, ${numero("vie")}`],
          ["**48 à 68**", "Les compagnies : agrément, capital, provisions, comptes", `${numero("acteurs")}, ${numero("provisions")}, ${numero("solvabilite")}`],
          ["**69 à 81**", "Intermédiaires, experts, commissaires d'avaries, actuaires", `${numero("acteurs")}, ${numero("distribution")}`],
          ["**82 à 90**", "Contrôle et sanctions", `${numero("solvabilite")}`],
          ["**91 à 94**", "Organisation de la profession", `${numero("acteurs")}`],
          ["**95 à 100**", "Responsabilité décennale des constructeurs", `${numero("incendie")}`],
          ["**101 à 109**", "Assurance des exportations", `${numero("transport")}`],
          ["**110 à 173**", "Automobile et indemnisation des victimes (172 abrogé en 2025)", `${numero("auto")}`],
          ["**177 à 200**", "Comité Général des Assurances", `${numero("acteurs")}, ${numero("solvabilite")}`],
          ["**201 à 217**", "Assurance takaful", `${numero("takaful")}`],
        ], { largeurs: [18, 60, 22] }),
        p("Le code vit. Chaque réforme ajoute, remplace ou supprime des articles."),
        etapes("Les grandes dates du code", { etapes: [
          { t: "1992", x: "Promulgation du code.", c: "prix" }, { t: "1994", x: "Assurance décennale obligatoire dans la construction.", c: "prix" },
          { t: "2001 et 2002", x: "Nouvelles règles pour les experts, les intermédiaires et le capital des compagnies.", c: "cie" },
          { t: "2005", x: "Réforme de l'automobile : un barème pour les victimes d'accidents.", c: "cout" },
          { t: "2008", x: "Création du Comité Général des Assurances.", c: "cie" }, { t: "2014", x: "Entrée du takaful dans le code.", c: "cie" },
        ] }, { source: "Lois n° 92-24, 94-10, 2001-91, 2002-37, 2005-86, 2008-8 et 2014-47." }),
      ),
      section("obligatoires", "Les assurances obligatoires",
        p("Le plus souvent, on est libre de s'assurer ou non. La loi impose une assurance quand l'imprudence d'une personne peut ruiner quelqu'un d'autre, ou priver le pays d'une activité."),
        tableau("Quatre obligations à connaître", ["Assurance", "Qui doit s'assurer ?", "Texte"], [
          ["Responsabilité civile automobile", "Toute personne dont le véhicule circule", "Code, article 110"],
          ["Responsabilité décennale", "Le maître de l'ouvrage, pour tous les intervenants d'un chantier non exempté", "Code, article 95"],
          ["Incendie des entreprises", "Les exploitants d'une industrie, d'un commerce ou d'un hôtel", T("loi-1980-88-art29", "Loi 80-88, article 29")],
          ["Transport des marchandises importées", "L'importateur, auprès d'une compagnie en Tunisie", T("loi-1980-88-art30", "Loi 80-88, article 30")],
        ], { largeurs: [29, 43, 28], note: "Liste non exhaustive. D'autres textes imposent une assurance à certaines professions." }),
        p("Beaucoup de commerçants ignorent la troisième ligne. Exploiter un commerce sans assurance incendie est pourtant une infraction, punie d'une amende de 100 à 1 000 dinars, doublée en cas de récidive."),
        erreur("Confondre « tous risques » et « obligatoire »", "Un conducteur refuse de renouveler sa garantie vol. Son voisin lui dit qu'il sera en infraction.",
          ["Toutes les garanties auto sont obligatoires", "Seule la responsabilité civile l'est. Le code interdit même de la refuser à un client qui ne veut rien acheter d'autre (article 113 bis)."],
          ["L'obligation protège les victimes, pas la voiture", "Vol, incendie, bris de glace et dommages au véhicule restent un choix."]),
      ),
      section("methode", "Lire un article en cinq questions",
        p("Un article de loi est dense, mais sa structure change peu. Cinq questions suffisent à le démonter : **qui** ? **quoi** ? **quand** ? **sauf si** ? **sinon** ? Essayons sur l'obligation de déclarer un sinistre."),
        loi("Le texte", "Code des assurances, article 7, extrait", "code-assurances", "L'assuré est obligé « de donner avis à l'assureur, dès qu'il en a eu connaissance et au plus tard dans un délai ne dépassant pas cinq jours ouvrés, de tout sinistre de nature à entraîner la garantie de l'assureur. Ce délai est ramené à deux jours ouvrés en cas de vol et à vingt-quatre heures en cas de mortalité du bétail. »"),
        tableau("Le même article, démonté", ["Question", "Réponse"], [
          ["Qui ?", "L'assuré"], ["Quoi ?", "Prévenir l'assureur de tout sinistre qui peut être garanti"], ["Quand ?", "Dès qu'il le sait, au plus tard cinq jours ouvrés après"],
          ["Sauf si ?", "Vol : deux jours ouvrés. Bétail : vingt-quatre heures. Les parties peuvent allonger ces délais"], ["Sinon ?", "Déchéance possible, si le contrat la prévoit et sauf force majeure"],
        ], { largeurs: [18, 82] }),
        p("Trois petits mots méritent toute votre attention. **« Doit »** crée une obligation, **« peut »** ouvre une faculté. **« Ouvrés »** exclut les jours non travaillés, alors qu'un délai en « jours » les compte tous. **« Et »** exige toutes les conditions, **« ou »** se contente d'une seule."),
        calcul("Compter cinq jours ouvrés", "Un sinistre est découvert le jeudi. L'entreprise travaille du lundi au vendredi. On ne compte pas le jour de la découverte.", [
          ["Vendredi", "jour ouvré", "1"], ["Samedi, dimanche", "non comptés", "—"], ["Lundi à mercredi", "trois jours ouvrés", "4"], ["Jeudi suivant", "dernier jour", "5", true],
        ], "Dans la pratique, déclarez le lendemain : personne ne vous reprochera d'être en avance."),
        h3("Vérifier qu'un texte est en vigueur"),
        p("Un article trouvé sur internet peut dater de 1992. Avant de le citer, faites quatre vérifications."),
        liste("Cherchez la mention « abrogé et remplacé par ». Elle donne la date de la dernière version.", "Regardez l'année de l'édition. Le code en ligne sur le site du CGA intègre les réformes connues à sa date.", "Consultez les lois de finances récentes : elles modifient souvent la fiscalité de l'assurance en quelques lignes.", "En cas de doute sur une traduction, relisez la version arabe publiée au Journal officiel : c'est elle qui fait foi."),
      ),
      section("trouver", "Quel texte pour quelle question ?",
        p("Gardez ce tableau à portée de main. Chaque texte se lit en entier sur le site de l'Observatoire, avec un moteur de recherche."),
        tableau("Le bon texte du premier coup", ["Je cherche…", "Je lis…"], [
          ["le tarif officiel de la responsabilité civile auto", T("circulaire-2017-1", "Circulaire n° 1/2017 du ministre des Finances")],
          ["les classes de bonus-malus", T("decision-2019-05-08", "Décision du 8 mai 2019")],
          ["le calcul des provisions et les placements admis", T("arrete-2001-02-27-art1", "Arrêté du 27 février 2001, modifié")],
          ["les règles de gestion des sinistres à payer", T("reglement-2018-3", "Règlement du CGA n° 3-2018")],
          ["les relations entre courtiers et compagnies", T("reglement-2022-2", "Règlement du CGA n° 2-2022")],
          ["les contrats collectifs", T("reglement-2022-3", "Règlement du CGA n° 3-2022")],
          ["la manière de se plaindre au CGA", T("reglement-2023-1", "Règlement du CGA n° 2023-01")],
          ["les catégories que peut vendre une banque", T("arrete-2002-08-08-art1", "Arrêté du 8 août 2002")],
          ["le fonctionnement du takaful", T("arrete-2022-03-15", "Arrêté du 15 mars 2022")],
          ["les normes comptables", `${T("norme-26", "NC 26")} à ${T("norme-31", "NC 31")}`],
        ], { largeurs: [48, 52] }),
      ),
      section("quotidien", "Deux lois qui s'invitent dans chaque dossier",
        h3("L'argent sale"),
        p("La loi organique n° 2015-26 oblige les compagnies et les intermédiaires à connaître leurs clients. Un contrat d'épargne payé en espèces puis racheté un mois plus tard peut servir à blanchir de l'argent. Le professionnel vérifie l'identité, cherche qui profite réellement du contrat, garde les pièces et signale toute opération suspecte à la Commission tunisienne des analyses financières. Il ne prévient jamais le client de ce signalement."),
        h3("Les données personnelles"),
        p("Un dossier santé ou un procès-verbal d'accident contient ce qu'une personne a de plus intime. La loi organique n° 2004-63 protège ces données. En pratique : ne demandez que l'utile, ne laissez pas un bulletin de soins sur un bureau, n'envoyez pas un dossier médical par messagerie personnelle."),
        p("Un dernier conseil. Quand vous citez un texte, donnez son nom, son numéro, sa date et l'article. « La loi dit que… » n'a jamais convaincu personne. « L'article 17 du code des assurances exige une notice » clôt souvent la discussion."),
      ),
    ],
    essentiel: [
      "Loi, décret, arrêté, règlement du CGA, contrat : chaque étage précise celui du dessus.",
      "Le code date de 1992 ; les réformes de 2005, 2008 et 2014 l'ont le plus transformé.",
      "Quatre obligations à connaître : auto, décennale, incendie des entreprises, importation.",
      "Lire un article : qui, quoi, quand, sauf si, sinon.",
      "« Doit » oblige, « peut » autorise ; un jour ouvré n'est pas un jour du calendrier.",
      "Citer un texte, c'est donner son numéro, sa date et l'article.",
    ],
    exercices: [
      exo("Remettre les étages en ordre", "Donnez l'étage de chaque texte, 1 pour la loi, 2 pour le décret, 3 pour l'arrêté, 4 pour le règlement du CGA : le texte du 27 février 2001 signé par le ministre des Finances ; le code des assurances ; le texte n° 2023-01 sur les requêtes.", [["27 février 2001", 3, ""], ["Code", 1, ""], ["N° 2023-01", 4, ""]], "Signé par un ministre : un arrêté, étage **3**.", "Le code a été promulgué par une loi : étage **1**.", "Adopté par le collège du CGA : étage **4**."),
      exo("L'amende de retard", "Une compagnie remet ses comptes 24 jours après la date limite. L'article 88 prévoit 50 DT par jour de retard. Quel est le montant de l'amende ?", [["Amende", 1_200, "DT"]], `24 × 50 = **${dt(1_200)}**.`),
      exo("La récidive", "Un commerçant sans assurance incendie est condamné une première fois à 400 DT. Il ne s'assure toujours pas. Quel est le maximum de la seconde amende ?", [["Maximum", 2_000, "DT"]], `Le maximum normal est de 1 000 DT. Il double en cas de récidive : 1 000 × 2 = **${dt(2_000)}**.`),
      exo("Jours et jours ouvrés", "Un vol est découvert un vendredi, dans une entreprise qui travaille du lundi au vendredi. Combien de jours du calendrier s'écoulent jusqu'au dernier jour du délai de deux jours ouvrés ?", [["Jours du calendrier", 4, "jours"]], "Samedi et dimanche ne comptent pas. Lundi est le premier jour ouvré, mardi le second. De vendredi à mardi : **4 jours**."),
    ],
    sources: [
      CODE("plan général et articles 7, 17, 59, 88, 95, 110 et 113 bis"),
      source("Assurances obligatoires", "loi n° 80-88 du 31 décembre 1980, articles 29 et 30", "reglementation/loi-1980-88-art29"),
      source("Lutte contre le blanchiment", "loi organique n° 2015-26 du 7 août 2015", "reglementation/loi-2015-26"),
      source("Données personnelles", "loi organique n° 2004-63 du 27 juillet 2004"),
      source("Nombre de textes", "Observatoire Assurance Tunisie, rubrique Réglementation", "reglementation"),
    ],
  });
}
