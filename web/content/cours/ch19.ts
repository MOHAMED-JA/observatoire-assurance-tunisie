/** Chapitre 19 : lire les comptes. */
import { atelier, barres, chapitre, CODE, erreur, etapes, exo, h3, lignes, loi, p, reel, section, source, tableau } from "@/lib/cours/rediger";
import { ASTREE as A, URL_ASTREE } from "@/lib/cours/astree2025";
import { nb, pct } from "@/lib/cours/typo";
import { numero } from "./plan";

const M = (x: number) => nb(Math.abs(x) / 1e6, 1), S = (x: number) => (x < 0 ? `− ${M(x)}` : M(x));
const N = A.nonVie, V = A.vie, R = A.resultat, C = (x: number) => (x / N.acquises) * 100, c1 = (x: number) => (x < 0 ? `− ${nb(-C(x), 1)}` : nb(C(x), 1));
const DIVERS = N.autresProvisions + N.participation + N.autresCharges + N.autresProduits;
const SRC = "États financiers d'ASTREE au 31 décembre 2025, publiés par le CMF";
const VIE_ENGAGEMENT = V.provisions + V.participation, VIE_FRAIS = V.exploitation + V.autresCharges + V.chargesPlacements;

export function comptes() {
  return chapitre("comptes", {
    strates: [{ nom: "Placements", v: 79, c: "secu" }, { nom: "Créances", v: 8, c: "cout" }, { nom: "Autres actifs", v: 7, c: "frais" }, { nom: "Réassureurs", v: 6, c: "taxe" }],
    chapeau: "Cinquante-quatre pages de chiffres, des codes étranges, des colonnes entières. Pourtant, dix minutes suffisent pour savoir si une compagnie va bien. Ce chapitre vous montre où regarder, sur de vrais comptes.",
    objectifs: ["situer les sept pièces d'un rapport annuel ;", "lire l'actif, puis le passif ;", "suivre la prime jusqu'au résultat technique ;", "passer du résultat technique au résultat net ;", "repérer un boni ou un mali dans les notes."],
    ouverture: {
      titre: "Le stage de Meriem",
      blocs: [
        p("Meriem commence son stage dans une banque. Première tâche : préparer une note d'une page sur un assureur coté. Son tuteur pose sur le bureau un document de cinquante-quatre pages et regarde sa montre. « On se revoit dans une heure. »"),
        p("Elle l'ouvre à la première page, avec l'intention de tout lire. À la huitième, elle a oublié la deuxième. Alors elle change de méthode : elle cherche d'abord **ce que la compagnie possède**, puis **ce qu'elle doit**, puis **ce qu'elle a gagné**, et d'où vient ce gain."),
        p("Nous allons faire comme elle. Les comptes sont ceux d'ASTREE pour 2025 : ils sont publics, et chaque chiffre peut être vérifié."),
      ],
      note: "Meriem est un personnage imaginaire. Les comptes de ce chapitre sont réels : ce sont ceux qu'ASTREE a publiés. Ils servent d'exemple de lecture, et non de conseil pour acheter ou vendre une action.",
    },
    sections: [
      section("carte", "La carte du document",
        p("La norme NC 26 impose les mêmes tableaux à toutes les compagnies. Qui sait lire les comptes de l'une sait donc lire ceux des autres. Les [[etats-financiers]] réunissent sept pièces."),
        tableau("Où trouver quoi", ["Pièce", "La question", "Le code des lignes"], [["Bilan, actif", "Que possède la compagnie ?", "AC"], ["Bilan, passif", "Que doit-elle, et à qui ?", "CP et PA"], ["Résultat technique non-vie", "Gagne-t-elle avec ses contrats d'un an ?", "PRNV et CHNV"], ["Résultat technique vie", "Et avec ses contrats longs ?", "PRV et CHV"], ["État de résultat", "Que reste-t-il à la fin ?", "PRNT et CHNT"], ["Engagements reçus et donnés", "Quelles garanties hors du bilan ?", "HB"], ["Flux de trésorerie, puis notes", "D'où vient l'argent, et le détail ?", ""]], { largeurs: [34, 42, 24], note: "Norme NC 26. Une compagnie spécialisée ne publie que le résultat technique de son activité." }),
        p("Lisez toujours l'unité et la date avant le premier chiffre. Ici, tout est en dinars ; nous présentons les montants en millions. Une colonne donne l'année précédente : elle sert autant que l'autre."),
      ),
      section("actif", "Ce que la compagnie possède",
        barres("Quatre dinars sur cinq sont des placements", { alt: "Actif d'ASTREE au 31 décembre 2025.", unite: "MD", dec: 1, items: [{ nom: "Placements", v: A.actif.placements / 1e6, c: "cie", fort: true }, { nom: "Créances", v: A.actif.creances / 1e6, c: "cie" }, { nom: "Autres éléments, dont banque", v: A.actif.autres / 1e6, c: "cie" }, { nom: "Part des réassureurs", v: A.actif.reassureurs / 1e6, c: "cie" }, { nom: "Actifs incorporels", v: A.actif.incorporels / 1e6, c: "cie" }, { nom: "Matériel et mobilier", v: A.actif.corporels / 1e6, c: "cie" }] }, { source: `${SRC}, annexe 1. Total : ${M(A.actif.total)} millions de dinars.` }),
        p(`Une usine montrerait des machines et des stocks. Ici, le matériel pèse ${M(A.actif.corporels)} millions sur ${M(A.actif.total)}. Les placements en représentent ${pct(A.actif.placements / A.actif.total, 0)}.`),
        p(`Deux lignes méritent un arrêt. Les **créances** d'abord : ${M(A.actif.creances)} millions que des assurés, des agents ou des réassureurs doivent à la compagnie. Si elles grossissent plus vite que les primes, le recouvrement se dégrade. La **part des réassureurs** ensuite : ${M(A.actif.reassureurs)} millions que la compagnie devra leur réclamer un jour.`),
        p("L'actif affiche trois colonnes : brut, amortissements et provisions, net. L'écart entre brut et net indique ce que la compagnie estime déjà perdu ou usé. Seul le **net** entre dans le total."),
      ),
      section("passif", "Ce que la compagnie doit",
        tableau("Le passif en cinq lignes", ["Poste", "MD", "À qui ?"], [["[[capitaux-propres|Capitaux propres]], résultat compris", M(A.passif.propres), "aux actionnaires"], ["Provisions techniques", M(A.passif.techniques), "aux assurés et aux victimes"], ["Provisions pour autres risques", M(A.passif.risques), "à divers, si le risque se réalise"], ["Dépôts des réassureurs", M(A.passif.cessionnaires), "aux réassureurs"], ["Autres dettes et régularisation", M(A.passif.dettes + A.passif.regularisation), "à l'État, aux intermédiaires, au personnel"], ["Total", M(A.actif.total), ""]], { droite: [1], total: true, largeurs: [44, 16, 40], note: `${SRC}, annexe 2, en millions de dinars.` }),
        p(`Les provisions techniques représentent ${pct(A.passif.techniques / A.actif.total, 0)} du total. Près de la moitié concerne la vie : ${M(A.provisions.vie)} millions. Les sinistres non-vie à payer en représentent ${M(A.provisions.sinistresNonVie)}.`),
        reel("Placements contre provisions", "Premier réflexe : les engagements ont-ils leur contrepartie ?", [["Placements", "actif, AC3", `${M(A.actif.placements)} MD`], ["Provisions techniques", "passif, PA3", `${M(A.passif.techniques)} MD`], ["Rapport", "693,2 ÷ 572,4", pct(A.actif.placements / A.passif.techniques, 0), true]], `C'est un calcul de lecteur : il ignore les limites du catalogue (chapitre ${numero("placements")}).`),
        p(`Les capitaux propres jouent un autre rôle. Ils n'appartiennent à aucun assuré : c'est le coussin qui absorbe une mauvaise année. ASTREE en déclare ${M(A.passif.propres)} millions, dont ${M(A.passif.capital)} de capital et ${M(A.passif.resultat)} gagnés dans l'année.`),
      ),
      section("technique", "Le métier d'assureur",
        p("Voici le tableau le plus instructif du document. Le [[resultat-technique]] non-vie répond à une question simple : l'assurance d'un an gagne-t-elle de l'argent ? Lisez les trois colonnes de gauche à droite."),
        tableau("Le compte technique non-vie", ["", "Brut", "Cessions", "Net"], [
          ["Primes acquises", S(N.acquises), S(N.cedeesAcquises), S(N.acquises + N.cedeesAcquises)], ["Charge de sinistres", S(N.sinistres), S(N.sinistresCedes), S(N.sinistres + N.sinistresCedes)], ["Frais d'exploitation", S(N.exploitation), S(N.commissions), S(N.exploitation + N.commissions)], ["Participation et divers", S(DIVERS), S(N.participationCedee), S(DIVERS + N.participationCedee)], ["Produits de placements alloués", S(N.produitsAlloues), "", S(N.produitsAlloues)], ["Résultat technique", S(N.brut), S(N.reassurance), S(N.resultat)],
        ], { droite: [1, 2, 3], total: true, note: `${SRC}, annexe 3, en millions de dinars.` }),
        h3("Ramener tout à 100 dinars"),
        p("Les millions impressionnent, mais n'apprennent rien. Divisez chaque ligne par les primes acquises."),
        reel("Que deviennent 100 dinars de prime acquise ?", "ASTREE, non-vie, 2025.", [["Sinistres", "125,2 ÷ 188,8", c1(N.sinistres)], ["Frais d'exploitation", "30,4 ÷ 188,8", c1(N.exploitation)], ["Participation et divers", "10,2 ÷ 188,8", c1(DIVERS)], ["Produits de placements", "24,2 ÷ 188,8", `+ ${c1(N.produitsAlloues)}`], ["Avant réassurance", "", nb(C(N.brut), 1)], ["Coût net de la réassurance", "30,4 ÷ 188,8", c1(N.reassurance)], ["Reste", "", nb(C(N.resultat), 1), true]], "Les frais de gestion des sinistres, 14,2 millions, sont inclus dans la charge de sinistres."),
        p(`Première leçon : sans les placements, le résultat serait négatif. Deuxième leçon : la réassurance a coûté ${M(N.reassurance)} millions cette année. Est-ce trop ? Non, si elle a évité de trembler. Une année de grand incendie, la même ligne deviendrait positive.`),
        barres("La santé perd ce que d'autres branches gagnent", { alt: "Résultat technique d'ASTREE par branche, 2025.", unite: "MD", dec: 1, items: [{ nom: "Automobile", v: A.branches.auto / 1e6, c: "prix" }, { nom: "Risques divers", v: A.branches.risquesDivers / 1e6, c: "prix" }, { nom: "Transport", v: A.branches.transport / 1e6, c: "prix" }, { nom: "Incendie", v: A.branches.incendie / 1e6, c: "prix" }, { nom: "Santé", v: A.branches.sante / 1e6, c: "cout" }] }, { source: `${SRC}, annexe 13, après réassurance. Transport avec aviation ; risques divers : regroupement de l'Observatoire.` }),
        p("Un bon résultat global peut cacher une branche malade. L'annexe 13 la montre : c'est la première note à ouvrir."),
      ),
      section("vie", "L'assurance vie, à part",
        tableau("Le compte technique vie", ["", "MD"], [["Primes", S(V.primes)], ["Produits des placements", S(V.produits)], ["Prestations", S(V.sinistres)], ["Hausse des provisions et participation", S(VIE_ENGAGEMENT)], ["Frais et charges de placement", S(VIE_FRAIS)], ["Réassurance", S(V.reassurance)], ["Résultat technique vie", S(V.resultat)]], { droite: [1], total: true, largeurs: [76, 24], note: `${SRC}, annexe 4, en millions de dinars.` }),
        p(`Remarquez la hausse des provisions : ${M(V.provisions)} millions. Les nouveaux versements des épargnants sont mis de côté, pas gagnés. En vie, un sinistre n'est pas toujours un malheur : la ligne « prestations » contient aussi des contrats arrivés à leur terme et des rachats.`),
      ),
      section("net", "Du technique au résultat net",
        reel("De deux résultats techniques à un seul bénéfice", "ASTREE, 2025, en millions de dinars.", [["Technique non-vie et vie", "16,9 + 16,8", S(N.resultat + V.resultat)], ["Placements non-vie, nets", "40,3 − 2,4", `+ ${M(R.produits + R.charges)}`], ["Part déjà versée au technique", "annexe 3", S(R.alloues)], ["Autres produits et charges", "2,35 − 2,06", `+ ${M(R.autresProduits + R.autresCharges)}`], ["Résultat avant impôt", "", S(R.avantImpot)], ["Impôt sur les sociétés", "", S(R.impot)], ["Autres contributions à l'État", "", S(R.extraordinaires)], ["Résultat net", "", S(R.net), true]], "Le résultat net appartient aux actionnaires. L'assemblée générale décide de le distribuer ou de le garder."),
        p(`Sans la troisième ligne, on compterait deux fois l'argent des placements : ${M(R.alloues)} millions figurent déjà dans le résultat technique non-vie. Les comptes de l'année précédente donnaient ${M(A.avant.resultat)} millions de résultat net : la progression atteint ${pct(R.net / A.avant.resultat - 1, 0)}, plus vite que les primes émises (${pct((N.emises + V.primes) / A.avant.emises - 1, 1)}).`),
        atelier("resultat", "Changez une ligne, suivez le résultat", "Que devient le résultat technique non-vie si les sinistres augmentent de 10 % ?"),
        h3("Et l'argent, où est-il passé ?"),
        p(`Le tableau des [[flux-tresorerie]] part de la banque : ${M(A.tresorerie.debut)} millions au début de l'année, ${M(A.tresorerie.fin)} à la fin. L'exploitation a rapporté ${M(A.tresorerie.exploitation)} millions, achats et ventes de placements compris ; ${M(A.tresorerie.financement)} millions ont été versés aux actionnaires.`),
      ),
      section("notes", "Le trésor des notes",
        p("Les notes occupent la plus grande partie du document. Beaucoup de lecteurs les sautent, et c'est dommage. L'annexe 10, par exemple, permet de vérifier si la compagnie estime bien ses sinistres : elle montre la **même année d'accident**, vue à trois dates."),
        lignes("Les accidents de 2021 et 2023 ont coûté moins que prévu", { alt: "Charge totale des sinistres par année d'accident, vue à trois inventaires.", unite: "MD", dec: 0, min: 60, axe: "Inventaire de fin d'année", x: [...A.survenance.annees], series: [{ nom: "Accidents de 2023", c: "cout", v: A.survenance[2023].map((x) => x / 1e6) }, { nom: "Accidents de 2022", c: "cie", v: A.survenance[2022].map((x) => x / 1e6) }, { nom: "Accidents de 2021", c: "prix", v: A.survenance[2021].map((x) => x / 1e6) }] }, { source: `${SRC}, annexe 10 : règlements cumulés plus provisions, en millions de dinars. L'échelle commence à 60.` }),
        p(`Les accidents de 2023 étaient estimés à ${M(A.survenance[2023][0])} millions à la fin de cette année-là, et à ${M(A.survenance[2023][2])} deux ans plus tard. La première estimation était prudente. Une courbe qui monterait année après année serait un mauvais signe : des malis répétés (chapitre ${numero("provisions")}).`),
        etapes("Lire un rapport en dix minutes", { etapes: [
          { t: "Le rapport des commissaires aux comptes", x: "Opinion sans réserve, ou avec réserves ? Commencez toujours par là.", c: "cout", quand: "1 min" },
          { t: "Le bilan", x: "Placements, provisions techniques, capitaux propres. Comparez avec l'année précédente.", c: "prix", quand: "3 min" },
          { t: "Les deux comptes techniques", x: "Ramenez les lignes à 100 DT de primes acquises.", c: "cie", quand: "3 min" },
          { t: "Le résultat net", x: "Vient-il du métier, des placements, ou d'un événement unique ?", c: "prix", quand: "1 min" },
          { t: "Deux annexes", x: "L'annexe 13 par branche, l'annexe 10 pour les bonis et malis.", c: "cie", quand: "2 min" },
        ] }),
        erreur("Comparer deux montants bruts", "La compagnie Un gagne 20 millions, la compagnie Deux en gagne 12.",
          ["Un est meilleure que Deux", "Un a vendu pour 500 millions, Deux pour 150. Rien n'a été ramené à la taille."],
          ["Je divise avant de comparer", "Un garde 4 DT sur 100 de prime, Deux en garde 8."]),
        loi("Un document pour tous", "Code des assurances, article 60", "code-assurances", undefined, ["Bilan, comptes techniques, résultat et flux de trésorerie sont publiés chaque année.", "Les conclusions du commissaire aux comptes les accompagnent.", "Si une compagnie ne publie pas, le CGA peut le faire à ses frais."]),
        p(`Diviser, ramener à cent, comparer : ce sont déjà des ratios. Le chapitre ${numero("ratios")} les met en ordre.`),
      ),
    ],
    essentiel: [
      "Actif : ce que la compagnie possède. Passif : ce qu'elle doit, et à qui.",
      "Chez un assureur, l'actif est surtout fait de placements.",
      "Brut, cessions, net : lire les trois colonnes.",
      "Ramener chaque ligne à 100 DT de primes acquises.",
      "Résultat net = technique + placements restants − impôts.",
      "Annexe 13 pour les branches, annexe 10 pour la qualité des provisions.",
    ],
    exercices: [
      exo("Équilibrer un bilan", "Total de l'actif : 420 MD. Provisions techniques : 300 MD. Autres dettes : 45 MD. Combien valent les capitaux propres ?", [["Capitaux propres", 75, "MD"]], "420 − 300 − 45 = **75 millions de DT**."),
      exo("Le résultat technique", "En millions : primes acquises 90, sinistres 61, frais 19, produits alloués 8, solde de réassurance − 9. Quel est le résultat technique net ?", [["Résultat", 9, "MD"]], "90 − 61 − 19 + 8 − 9 = **9 millions de DT**."),
      exo("Sur 100 dinars", "Avec les chiffres de l'exercice 2, quelle part des primes acquises les sinistres absorbent-ils ? Donnez le résultat avec une décimale.", [["Part des sinistres", 67.8, "%"]], "61 ÷ 90 = **67,8 %**."),
      exo("Ne pas compter deux fois", "Résultat technique : 14 MD, dont 6 MD de produits de placements alloués. Produits nets des placements non-vie : 10 MD. Pas d'autre élément. Quel est le résultat avant impôt ?", [["Avant impôt", 18, "MD"]], "10 − 6 = 4 millions restent à ajouter. 14 + 4 = **18 millions de DT**."),
      exo("Un boni", "Les accidents de 2024 étaient estimés à 52 MD fin 2024. Un an plus tard, 31 MD sont payés et 18,5 MD restent provisionnés. Quel est le boni ?", [["Boni", 2.5, "MD"]], "31 + 18,5 = 49,5. 52 − 49,5 = **2,5 millions de DT**."),
    ],
    sources: [
      source("Comptes d'ASTREE", "états financiers au 31 décembre 2025, annexes 1 à 7, 10 et 13, publiés par le CMF", URL_ASTREE),
      source("Présentation des états financiers", "norme comptable NC 26", "reglementation/norme-26"),
      CODE("articles 60 et 61"),
      source("Comptes des autres compagnies", "états financiers lus par l'Observatoire", "analyse"),
    ],
  });
}
