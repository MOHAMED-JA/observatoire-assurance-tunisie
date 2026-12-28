/** Chapitre sur les appels d'offres. Règles publiques : décret n° 2014-1039 (texte d'origine, JORT du 18 mars 2014, lu en arabe). Exemples fictifs. */
import { atelier, barres, calcul, chapitre, def, erreur, etapes, exo, formule, h3, liste, loi, p, section, source, tableau } from "@/lib/cours/rediger";
import { noterOffre } from "@/lib/cours/vendre";
import { numero } from "./plan";

const DECRET = "https://lp.gov.lb/backoffice//uploads/files/%D8%AA%D9%88%D9%86%D8%B3%20-%20%D8%A3%D9%85%D8%B1%20%D8%B9%D8%AF%D8%AF%201039%20%D9%84%D8%B3%D9%86%D8%A9%202014%20%D9%8A%D8%AA%D8%B9%D9%84%D9%82%20%D8%A8%D8%AA%D9%86%D8%B8%D9%8A%D9%85%20%D8%A7%D9%84%D8%B5%D9%81%D9%82%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B9%D9%85%D9%88%D9%85%D9%8A%D8%A9.pdf";
const REFORME = "https://businessnews.com.tn/2026/12/15/marches-publics-un-nouveau-decret-pour-accelerer-les-projets-et-soulager-les-entreprises/1433875/";
/** Trois offres : note technique et prix. */
const OFFRES: [string, number, number][] = [["Offre bleue", 90, 60_000], ["Offre verte", 75, 50_000], ["Offre grise", 60, 45_000]];
const N = (poids: number) => OFFRES.map(([, q, prix]) => Math.round(noterOffre(q, prix, 45_000, poids) * 100) / 100);
if (N(0.6).join() !== "84,81,76" || N(0.45).join() !== "81.75,83.25,82" || N(0.3).join() !== "79.5,85.5,88") throw new Error("appeloffres : les notes ne correspondent plus au texte.");

export function appeloffres() {
  return chapitre("appeloffres", {
    chapeau: "Quarante pages à lire, une date qui ne bouge pas, et un concurrent invisible. Répondre à un appel d'offres est un sport d'équipe. On y perd souvent pour un papier oublié, rarement pour un manque de talent.",
    objectifs: ["distinguer un marché public et un appel privé ;", "lire un cahier des charges sans se noyer ;", "décider s'il faut répondre ;", "comprendre comment une offre est notée ;", "comparer des prix qui ne disent pas la même chose ;", "préparer un dossier complet, à l'heure."],
    ouverture: {
      titre: "Onze heures zéro quatre",
      blocs: [
        p("Salwa prépare les réponses aux appels d'offres dans un cabinet de courtage, à Sfax. Ce matin-là, elle dépose un dossier parfait : trois semaines de travail, cent vingt pages, le meilleur prix du marché. Elle le saura plus tard."),
        p("La limite était onze heures. Il est onze heures quatre. L'ascenseur était en panne. L'agent du bureau d'ordre regarde l'horloge, puis Salwa. « Je suis désolé, madame. »"),
        p("Depuis, son équipe suit une règle que tout le monde trouve exagérée : **le dossier part la veille, ou il ne part pas**. En six ans, plus une seule offre n'est arrivée en retard."),
      ],
      note: "Personnages et montants fictifs. Les règles des marchés publics citées sont réelles, dans leur version de 2014.",
    },
    sections: [
      section("deuxmondes", "Deux mondes, deux règles du jeu",
        p("Une usine privée cherche un assureur : elle fait ce qu'elle veut. Un hôpital public cherche un assureur : il dépense l'argent de tous. Il doit donc suivre une procédure écrite, et pouvoir la prouver."),
        def("appel-offres", "Façon d'acheter où l'on décrit son besoin, où l'on invite plusieurs vendeurs à proposer, puis où l'on compare les offres avec des règles annoncées à l'avance."),
        tableau("Public ou privé ?", ["La question", "Acheteur public", "Entreprise privée"], [
          ["Qui peut répondre ?", "tous ceux qui remplissent les conditions", "ceux qu'elle invite"],
          ["Peut-on négocier après ?", "en principe, non", "souvent, oui"],
          ["Comment choisit-on ?", "règle écrite dans le cahier des charges", "liberté, parfois une grille"],
          ["Peut-on arriver en retard ?", "non", "cela dépend. Mieux vaut non."],
          ["Le résultat est-il publié ?", "oui", "rarement"],
        ], { largeurs: [28, 38, 34] }),
        loi("Le texte des marchés publics", "Décret n° 2014-1039 du 13 mars 2014, articles 53, 58 et 73", DECRET, undefined, ["L'avis est publié **trente jours** au moins avant la date limite. Quinze jours en cas d'urgence justifiée.", "Les plis sont ouverts **le jour même** de la date limite.", "Le nom du gagnant et le montant sont rendus publics."]),
        p("Ce décret a été modifié plusieurs fois. En décembre 2026, un responsable du ministère de l'Équipement a annoncé qu'un nouveau texte était en préparation. Nous citons ici la version d'origine. Vérifiez toujours la version en vigueur, et surtout le **cahier des charges** : c'est lui qui fixe la règle de votre marché."),
        p("Les achats publics passent de plus en plus par une plateforme en ligne, appelée **TUNEPS**. Y ouvrir un compte prend du temps. On le fait avant d'en avoir besoin, pas la veille."),
      ),
      section("lire", "Lire quarante pages avec trois feutres",
        p("Salwa ne lit jamais un cahier des charges de la première à la dernière page. Elle le lit trois fois, avec trois couleurs."),
        def("cahier-charges", "Document qui décrit ce que l'acheteur veut, les papiers à fournir et la façon de choisir. C'est la règle du jeu, et elle est la même pour tous."),
        etapes("Trois lectures", { etapes: [
          { t: "En rouge : ce qui élimine", x: "Date limite, papiers obligatoires, garantie à verser, chiffre d'affaires minimum.", c: "cout" },
          { t: "En bleu : ce qui coûte", x: "Garanties demandées, franchises, plafonds, délais de paiement des sinistres.", c: "prix" },
          { t: "En vert : ce qui rapporte des points", x: "La grille de notation. Chaque ligne aura sa réponse, dans le même ordre.", c: "taxe" },
        ] }, { note: "Méthode proposée par le livre." }),
        p("Puis elle dresse une liste de questions. Un cahier des charges contient souvent un trou : une valeur oubliée, un sinistre non déclaré, une garantie copiée d'un autre métier."),
        tableau("Les questions qui changent le prix", ["Ce qui manque", "La question à poser"], [
          ["L'historique des sinistres", "« Pouvez-vous fournir les cinq dernières années, année par année ? »"],
          ["La liste des véhicules", "« Avec l'âge, la valeur et l'usage de chacun ? »"],
          ["Les effectifs, pour un contrat santé", "« Combien de personnes, de quel âge, avec combien d'enfants ? »"],
          ["Une garantie bizarre", "« L'article 14 demande une garantie grêle pour un parking couvert. Est-ce voulu ? »"],
        ], { largeurs: [36, 64] }),
        p("Dans un marché public, on pose ses questions par écrit et dans le délai prévu. La réponse est transmise à tous les candidats. Une bonne question aide donc aussi vos concurrents. Posez-la quand même : un prix calculé à l'aveugle fait perdre plus d'argent qu'un marché perdu."),
      ),
      section("decider", "Répondre, ou pas ?",
        p("Un dossier coûte cher. Salwa compte 60 heures de travail à 25 DT : 1 500 DT. Répondre à tout, c'est mal répondre partout. Alors elle calcule."),
        formule("Ce que l'on peut espérer", "×", "chance de gagner", "gain si l'on gagne"),
        calcul("Le marché de l'usine de Monastir", "Prime de 50 000 DT par an, pendant trois ans. Commission de 12 %.", [
          ["Gain si l'on gagne", "50 000 × 12 % × 3", "18 000 DT"], ["Avec 1 chance sur 5", "18 000 × 20 %", "3 600 DT"], ["Moins le coût du dossier", "3 600 − 1 500", "2 100 DT", true],
        ], "On répond. Avec 1 chance sur 20, il resterait 900 − 1 500 = **−600 DT**. On dirait non, poliment."),
        p("D'où vient cette « chance de gagner » ? De l'expérience notée dans un cahier. Sur quarante réponses, Salwa en a gagné huit : une sur cinq. Et sept fois sur ces huit, elle connaissait déjà le client **avant** la publication."),
        h3("Quatre raisons de dire non"),
        liste("Le risque n'est pas dans nos compétences.", "L'historique des sinistres manque, et personne ne veut le donner.", "Le délai ne permet pas d'interroger les compagnies sérieusement.", "Le cahier des charges semble écrit pour quelqu'un d'autre."),
        p("Dire non avec un mot aimable garde la porte ouverte : « Nous ne pourrons pas faire un travail sérieux en huit jours. Pouvons-nous nous voir pour la prochaine fois ? »"),
      ),
      section("noter", "Comment une offre est-elle notée ?",
        p("Première méthode : **le moins cher qui respecte tout**. C'est la règle de base du décret de 2014. La commission classe les prix. Elle ouvre l'offre technique du moins cher. Si elle est conforme, il gagne. Sinon, elle passe au suivant."),
        def("moins-disant", "Candidat qui propose le prix le plus bas. Il ne gagne que si son offre respecte le cahier des charges."),
        p("Deuxième méthode : **la note**. L'acheteur donne des points à la qualité et des points au prix. Le moins cher obtient 100 en prix. Les autres obtiennent moins, en proportion."),
        formule("Note de prix", "×", "prix le plus bas ÷ votre prix", "100"),
        calcul("L'offre bleue", "Note technique : 90 sur 100. Prix : 60 000 DT. Le moins cher est à 45 000 DT. La qualité compte pour 60 %, le prix pour 40 %.", [
          ["Note de prix", "45 000 ÷ 60 000 × 100", "75"], ["Points de qualité", "90 × 60 %", "54"], ["Points de prix", "75 × 40 %", "30"], ["Note finale", "54 + 30", "84", true],
        ]),
        p("Regardez maintenant ce qui arrive quand on change **seulement** le poids de la qualité. Les offres, elles, ne bougent pas."),
        tableau("Trois offres, trois gagnants", ["L'offre", "Technique", "Prix", "Qualité 60 %", "Qualité 45 %", "Qualité 30 %"], [
          ["Bleue : la meilleure, la plus chère", "90", "60 000", "**84**", "81,75", "79,5"],
          ["Verte : bonne, prix moyen", "75", "50 000", "81", "**83,25**", "85,5"],
          ["Grise : simple, la moins chère", "60", "45 000", "76", "82", "**88**"],
        ], { droite: [1, 2, 3, 4, 5], largeurs: [32, 13, 13, 14, 14, 14], note: "Exemple fictif. Prix en dinars. En gras, le gagnant de chaque colonne." }),
        barres("Quand le prix pèse 70 %", { alt: "Notes finales des trois offres quand la qualité pèse 30 %.", unite: "", dec: 1, items: [{ nom: "Offre bleue", v: 79.5, c: "prix" }, { nom: "Offre verte", v: 85.5, c: "taxe" }, { nom: "Offre grise", v: 88, c: "cie", fort: true }] }, { note: "Exemple fictif." }),
        p("La grille décide presque autant que l'offre. On la lit donc **en premier**. Si le prix pèse 70 %, inutile de proposer dix services en plus : personne ne les paiera."),
        atelier("offre", "La grille qui choisit le gagnant", "Déplacez le poids de la qualité et votre prix. Voyez à quel moment vous passez devant."),
      ),
      section("prix", "Comparer des prix qui ne disent pas la même chose",
        p("Mourad dirige les achats de l'usine de Monastir. Il a deux offres pour ses camionnettes. L'une est à 45 000 DT, l'autre à 50 000. Facile ? Salwa lui demande de tourner la page, et de lire les franchises."),
        calcul("Le vrai coût d'une année", "L'usine a quatre petits accidents par an, en moyenne.", [
          ["Offre 1 : prime", "", "45 000 DT"], ["Franchises à sa charge", "4 × 2 000", "8 000 DT"], ["Coût réel de l'offre 1", "45 000 + 8 000", "53 000 DT"], ["Coût réel de l'offre 2", "50 000 + 4 × 500", "52 000 DT", true],
        ], "L'offre la plus chère est la moins chère. Il suffisait de compter la franchise."),
        tableau("Avant de comparer deux prix", ["Vérifiez", "Pourquoi"], [
          ["Les taxes", "un prix hors taxes à côté d'un prix taxes comprises"],
          ["Les franchises", "elles reviennent à chaque sinistre"],
          ["Les plafonds", "la garantie s'arrête peut-être à la moitié du besoin"],
          ["Les exclusions", "la phrase la plus chère est souvent la plus petite"],
          ["La durée du prix", "garanti trois ans, ou révisable dans douze mois ?"],
        ], { largeurs: [28, 72] }),
        erreur("Gagner trop bas", "Pour emporter le marché, une compagnie propose une prime inférieure aux sinistres des cinq dernières années.",
          ["Fêter la victoire", "La deuxième année, elle demande 60 % de hausse, ou s'en va. Le client recommence tout, fâché."],
          ["Accepter de perdre", `On explique son prix, chiffres à l'appui. Le chapitre ${numero("negocier")} montre où s'arrête une remise.`]),
        loi("Le prix anormalement bas", "Décret n° 2014-1039, article 65", DECRET, "L'acheteur public peut écarter une offre trop basse. Mais il doit d'abord demander des explications **par écrit**, puis vérifier les réponses."),
      ),
      section("dossier", "Le dossier : trois semaines, jour par jour",
        etapes("Le calendrier de Salwa", { etapes: [
          { t: "Lire et décider", x: "Trois feutres, une liste de questions, oui ou non.", c: "prix", quand: "J − 21" },
          { t: "Interroger les compagnies", x: "Le même dossier complet pour toutes, le même jour.", c: "cie", quand: "J − 19" },
          { t: "Commander les papiers", x: "Ceux des administrations d'abord : ce sont les plus lents.", c: "cout", quand: "J − 18" },
          { t: "Recevoir et comparer", x: "Une seule grille. On relance ceux qui n'ont pas répondu.", c: "cie", quand: "J − 9" },
          { t: "Écrire", x: "Une réponse par ligne de la grille, dans le même ordre.", c: "prix", quand: "J − 6" },
          { t: "Faire relire", x: "Par quelqu'un qui n'a rien écrit, avec la liste des papiers.", c: "taxe", quand: "J − 3" },
          { t: "Déposer", x: "La veille. Avec un reçu.", c: "taxe", quand: "J − 1" },
        ] }, { note: "Exemple fictif : adaptez-le au délai annoncé." }),
        h3("La garantie qui prouve votre sérieux"),
        def("cautionnement-provisoire", "Somme, ou engagement d'une banque ou d'un assureur, remise avec l'offre. L'acheteur la garde si le candidat se retire après avoir gagné."),
        loi("Combien ?", "Décret n° 2014-1039, article 57", DECRET, "La garantie provisoire est une somme **fixe**, écrite dans le cahier des charges. Elle se situe entre 0,5 % et 1,5 % du montant estimé du marché."),
        calcul("Un marché estimé à 80 000 DT", "L'acheteur a choisi 1 %.", [["Garantie provisoire", "80 000 × 1 %", "800 DT", true], ["Au plus bas", "80 000 × 0,5 %", "400 DT"], ["Au plus haut", "80 000 × 1,5 %", "1 200 DT"]]),
        p(`Le chapitre ${numero("caution")} raconte les autres garanties d'un marché : l'avance, la bonne fin, la retenue.`),
        h3("Un papier manque : est-ce perdu ?"),
        p("Pas toujours. Pour un document **administratif**, la commission peut inviter le candidat, par écrit, à le compléter dans un délai précis (article 60). Mais une offre arrivée après l'heure est éliminée. On ne rattrape pas le temps."),
      ),
      section("apres", "Gagné, perdu : le travail continue",
        p("**Perdu ?** Salwa appelle toujours. « Merci de nous avoir lus. Qu'est-ce qui nous a manqué ? » Dans le privé, on répond souvent. Dans le public, le montant et le nom du gagnant sont publiés : on compare, et on range la feuille dans le cahier."),
        tableau("Le cahier de Salwa, l'an dernier", ["Pourquoi avons-nous perdu ?", "Fois", "Ce que l'on change"], [
          ["Prix trop haut", "14", "interroger plus de compagnies, plus tôt"],
          ["Réponse trop générale", "9", "répondre ligne par ligne à la grille"],
          ["Client jamais rencontré", "6", "une visite avant l'été"],
          ["Papier manquant", "3", "une liste, et un relecteur"],
        ], { droite: [1], largeurs: [36, 12, 52], note: "Exemple fictif : 32 appels perdus sur 40." }),
        p("**Gagné ?** C'est maintenant que l'on tient ses promesses. Relisez votre propre offre : elle est devenue un engagement. Celui qui a écrit « réponse sous 48 heures » n'est pas toujours celui qui décrochera le téléphone. Présentez-les l'un à l'autre."),
        h3("Les lignes à ne jamais franchir"),
        liste("Se mettre d'accord avec un concurrent sur les prix. Le marché peut être annulé, et le conseil de la concurrence saisi (article 69).", "Offrir un cadeau à quelqu'un qui participe au choix.", "Écrire que l'on sait faire ce que l'on ne sait pas faire.", "Utiliser un document confidentiel d'un concurrent."),
        p("L'hôpital où Salwa était arrivée à onze heures quatre a relancé un appel trois ans plus tard. Elle a déposé son dossier la veille, à neuf heures. L'agent du bureau d'ordre l'a reconnue. « L'ascenseur est réparé, vous savez. » Elle avait quand même pris l'escalier."),
      ),
    ],
    essentiel: [
      "Le dossier part la veille, ou il ne part pas.",
      "Trois lectures : ce qui élimine, ce qui coûte, ce qui rapporte des points.",
      "Chance × gain, moins le coût du dossier : on répond si c'est positif.",
      "La grille de notation peut changer le gagnant à elle seule.",
      "Une prime se compare avec ses franchises, ses plafonds et ses taxes.",
      "Marché public : le texte change. Le cahier des charges fait foi, et l'on vérifie la version en vigueur.",
    ],
    exercices: [
      exo("La note de prix", "Votre prix est de 40 000 DT. Le moins cher est à 32 000 DT. Quelle est votre note de prix sur 100 ?", [["Note de prix", 80, ""]], "32 000 ÷ 40 000 × 100 = **80**."),
      exo("La note finale", "Votre note technique est de 70. La qualité compte pour 50 %, le prix aussi. Avec la note de prix précédente, quelle est votre note finale ?", [["Note finale", 75, ""]], "70 × 50 % + 80 × 50 % = 35 + 40 = **75**."),
      exo("Répondre ou non ?", "Un marché rapporterait 10 000 DT. Vous avez 1 chance sur 4. Le dossier coûte 1 800 DT. Que peut-on espérer, une fois le dossier payé ?", [["Espérance", 700, "DT"]], "10 000 × 25 % = 2 500 DT. 2 500 − 1 800 = **700 DT**. On répond, sans rêver."),
      exo("Le vrai coût", "Offre A : 20 000 DT, franchise 1 000 DT. Offre B : 22 000 DT, franchise 200 DT. Trois sinistres par an. Quel est le coût réel de chacune ?", [["Offre A", 23_000, "DT"], ["Offre B", 22_600, "DT"]], "A : 20 000 + 3 × 1 000 = **23 000 DT**.", "B : 22 000 + 3 × 200 = **22 600 DT**. B est moins chère."),
      exo("La garantie provisoire", "Un marché est estimé à 120 000 DT. Le taux choisi est de 1,5 %. Quelle somme faut-il garantir ?", [["Garantie", 1_800, "DT"]], "120 000 × 1,5 % = **1 800 DT**."),
    ],
    sources: [
      source("Marchés publics", "décret n° 2014-1039 du 13 mars 2014, JORT n° 22 du 18 mars 2014, articles 53 à 73 ; version d'origine, en arabe", DECRET),
      source("Réforme annoncée", "Business News, 15 décembre 2026", REFORME),
      source("Achats publics en ligne", "fiche Interreg NEXT sur les marchés publics en Tunisie, 2025", "https://www.interregnextmed.eu/wp-content/uploads/2025/12/TESIM_Factsheet-public-procurement-Tunisie_final.pdf"),
      source("Cabinet de Salwa, usine de Mourad", "offres, notes et résultats fictifs"),
    ],
  });
}
