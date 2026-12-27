/** Chapitre 5 : le calcul de la prime. Les nombres viennent de lib/cours/prime.ts, jamais d'une saisie. */
import {
  ATTESTATION, CONTRATS_FRANCHISE, SINISTRES_FRANCHISE, TARIF_RC, TARIF_RC_MARCHANDISES, coefficient, CLASSES_AUTRES,
  coutMoyen, dossiersAvecFranchise, etages, frequence, jours, parcours, primePure, purAvecFranchise, quittance, reduite, rembourse,
  versNette, versTtc, type AnneeConduite, type Groupe,
} from "@/lib/cours/prime";
import { enLettres, liste, type AutoAnnee } from "@/lib/cours/auto";
import { dt, montant, nb, pct } from "@/lib/cours/typo";
import type { Bloc, Chapitre } from "@/lib/cours/types";
import { atelier, calcul, erreur, exo, formule, h3, liste as puces, loi, p, tableau } from "@/lib/cours/rediger";
import { avenant, fractionner } from "@/lib/cours/agence";
import { numero } from "./plan";

/** Ce chapitre porte ses numéros à la main. */
const tab = (n: string, b: Bloc): Bloc => (b.t === "tableau" ? { ...b, n } : b);
const somme = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

// ------------------------------------------------------------------ Exemples chiffrés du chapitre
export const PARC: Groupe = { contrats: 10_000, sinistres: 800, charge: 2_400_000 };
export const CHARGEMENTS = { securite: 0.05, frais: 0.28, benefice: 0.02, taxe: 0.12 };
export const PRIX = etages(primePure(PARC), CHARGEMENTS);
const reste = 1 - CHARGEMENTS.frais - CHARGEMENTS.benefice;
const prixFaux = PRIX.risque * (1 + CHARGEMENTS.frais + CHARGEMENTS.benefice);
const resteFaux = prixFaux * reste;

const graves = { n: 10, cout: 129_400 }, legers = { n: 790, cout: 1_400 };
const totalGraves = graves.n * graves.cout, totalLegers = legers.n * legers.cout;

export const TARIF_5CV = TARIF_RC[2].dt;
export const AMAL = quittance(TARIF_5CV, coefficient(8));
export const KARIM = quittance(TARIF_5CV, coefficient(1));
/** Assurance d'un appartement (exemple fictif), taxe réelle. */
const HAB = { nette: 250, accessoires: 10, taux: 0.12 }, HAB_TTC = versTtc(HAB.nette, HAB);
/** Avenants et fractionnement (exemples fictifs). */
const AV = { ancienne: 1_200, nouvelle: 1_565, jours: 100 }, PLUS = avenant(AV.ancienne, AV.nouvelle, AV.jours, 0.2), MOINS = avenant(730, 0, 150, 0.2);
const FR = [fractionner(1_200, 1, 0), fractionner(1_200, 2, 0.03), fractionner(1_200, 4, 0.05)];
const AMAL27 = quittance(TARIF_5CV, coefficient(8), 2027), KARIM27 = quittance(TARIF_5CV, coefficient(1), 2027);

/** Deux parcours sur quatorze ans : aucun accident, ou un seul accident matériel la quatrième année. */
export const DUREE = 14;
const calme: AnneeConduite[] = Array.from({ length: DUREE }, () => "aucun");
export const SANS_ACCIDENT = parcours(calme);
export const ACCIDENTS: AnneeConduite[] = calme.map((a, i) => (i === 3 ? "materiel" : a));
export const UN_ACCIDENT = parcours(ACCIDENTS);
const ecarts = SANS_ACCIDENT.map((c, i) => (coefficient(UN_ACCIDENT[i]!) - coefficient(c)) * TARIF_5CV);
export const SURCOUT = somme(ecarts);
const anneesSurcout = ecarts.filter((e) => e > 1e-9).length;

const groupe = { primes: 100_000, sinistres: 110_000, cible: 0.8 };
const nouvellePrime = groupe.sinistres / groupe.cible;

const unique = { prudents: 500, risques: 500, coutPrudent: 100, coutRisque: 300, prix: 200, concurrent: 120 };
const an1 = { primes: (unique.prudents + unique.risques) * unique.prix, sinistres: unique.prudents * unique.coutPrudent + unique.risques * unique.coutRisque };
const an2 = { primes: unique.risques * unique.prix, sinistres: unique.risques * unique.coutRisque };

const magasin = { capital: 400_000, taux: 1.2 };
const depot = { payee: 300, due: 400, dommage: 8_000 };
const depotIndemnite = reduite(depot.dommage, depot.payee, depot.due);

export const PRORATA = { prime: 360, debut: "2026-01-01", fin: "2026-05-27" };
const courus = jours(PRORATA.debut, PRORATA.fin);
export const RENDU = rembourse(PRORATA.prime, courus);

const chargeFranchise = somme(SINISTRES_FRANCHISE.map((s) => s.n * s.cout));

// ------------------------------------------------------------------ Exercices
const vol: Groupe = { contrats: 4_000, sinistres: 300, charge: 180_000 };
const volPrix = etages(primePure(vol), { securite: 0.1, frais: 0.3, benefice: 0.04, taxe: 0.12 });
const base7 = TARIF_RC[3].dt;
const samiAvant = base7 * coefficient(4), sami = quittance(base7, coefficient(5)), sami27 = quittance(base7, coefficient(5), 2027);
const entrepot = { prime: 730, courus: jours("2026-01-01", "2026-04-01") };
const omission = { payee: 450, due: 600, dommage: 10_000 };
const basePickup = TARIF_RC_MARCHANDISES[3].dt;
const pickup = quittance(basePickup, coefficient(5, CLASSES_AUTRES)), pickupClasse3 = basePickup * coefficient(3, CLASSES_AUTRES);

const T = "https://mohamed-ja.github.io/observatoire-assurance-tunisie/fr/reglementation/";

/** `auto` : branche automobile par véhicule, lue dans les données du site (le texte suit donc chaque nouveau rapport de la FTUSA). */
export function chapitre5(auto: AutoAnnee[]): Chapitre {
  const der = auto[auto.length - 1]!;
  const suffit = auto.filter((a) => a.prime >= a.cout).map((a) => a.annee);
  return {
  id: "prime",
  numero: numero("prime"),
  partie: "Les bases",
  titre: "Le calcul de la prime",
  chapeau: "L'assureur fixe son prix avant de connaître son coût. Voici comment il s'y prend, de la première statistique au dernier millime de la quittance.",
  objectifs: [
    "calculer une prime pure à partir d'une fréquence et d'un coût moyen ;",
    "passer de la prime pure au montant que paie le client ;",
    "relire une quittance d'assurance auto, ligne par ligne ;",
    "trouver la classe de bonus-malus d'un conducteur et son effet sur le prix ;",
    "calculer un remboursement quand un contrat s'arrête en cours d'année.",
  ],
  ouverture: {
    titre: "Même voiture, deux prix",
    blocs: [
      { t: "p", x: `Ismail et Chaker habitent la même rue, à Sousse. Chacun a une voiture de 5 chevaux fiscaux et demande la même garantie, la responsabilité civile, obligatoire pour rouler. Pour une année, Ismail paiera **${dt(AMAL.prime)}** et Chaker **${dt(KARIM.prime)}**, hors taxes.` },
      { t: "p", x: `Personne ne s'est trompé. Les deux prix partent du même tarif officiel, ${dt(TARIF_5CV)}. Ismail s'assure pour la première fois : on ne sait encore rien de sa conduite, et son prix est doublé. Chaker n'a causé aucun accident depuis des années, et le sien baisse de ${pct(1 - coefficient(1))}.` },
      { t: "p", x: "D'où vient ce tarif de départ ? Que contient-il ? Pourquoi le corriger selon le conducteur ? Que faut-il encore ajouter avant d'arriver au montant de la quittance ? Ce chapitre prend ces questions dans l'ordre où l'assureur se les pose. À la fin, vous pourrez refaire les deux quittances vous-même, au millime près." },
    ],
    note: "Les personnes et les compagnies de ce chapitre sont imaginaires, et leurs chiffres sont signalés comme fictifs. Les tarifs officiels, les taux de taxe et les articles de loi sont réels et sourcés en fin de chapitre. Les montants non ronds s'écrivent avec trois décimales, car un dinar compte 1 000 millimes.",
  },
  sections: [
    {
      id: "avant-le-cout", n: "5.1", titre: "Un prix fixé avant de connaître le coût",
      blocs: [
        { t: "p", x: "La [[prime]] est le prix de l'assurance : la somme que l'assuré paie pour que l'assureur prenne le risque à sa charge. Dans une mutuelle ou un contrat de groupe, on l'appelle plutôt [[cotisation]]." },
        { t: "p", x: "Un boulanger achète sa farine, paie son four et ses employés, puis fixe le prix du pain. Il connaît son coût avant de vendre. L'assureur fait le chemin inverse : il encaisse la prime en janvier sans savoir si un accident aura lieu en mars, en novembre ou jamais. Les comptables parlent d'[[inversion-cycle]]." },
        { t: "figure", id: "cycle", n: "5.1", titre: "Le boulanger connaît son coût avant de vendre, l'assureur après" },
        { t: "p", x: `L'assureur doit donc prévoir. Personne ne peut prédire l'année d'Ismail. Mais quand on réunit dix mille conducteurs, la proportion d'accidents varie peu d'une année à l'autre : c'est la loi des grands nombres, vue au chapitre ${numero("risque")}. Une prime se calcule donc toujours pour un groupe, puis se partage entre ses membres.` },
      ],
    },
    {
      id: "prime-pure", n: "5.2", titre: "La prime pure : de quoi payer les sinistres",
      blocs: [
        { t: "definition", terme: "prime-pure", x: "La somme à demander à chaque assuré pour payer, en moyenne, les sinistres du groupe. Rien d'autre : ni salaires, ni bénéfice." },
        { t: "p", x: "Pour la trouver, l'assureur se pose deux questions. Sur cent assurés, combien auront un sinistre cette année ? C'est la [[frequence]]. Quand un sinistre arrive, combien coûte-t-il en moyenne ? C'est le [[cout-moyen]]." },
        { t: "formule", membre: "Prime pure", facteurs: ["fréquence", "coût moyen"], signe: "×" },
        {
          t: "calcul", titre: `Dix mille voitures`,
          intro: `Une compagnie assure ${nb(PARC.contrats)} voitures. Dans l'année, elle paie ${nb(PARC.sinistres)} sinistres, pour un total de ${dt(PARC.charge)}.`,
          lignes: [
            { nom: "Fréquence", calcul: `${nb(PARC.sinistres)} ÷ ${nb(PARC.contrats)}`, resultat: pct(frequence(PARC)) },
            { nom: "Coût moyen", calcul: `${nb(PARC.charge)} ÷ ${nb(PARC.sinistres)}`, resultat: dt(coutMoyen(PARC)) },
            { nom: "Prime pure", calcul: `${pct(frequence(PARC))} × ${nb(coutMoyen(PARC))}`, resultat: dt(PRIX.pure), fort: true },
          ],
          fin: `Vérifions : ${nb(PARC.contrats)} primes de ${dt(PRIX.pure)} font bien ${dt(PARC.contrats * PRIX.pure)}.`,
        },
        {
          t: "erreur", titre: "Écarter les sinistres graves parce qu'ils sont rares",
          x: `Un coût moyen de ${dt(coutMoyen(PARC))} ne veut pas dire que chaque sinistre coûte à peu près ce prix. Supposons que ${nb(legers.n)} dossiers coûtent ${dt(legers.cout)} chacun, et que ${nb(graves.n)} accidents graves coûtent ${dt(graves.cout)} chacun. Le total ne change pas, mais ces ${nb(graves.n)} dossiers en représentent plus de la moitié.`,
          faux: { calcul: `${nb(totalLegers)} ÷ ${nb(PARC.contrats)} = ${dt(totalLegers / PARC.contrats)}`, suite: `Sans les accidents graves, la prime paraît suffisante. Il manquera ${dt(totalGraves)} à la fin de l'année.` },
          juste: { calcul: `${nb(PARC.charge)} ÷ ${nb(PARC.contrats)} = ${dt(PRIX.pure)}`, suite: `On les garde. Les actuaires étalent leur coût sur plusieurs années, et la réassurance protège la compagnie (chapitre ${numero("reassurance")}).` },
        },
        { t: "p", x: `On pourrait diviser directement ${nb(PARC.charge)} par ${nb(PARC.contrats)} et trouver le même résultat. Pourquoi passer par deux nombres ? Parce qu'ils ne bougent pas pour les mêmes raisons. Un hiver pluvieux multiplie les accrochages : la fréquence monte. Une hausse du prix des pièces renchérit chaque réparation : le coût moyen monte. L'assureur qui ne suit que la prime pure la voit augmenter sans savoir quoi corriger.` },
        { t: "p", x: `Deux risques sans rapport peuvent d'ailleurs demander la même prime pure. Dans la figure 5.2, la surface de chaque rectangle vaut fréquence × coût moyen, donc la prime pure. De petits sinistres fréquents (${pct(0.2)} × ${dt(200)}) et des sinistres rares et lourds (${pct(0.05)} × ${dt(800)}) arrivent tous deux à ${dt(40)}.` },
        { t: "figure", id: "surface", n: "5.2", titre: "Deux rectangles très différents, la même surface, donc la même prime pure", note: "Exemple fictif." },
      ],
    },
    {
      id: "prime-totale", n: "5.3", titre: "De la prime pure à la prime totale",
      blocs: [
        { t: "p", x: `Avec ${dt(PRIX.pure)} par voiture, la compagnie paie les sinistres et rien d'autre. Il lui faut aussi de quoi tenir une mauvaise année, payer ses équipes et ses agents, et gagner sa vie. Ces ajouts s'appellent les [[chargements]]. La norme comptable tunisienne NC 28 donne un nom au prix à chaque étage.` },
        {
          t: "tableau", n: "5.1", titre: "Les quatre étages du prix", cols: ["Étage", "Ce que l'on ajoute", "À quoi cela sert"],
          rows: [
            ["[[prime-pure|Prime pure]]", "Rien : c'est la base", "Payer les sinistres attendus"],
            ["[[prime-risque|Prime de risque]]", "Chargements de gestion des risques", "Tenir si l'année est plus mauvaise que prévu"],
            ["[[prime-commerciale|Prime commerciale]]", "Autres chargements", "Payer les commissions, les salaires, les loyers, l'informatique, et dégager un bénéfice"],
            ["[[prime-totale|Prime totale]]", "Taxes et contributions", "Rien pour l'assureur : il les encaisse pour l'État et pour des fonds publics"],
          ],
          note: "Source : NC 28, paragraphe 7. La norme ne détaille pas les « chargements de gestion des risques » ; nous y rangeons la marge de sécurité.",
        },
        {
          t: "calcul", titre: "Dix mille voitures, suite",
          intro: `La compagnie ajoute ${pct(CHARGEMENTS.securite)} de marge de sécurité. Ses frais prennent ${pct(CHARGEMENTS.frais)} du prix de vente, et son bénéfice ${pct(CHARGEMENTS.benefice)}. La taxe est de ${pct(CHARGEMENTS.taxe)}.`,
          lignes: [
            { nom: "Marge de sécurité", calcul: `${nb(PRIX.pure)} × ${pct(CHARGEMENTS.securite)}`, resultat: dt(PRIX.securite) },
            { nom: "Prime de risque", calcul: `${nb(PRIX.pure)} + ${nb(PRIX.securite)}`, resultat: dt(PRIX.risque), fort: true },
            { nom: "Part laissée au risque", calcul: `${pct(1)} − ${pct(CHARGEMENTS.frais)} − ${pct(CHARGEMENTS.benefice)}`, resultat: pct(reste) },
            { nom: "Prime commerciale", calcul: `${nb(PRIX.risque)} ÷ ${nb(reste, 2)}`, resultat: dt(PRIX.commerciale), fort: true },
            { nom: "Taxe", calcul: `${nb(PRIX.commerciale)} × ${pct(CHARGEMENTS.taxe)}`, resultat: dt(PRIX.taxe) },
            { nom: "Prime totale", calcul: `${nb(PRIX.commerciale)} + ${montant(PRIX.taxe)}`, resultat: dt(PRIX.totale), fort: true },
          ],
        },
        { t: "figure", id: "etages", n: "5.3", titre: `Sur ${dt(PRIX.totale)} payés, ${dt(PRIX.pure)} sont prévus pour les sinistres`, note: "Exemple fictif, taxe réelle de 12 %." },
        { t: "atelier", id: "prix", titre: "Construisez votre prix", x: "Déplacez les curseurs et regardez chaque étage changer." },
        {
          t: "erreur", titre: `Ajouter ${pct(1 - reste)} au lieu de diviser par ${nb(reste, 2)}`,
          x: "Les frais et le bénéfice sont des parts du prix de vente : une commission de 10 % se calcule sur la prime commerciale.",
          faux: { calcul: `${nb(PRIX.risque)} × ${nb(1 + CHARGEMENTS.frais + CHARGEMENTS.benefice, 2)} = ${dt(prixFaux)}`, suite: `Les ${pct(1 - reste)} prélevés, il reste ${dt(resteFaux)}. Il manque ${dt(PRIX.risque - resteFaux)} par contrat.` },
          juste: { calcul: `${nb(PRIX.risque)} ÷ ${nb(reste, 2)} = ${dt(PRIX.commerciale)}`, suite: `Les ${pct(1 - reste)} prélevés, soit ${dt(PRIX.frais + PRIX.benefice)}, il reste ${dt(PRIX.risque)}. Le compte est bon.` },
        },
        { t: "h3", x: "Et dans la réalité ? L'assurance auto en Tunisie" },
        { t: "p", x: `Les rapports annuels de la FTUSA, la fédération des sociétés d'assurances, permettent de refaire ce calcul pour toute la branche automobile. En ${der.annee}, sur 100 DT de primes, ${nb(der.sp * 100, 1)} DT sont allés aux sinistres et ${nb(der.frais * 100, 1)} DT aux frais de gestion.${der.sp + der.frais < 1 ? ` Il restait ${nb((1 - der.sp - der.frais) * 100, 1)} DT.` : ""}` },
        { t: "p", x: `La figure 5.4 ramène ces montants à un véhicule, depuis ${auto[0]!.annee}. La ligne bleue montre la prime, la ligne orange ce qu'elle doit payer. En ${auto.length} ans, la prime n'a suffi que ${enLettres(suffit.length)} fois : en ${liste(suffit)}. Les autres années, la différence devait venir d'ailleurs, par exemple des revenus des placements, que nous verrons au chapitre ${numero("placements", "provisions")}.` },
        { t: "figure", id: "auto-reel", data: auto, n: "5.4", titre: "La prime auto a rarement suffi à payer les sinistres et les frais", source: "Données réelles. FTUSA, rapports annuels, chapitre « L'assurance automobile » : primes acquises, charges de sinistres et frais de gestion, divisés par le nombre de véhicules. Toutes garanties auto. Calcul de l'Observatoire." },
      ],
    },
    {
      id: "profils", n: "5.4", titre: "Un prix par profil",
      blocs: [
        { t: "p", x: "Un tarif unique, le même pour tous, semble plus simple et plus juste. Le tableau 5.2 montre ce qu'il provoque." },
        {
          t: "tableau", n: "5.2", titre: `Un tarif unique à ${dt(unique.prix)} pour tous les conducteurs`, cols: ["Exemple fictif", "Année 1", "Année 2"], droite: [1, 2], total: true,
          rows: [
            [`Conducteurs prudents (coût : ${dt(unique.coutPrudent)} chacun)`, nb(unique.prudents), "0"],
            [`Conducteurs à risque (coût : ${dt(unique.coutRisque)} chacun)`, nb(unique.risques), nb(unique.risques)],
            ["Primes encaissées", dt(an1.primes), dt(an2.primes)],
            ["Sinistres à payer", dt(an1.sinistres), dt(an2.sinistres)],
            ["Résultat", dt(an1.primes - an1.sinistres), dt(an2.primes - an2.sinistres)],
          ],
        },
        { t: "p", x: `La première année, les comptes tombent juste : les prudents paient trop, les autres pas assez. Puis un concurrent propose ${dt(unique.concurrent)} aux prudents, et ils partent. Il reste ${nb(unique.risques)} conducteurs qui coûtent ${dt(unique.coutRisque)} et en paient ${nb(unique.prix)}. C'est l'[[antiselection]] : un prix trop uniforme fait fuir les bons risques et retient les autres.` },
        { t: "p", x: "L'assureur range donc ses clients dans des classes où les risques se ressemblent, et fixe un prix par classe. C'est la [[segmentation]]. Les critères changent d'une branche à l'autre." },
        {
          t: "tableau", n: "5.3", titre: "Ce que l'assureur regarde pour fixer le prix", cols: ["Branche", "La prime se calcule sur", "Critères habituels"], largeurs: [27, 31, 42],
          rows: [
            ["Auto, responsabilité civile", "Le véhicule", "Puissance fiscale, usage, classe de bonus-malus (tarif officiel)"],
            ["Auto, vol et dommages", "La valeur du véhicule", "Âge et modèle du véhicule, franchise choisie"],
            ["Santé de groupe", "Le nombre d'adhérents ou les salaires", "Âges, familles couvertes, niveau des remboursements, sinistres passés du groupe"],
            ["Incendie", "Les capitaux assurés", "Activité, matériaux du bâtiment, extincteurs, alarmes"],
            ["Transport", "La valeur expédiée", "Marchandise, emballage, trajet, moyen de transport"],
            ["Vie (décès)", "Le capital garanti", "Âge, durée, état de santé"],
          ],
        },
        { t: "p", x: `Quand la prime se calcule sur une valeur, le prix s'exprime par un [[taux-prime]], souvent en pour mille. Un magasin assuré pour ${dt(magasin.capital)} au taux de ${nb(magasin.taux)} ‰ paie ${nb(magasin.capital)} × ${nb(magasin.taux)} ÷ 1 000 = **${dt((magasin.capital * magasin.taux) / 1000)}**.` },
        { t: "loi", titre: "Qui fixe les tarifs ?", ref: "Code des assurances, articles 45 et 47", texte: "code-assurances", x: "Pour les assurances obligatoires, le ministre des Finances peut fixer des tarifs maximaux et minimaux ; il l'a fait pour la responsabilité civile automobile. Pour les autres, chaque compagnie établit ses tarifs et les communique à l'autorité de contrôle avant de les appliquer. En assurance vie, un [[actuaire]] doit les certifier." },
        { t: "h3", x: "Encore faut-il connaître le risque" },
        { t: "p", x: "Pour classer un client, l'assureur l'interroge : c'est la [[declaration-risque]]. L'article 7 du code oblige l'assuré à répondre loyalement et avec précision aux questions du formulaire. Il doit aussi signaler, par lettre recommandée et dans les huit jours, tout changement qui rend ses réponses inexactes." },
        {
          t: "loi", titre: "Et si la déclaration est fausse ?", ref: "Code des assurances, article 8", texte: "code-assurances",
          items: [
            "**L'assuré a menti volontairement**, et l'assureur le prouve : le contrat est nul.",
            "**L'erreur est de bonne foi, découverte avant tout sinistre** : l'assureur propose une prime corrigée. Si l'assuré la refuse, le contrat peut être résilié dix jours après la notification, et la prime de la période restante est rendue.",
            "**L'erreur est de bonne foi, découverte après un sinistre** : l'indemnité est réduite dans la même proportion que la prime. C'est la [[proportionnelle]].",
          ],
        },
        {
          t: "calcul", titre: "Le dépôt de peinture",
          intro: `Un commerçant paie ${dt(depot.payee)} par an. Il a oublié, de bonne foi, de signaler qu'il stocke de la peinture ; la prime aurait été de ${dt(depot.due)}. Un incendie cause ${dt(depot.dommage)} de dégâts.`,
          lignes: [
            { nom: "Part de la prime payée", calcul: `${nb(depot.payee)} ÷ ${nb(depot.due)}`, resultat: pct(depot.payee / depot.due) },
            { nom: "Indemnité versée", calcul: `${nb(depot.dommage)} × ${pct(depot.payee / depot.due)}`, resultat: dt(depotIndemnite), fort: true },
            { nom: "Reste à sa charge", calcul: `${nb(depot.dommage)} − ${nb(depotIndemnite)}`, resultat: dt(depot.dommage - depotIndemnite) },
          ],
          fin: `Il a économisé ${dt(depot.due - depot.payee)} de prime et perdu ${dt(depot.dommage - depotIndemnite)}. Un bon conseiller relit le formulaire avec son client avant la signature.`,
        },
      ],
    },
    {
      id: "bonus-malus", n: "5.5", titre: "Le bonus-malus : le prix suit le conducteur",
      blocs: [
        { t: "p", x: "Les critères de départ ne disent pas tout : deux voisins avec la même voiture conduisent rarement de la même façon. Le [[bonus-malus]] corrige le prix d'après les accidents causés. En Tunisie, il s'applique à la prime de responsabilité civile, hors taxes, de tous les véhicules à moteur sauf les motos. Une décision du 8 mai 2019 fixe onze classes pour l'usage personnel." },
        { t: "figure", id: "classes", n: "5.5", titre: `Onze classes, de ${pct(coefficient(1))} à ${pct(coefficient(11))} du tarif officiel`, source: "Décision du 8 mai 2019, article 3 (usage personnel). Les autres usages suivent une échelle de sept classes, de 80 % à 200 %." },
        { t: "p", x: `Un conducteur inconnu de la [[centrale-risques]], le fichier partagé par les compagnies qui attribue à chacun sa classe, commence en classe 8 : il paie le double du tarif. Après deux ans sans accident, il passe directement en classe 4, celle du tarif plein. Ensuite, la règle est la même pour tous :` },
        {
          t: "liste", items: [
            "deux années de suite sans accident : **une classe de moins** ;",
            "un accident purement matériel : **une classe de plus** ;",
            "un accident avec des blessés : **deux classes de plus**, et trois pour chaque accident corporel suivant de la même année.",
          ],
        },
        { t: "p", x: "Seuls comptent les accidents dont le conducteur est responsable, en tout ou en partie. La période observée dure douze mois et se termine deux mois avant l'échéance du contrat. Pour un contrat qui se renouvelle le 1er janvier, un accident de décembre ne pèsera donc que sur le renouvellement suivant." },
        { t: "p", x: `Suivons Ismail pendant quatorze ans. Sans accident, son prix tombe de ${dt(AMAL.prime)} à ${dt(KARIM.prime)} dès la neuvième année. Si il cause un seul accident matériel la quatrième année, il paiera au total **${dt(SURCOUT)} de plus**, répartis sur ${enLettres(anneesSurcout)} ans, avant que les deux lignes se rejoignent.` },
        { t: "figure", id: "parcours", n: "5.6", titre: `Un seul accrochage se paie pendant ${enLettres(anneesSurcout)} ans`, note: `Prime hors taxes d'Ismail, tarif de ${dt(TARIF_5CV)}. Lecture retenue de l'article 7 : une classe de moins par période complète de deux ans sans accident.` },
        { t: "atelier", id: "bonus", titre: "Simulez votre bonus-malus", x: "Choisissez une voiture, puis touchez une année pour y placer un accident." },
        { t: "p", x: `Les contrats d'entreprise suivent la même idée, sans barème officiel. En santé de groupe, l'assureur compare chaque année les sinistres aux primes : c'est le [[sp]], détaillé au chapitre ${numero("ratios")}. S'il est trop élevé, la prime est renégociée.` },
        {
          t: "calcul", titre: "Renégocier un contrat de groupe",
          intro: `Une entreprise a payé ${dt(groupe.primes)} de primes et ses salariés ont été remboursés de ${dt(groupe.sinistres)}. L'assureur veut revenir à un S/P de ${pct(groupe.cible)}, pour couvrir ses frais.`,
          lignes: [
            { nom: "S/P de l'année", calcul: `${nb(groupe.sinistres)} ÷ ${nb(groupe.primes)}`, resultat: pct(groupe.sinistres / groupe.primes) },
            { nom: "Prime nécessaire", calcul: `${nb(groupe.sinistres)} ÷ ${nb(groupe.cible, 2)}`, resultat: dt(nouvellePrime), fort: true },
            { nom: "Hausse demandée", calcul: `${nb(nouvellePrime)} ÷ ${nb(groupe.primes)} − 1`, resultat: `+ ${pct(nouvellePrime / groupe.primes - 1)}` },
          ],
        },
      ],
    },
    {
      id: "quittance", n: "5.6", titre: "La quittance, ligne par ligne",
      blocs: [
        { t: "p", x: "Revenons à Ismail et Chaker. Leur [[quittance]] commence par la prime corrigée du bonus-malus. L'assureur y ajoute des sommes qu'il ne garde pas : le tableau 5.4 les donne une par une." },
        {
          t: "tableau", n: "5.4", titre: "Deux quittances de responsabilité civile en 2026, voiture de 5 CV", cols: ["En dinars", "Ismail, classe 8", "Chaker, classe 1"], droite: [1, 2], total: true,
          rows: [
            ["Tarif officiel", nb(AMAL.base, 3), nb(KARIM.base, 3)],
            ["Bonus-malus", `× ${pct(AMAL.coef)}`, `× ${pct(KARIM.coef)}`],
            ["Prime hors taxes", nb(AMAL.prime, 3), nb(KARIM.prime, 3)],
            ["Taxe unique (12 %)", nb(AMAL.taxe, 3), nb(KARIM.taxe, 3)],
            ["Fonds de garantie des victimes (2 %)", nb(AMAL.victimes, 3), nb(KARIM.victimes, 3)],
            ["Prévention et sécurité routières", nb(AMAL.attestation, 3), nb(KARIM.attestation, 3)],
            ["Total à payer", nb(AMAL.total, 3), nb(KARIM.total, 3)],
          ],
          note: "Une quittance réelle peut porter d'autres lignes, par exemple le prix de garanties facultatives. La circulaire de 2017 interdit d'y ajouter un « coût de contrat » (article 4) : ces frais sont déjà compris dans le tarif.",
        },
        { t: "atelier", id: "quittance", titre: "Établissez une quittance", x: "Choisissez la voiture, la classe et l'année : chaque ligne se recalcule." },
        {
          t: "liste", items: [
            "La **[[taxe-unique]]** va à l'État. Elle se calcule sur la prime hors taxes.",
            "Le **[[fonds-victimes]]** indemnise les blessés et les familles des morts quand le responsable est inconnu ou n'est pas assuré.",
            `Les **${nb(ATTESTATION * 1000)} millimes** par attestation financent la prévention des accidents (500) et la sécurité routière (300).`,
          ],
        },
        { t: "p", x: `À partir du 1er janvier 2027, une ligne de plus apparaît : la contribution au [[fonds-assures]], qui paie les indemnités à la place d'une compagnie insolvable. Elle est de ${dt(AMAL27.assures)} par an pour le contrat d'un particulier et de ${dt(30)} pour celui d'une entreprise. Le total passe à ${dt(AMAL27.total)} pour Ismail et à ${dt(KARIM27.total)} pour Chaker.` },
        { t: "loi", titre: "L'assureur peut-il refuser un conducteur ?", ref: "Code des assurances, articles 112, 113 et 113 bis", texte: "code-assurances", x: "Pour la responsabilité civile automobile, il est tenu d'assurer. Dix jours de silence valent refus, et le client peut alors saisir le [[bct]], qui fixe la prime. La compagnie qui refuse encore risque une amende de 5 000 à 30 000 DT. La même amende frappe celle qui n'accepte l'assurance obligatoire qu'avec des garanties en plus." },
      ],
    },
    {
      id: "ttc", n: "5.7", titre: "De la prime nette à la prime TTC, et retour",
      blocs: [
        p("Au guichet, le client demande : « Combien je paie ? » Il parle de la prime **TTC**, toutes taxes comprises. À la compagnie, on parle de [[prime-nette]] : le même contrat, sans les taxes. Il faut savoir passer de l'une à l'autre dans les deux sens."),
        puces("**Prime nette** : la part de l'assureur. On dit aussi prime hors taxes. C'est elle qui sert à calculer la commission.", "**[[accessoires|Accessoires]]** : des frais de contrat, parfois ajoutés. Ils sont taxés comme la prime.", "**TUA** : la [[taxe-unique]]. L'assureur l'encaisse et la verse à l'État.", "**Prime TTC** : tout ce que le client paie. On dit aussi prime totale."),
        formule("Prime TTC", "×", "(prime nette + accessoires)", "(1 + taux de la TUA)"),
        h3("Quel taux pour quelle branche ?"),
        p("Il n'y a que trois réponses possibles : 12 %, 6 % ou rien. Ces taux valent pour les primes émises depuis le **1er janvier 2018** ; avant, c'était 10 % et 5 %."),
        tab("5.5", tableau("La TUA, branche par branche", ["Branche", "Taux", "À savoir"], [
          ["Automobile", "12 %", "La responsabilité civile paie aussi 2 % et 0,800 DT aux fonds publics"],
          ["Santé (groupe maladie)", "12 %", ""],
          ["Incendie, vol, habitation", "12 %", ""],
          ["Responsabilité civile, accidents, risques divers", "12 %", ""],
          ["Construction", "12 %", "**Exonérée** pour l'assurance obligatoire des logements"],
          ["Transport par route", "12 %", ""],
          ["Navigation maritime et aérienne", "6 %", "**Exonérées** : les marchandises à l'exportation"],
          ["Crédit", "12 %", "**Exonéré** pour le crédit à l'exportation"],
          ["Agricole et pêche", "Exonéré", "Auprès de toutes les compagnies depuis 2008"],
          ["Vie, capitalisation, rentes", "Exonéré", ""],
          ["Réassurance", "Exonérée", "La taxe a déjà été payée sur le contrat d'origine"],
        ], { largeurs: [40, 16, 44], note: "Code des droits d'enregistrement et de timbre, édition 2026, articles 145 à 147. La loi fixe 12 % pour « les autres risques » : le tableau les range par branche. Le takaful suit les mêmes taux. La loi de finances 2027 ne les modifie pas." })),
        p("Deux exonérations dépendent du client ou du lieu, pas de la branche : les contrats des **sociétés totalement exportatrices**, pour leur activité, et les **risques situés hors de Tunisie**."),
        p("Un moyen de retenir la liste : l'État allège ce qu'il veut encourager. Épargner, cultiver, pêcher, exporter, construire des logements."),
        h3("Dans le sens facile : de la prime nette au TTC"),
        calcul("L'assurance d'un appartement", `Prime nette : ${dt(HAB.nette)}. Accessoires : ${dt(HAB.accessoires)}. Taux : 12 %.`, [["Montant taxable", "250 + 10", dt(260)], ["TUA", "260 × 12 %", dt(31.2)], ["Prime TTC", "260 + 31,200", dt(HAB_TTC), true]]),
        h3("Dans l'autre sens : du TTC à la prime nette"),
        p("Le client a payé 291,200 DT et vous cherchez la prime nette. On ne retire pas 12 % : on **divise par 1,12**. La taxe a été calculée sur la petite somme, pas sur la grande."),
        tab("5.6", tableau("Une seule règle : multiplier à l'aller, diviser au retour", ["Taux", "Nette vers TTC", "TTC vers nette", "Pour 1 000 DT nets"], [["12 %", "× 1,12", "÷ 1,12", dt(1120)], ["6 %", "× 1,06", "÷ 1,06", dt(1060)], ["Exonéré", "× 1", "÷ 1", dt(1000)]], { droite: [3] })),
        calcul("On remonte la quittance de l'appartement", "Quittance de 291,200 DT.", [["Sans la taxe", "291,200 ÷ 1,12", dt(260)], ["Sans les accessoires", "260 − 10", dt(versNette(HAB_TTC, HAB)), true]], "On retrouve la prime nette du départ. Faites toujours cette preuve : elle prend dix secondes."),
        erreur("Retirer 12 % du TTC", "« 291,200 moins 12 %, cela fait 256,256. »",
          ["291,200 × 0,88 = 256,256 DT", "Il manque 3,744 DT. Sur 1 000 contrats, l'erreur dépasse 3 700 DT."],
          ["291,200 ÷ 1,12 = 260 DT", "La taxe vaut 12 % de 260, pas 12 % de 291,200."]),
        h3("Le cas de l'automobile"),
        p("En responsabilité civile automobile, deux pourcentages s'ajoutent : 12 % de taxe et 2 % pour les victimes, soit 14 %. Les 0,800 DT de l'attestation sont une somme fixe. On l'enlève donc **en premier**."),
        calcul("La quittance de Chaker, à l'envers", `Il a payé ${dt(KARIM.total)} en 2026.`, [["Sans la somme fixe", `${nb(KARIM.total, 3)} − 0,800`, dt(KARIM.total - ATTESTATION)], ["Prime nette", `${nb(KARIM.total - ATTESTATION, 3)} ÷ 1,14`, dt(versNette(KARIM.total, { taux: 0.12, victimes: 0.02, fixes: ATTESTATION })), true]], "C'est bien la prime hors taxes du tableau 5.4."),
        atelier("ttc", "Passez de la prime nette au TTC", "Changez la prime, les accessoires et le taux. La dernière ligne refait le chemin inverse."),
        loi("La taxe n'attend pas le paiement", "Note commune n° 16 de 2018 sur la taxe unique sur les assurances", "note-commune-16-loi-2017-66", undefined, [
          "La taxe est due sur les primes **émises** dans le mois, dès leur émission, **même si le client n'a pas encore payé**.",
          "Si la prime est annulée ou rendue, elle se déduit des primes du mois, au taux qu'elle avait supporté.",
        ]),
        p(`Voilà pourquoi une prime impayée coûte deux fois : la compagnie n'a pas l'argent, et elle a déjà versé la taxe. Le chapitre ${numero("comptabilite")} montre comment ces arriérés entrent dans les comptes.`),
        h3("Ce qui change le 1er janvier 2027"),
        p("La contribution au [[fonds-assures]] s'ajoute à toutes les branches, sauf la vie et la capitalisation. Elle se paie une fois par an, à la signature ou au renouvellement : **3 DT** pour un particulier, **30 DT** pour une société, **3 DT par adhérent** dans un contrat de groupe. C'est aussi une somme fixe : pour revenir à la prime nette, enlevez-la avant de diviser."),
        p("Tous les prélèvements ne se voient pas sur la quittance. Depuis 2025, la compagnie verse 1 % de ses primes pour la protection sociale des ouvrières agricoles, et la loi lui **interdit** de le facturer au client."),
      ],
    },
    {
      id: "franchise", n: "5.8", titre: "La franchise : garder les petits sinistres",
      blocs: [
        { t: "p", x: `La [[franchise]] est la part de chaque sinistre qui reste à la charge de l'assuré. Avec une franchise de ${dt(200)}, une réparation de ${dt(600)} est remboursée ${dt(400)}, et une réparation de ${dt(150)} ne l'est pas du tout. On la rencontre surtout dans les garanties de dommages : vol, incendie, dégâts au véhicule.` },
        { t: "p", x: `Prenons ${nb(CONTRATS_FRANCHISE)} contrats et leurs sinistres d'une année : ${liste(SINISTRES_FRANCHISE.map((s, i) => `${nb(s.n)} ${i ? "" : "sinistres "}de ${dt(s.cout)}`))}. Le total atteint ${dt(chargeFranchise)}, soit une prime pure de ${dt(purAvecFranchise(0))}. La figure 5.7 montre ce qu'elle devient quand chacun garde une partie des dégâts.` },
        { t: "figure", id: "franchise", n: "5.7", titre: "La prime baisse avec la franchise, mais de moins en moins vite", note: "Exemple fictif, prime pure par contrat." },
        { t: "p", x: `Avec ${dt(200)} de franchise, la prime pure passe de ${nb(purAvecFranchise(0))} à ${dt(purAvecFranchise(200))}. L'assureur n'ouvre plus que ${nb(dossiersAvecFranchise(200))} dossiers au lieu de ${nb(dossiersAvecFranchise(0))} : il économise aussi des frais. Puis la courbe s'aplatit. Passer de ${nb(500)} à ${dt(1000)} de franchise ne fait gagner que ${dt(purAvecFranchise(500) - purAvecFranchise(1000))} de prime pure, contre ${dt(500)} de plus à payer à chaque gros sinistre.` },
        { t: "atelier", id: "franchise", titre: "Choisissez une franchise", x: "Déplacez le curseur et comparez ce que gagne et ce que risque l'assuré." },
        { t: "p", x: `Il existe deux sortes de franchise. La **franchise absolue**, la plus courante, se déduit toujours. La **franchise relative** disparaît dès que le sinistre la dépasse : la réparation de ${dt(600)} serait alors remboursée en entier. Dans les deux cas, une bonne franchise correspond à une somme que l'assuré peut payer sans difficulté le jour du sinistre.` },
      ],
    },
    {
      id: "temps", n: "5.9", titre: "Quand le contrat s'arrête plus tôt",
      blocs: [
        { t: "p", x: "Une prime annuelle achète 365 jours de protection. Chaque jour qui passe, l'assureur en gagne une part : c'est la [[prime-acquise]]. Le reste, la [[prime-non-acquise|prime non acquise]], couvre les jours à venir et ne lui appartient pas encore." },
        { t: "p", x: "Quand le contrat s'arrête plus tôt, le code prévoit dans plusieurs cas que cette part soit rendue : contrat résilié après une erreur de déclaration (article 8), baisse du risque que l'assureur refuse de répercuter sur le prix (article 9), bien détruit par un événement que le contrat ne couvre pas (article 19). Le partage se fait au nombre de jours, ou [[prorata]]." },
        {
          t: "calcul", titre: "Une voiture emportée par une crue",
          intro: `Un contrat annuel de ${dt(PRORATA.prime)} hors taxes commence le 1er janvier 2026. Le 26 mai au soir, une crue emporte la voiture. Le contrat ne couvre pas les inondations : il prend fin.`,
          lignes: [
            { nom: "Jours couverts", calcul: "31 + 28 + 31 + 30 + 26", resultat: nb(courus) },
            { nom: "Jours restants", calcul: `365 − ${nb(courus)}`, resultat: nb(365 - courus) },
            { nom: "Prime rendue", calcul: `${nb(PRORATA.prime)} × ${nb(365 - courus)} ÷ 365`, resultat: dt(RENDU), fort: true },
          ],
        },
        { t: "figure", id: "prorata", n: "5.8", titre: `${nb(courus)} jours gagnés par l'assureur, ${nb(365 - courus)} jours rendus à l'assuré` },
        { t: "atelier", id: "prorata", titre: "Calculez un prorata", x: "Entrez la prime et les deux dates." },
        { t: "p", x: `Les comptes suivent la même logique. Le 31 décembre, la compagnie ne peut pas compter comme revenu la part des primes qui couvre l'année suivante. Elle la met de côté dans la provision pour primes non acquises (chapitre ${numero("provisions")}).` },
        { t: "h3", x: "Et si la prime n'est pas payée ?" },
        { t: "p", x: "L'assureur ne peut pas arrêter la garantie du jour au lendemain. L'article 11 du code lui impose des étapes, qui commencent par une lettre recommandée de [[mise-en-demeure]]." },
        { t: "figure", id: "impaye", n: "5.9", titre: "De l'impayé à la fin du contrat, il faut au moins trente jours" },
        { t: "p", x: "Pendant la [[suspension]], le contrat existe encore mais ne paie plus aucun sinistre. Si l'assuré règle son retard, la garantie reprend le lendemain. Sinon, l'assureur peut choisir la [[resiliation]] ou réclamer la prime en justice." },
      ],
    },
    {
      id: "avenant", n: "5.10", titre: "Quand le contrat change : avenant et ristourne",
      blocs: [
        p("Un contrat vit. Le client achète une machine, déménage ou vend son magasin. On ne refait pas tout : on signe un avenant, et on corrige la prime **pour les jours qui restent**."),
        tab("5.7", tableau("Trois avenants, trois effets", ["Ce qui change", "Effet sur la prime", "Document"], [
          ["Le risque ou le capital augmente", "Le client paie un complément", "Quittance d'avenant"],
          ["Le risque ou le capital baisse", "La compagnie rend une partie : c'est la [[ristourne]]", "Quittance négative, ou avoir"],
          ["Un détail change : adresse, nom", "Aucun effet sur le prix", "Avenant sans prime"],
        ], { largeurs: [34, 42, 24] })),
        formule("Prime d'avenant", "×", "écart de prime sur un an", "jours restants ÷ 365"),
        calcul("Le menuisier achète une machine", `Prime incendie : ${dt(AV.ancienne)} par an. Avec la machine : ${dt(AV.nouvelle)}. Il reste ${AV.jours} jours. L'agent gagne 20 %.`, [["Écart sur un an", "1 565 − 1 200", dt(365)], ["Pour 100 jours", "365 × 100 ÷ 365", dt(PLUS.nette)], ["TUA", "100 × 12 %", dt(PLUS.taxe)], ["Le client paie", "100 + 12", dt(PLUS.ttc), true], ["Commission de l'agent", "100 × 20 %", dt(PLUS.commission)]]),
        p("Et dans l'autre sens ? Tout s'inverse : la prime, la taxe **et la commission**."),
        calcul("La boutique ferme", "Prime incendie : 730 DT par an. Le contrat s'arrête à 150 jours de la fin, et la compagnie rend la part non courue.", [["Prime nette rendue", "730 × 150 ÷ 365", dt(-MOINS.nette)], ["TUA rendue", "300 × 12 %", dt(-MOINS.taxe)], ["Le client reçoit", "300 + 36", dt(-MOINS.ttc), true], ["L'agent restitue", "300 × 20 %", dt(-MOINS.commission)]], "La compagnie ne perd pas les 36 DT : elle les déduit de la TUA du mois."),
        loi("L'agent rend sa part", "Traité de nomination type des agents d'assurances, article 15", "traite-de-nomination-type-fdba74", "Pour toute ristourne accordée à l'assuré, l'agent restitue la commission correspondante déjà perçue. Une participation aux bénéfices ou une bonification pour absence de sinistre ne lui coûte rien."),
        erreur("Rendre la prime sans la taxe", "« La taxe est partie à l'État, on ne peut plus la rendre. »",
          ["Rendre 300 DT", "Le client a payé la taxe sur une protection qu'il n'aura pas."],
          ["Rendre 336 DT", "La compagnie déduit les 36 DT de sa déclaration du mois. Si elle n'a pas assez de primes ce mois-là, elle reporte le reste."]),
        p("Attention : une ristourne n'est pas toujours due. Elle l'est dans les cas prévus par la loi, vus à la section 5.9. Pour un départ volontaire en cours d'année, lisez le contrat : certains gardent la prime entière, ou rendent moins que le prorata."),
        atelier("avenant", "Calculez un avenant", "Montez ou baissez la nouvelle prime. Sous l'ancienne, l'avenant devient une ristourne."),
      ],
    },
    {
      id: "fractionner", n: "5.11", titre: "Payer en plusieurs fois",
      blocs: [
        p("1 344 DT en une fois, c'est beaucoup pour un petit commerce. La compagnie peut accepter un [[fractionnement|paiement fractionné]] : deux fois par an, ou quatre. Le contrat reste **annuel**. Seul le paiement est découpé."),
        p("Ce service a souvent un prix, car la compagnie attend son argent et émet plusieurs quittances. La majoration est écrite dans le contrat. La loi ne fixe pas de taux."),
        tab("5.8", tableau("La même assurance, trois façons de payer", ["En dinars", "En 1 fois", "En 2 fois", "En 4 fois"], [
          ["Majoration, exemple fictif", "0 %", "3 %", "5 %"],
          ["Prime nette de l'année", ...FR.map((x) => nb(x.nette))],
          ["TUA, 12 %", ...FR.map((x) => nb(x.ttc - x.nette))],
          ["Total de l'année", ...FR.map((x) => nb(x.ttc))],
          ["Chaque échéance", ...FR.map((x) => nb(x.echeance))],
        ], { droite: [1, 2, 3], note: "Exemple fictif : prime nette annuelle de 1 200 DT, hors contribution au fonds de garantie des assurés." })),
        p(`Payer en quatre fois coûte ici ${dt(FR[2]!.surcout)} de plus. En échange, le client sort ${dt(FR[2]!.echeance)} par trimestre au lieu de ${nb(FR[0]!.ttc)} d'un coup.`),
        puces("**La taxe** suit la quittance : elle est due quand la prime est émise. Une quittance par trimestre, une taxe par trimestre.", "**Le fonds de garantie des assurés** se paie une seule fois par an, avec la première échéance (dès 2027).", "**La comptabilité** compte la prime de l'année entière, même si le client paie par morceaux."),
        loi("Une échéance oubliée suffit", "Code des assurances, article 11", "code-assurances", "L'article vise la prime **ou une fraction de la prime**. Un seul trimestre impayé permet donc d'envoyer la mise en demeure, puis de suspendre la garantie."),
        erreur("Accorder un délai de son propre chef", "« Payez la moitié aujourd'hui, le reste à la fin du mois. » L'agent n'a prévenu personne.",
          ["Rendre service", "Sans autorisation de la compagnie, la prime reste définitivement à la charge de l'agent."],
          ["Demander l'accord, puis l'écrire", "Le fractionnement figure au contrat, avec ses dates et ses montants."]),
        atelier("fraction", "Découpez une prime", "Comparez le confort d'une petite échéance et le coût sur l'année."),
      ],
    },
  ],
  essentiel: [
    "La prime est fixée avant que le coût soit connu. Elle s'appuie sur les statistiques d'un groupe, jamais sur une prédiction individuelle.",
    "Prime pure = fréquence × coût moyen. Elle paie les sinistres, et rien d'autre.",
    "On monte ensuite les étages : marge de sécurité (prime de risque), frais et bénéfice (prime commerciale), taxes (prime totale).",
    "Les frais et le bénéfice sont des parts du prix de vente : on divise par ce qui reste, on n'ajoute pas un pourcentage.",
    "Un prix par classe de risque évite l'antisélection. Le bonus-malus corrige ensuite ce prix selon les accidents causés.",
    "Prime TTC = (prime nette + accessoires) × 1,12. Pour revenir, on enlève les sommes fixes, puis on divise par 1,12.",
    "Avenant : on corrige la prime pour les jours restants. Une ristourne rend la prime, la taxe et la commission.",
    "Payer en plusieurs fois ne raccourcit pas le contrat ; une seule échéance impayée peut suspendre la garantie.",
    "TUA : 6 % pour la navigation maritime et aérienne, 12 % pour les autres risques, rien pour la vie, l'agricole et l'export.",
    "La franchise baisse la prime. Quand un contrat s'arrête en cours de route, la prime des jours restants se calcule au prorata.",
  ],
  exercices: [
    exo("Un avenant en cours d'année", "Un restaurant paie 2 000 DT nets par an. Il agrandit sa salle : la prime annuelle passe à 2 730 DT. Il reste 200 jours. Quelle prime nette ajouter ? Combien paie le client avec la TUA de 12 % ?", [["Prime nette", 400, "DT"], ["À payer", 448, "DT"]], `(2 730 − 2 000) × 200 ÷ 365 = **${dt(400)}**.`, `400 × 1,12 = **${dt(448)}**.`),
    exo("Quatre échéances", "Prime nette annuelle : 3 000 DT. La compagnie accepte quatre paiements avec une majoration de 4 %. TUA : 12 %. Combien vaut chaque échéance ?", [["Échéance", 873.6, "DT"]], "Prime majorée : 3 000 × 1,04 = 3 120 DT.", `3 120 ÷ 4 × 1,12 = 780 × 1,12 = **${dt(873.6)}**.`),
    exo("Du TTC à la prime nette", "Une boutique a payé 1 344 DT, toutes taxes comprises, pour son assurance incendie de 2026. Il n'y a pas d'accessoires. Quelle est la prime nette ? Combien l'État reçoit-il ?", [["Prime nette", 1_200, "DT"], ["TUA", 144, "DT"]], `L'incendie est taxé à 12 % : 1 344 ÷ 1,12 = **${dt(1_200)}**.`, `1 344 − 1 200 = **${dt(144)}**.`),
    exo("Trois contrats, trois taux", "Un client signe trois contrats de 500 DT nets chacun : l'assurance de son bateau contre les risques de la navigation maritime, son contrat d'épargne et son assurance incendie. Combien paie-t-il en tout, hors contributions fixes ?", [["Total TTC", 1_590, "DT"]], "Navigation : 500 × 1,06 = 530. Épargne : exonérée, 500. Incendie : 500 × 1,12 = 560.", `530 + 500 + 560 = **${dt(1_590)}**.`),
    {
      titre: "La prime pure des commerces",
      enonce: `Une compagnie assure ${nb(vol.contrats)} commerces contre le vol. L'an dernier, elle a indemnisé ${nb(vol.sinistres)} vols pour ${dt(vol.charge)}. Calculez la fréquence, le coût moyen et la prime pure.`,
      reponses: [{ label: "Fréquence", valeur: frequence(vol) * 100, unite: "%" }, { label: "Coût moyen", valeur: coutMoyen(vol), unite: "DT" }, { label: "Prime pure", valeur: primePure(vol), unite: "DT" }],
      corrige: [`Fréquence : ${nb(vol.sinistres)} ÷ ${nb(vol.contrats)} = ${pct(frequence(vol))}.`, `Coût moyen : ${nb(vol.charge)} ÷ ${nb(vol.sinistres)} = ${dt(coutMoyen(vol))}.`, `Prime pure : ${pct(frequence(vol))} × ${nb(coutMoyen(vol))} = **${dt(primePure(vol))}**.`],
    },
    {
      titre: "Du coût au prix",
      enonce: `Reprenez cette prime pure. Ajoutez une marge de sécurité de ${pct(0.1)}. Les frais représentent ${pct(0.3)} de la prime commerciale et le bénéfice ${pct(0.04)}. La taxe est de ${pct(0.12)}. Quelle est la prime commerciale, puis la prime totale ?`,
      reponses: [{ label: "Prime commerciale", valeur: volPrix.commerciale, unite: "DT" }, { label: "Prime totale", valeur: volPrix.totale, unite: "DT" }],
      corrige: [`Prime de risque : ${nb(volPrix.pure)} + ${pct(0.1)} = ${dt(volPrix.risque)}.`, `Il reste ${pct(1 - 0.34)} du prix pour le risque : ${montant(volPrix.risque)} ÷ ${nb(0.66, 2)} = **${dt(volPrix.commerciale)}**.`, `Taxe : ${nb(volPrix.commerciale)} × ${pct(0.12)} = ${dt(volPrix.taxe)}. Prime totale : **${dt(volPrix.totale)}**.`],
    },
    {
      titre: "L'accident de Sami",
      enonce: `Sami conduit une voiture de 7 CV (tarif : ${dt(base7)}). Il est en classe 4 et cause un accident purement matériel. Combien paiera-t-il hors taxes à la prochaine échéance ? Combien de plus qu'avant ?`,
      reponses: [{ label: "Prime hors taxes", valeur: sami.prime, unite: "DT" }, { label: "Hausse", valeur: sami.prime - samiAvant, unite: "DT" }],
      corrige: [`Un accident matériel fait monter d'une classe : il passe en classe 5, à ${pct(coefficient(5))}.`, `${nb(base7)} × ${pct(coefficient(5))} = **${dt(sami.prime)}**, soit ${dt(sami.prime - samiAvant)} de plus par an.`],
    },
    {
      titre: "La quittance de Sami",
      enonce: "Établissez sa quittance après l'accident, pour une échéance en 2026, puis en 2027.",
      reponses: [{ label: "Total 2026", valeur: sami.total, unite: "DT" }, { label: "Total 2027", valeur: sami27.total, unite: "DT" }],
      corrige: [`2026 : ${nb(sami.prime)} + ${montant(sami.taxe)} de taxe + ${montant(sami.victimes)} pour le fonds des victimes + ${montant(sami.attestation)} par attestation = **${dt(sami.total)}**.`, `2027 : ${nb(sami27.assures)} DT de plus pour le fonds de garantie des assurés, soit **${dt(sami27.total)}**.`],
    },
    {
      titre: "L'entrepôt démoli",
      enonce: `Un contrat incendie de ${dt(entrepot.prime)} hors taxes couvre un entrepôt du 1er janvier au 31 décembre 2026. Le 31 mars au soir, l'entrepôt est détruit par un glissement de terrain, que le contrat ne couvre pas. Combien l'assureur doit-il rendre ?`,
      reponses: [{ label: "Prime à rendre", valeur: rembourse(entrepot.prime, entrepot.courus), unite: "DT" }],
      corrige: [`Jours couverts : 31 + 28 + 31 = ${nb(entrepot.courus)}. Jours restants : ${nb(365 - entrepot.courus)}.`, `${nb(entrepot.prime)} × ${nb(365 - entrepot.courus)} ÷ 365 = **${dt(rembourse(entrepot.prime, entrepot.courus))}**.`],
    },
    {
      titre: "Une déclaration incomplète",
      enonce: `Un restaurateur a payé ${dt(omission.payee)} au lieu de ${dt(omission.due)}, après une erreur de bonne foi dans le formulaire. L'erreur est découverte après un incendie de ${dt(omission.dommage)}. Quelle indemnité recevra-t-il ?`,
      reponses: [{ label: "Indemnité", valeur: reduite(omission.dommage, omission.payee, omission.due), unite: "DT" }],
      corrige: [`Il a payé ${nb(omission.payee)} ÷ ${nb(omission.due)} = ${pct(omission.payee / omission.due)} de la prime due.`, `Indemnité : ${nb(omission.dommage)} × ${pct(omission.payee / omission.due)} = **${dt(reduite(omission.dommage, omission.payee, omission.due))}**. Il garde ${dt(omission.dommage - reduite(omission.dommage, omission.payee, omission.due))} à sa charge.`],
    },
    {
      titre: "Pour aller plus loin : le pick-up du menuisier",
      enonce: `Un menuisier de Sfax assure pour la première fois un pick-up de 8 CV et de moins de 3,5 tonnes, qui transporte ses propres meubles. Le tarif officiel est de ${dt(basePickup)}. Dans l'échelle des autres usages, un nouvel assuré commence en classe 5 (${pct(coefficient(5, CLASSES_AUTRES))}) et passe en classe 3 (${pct(coefficient(3, CLASSES_AUTRES))}) après deux ans sans accident. Calculez sa prime hors taxes, sa quittance de 2026, puis sa prime hors taxes la troisième année s'il n'a aucun accident.`,
      reponses: [{ label: "Prime hors taxes", valeur: pickup.prime, unite: "DT" }, { label: "Quittance 2026", valeur: pickup.total, unite: "DT" }, { label: "Prime, 3e année", valeur: pickupClasse3, unite: "DT" }],
      corrige: [`Prime : ${nb(basePickup)} × ${pct(coefficient(5, CLASSES_AUTRES))} = **${dt(pickup.prime)}**.`, `Quittance : ${nb(pickup.prime)} + ${montant(pickup.taxe)} + ${montant(pickup.victimes)} + ${montant(pickup.attestation)} = **${dt(pickup.total)}**.`, `Troisième année, en classe 3 : ${nb(basePickup)} × ${pct(coefficient(3, CLASSES_AUTRES))} = **${dt(pickupClasse3)}**.`],
    },
  ],
  sources: [
    { titre: "Code des assurances", detail: "loi n° 92-24 du 9 mars 1992, articles 7, 8, 9, 11, 19, 45, 47, 110, 112, 113 et 113 bis", url: `${T}code-assurances/` },
    { titre: "Norme comptable NC 28", detail: "revenus dans les entreprises d'assurance, paragraphes 1 et 7", url: `${T}norme-28/` },
    { titre: "Tarif de la responsabilité civile automobile", detail: "circulaire du ministre des Finances n° 1/2017 du 28 février 2017, dernier barème publié par le CGA que nous ayons trouvé", url: `${T}circulaire-2017-1/` },
    { titre: "Bonus-malus", detail: "décision du 8 mai 2019, articles 1 à 9 (en arabe)", url: `${T}decision-2019-05-08/` },
    { titre: "Taxe unique sur les assurances", detail: "code des droits d'enregistrement et de timbre, édition 2026, articles 144 à 149" },
    { titre: "Taux, exonérations et date de la taxe", detail: "note commune n° 16 de 2018 ; note commune n° 2 de 2008 pour l'agricole et la pêche", url: `${T}note-commune-16-loi-2017-66/` },
    { titre: "Ristourne, délai de paiement et agent", detail: "traité de nomination type FTUSA et SNAGAT, 1er octobre 2015, articles 8 et 15", url: `${T}traite-de-nomination-type-fdba74/` },
    { titre: "Contribution de 1 % non facturable", detail: "loi de finances 2025, loi n° 2024-48 du 9 décembre 2024 (fonds de protection sociale des ouvrières agricoles)" },
    { titre: "Fonds de garantie des victimes", detail: "loi de finances 2025, loi n° 2024-48 du 9 décembre 2024, article 18" },
    { titre: "Contributions par attestation", detail: "décret n° 2006-2336 du 28 août 2006, article 3 ; loi n° 82-91, article 153, modifié par la loi de finances 2020" },
    { titre: "Fonds de garantie des assurés", detail: "loi de finances 2027, loi n° 2026-22 du 10 décembre 2026, article 34" },
    { titre: `Branche automobile, ${auto[0]!.annee} à ${der.annee}`, detail: "FTUSA, rapports annuels, chapitre « L'assurance automobile » (rapport 2025 : pages 47 à 51)", url: "https://mohamed-ja.github.io/observatoire-assurance-tunisie/fr/auto/" },
  ],
  };
}
