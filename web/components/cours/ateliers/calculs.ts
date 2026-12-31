import { exigence } from "@/lib/cours/solvabilite";
import { ASTREE } from "@/lib/cours/astree2025";
import { CONTRAT, tenir } from "@/lib/cours/ecritures";
import { avenant, deduireVie, fractionner, reverser } from "@/lib/cours/agence";
import { provisionner } from "@/lib/cours/creances";
import { versNette, versTtc } from "@/lib/cours/prime";
import { couvrir } from "@/lib/cours/placements";
import { auDela } from "@/lib/cours/hasard";
import { chainLadder } from "@/lib/cours/provisions";
import { plein, quotePart, xl } from "@/lib/cours/reassurance";
import { niveau, note, POIDS, SEUIL_ESPECES } from "@/lib/cours/vigilance";
import { fonds, MOUDHARABA_MAX, WAKALA_MAX } from "@/lib/cours/takaful";
import { l, primesPures } from "@/lib/cours/viager";
import { avarieCommune, sousAssurance } from "@/lib/cours/biens";
import { partager } from "@/lib/cours/corporel";
import { renouveler } from "@/lib/cours/sante";
import { indemniser } from "@/lib/cours/sinistre";
import { auMoinsUneFois, calamite, detecter, entonnoir, EXPERTISE, expertise, ifrs17, parametrique, parc } from "@/lib/cours/suite";
import { bornhuetter, credible, emprunteur, gordon, lancer, noter, placer, plafonds, portefeuille, PRODUIT, resister } from "@/lib/cours/metier";
import { capitaliser, tauxUtile } from "@/lib/cours/entreprise";
import { corporelIpp, DEGRES, partagerRecours, partMetier, SMIG40, stockComptable, valeurAujourdhui, valeurPoint } from "@/lib/cours/sinistres";
import { dt, nb, pct } from "@/lib/cours/typo";
import { agreger, choisirFranchise, petitContrat, scenario } from "@/lib/cours/demain";
import { alerter, automatiser, poisson, poissonAuDela, rembourser, tauxWakala } from "@/lib/cours/outils";
import { echanger, equiper, imposer, fonder, recompenser, reconstituer, tomber } from "@/lib/cours/diriger";
import { attendre, demarrer, mesurerCampagne, noterOffre, remiser } from "@/lib/cours/vendre";
import type { Barres } from "@/lib/cours/types";
import type { LigneCompte } from "./outils";

export interface Champ { id: string; nom: string; min: number; max: number; pas: number; lire: (v: number) => string;
  /** la valeur s'écrit aussi au clavier, dans cette unité ; elle peut alors dépasser la glissière */ unite?: string }
export interface FicheCalcul {
  champs: Champ[];
  depart: Record<string, number>;
  calcul: (v: Record<string, number>) => { lignes: LigneCompte[]; phrase: string; barres?: Barres };
}
const ans = (v: number) => `${nb(v)}\u00a0${v > 1 ? "ans" : "an"}`;
const argent = (x: number) => dt(Math.round(x));
/** Somme retirée : pas de signe moins devant zéro. */
const retrait = (x: number) => `${Math.round(x) ? "− " : ""}${argent(x)}`;
const md = (x: number) => `${nb(x, Number.isInteger(Math.round(x * 1000) / 1000) ? 0 : 2)}\u00a0MD`;
const fiche = <K extends string>(depart: Record<K, number>, champs: (Omit<Champ, "id"> & { id: K })[], calcul: (v: Record<K, number>) => ReturnType<FicheCalcul["calcul"]>): FicheCalcul =>
  ({ depart, champs, calcul: calcul as FicheCalcul["calcul"] });

/** Simulateurs du cours, un par identifiant de bloc « atelier ». */
export const CALCULS: Record<string, FicheCalcul> = {
  assurer: fiche({ bien: 180_000, epargne: 20_000, prime: 900 }, [
    { id: "bien", nom: "Valeur du bien", min: 10_000, max: 400_000, pas: 10_000, lire: argent },
    { id: "epargne", nom: "Épargne disponible", min: 0, max: 200_000, pas: 5_000, lire: argent },
    { id: "prime", nom: "Prime annuelle", min: 100, max: 3_000, pas: 50, lire: argent },
  ], ({ bien, epargne, prime }) => {
    const annees = bien / prime, sans = epargne - bien;
    return {
      lignes: [
        { nom: "Sans contrat, après le sinistre", calcul: `${nb(epargne)} − ${nb(bien)}`, montant: argent(sans), fort: sans < 0 },
        { nom: "Avec contrat, après le sinistre", calcul: `${nb(epargne)} − ${nb(prime)}`, montant: argent(epargne - prime), fort: sans >= 0 },
        { nom: "Années de prime pour payer une seule perte", calcul: `${nb(bien)} ÷ ${nb(prime)}`, montant: nb(annees, 0) },
      ],
      phrase: sans < 0
        ? `Sans contrat, il manque **${argent(-sans)}**. Cette perte dépasse l'épargne : c'est le cas où l'assurance rend le plus grand service.`
        : `L'épargne couvre la perte. L'assurance reste possible, mais une franchise élevée, ou pas de contrat du tout, se défend.`,
      barres: { alt: "Ce qui reste après le sinistre.", unite: "DT", items: [{ nom: "Sans contrat", v: sans, c: "cout" }, { nom: "Avec contrat", v: epargne - prime, c: "prix" }] },
    };
  }),
  mutuelle: fiche({ n: 100, p: 0.05, marge: 0 }, [
    { id: "n", nom: "Nombre de membres", min: 20, max: 1_000, pas: 20, lire: (v) => nb(v) },
    { id: "p", nom: "Probabilité de perte", min: 0.01, max: 0.2, pas: 0.01, lire: (v) => pct(v) },
    { id: "marge", nom: "Marge de sécurité", min: 0, max: 1.5, pas: 0.05, lire: (v) => pct(v) },
  ], ({ n, p, marge }) => {
    const moyen = 40_000 * p, cot = moyen * (1 + marge), payables = Math.floor((n * cot) / 40_000 + 1e-9), echec = Math.max(0, auDela(n, p, payables));
    return {
      lignes: [
        { nom: "Perte moyenne", calcul: `${pct(p)} × 40 000`, montant: argent(moyen) },
        { nom: "Cotisation", calcul: `${nb(moyen)} + ${pct(marge)}`, montant: argent(cot), fort: true },
        { nom: "Pertes que la caisse peut payer", calcul: `sur ${nb(n)} membres`, montant: nb(payables) },
        { nom: "Risque que la caisse soit vide", calcul: `plus de ${nb(payables)} pertes`, montant: pct(echec, 1) },
      ],
      phrase: echec < 0.01 ? "La caisse tient plus de 99 années sur 100. Essayez maintenant avec un groupe plus petit." : `La caisse échoue environ **${nb(Math.max(1, Math.round(echec * 100)))}** années sur 100. Agrandissez le groupe ou augmentez la marge.`,
    };
  }),
  declaration: fiche({ du: 1_000, paye: 750, dommage: 8_000 }, [
    { id: "du", nom: "Prime due", min: 200, max: 3_000, pas: 50, lire: argent },
    { id: "paye", nom: "Prime payée", min: 100, max: 3_000, pas: 50, lire: argent },
    { id: "dommage", nom: "Dommage", min: 1_000, max: 100_000, pas: 1_000, lire: argent },
  ], ({ du, paye, dommage }) => {
    const r = Math.min(1, paye / du), ind = dommage * r;
    return {
      lignes: [
        { nom: "Rapport des primes", calcul: `${nb(Math.min(paye, du))} ÷ ${nb(du)}`, montant: pct(r, 1) },
        { nom: "Indemnité avant franchise", calcul: `${nb(dommage)} × ${pct(r, 1)}`, montant: argent(ind), fort: true },
        { nom: "Perte de l'assuré", calcul: `${nb(dommage)} − ${nb(Math.round(ind))}`, montant: argent(dommage - ind) },
      ],
      phrase: r === 1 ? "La prime payée couvre la prime due : aucune réduction." : `Une économie de ${argent(du - paye)} sur la prime coûte **${argent(dommage - ind)}** au moment du sinistre.`,
    };
  }),
  indemnite: fiche({ neuf: 12_000, age: 4, duree: 10, vneuf: 0, assure: 45_000, valeur: 60_000, franchise: 0.1, minimum: 300, plafond: 20_000 }, [
    { id: "neuf", nom: "Prix du même bien, neuf", min: 500, max: 100_000, pas: 500, lire: argent, unite: "DT" },
    { id: "age", nom: "Âge du bien", min: 0, max: 30, pas: 1, lire: ans },
    { id: "duree", nom: "Durée de vie habituelle", min: 1, max: 30, pas: 1, lire: ans },
    { id: "vneuf", nom: "Garantie « valeur à neuf »", min: 0, max: 1, pas: 1, lire: (v) => (v ? "oui" : "non") },
    { id: "assure", nom: "Capital assuré", min: 1_000, max: 300_000, pas: 1_000, lire: argent, unite: "DT" },
    { id: "valeur", nom: "Valeur réelle de tous les biens", min: 1_000, max: 300_000, pas: 1_000, lire: argent, unite: "DT" },
    { id: "franchise", nom: "Franchise, en part du dommage", min: 0, max: 0.3, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "minimum", nom: "Franchise, au moins", min: 0, max: 5_000, pas: 50, lire: argent, unite: "DT" },
    { id: "plafond", nom: "Plafond par sinistre", min: 1_000, max: 300_000, pas: 1_000, lire: argent, unite: "DT" },
  ], ({ neuf, age, duree, vneuf, assure, valeur, franchise, minimum, plafond }) => {
    const usure = vneuf ? 0 : Math.min(1, age / duree), usage = neuf * (1 - usure);
    const d = indemniser({ dommage: usage, assure, valeur, franchise, minimum, plafond }), net = d.reduite - d.franchise, trop = net - d.indemnite;
    const pertes = [{ nom: "la vétusté", v: neuf - usage }, { nom: "la sous-assurance", v: usage - d.reduite }, { nom: "la franchise", v: d.franchise }, { nom: "le plafond", v: trop }].sort((a, b) => b.v - a.v);
    return {
      lignes: [
        { nom: "Prix du neuf", montant: argent(neuf), dit: "Le point de départ : ce que coûte aujourd'hui le même bien." },
        { nom: "Vétusté", calcul: vneuf ? "garantie valeur à neuf" : `${nb(age)} ÷ ${nb(duree)} = ${pct(usure, 0)}`, montant: retrait(neuf - usage), dit: vneuf ? "Le contrat rembourse l'usure, en général si le bien est vraiment remplacé." : usure === 1 ? "Le bien a dépassé sa durée de vie : sur le papier, il ne vaut plus rien. Un expert lui laisse souvent une petite valeur." : "Le bien a déjà servi. L'assureur paie sa valeur le jour du sinistre, pas celle du neuf." },
        { nom: "Règle proportionnelle", calcul: d.rapport < 1 ? `${nb(assure)} ÷ ${nb(valeur)} = ${pct(d.rapport, 1)}` : "sans effet", montant: retrait(usage - d.reduite), dit: d.rapport < 1 ? "Les biens sont assurés pour moins que leur valeur : l'assureur paie dans la même proportion, si le contrat le prévoit." : "Le capital assuré couvre toute la valeur des biens : rien n'est retiré." },
        { nom: "Franchise", calcul: `${pct(franchise, 0)}, au moins ${nb(minimum)}`, montant: retrait(d.franchise), dit: "La part que l'assuré garde toujours pour lui." },
        { nom: "Plafond", calcul: trop > 0 ? `au plus ${nb(plafond)}` : "sans effet", montant: retrait(trop), dit: trop > 0 ? "Le contrat s'arrête à ce montant. Le reste est à la charge de l'assuré." : "Le montant dû reste sous la limite du contrat." },
        { nom: "Indemnité versée", montant: argent(d.indemnite), fort: true },
      ],
      phrase: d.indemnite >= neuf ? "L'assuré touche le prix du neuf en entier." : `L'assuré touche **${pct(d.indemnite / neuf, 0)}** du prix du neuf. Ce qui lui coûte le plus : **${pertes[0]!.nom}**, ${argent(pertes[0]!.v)}.`,
      barres: { alt: "Où va le prix du neuf.", unite: "DT", items: [{ nom: "Vétusté", v: Math.round(neuf - usage), c: "taxe" }, { nom: "Sous-assurance", v: Math.round(usage - d.reduite), c: "cout" }, { nom: "Franchise", v: Math.round(d.franchise), c: "cout" }, ...(trop > 0 ? [{ nom: "Plafond", v: Math.round(trop), c: "cout" as const }] : []), { nom: "Indemnité", v: Math.round(d.indemnite), c: "cie" }] },
    };
  }),
  famille: fiche({ revenu: 18_000, conjoint: 1, enfants: 3, parents: 1 }, [
    { id: "revenu", nom: "Revenu annuel du défunt", min: 6_000, max: 60_000, pas: 1_000, lire: argent },
    { id: "conjoint", nom: "Conjoint survivant", min: 0, max: 1, pas: 1, lire: (v) => (v ? "oui" : "non") },
    { id: "enfants", nom: "Enfants", min: 0, max: 6, pas: 1, lire: (v) => nb(v) },
    { id: "parents", nom: "Parents à charge", min: 0, max: 1, pas: 1, lire: (v) => (v ? "oui" : "non") },
  ], ({ revenu, conjoint, enfants, parents }) => {
    const r = partager(!!conjoint, enfants, !!parents);
    return {
      lignes: [
        { nom: "Conjoint", calcul: pct(r.conjoint, 1), montant: argent(revenu * r.conjoint) },
        { nom: enfants > 1 ? `Enfants, chacun ${argent(revenu * r.parEnfant)}` : "Enfant", calcul: pct(r.enfants, 1), montant: argent(revenu * r.enfants) },
        { nom: "Parents", calcul: pct(r.ascendants, 1), montant: argent(revenu * r.ascendants) },
        { nom: "Total par an", calcul: `${nb(revenu)} × ${pct(r.verse, 0)}`, montant: argent(revenu * r.verse), fort: true },
      ],
      phrase: r.reduction < 1 ? `Les parts font ${pct(r.cumul, 0)}. Le plafond de 80 % s'applique : chacune est multipliée par ${nb(r.reduction, 3)}.` : "Le total reste sous le plafond de 80 % : aucune part n'est réduite.",
      barres: { alt: "Rentes annuelles.", unite: "DT", items: [{ nom: "Conjoint", v: Math.round(revenu * r.conjoint), c: "prix" }, { nom: "Enfants", v: Math.round(revenu * r.enfants), c: "cie" }, { nom: "Parents", v: Math.round(revenu * r.ascendants), c: "taxe" }] },
    };
  }),
  renouvellement: fiche({ salaries: 400, prime: 900, sinistres: 342_000, derive: 0.08, cible: 0.8 }, [
    { id: "salaries", nom: "Salariés", min: 20, max: 1_000, pas: 10, lire: (v) => nb(v) },
    { id: "prime", nom: "Prime par salarié", min: 200, max: 2_000, pas: 50, lire: argent },
    { id: "sinistres", nom: "Remboursements de l'année", min: 10_000, max: 1_000_000, pas: 1_000, lire: argent },
    { id: "derive", nom: "Dérive attendue", min: 0, max: 0.2, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "cible", nom: "S/P visé", min: 0.6, max: 1, pas: 0.01, lire: (v) => pct(v, 0) },
  ], (g) => {
    const r = renouveler(g);
    return {
      lignes: [
        { nom: "S/P actuel", calcul: `${nb(g.sinistres)} ÷ ${nb(r.primes)}`, montant: pct(r.sp, 1) },
        { nom: "Remboursements attendus", calcul: `${nb(g.sinistres)} × ${nb(1 + g.derive, 2)}`, montant: argent(r.attendus) },
        { nom: "Prime nécessaire", calcul: `÷ ${pct(g.cible, 0)}`, montant: argent(r.necessaire) },
        { nom: "Évolution de la prime", calcul: "nécessaire ÷ actuelle − 1", montant: pct(r.hausse, 1), fort: true },
      ],
      phrase: r.hausse > 0 ? `Il faut demander **${argent(r.necessaire / g.salaries)}** par salarié, contre ${argent(g.prime)} aujourd'hui.` : "La prime actuelle suffit : une baisse peut même se discuter.",
    };
  }),
  capitaux: fiche({ valeur: 800_000, assure: 600_000, dommage: 240_000, taux: 1.5 }, [
    { id: "valeur", nom: "Valeur réelle", min: 50_000, max: 2_000_000, pas: 10_000, lire: argent },
    { id: "assure", nom: "Valeur déclarée", min: 10_000, max: 2_000_000, pas: 10_000, lire: argent },
    { id: "dommage", nom: "Dommage", min: 10_000, max: 2_000_000, pas: 10_000, lire: argent },
    { id: "taux", nom: "Prime pour 1 000 DT", min: 0.5, max: 5, pas: 0.1, lire: argent },
  ], ({ valeur, assure, dommage, taux }) => {
    const d = Math.min(dommage, valeur), r = sousAssurance({ valeur, assure, dommage: d, taux: taux / 1000 });
    return {
      lignes: [
        { nom: "Rapport déclaré ÷ réel", calcul: `${nb(assure)} ÷ ${nb(valeur)}`, montant: pct(r.rapport, 1) },
        { nom: "Prime économisée par an", calcul: `${nb(Math.max(0, valeur - assure))} × ${nb(taux, 1)} ÷ 1 000`, montant: argent(r.economie) },
        { nom: "Indemnité", calcul: `${nb(d)} × ${pct(r.rapport, 1)}`, montant: argent(r.indemnite), fort: true },
        { nom: "À la charge de l'assuré", calcul: "dommage − indemnité", montant: argent(r.perte), fort: true },
      ],
      phrase: r.perte > 0.5 ? `Pour **${argent(r.economie)}** économisés par an, l'assuré perd **${argent(r.perte)}** le jour du sinistre.` : "Le capital déclaré suffit : le dommage est indemnisé en entier, avant franchise.",
      barres: { alt: "Dommage et indemnité.", unite: "DT", items: [{ nom: "Dommage", v: d, c: "cout" }, { nom: "Indemnité", v: Math.round(r.indemnite), c: "cie" }] },
    };
  }),
  avarie: fiche({ navire: 8_000_000, a: 1_200_000, b: 800_000, jet: 300_000, depenses: 200_000 }, [
    { id: "navire", nom: "Valeur du navire", min: 1_000_000, max: 20_000_000, pas: 500_000, lire: argent },
    { id: "a", nom: "Marchandise A", min: 100_000, max: 5_000_000, pas: 100_000, lire: argent },
    { id: "b", nom: "Marchandise B", min: 100_000, max: 5_000_000, pas: 100_000, lire: argent },
    { id: "jet", nom: "Part de B jetée à la mer", min: 0, max: 5_000_000, pas: 50_000, lire: argent },
    { id: "depenses", nom: "Remorquage et frais", min: 0, max: 2_000_000, pas: 50_000, lire: argent },
  ], ({ navire, a, b, jet, depenses }) => {
    const j = Math.min(jet, b), r = avarieCommune([navire, a, b], [0, 0, j], depenses);
    return {
      lignes: [
        { nom: "Taux de contribution", calcul: `${nb(r.aPartager)} ÷ ${nb(r.masse)}`, montant: pct(r.taux, 2) },
        { nom: "Navire", calcul: "contribution", montant: argent(r.parts[0]!) },
        { nom: "Marchandise A", calcul: "contribution", montant: argent(r.parts[1]!) },
        { nom: r.soldes[2]! >= 0 ? "B reçoit" : "B paie", calcul: `${nb(j)} − ${nb(Math.round(r.parts[2]!))}`, montant: argent(Math.abs(r.soldes[2]!)), fort: true },
      ],
      phrase: `Chacun paie **${pct(r.taux, 2)}** de ce qu'il avait à bord, y compris le propriétaire de B sur ce qu'il a perdu.`,
      barres: { alt: "Contributions.", unite: "DT", items: [{ nom: "Navire", v: Math.round(r.parts[0]!), c: "prix" }, { nom: "A", v: Math.round(r.parts[1]!), c: "cie" }, { nom: "B", v: Math.round(r.parts[2]!), c: "cout" }] },
    };
  }),
  vie: fiche({ age: 40, duree: 5, taux: 0.04, capital: 100_000 }, [
    { id: "age", nom: "Âge", min: 20, max: 65, pas: 1, lire: (v) => `${v} ans` },
    { id: "duree", nom: "Durée", min: 1, max: 30, pas: 1, lire: (v) => `${v} an${v > 1 ? "s" : ""}` },
    { id: "taux", nom: "Taux technique", min: 0, max: 0.08, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "capital", nom: "Capital", min: 10_000, max: 500_000, pas: 10_000, lire: argent },
  ], (v) => {
    const r = primesPures(v), e = (x: number) => argent(Math.round(x));
    return {
      lignes: [
        { nom: "Décès seul, en une fois", calcul: "probabilité × valeur actuelle", montant: e(r.deces) },
        { nom: "Vie seule, en une fois", calcul: `${pct(l(v.age + v.duree) / l(v.age), 1)} de chances d'être vivant`, montant: e(r.vie) },
        { nom: "Mixte, par an", calcul: `÷ ${nb(r.annuite, 3)}`, montant: e(r.primeMixte), fort: true },
      ],
      phrase: `Par an, protéger coûte **${e(r.primeDeces)}** et épargner **${e(r.primeVie)}**, avant les frais.`,
      barres: { alt: "Prime annuelle pure.", unite: "DT", items: [{ nom: "Décès", v: Math.round(r.primeDeces), c: "cout" }, { nom: "Vie", v: Math.round(r.primeVie), c: "prix" }] },
    };
  }),
  takaful: fiche({ cotisations: 10_000_000, wakala: 0.28, sinistres: 5_600_000, charges: 900_000, placements: 500_000, moudharaba: 0.2 }, [
    { id: "cotisations", nom: "Cotisations", min: 1_000_000, max: 30_000_000, pas: 500_000, lire: argent },
    { id: "wakala", nom: "Taux de wakala", min: 0, max: WAKALA_MAX, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "sinistres", nom: "Sinistres", min: 0, max: 30_000_000, pas: 100_000, lire: argent },
    { id: "charges", nom: "Provisions et retakaful", min: 0, max: 5_000_000, pas: 100_000, lire: argent },
    { id: "placements", nom: "Revenus des placements", min: 0, max: 3_000_000, pas: 100_000, lire: argent },
    { id: "moudharaba", nom: "Part de moudharaba", min: 0, max: MOUDHARABA_MAX, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ charges, ...f }) => {
    const r = fonds({ ...f, provisions: charges, retakaful: 0 });
    return {
      lignes: [
        { nom: "Commissions de la compagnie", calcul: "wakala + moudharaba", montant: argent(r.commission + r.partGestion) },
        { nom: r.excedent < 0 ? "Déficit" : "Excédent du fonds", calcul: "entrées − sorties", montant: argent(Math.abs(r.excedent)), fort: true },
        { nom: "Provision d'équilibrage", calcul: "30 % de l'excédent", montant: argent(r.equilibrage) },
        { nom: "À distribuer", calcul: `${pct(r.distribuable / f.cotisations, 2)} des cotisations`, montant: argent(r.distribuable), fort: true },
      ],
      phrase: r.excedent < 0 ? `Il manque **${argent(-r.excedent)}** : la provision d'équilibrage paie d'abord, puis la compagnie prête sans intérêt.` : `Un adhérent qui cotise 1 000 DT reçoit **${argent((1000 * r.distribuable) / f.cotisations)}**.`,
    };
  }),
  agence: fiche({ auto: 600_000, sante: 200_000, divers: 150_000, vie: 50_000, charges: 78_000 }, [
    { id: "auto", nom: "Primes automobile (12 %)", min: 0, max: 2_000_000, pas: 50_000, lire: argent },
    { id: "sante", nom: "Primes santé (8 %)", min: 0, max: 1_000_000, pas: 25_000, lire: argent },
    { id: "divers", nom: "Primes incendie et divers (20 %)", min: 0, max: 1_000_000, pas: 25_000, lire: argent },
    { id: "vie", nom: "Primes vie (10 %)", min: 0, max: 500_000, pas: 10_000, lire: argent },
    { id: "charges", nom: "Charges de l'agence", min: 20_000, max: 250_000, pas: 1_000, lire: argent },
  ], (v) => {
    const primes = v.auto + v.sante + v.divers + v.vie, com = v.auto * 0.12 + v.sante * 0.08 + v.divers * 0.2 + v.vie * 0.1, r = com - v.charges;
    return {
      lignes: [
        { nom: "Primes nettes", calcul: "quatre branches", montant: argent(primes) },
        { nom: "Commissions", calcul: primes ? `${pct(com / primes, 1)} en moyenne` : "aucune prime", montant: argent(com) },
        { nom: r < 0 ? "Perte" : "Résultat avant impôt", calcul: "commissions − charges", montant: argent(Math.abs(r)), fort: true },
      ],
      phrase: com > 0 ? `Avec ce mélange, l'agence couvre ses charges à partir de **${argent(Math.ceil(v.charges / (com / primes) / 1000) * 1000)}** de primes.` : "Sans prime, pas de commission.",
    };
  }),
  reassurance: fiche({ capital: 8, sinistre: 4, cede: 0.4, plein: 1, priorite: 1, portee: 9 }, [
    { id: "capital", nom: "Capital assuré (millions)", min: 0.5, max: 10, pas: 0.5, lire: (v) => nb(v, 1) },
    { id: "sinistre", nom: "Sinistre (millions)", min: 0, max: 10, pas: 0.5, lire: (v) => nb(v, 1) },
    { id: "cede", nom: "Quote-part cédée", min: 0, max: 0.9, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "plein", nom: "Plein de conservation (millions)", min: 0.5, max: 5, pas: 0.5, lire: (v) => nb(v, 1) },
    { id: "priorite", nom: "Priorité (millions)", min: 0.5, max: 5, pas: 0.5, lire: (v) => nb(v, 1) },
    { id: "portee", nom: "Portée (millions)", min: 1, max: 9, pas: 0.5, lire: (v) => nb(v, 1) },
  ], (v) => {
    const s = Math.min(v.sinistre, v.capital), r = { capital: v.capital, prime: 0, sinistre: s }, p = plein(r, v.plein, 9);
    const garde = [["Quote-part", s - quotePart(r, v.cede).sinistre], ["Excédent de plein", s - p.sinistre], ["Excédent de sinistre", s - xl(s, v.priorite, v.portee)]] as [string, number][];
    const min = garde.reduce((a, b) => (b[1] < a[1] ? b : a));
    return {
      lignes: garde.map(([nom, x]) => ({ nom, calcul: "part gardée par la compagnie", montant: `${nb(x, 2)} M`, fort: x === min[1] })),
      phrase: `Sur ce sinistre, **${min[0].toLowerCase()}** protège le mieux : la compagnie garde ${nb(min[1], 2)} million${min[1] >= 2 ? "s" : ""}. Mais la prime cédée n'est pas la même.`,
      barres: { alt: "Part gardée par la compagnie.", unite: "MD", dec: 2, items: garde.map(([nom, x]) => ({ nom, v: x, c: "cie" as const })) },
    };
  }),
  ibnr: fiche({ a: 1400, b: 1940, c: 1981, dossiers: 1500 }, [
    { id: "a", nom: "Accidents 2025, payé à 1 an (milliers)", min: 800, max: 2500, pas: 10, lire: (v) => nb(v) },
    { id: "b", nom: "Accidents 2024, payé à 2 ans (milliers)", min: 1200, max: 3000, pas: 10, lire: (v) => nb(v) },
    { id: "c", nom: "Accidents 2023, payé à 3 ans (milliers)", min: 1700, max: 3000, pas: 1, lire: (v) => nb(v) },
    { id: "dossiers", nom: "Provisions des dossiers (milliers)", min: 0, max: 4000, pas: 10, lire: (v) => nb(v) },
  ], (v) => {
    const r = chainLadder([[1000, 1640, 1860, 1953], [1100, 1700, v.c], [1200, v.b], [v.a]]), i = r.total - v.dossiers;
    return {
      lignes: [
        { nom: "Facteurs", calcul: "1 → 2, 2 → 3, 3 → 4 ans", montant: r.facteurs.map((x) => nb(x, 2)).join(" ; ") },
        { nom: "Reste à payer estimé", calcul: "coût final − déjà payé", montant: nb(Math.round(r.total)) },
        { nom: "IBNR", calcul: "reste − dossiers", montant: nb(Math.round(i)), fort: true },
      ],
      phrase: i < 0 ? "Les dossiers dépassent l'estimation : la compagnie est prudente, ou les facteurs sont trop bas." : `Sur 100 dinars à payer, **${nb(Math.round((i / r.total) * 100))}** ne figurent encore dans aucun dossier.`,
    };
  }),
  placements: fiche({ etat: 30, obligations: 22, immobilier: 23, actions: 17, depots: 12 }, [
    { id: "etat", nom: "Titres de l'État (millions)", min: 0, max: 100, pas: 1, lire: (v) => nb(v) },
    { id: "obligations", nom: "Obligations (millions)", min: 0, max: 80, pas: 1, lire: (v) => nb(v) },
    { id: "immobilier", nom: "Immobilier (millions)", min: 0, max: 60, pas: 1, lire: (v) => nb(v) },
    { id: "actions", nom: "Actions cotées (millions)", min: 0, max: 80, pas: 1, lire: (v) => nb(v) },
    { id: "depots", nom: "Dépôts bancaires (millions)", min: 0, max: 80, pas: 1, lire: (v) => nb(v) },
  ], (v) => {
    const c = couvrir(v, 100), noms = { obligations: "obligations", immobilier: "immobilier", actions: "actions", depots: "dépôts" };
    return {
      lignes: [
        { nom: "Placements au bilan", calcul: "somme", montant: `${nb(c.total)} MD` },
        { nom: "Part écartée", calcul: c.depasse.length ? `plafond : ${c.depasse.map((x) => noms[x]).join(", ")}` : "aucun plafond dépassé", montant: `− ${nb(c.ecarte)} MD` },
        { nom: "Taux de couverture", calcul: `${nb(c.retenu)} ÷ 100`, montant: pct(c.taux), fort: true },
      ],
      phrase: !c.etatSuffisant ? "Il manque des titres de l'État : le minimum est de **20 millions**." : c.taux < 1 ? `Il manque **${nb(100 - c.retenu)} millions** d'actifs admis.` : c.ecarte > 0 ? "Les provisions sont couvertes, mais une partie du portefeuille ne compte pas." : "Toutes les limites de ce modèle sont respectées et les provisions sont couvertes. Les plafonds par émetteur ne sont pas testés ici.",
    };
  }),
  ttc: fiche({ nette: 250, accessoires: 10, taux: 0.12 }, [
    { id: "nette", nom: "Prime nette", min: 50, max: 5_000, pas: 10, lire: (v) => dt(v) },
    { id: "accessoires", nom: "Accessoires", min: 0, max: 50, pas: 1, lire: (v) => dt(v) },
    { id: "taux", nom: "Taux de la TUA", min: 0, max: 0.12, pas: 0.06, lire: (v) => (v ? pct(v, 0) : "exonéré") },
  ], ({ nette, accessoires, taux }) => {
    const ttc = versTtc(nette, { taux, accessoires }), base = nette + accessoires;
    return {
      lignes: [
        { nom: "Montant taxable", calcul: `${nb(nette)} + ${nb(accessoires)}`, montant: dt(base) },
        { nom: "TUA", calcul: `${nb(base)} × ${pct(taux, 0)}`, montant: dt(base * taux) },
        { nom: "Prime TTC", calcul: "montant taxable + TUA", montant: dt(ttc), fort: true },
        { nom: "Retour à la prime nette", calcul: `${nb(ttc, 3)} ÷ ${nb(1 + taux, 2)} − ${nb(accessoires)}`, montant: dt(versNette(ttc, { taux, accessoires })) },
      ],
      phrase: taux ? `Le client paie **${dt(ttc)}**. L'assureur garde ${dt(base)} et verse ${dt(base * taux)} à l'État.` : "Contrat exonéré : la prime TTC est égale à la prime nette, plus les accessoires.",
    };
  }),
  avenant: fiche({ ancienne: 1_200, nouvelle: 1_565, jours: 100 }, [
    { id: "ancienne", nom: "Ancienne prime annuelle", min: 100, max: 5_000, pas: 5, lire: (v) => dt(v) },
    { id: "nouvelle", nom: "Nouvelle prime annuelle", min: 0, max: 5_000, pas: 5, lire: (v) => dt(v) },
    { id: "jours", nom: "Jours restants", min: 1, max: 365, pas: 1, lire: (v) => nb(v) },
  ], ({ ancienne, nouvelle, jours }) => {
    const a = avenant(ancienne, nouvelle, jours, 0.2), rend = a.nette < 0, m = (x: number) => dt(Math.abs(x));
    return {
      lignes: [
        { nom: rend ? "Prime nette rendue" : "Prime nette ajoutée", calcul: `${nb(Math.abs(nouvelle - ancienne))} × ${jours} ÷ 365`, montant: m(a.nette) },
        { nom: "TUA", calcul: "12 %", montant: m(a.taxe) },
        { nom: rend ? "Le client reçoit" : "Le client paie", calcul: "prime + TUA", montant: m(a.ttc), fort: true },
        { nom: rend ? "L'agent restitue" : "Commission de l'agent", calcul: "20 % de la prime nette", montant: m(a.commission) },
      ],
      phrase: a.nette === 0 ? "Même prix : un avenant sans prime." : rend ? `Ristourne : la compagnie rend **${m(a.ttc)}** au client.` : `Le client ajoute **${m(a.ttc)}** pour les ${jours} jours restants.`,
    };
  }),
  fraction: fiche({ annuelle: 1_200, majoration: 0.05 }, [
    { id: "annuelle", nom: "Prime nette annuelle", min: 100, max: 10_000, pas: 50, lire: (v) => dt(v) },
    { id: "majoration", nom: "Majoration si l'on fractionne", min: 0, max: 0.1, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ annuelle, majoration }) => {
    const [un, deux, quatre] = [1, 2, 4].map((n) => fractionner(annuelle, n, majoration)) as [ReturnType<typeof fractionner>, ReturnType<typeof fractionner>, ReturnType<typeof fractionner>];
    return {
      lignes: [
        { nom: "En une fois", calcul: `${nb(annuelle)} × 1,12`, montant: dt(un.echeance) },
        { nom: "En deux fois", calcul: "chaque échéance", montant: dt(deux.echeance) },
        { nom: "En quatre fois", calcul: "chaque échéance", montant: dt(quatre.echeance), fort: true },
        { nom: "Coût du fractionnement", calcul: "sur l'année, TUA comprise", montant: dt(quatre.surcout) },
      ],
      phrase: majoration ? `Quatre paiements coûtent **${dt(quatre.surcout)}** de plus sur l'année.` : "Sans majoration, le total de l'année ne change pas.",
    };
  }),
  feuille: fiche({ encaisse: 11_200, taux: 0.15 }, [
    { id: "encaisse", nom: "Encaissé TTC, contrats à 12 %", min: 0, max: 112_000, pas: 560, lire: (v) => dt(v) },
    { id: "taux", nom: "Taux de commission", min: 0.05, max: 0.3, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ encaisse, taux }) => {
    const nette = encaisse / 1.12, com = nette * taux, r = reverser(encaisse, com);
    return {
      lignes: [
        { nom: "Primes nettes", calcul: `${nb(encaisse)} ÷ 1,12`, montant: dt(nette) },
        { nom: "Commission brute", calcul: `${nb(nette, 0)} × ${pct(taux, 0)}`, montant: dt(com) },
        { nom: "Retenue à la source", calcul: "10 % de la commission", montant: dt(r.retenue) },
        { nom: "À verser à la compagnie", calcul: "encaissé − commission + retenue", montant: dt(r.versement), fort: true },
      ],
      phrase: `L'agent garde **${dt(r.net)}** ; la retenue sera déduite de son impôt annuel.`,
    };
  }),
  coassurance: fiche({ prime: 40_000, sinistre: 300_000, part: 0.5, aperition: 0.05 }, [
    { id: "prime", nom: "Prime nette", min: 5_000, max: 200_000, pas: 5_000, lire: argent },
    { id: "sinistre", nom: "Sinistre", min: 0, max: 5_000_000, pas: 50_000, lire: argent },
    { id: "part", nom: "Part de l'apériteur", min: 0.1, max: 0.9, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "aperition", nom: "Commission d'apérition", min: 0, max: 0.1, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ prime, sinistre, part, aperition }) => {
    const autres = prime * (1 - part), com = autres * aperition;
    return {
      lignes: [
        { nom: "Prime de l'apériteur", calcul: `${nb(prime)} × ${pct(part, 0)}`, montant: argent(prime * part) },
        { nom: "Commission reçue des autres", calcul: `${nb(autres, 0)} × ${pct(aperition, 0)}`, montant: argent(com) },
        { nom: "Sinistre payé par l'apériteur", calcul: `${nb(sinistre)} × ${pct(part, 0)}`, montant: argent(sinistre * part), fort: true },
        { nom: "Sinistre payé par les autres", calcul: "le reste, chacun pour sa part", montant: argent(sinistre * (1 - part)) },
      ],
      phrase: `Si les autres ne paient pas, il manque **${argent(sinistre * (1 - part))}** au client : l'apériteur ne les remplace pas.`,
    };
  }),
  fiscvie: fiche({ revenu: 40_000, primes: 3_000 }, [
    { id: "revenu", nom: "Revenu imposable de l'année", min: 6_000, max: 150_000, pas: 1_000, lire: (v) => dt(v) },
    { id: "primes", nom: "Primes d'assurance vie", min: 0, max: 100_000, pas: 500, lire: (v) => dt(v) },
  ], ({ revenu, primes }) => {
    const r = deduireVie(revenu, primes);
    return {
      lignes: [
        { nom: "Impôt sans contrat", calcul: `barème sur ${nb(revenu)}`, montant: dt(r.sans) },
        { nom: "Impôt après déduction", calcul: `barème sur ${nb(revenu - r.deduit)}`, montant: dt(r.calcule) },
        { nom: "Impôt minimum", calcul: "45 % de l'impôt sans contrat", montant: dt(r.minimum) },
        { nom: "Économie d'impôt", calcul: "sans contrat − impôt à payer", montant: dt(r.gain), fort: true },
      ],
      phrase: r.limite ? `L'impôt minimum bloque l'économie à **${dt(r.gain)}** : verser plus ne la fera plus monter.` : `Pour ${dt(primes)} épargnés, l'État rend **${dt(r.gain)}**, si le contrat dure huit ans.`,
    };
  }),
  creances: fiche({ annee: 300_000, precedente: 120_000, ancienne: 40_000, contentieux: 30_000, intermediaires: 15_000 }, ([
    ["annee", "Assurés, primes de l'année N"], ["precedente", "Assurés, année N − 1"], ["ancienne", "Assurés, N − 2 et avant"], ["contentieux", "Contentieux"], ["intermediaires", "Agents et courtiers"],
  ] as const).map(([id, nom]) => ({ id, nom, min: 0, max: 500_000, pas: 5_000, lire: argent })), (v) => {
    const r = provisionner(v), x = r.base ? r.total / r.base : 0;
    return {
      lignes: [
        { nom: "Année N", calcul: `${nb(v.annee)} × 0 %`, montant: argent(0) },
        { nom: "Année N − 1", calcul: `${nb(v.precedente)} × 20 %`, montant: argent(r.lignes.precedente) },
        { nom: "N − 2 et avant", calcul: `${nb(v.ancienne)} × 100 %`, montant: argent(r.lignes.ancienne) },
        { nom: "Contentieux", calcul: `${nb(v.contentieux)} × 100 %`, montant: argent(r.lignes.contentieux) },
        { nom: "Agents et courtiers", calcul: `${nb(v.intermediaires)} × 100 %`, montant: argent(r.lignes.intermediaires) },
        { nom: "Provision totale", calcul: "somme", montant: argent(r.total), fort: true },
      ],
      phrase: r.base ? `La compagnie compte comme perdus **${pct(x, 0)}** de ses créances.` : "Aucun arriéré : aucune provision.",
    };
  }),
  ecritures: fiche({ ecoules: 92, paye: 400, reste: 500 }, [
    { id: "ecoules", nom: "Jours de garantie écoulés au 31 décembre", min: 1, max: 365, pas: 1, lire: (v) => nb(v) },
    { id: "paye", nom: "Sinistre déjà payé", min: 0, max: 2_000, pas: 50, lire: argent },
    { id: "reste", nom: "Sinistre restant à payer", min: 0, max: 5_000, pas: 50, lire: argent },
  ], ({ ecoules, paye, reste }) => {
    const r = tenir({ ...CONTRAT, restants: 365 - ecoules, paye, reste });
    return {
      lignes: [
        { nom: "Prime acquise", calcul: `1 460 × ${nb(ecoules)} ÷ 365`, montant: argent(r.acquise) },
        { nom: "Sinistres, frais compris", calcul: `${nb(paye)} + ${nb(reste)} × 1,05`, montant: argent(r.sinistres) },
        { nom: "Commission de l'exercice", calcul: `219 × ${nb(ecoules)} ÷ 365`, montant: argent(r.frais) },
        { nom: "Résultat", calcul: "prime − sinistres − commission", montant: argent(r.brut), fort: true },
        { nom: "Solde en banque", calcul: `1 460 − 219 − ${nb(paye)}`, montant: argent(r.banque) },
      ],
      phrase: r.brut < 0 && r.banque > 0 ? "La banque est pleine et le résultat est négatif : l'argent encaissé est déjà promis." : r.brut >= 0 ? "Le contrat gagne de l'argent à cette date." : "Le sinistre a vidé la banque et creusé le résultat.",
    };
  }),
  resultat: fiche({ sinistres: 0.1, primes: 0, placements: 0 }, [
    { id: "sinistres", nom: "Variation des sinistres", min: -0.3, max: 0.5, pas: 0.01, lire: (v) => pct(v) },
    { id: "primes", nom: "Variation des primes acquises", min: -0.2, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
    { id: "placements", nom: "Variation des produits de placements", min: -0.5, max: 0.5, pas: 0.05, lire: (v) => pct(v) },
  ], (v) => {
    const n = ASTREE.nonVie, e = { s: n.sinistres * v.sinistres, p: n.acquises * v.primes, f: n.produitsAlloues * v.placements }, fin = n.brut + e.s + e.p + e.f, md = (x: number) => `${nb(x / 1e6, 1)} MD`;
    return {
      lignes: [
        { nom: "Résultat publié, avant réassurance", calcul: "ASTREE, 2025", montant: md(n.brut) },
        { nom: "Effet des sinistres", calcul: `125,2 × ${pct(v.sinistres)}`, montant: md(e.s) },
        { nom: "Effet des primes", calcul: `188,8 × ${pct(v.primes)}`, montant: md(e.p) },
        { nom: "Effet des placements", calcul: `24,2 × ${pct(v.placements)}`, montant: md(e.f) },
        { nom: "Résultat simulé", calcul: "somme", montant: md(fin), fort: true },
      ],
      phrase: `Le résultat change de **${pct(fin / n.brut - 1, 1)}**. Simulation d'école : la réassurance et les frais restent à leur niveau de 2025.`,
    };
  }),
  ratios: fiche({ sp: 0.68, frais: 0.24, financier: 0.08, capital: 60 }, [
    { id: "sp", nom: "S/P", min: 0.4, max: 1.1, pas: 0.01, lire: (v) => pct(v) },
    { id: "frais", nom: "Taux de frais", min: 0.1, max: 0.45, pas: 0.01, lire: (v) => pct(v) },
    { id: "financier", nom: "Produits de placements, sur les primes", min: 0, max: 0.25, pas: 0.01, lire: (v) => pct(v) },
    { id: "capital", nom: "Capitaux propres, pour 100 MD de primes", min: 15, max: 120, pas: 5, lire: (v) => `${nb(v)} MD` },
  ], ({ sp, frais, financier, capital }) => {
    const technique = 100 * (1 - sp - frais), avant = technique + 100 * financier, roe = avant / capital;
    return {
      lignes: [
        { nom: "Ratio combiné", calcul: `${pct(sp)} + ${pct(frais)}`, montant: pct(sp + frais) },
        { nom: "Gain du métier", calcul: "100 − sinistres − frais", montant: `${nb(technique, 1)} MD` },
        { nom: "Avec les placements", calcul: `+ ${nb(100 * financier, 1)}`, montant: `${nb(avant, 1)} MD` },
        { nom: "ROE avant impôt", calcul: `${nb(avant, 1)} ÷ ${nb(capital)}`, montant: pct(roe, 1), fort: true },
      ],
      phrase: avant < 0 ? "Même les placements ne suffisent plus : les actionnaires paient la différence." : technique < 0 ? "Le métier perd, les placements compensent. Une baisse des taux suffirait à tout changer." : capital < 20 && roe > 0.5 ? "Le ROE est spectaculaire parce que le capital est mince. Une mauvaise année l'emporterait." : "Le métier gagne seul : les placements sont un supplément.",
    };
  }),
  solvabilite: fiche({ primes: 60, cede: 0.4, sinistres: 44, fonds: 26, choc: 0 }, [
    { id: "primes", nom: "Primes émises non-vie", min: 10, max: 300, pas: 5, lire: (v) => `${nb(v)} MD` },
    { id: "cede", nom: "Part cédée aux réassureurs", min: 0, max: 0.9, pas: 0.05, lire: (v) => pct(v) },
    { id: "sinistres", nom: "Charge moyenne des sinistres", min: 5, max: 250, pas: 1, lire: (v) => `${nb(v)} MD` },
    { id: "fonds", nom: "Marge constituée", min: 1, max: 150, pas: 1, lire: (v) => `${nb(v)} MD` },
    { id: "choc", nom: "Perte exceptionnelle", min: 0, max: 100, pas: 1, lire: (v) => `${nb(v)} MD` },
  ], ({ primes, cede, sinistres, fonds, choc }) => {
    const e = exigence({ primes, retenues: 1 - cede, sinistres, netSinistres: 1 - cede }), reste = fonds - choc, part = pct(Math.max(0.5, 1 - cede)), md = (x: number) => `${nb(x, 1)} MD`;
    return {
      lignes: [
        { nom: "Marge par les primes", calcul: `20 % × ${nb(primes)} × ${part}`, montant: md(e.primes) },
        { nom: "Marge par les sinistres", calcul: `25 % × ${nb(sinistres)} × ${part}`, montant: md(e.sinistres) },
        { nom: "Marge exigée", calcul: "le plus élevé", montant: md(e.nonVie) },
        { nom: "Marge restante", calcul: `${nb(fonds)} − ${nb(choc)}`, montant: md(reste) },
        { nom: "Couverture", calcul: `${nb(reste, 1)} ÷ ${nb(e.nonVie, 1)}`, montant: `${nb(reste / e.nonVie, 2)} fois`, fort: true },
      ],
      phrase: reste <= 0 ? "La perte a tout emporté : il ne reste rien pour tenir les promesses." : reste < e.nonVie ? "La marge est insuffisante : le CGA demandera un plan de redressement." : reste < 1.5 * e.nonVie ? "La compagnie respecte la loi, avec peu d'air." : "La compagnie peut absorber une autre mauvaise surprise.",
    };
  }),
  conformite: fiche({ client: 2, produit: 3, canal: 2, especes: 3_000, ppe: 0 }, [
    { id: "client", nom: "Risque du client", min: 1, max: 4, pas: 1, lire: (v) => `${nb(v)} sur 4` },
    { id: "produit", nom: "Risque du produit", min: 1, max: 4, pas: 1, lire: (v) => `${nb(v)} sur 4` },
    { id: "canal", nom: "Risque du réseau de vente", min: 1, max: 4, pas: 1, lire: (v) => `${nb(v)} sur 4` },
    { id: "especes", nom: "Total payé en espèces", min: 0, max: 20_000, pas: 500, lire: argent },
    { id: "ppe", nom: "Personne politiquement exposée", min: 0, max: 1, pas: 1, lire: (v) => (v ? "oui" : "non") },
  ], ({ client, produit, canal, especes, ppe }) => {
    const n = note({ client, produit, canal, zone: 1 }), niv = niveau({ note: n, especes, ppe: ppe === 1 }), cash = especes >= SEUIL_ESPECES;
    return {
      lignes: [
        { nom: "Note du dossier", calcul: `${client} × ${pct(POIDS.client)} + ${produit} × ${pct(POIDS.produit)} + ${canal} × ${pct(POIDS.canal)} + 1 × ${pct(POIDS.zone)}`, montant: `${nb(n, 1)} sur 4` },
        { nom: "Espèces", calcul: `seuil : ${nb(SEUIL_ESPECES)} DT`, montant: cash ? "seuil atteint" : "sous le seuil" },
        { nom: "Personne exposée", calcul: "accord de la direction", montant: ppe ? "exigé" : "non exigé" },
        { nom: "Vigilance", calcul: "le plus sévère l'emporte", montant: niv, fort: true },
      ],
      phrase: (niv === "renforcée"
        ? (ppe ? "La personne est exposée" : cash ? "Les espèces suffisent à décider" : "La note atteint 3") + " : on demande l'origine des fonds et l'on suit le contrat de près."
        : niv === "normale" ? "Identité, activité, but du contrat : les vérifications habituelles suffisent." : "Le risque est faible : les vérifications s'allègent, elles ne disparaissent pas.") + " Un **soupçon**, lui, ne se note pas : il se transmet à la conformité. Client en Tunisie ; poids et seuil de 3 fictifs.",
    };
  }),
  marche: fiche({ vie: 0.14, reste: 0.08, pib: 0.07 }, [
    { id: "vie", nom: "Croissance annuelle de la vie", min: -0.05, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
    { id: "reste", nom: "Croissance annuelle de la non-vie", min: -0.05, max: 0.2, pas: 0.01, lire: (v) => pct(v) },
    { id: "pib", nom: "Croissance annuelle du PIB, prix compris", min: 0, max: 0.15, pas: 0.01, lire: (v) => pct(v) },
  ], ({ vie, reste, pib }) => {
    const v = 1_336.5 * (1 + vie) ** 5, n = 2_906.1 * (1 + reste) ** 5, tot = v + n, pen = (0.0247 * tot) / 4_242.6 / (1 + pib) ** 5;
    return {
      lignes: [
        { nom: "Assurance vie en 2030", calcul: `1 336,5 × (1 + ${pct(vie)})⁵`, montant: `${nb(v)} MD` },
        { nom: "Non-vie en 2030", calcul: `2 906,1 × (1 + ${pct(reste)})⁵`, montant: `${nb(n)} MD` },
        { nom: "Marché en 2030", calcul: "somme", montant: `${nb(tot)} MD`, fort: true },
        { nom: "Part de la vie", calcul: `${nb(v)} ÷ ${nb(tot)}`, montant: pct(v / tot, 1) },
        { nom: "Pénétration", calcul: "contre 2,47 % en 2025", montant: pct(pen, 2) },
      ],
      phrase: (pen > 0.0247 ? "L'assurance grandit plus vite que l'économie." : "L'économie grandit plus vite que l'assurance : la pénétration recule.") + " Ceci est un scénario de calcul, pas une prévision.",
    };
  }),
  maghreb: fiche({ depart: 2.47, gain: 0.05, cible: 3.7, gainCible: 0 }, [
    { id: "depart", nom: "Pénétration tunisienne", min: 1, max: 4, pas: 0.01, lire: (v) => `${nb(v, 2)} %` },
    { id: "gain", nom: "Gain annuel, en points", min: 0.01, max: 0.3, pas: 0.01, lire: (v) => nb(v, 2) },
    { id: "cible", nom: "Pénétration marocaine", min: 2.5, max: 6, pas: 0.1, lire: (v) => `${nb(v, 1)} %` },
    { id: "gainCible", nom: "Gain annuel marocain, en points", min: -0.1, max: 0.2, pas: 0.01, lire: (v) => nb(v, 2) },
  ], ({ depart, gain, cible, gainCible }) => {
    const ecart = cible - depart, vitesse = gain - gainCible, ans = ecart <= 0 ? 0 : vitesse > 0 ? Math.ceil(ecart / vitesse - 1e-9) : Infinity;
    return {
      lignes: [
        { nom: "Écart à combler", calcul: `${nb(cible, 2)} − ${nb(depart, 2)}`, montant: `${nb(ecart, 2)} point` },
        { nom: "Rapprochement par an", calcul: `${nb(gain, 2)} − ${nb(gainCible, 2)}`, montant: `${nb(vitesse, 2)} point` },
        { nom: "Durée", calcul: `${nb(ecart, 2)} ÷ ${nb(vitesse, 2)}`, montant: Number.isFinite(ans) ? `${nb(ans)} ans` : "jamais", fort: true },
      ],
      phrase: !Number.isFinite(ans) ? "À ce rythme, l'écart ne se réduit pas." : ans === 0 ? "L'écart est déjà comblé." : `Rendez-vous en **${2025 + ans}**, si rien ne change entre-temps. C'est un calcul, pas une prévision.`,
    };
  }),
  metiers: fiche({ gens: 5, calcul: 5, droit: 5, terrain: 5, rigueur: 5 }, [
    { id: "gens", nom: "Parler avec des inconnus", min: 0, max: 10, pas: 1, lire: (v) => nb(v) },
    { id: "calcul", nom: "Jouer avec les chiffres", min: 0, max: 10, pas: 1, lire: (v) => nb(v) },
    { id: "droit", nom: "Lire un texte difficile", min: 0, max: 10, pas: 1, lire: (v) => nb(v) },
    { id: "terrain", nom: "Bouger et voir sur place", min: 0, max: 10, pas: 1, lire: (v) => nb(v) },
    { id: "rigueur", nom: "Vérifier ce que font les autres", min: 0, max: 10, pas: 1, lire: (v) => nb(v) },
  ], ({ gens, calcul, droit, terrain, rigueur }) => {
    const n = [["Vendre et conseiller", (2 * gens + terrain) / 3, "goût des gens × 2 + terrain"], ["Gérer les contrats", (calcul + droit + terrain) / 3, "chiffres + textes + terrain"], ["Gérer les sinistres", (gens + 2 * droit) / 3, "gens + textes × 2"], ["Calculer et contrôler", (calcul * 2 + rigueur) / 3, "chiffres × 2 + vérification"]] as const;
    const max = Math.max(...n.map((x) => x[1])), tete = n.filter((x) => x[1] === max);
    return {
      lignes: n.map(([nom, v, calculs]) => ({ nom, calcul: calculs, montant: `${nb(v, 1)} / 10`, fort: v === max })),
      phrase: tete.length > 2 ? "Vos goûts sont équilibrés : essayez un stage dans deux services différents." : `Première piste : **${tete.map((x) => x[0].toLowerCase()).join(" ou ")}**. Un jeu pour réfléchir, pas un test d'orientation.`,
    };
  }),
  detecteur: fiche({ taux: 0.05, reperees: 0.8, fausses: 0.1 }, [
    { id: "taux", nom: "Part réelle de fraude", min: 0.01, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
    { id: "reperees", nom: "Fraudes repérées", min: 0.1, max: 1, pas: 0.05, lire: (v) => pct(v) },
    { id: "fausses", nom: "Honnêtes signalés à tort", min: 0, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
  ], ({ taux, reperees, fausses }) => {
    const d = detecter(1_000, taux, reperees, fausses);
    return {
      lignes: [
        { nom: "Vraies fraudes signalées", calcul: `1 000 × ${pct(taux)} × ${pct(reperees)}`, montant: nb(d.vraies, 0) },
        { nom: "Honnêtes signalés", calcul: `${nb(1_000 - d.fraudes)} × ${pct(fausses)}`, montant: nb(d.alertes, 0) },
        { nom: "Fraudes manquées", calcul: `${nb(d.fraudes, 0)} − ${nb(d.vraies, 0)}`, montant: nb(d.manquees, 0) },
        { nom: "Fiabilité d'une alerte", calcul: "vraies fraudes ÷ dossiers signalés", montant: pct(d.fiabilite, 0), fort: true },
      ],
      phrase: d.fiabilite < 0.5 ? "Un dossier signalé est **plus souvent honnête que frauduleux**. Vérifiez avant de décider." : "Une alerte tombe juste plus d'une fois sur deux. Elle reste un signe, pas une preuve.",
      barres: { alt: "Dossiers signalés.", unite: "", dec: 0, items: [{ nom: "Vraies fraudes", v: d.vraies, c: "cout" }, { nom: "Fausses alertes", v: d.alertes, c: "prix" }] },
    };
  }),
  entonnoir: fiche({ visites: 20_000, devis: 0.15, signature: 0.08, budget: 9_600 }, [
    { id: "visites", nom: "Visiteurs", min: 1_000, max: 100_000, pas: 1_000, lire: (v) => nb(v) },
    { id: "devis", nom: "Demandent un prix", min: 0.02, max: 0.5, pas: 0.01, lire: (v) => pct(v) },
    { id: "signature", nom: "Signent ensuite", min: 0.01, max: 0.4, pas: 0.01, lire: (v) => pct(v) },
    { id: "budget", nom: "Budget de la campagne", min: 1_000, max: 50_000, pas: 100, lire: argent },
  ], ({ visites, devis, signature, budget }) => {
    const e = entonnoir(visites, devis, signature, budget);
    return {
      lignes: [
        { nom: "Demandes de prix", calcul: `${nb(visites)} × ${pct(devis)}`, montant: nb(e.devis) },
        { nom: "Contrats", calcul: `× ${pct(signature)}`, montant: nb(e.contrats, e.contrats < 10 ? 1 : 0) },
        { nom: "Coût d'un contrat", calcul: `${nb(budget)} ÷ ${nb(e.contrats, e.contrats < 10 ? 1 : 0)}`, montant: argent(e.cout), fort: true },
      ],
      phrase: "Doubler les signatures divise le coût par deux, sans un visiteur de plus. Souvent, une question plus claire y suffit.",
    };
  }),
  coefficients: fiche({ base: 0.1, age: 1.5, zone: 1.2, usage: 1.1 }, [
    { id: "base", nom: "Fréquence de base", min: 0.02, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
    { id: "age", nom: "Coefficient d'âge", min: 0.7, max: 2, pas: 0.05, lire: (v) => nb(v, 2) },
    { id: "zone", nom: "Coefficient de zone", min: 0.7, max: 1.6, pas: 0.05, lire: (v) => nb(v, 2) },
    { id: "usage", nom: "Coefficient d'usage", min: 0.8, max: 1.6, pas: 0.05, lire: (v) => nb(v, 2) },
  ], ({ base, age, zone, usage }) => {
    const k = age * zone * usage, f = Math.min(1, base * k);
    return {
      lignes: [
        { nom: "Coefficient total", calcul: `${nb(age, 2)} × ${nb(zone, 2)} × ${nb(usage, 2)}`, montant: nb(k, 2) },
        { nom: "Fréquence estimée", calcul: `${pct(base)} × ${nb(k, 2)}`, montant: pct(f, 1) },
        { nom: "Prime pure", calcul: `2 000 × ${pct(f, 1)}`, montant: argent(2_000 * f), fort: true },
      ],
      phrase: base * k > 1 ? "Le produit dépasse 100 % : le modèle n'a plus de sens. Des coefficients qui se multiplient doivent être surveillés." : `La prime est multipliée par **${nb(k, 2)}** par rapport au conducteur moyen.`,
    };
  }),
  crue: fiche({ retour: 100, annees: 30 }, [
    { id: "retour", nom: "Période de retour", min: 10, max: 500, pas: 10, lire: (v) => `${nb(v)} ans` },
    { id: "annees", nom: "Années passées sur place", min: 1, max: 100, pas: 1, lire: (v) => `${nb(v)} ans` },
  ], ({ retour, annees }) => {
    const q = auMoinsUneFois(retour, annees);
    return {
      lignes: [
        { nom: "Chance d'y échapper une année", calcul: `1 − 1 ÷ ${nb(retour)}`, montant: pct(1 - 1 / retour, 1) },
        { nom: `Chance d'y échapper ${nb(annees)} ans`, calcul: `puissance ${nb(annees)}`, montant: pct(1 - q, 1) },
        { nom: "Être touché au moins une fois", calcul: `100 % − ${pct(1 - q, 1)}`, montant: pct(q, 1), fort: true },
      ],
      phrase: `Environ **${nb(q * 100)} chances sur 100** de vivre cette crue. Aucune année passée au sec ne change le calcul des suivantes.`,
    };
  }),
  calamite: fiche({ valeur: 40_000, degats: 0.5 }, [
    { id: "valeur", nom: "Production déclarée", min: 5_000, max: 300_000, pas: 1_000, lire: argent },
    { id: "degats", nom: "Part détruite", min: 0, max: 1, pas: 0.01, lire: (v) => pct(v) },
  ], ({ valeur, degats }) => {
    const c = calamite(valeur, degats);
    return {
      lignes: [
        { nom: "Contribution", calcul: `${nb(valeur)} × 2,5 %`, montant: argent(c.contribution) },
        { nom: "Dommage", calcul: `${nb(valeur)} × ${pct(degats)}`, montant: argent(c.dommage) },
        { nom: "Aide calculée", calcul: c.indemnite ? `${nb(c.dommage)} × 60 %` : "sous le seuil de 25 %", montant: argent(c.indemnite), fort: true },
        { nom: "Perte qui reste", calcul: `${nb(c.dommage)} − ${nb(c.indemnite)}`, montant: argent(c.dommage - c.indemnite) },
      ],
      phrase: c.indemnite ? "Cette aide suppose un décret qui reconnaît la calamité, et assez d'argent dans le fonds." : "Sous 25 % de dégâts, le fonds ne verse rien.",
    };
  }),
  pluie: fiche({ pluie: 140, seuil: 200, sortie: 100, capital: 20_000 }, [
    { id: "pluie", nom: "Pluie tombée", min: 0, max: 400, pas: 5, lire: (v) => `${nb(v)} mm` },
    { id: "seuil", nom: "Début du paiement, sous", min: 160, max: 350, pas: 5, lire: (v) => `${nb(v)} mm` },
    { id: "sortie", nom: "Paiement total, sous", min: 20, max: 150, pas: 5, lire: (v) => `${nb(v)} mm` },
    { id: "capital", nom: "Capital", min: 5_000, max: 100_000, pas: 1_000, lire: argent },
  ], ({ pluie, seuil, sortie, capital }) => {
    const v = parametrique(pluie, seuil, sortie, capital), part = v / capital;
    return {
      lignes: [
        { nom: "Pluie manquante", calcul: pluie < seuil ? `${nb(seuil)} − ${nb(pluie)}` : "aucune", montant: `${nb(Math.max(0, seuil - pluie))} mm` },
        { nom: "Part payée", calcul: part >= 1 ? "maximum" : part > 0 ? `${nb(seuil - pluie)} ÷ ${nb(seuil - sortie)}` : "rien", montant: pct(part, 0) },
        { nom: "Versement", calcul: `${nb(capital)} × ${pct(part, 0)}`, montant: argent(v), fort: true },
      ],
      phrase: v ? "Le contrat paie sans regarder votre champ. Tant mieux si la station a raison pour vous." : "Le contrat ne paie rien, même si votre récolte est perdue. C'est le risque de base.",
    };
  }),
  flotte: fiche({ prime: 42_000, sinistres: 105_300, vise: 0.7, prevention: 0 }, [
    { id: "prime", nom: "Prime actuelle", min: 10_000, max: 200_000, pas: 1_000, lire: argent },
    { id: "sinistres", nom: "Sinistres sur trois ans", min: 10_000, max: 400_000, pas: 100, lire: argent },
    { id: "vise", nom: "S/P visé", min: 0.5, max: 0.85, pas: 0.01, lire: (v) => pct(v) },
    { id: "prevention", nom: "Baisse attendue des sinistres", min: 0, max: 0.4, pas: 0.05, lire: (v) => pct(v) },
  ], ({ prime, sinistres, vise, prevention }) => {
    const primes = 117_000, x = parc(prime, sinistres, primes, vise, prevention), sans = parc(prime, sinistres, primes, vise);
    return {
      lignes: [
        { nom: "S/P sur trois ans", calcul: `${nb(sinistres)} ÷ ${nb(primes)}`, montant: pct(sans.sp, 1) },
        { nom: "S/P après prévention", calcul: `× ${pct(1 - prevention)}`, montant: pct(x.sp, 1) },
        { nom: "Prime corrigée", calcul: `${nb(prime)} × ${pct(x.sp, 1)} ÷ ${pct(vise)}`, montant: argent(x.prime), fort: true },
        { nom: "Gain de la prévention", calcul: "contre la prime sans elle", montant: argent(sans.prime - x.prime) },
      ],
      phrase: x.prime > prime ? `La prime devrait monter de **${argent(x.prime - prime)}**. Comparez ce montant au prix d'un plan de prévention.` : `La prime pourrait baisser de **${argent(prime - x.prime)}**. C'est le moment de négocier.`,
    };
  }),
  ifrs: fiche({ primes: 1_000, flux: 800, risque: 50, annees: 3 }, [
    { id: "primes", nom: "Primes attendues, en milliers", min: 200, max: 3_000, pas: 10, lire: (v) => nb(v) },
    { id: "flux", nom: "Dépenses attendues, en milliers", min: 100, max: 3_000, pas: 10, lire: (v) => nb(v) },
    { id: "risque", nom: "Ajustement pour le risque", min: 0, max: 300, pas: 5, lire: (v) => nb(v) },
    { id: "annees", nom: "Durée", min: 1, max: 20, pas: 1, lire: (v) => `${nb(v)} an${v > 1 ? "s" : ""}` },
  ], ({ primes, flux, risque, annees }) => {
    const x = ifrs17(primes, flux, risque, annees);
    return {
      lignes: [
        { nom: "Primes moins dépenses", calcul: `${nb(primes)} − ${nb(flux)}`, montant: nb(primes - flux) },
        { nom: "Marge de service", calcul: x.perte ? "elle ne peut pas être négative" : `${nb(primes - flux)} − ${nb(risque)}`, montant: nb(x.csm), fort: !x.perte },
        { nom: "Bénéfice montré par an", calcul: `${nb(x.csm)} ÷ ${nb(annees)}`, montant: nb(x.parAn, 1) },
        { nom: "Perte immédiate", calcul: x.perte ? `${nb(flux)} + ${nb(risque)} − ${nb(primes)}` : "aucune", montant: nb(x.perte), fort: x.perte > 0 },
      ],
      phrase: x.perte ? "Le groupe est **onéreux** : la perte s'inscrit dès aujourd'hui." : "Le bénéfice attend au passif et apparaît peu à peu. Calcul simplifié, sans intérêt.",
    };
  }),
  expertise: fiche({ dommage: 2_900, km: 120 }, [
    { id: "dommage", nom: "Dommage évalué", min: 100, max: 80_000, pas: 100, lire: argent },
    { id: "km", nom: "Trajet, aller et retour", min: 0, max: 600, pas: 5, lire: (v) => `${nb(v)} km` },
  ], ({ dommage, km }) => {
    const x = expertise(dommage, km);
    return {
      lignes: [
        { nom: "Ouverture du dossier", calcul: "forfait", montant: argent(EXPERTISE.dossier) },
        { nom: "Honoraires", calcul: x.brut > x.honoraires ? `${argent(x.brut)}, ramenés au plafond` : dommage > 1_000 ? `1 000 × 3 % + ${nb(dommage - 1_000)} × 1 %` : `${nb(dommage)} × 3 %`, montant: argent(x.honoraires) },
        { nom: "Déplacement", calcul: km <= 15 ? "compris dans l'ouverture" : km <= 100 ? `${nb(km - 15)} × 0,200` : `85 × 0,200 + ${nb(km - 100)} × 0,250`, montant: argent(x.deplacement) },
        { nom: "Total hors TVA", calcul: "somme des trois", montant: argent(x.total), fort: true },
      ],
      phrase: `La note représente **${pct(x.total / dommage, 1)}** du dommage. En cas de procès-verbal de carence, elle serait de **${argent(x.carence)}**.`,
    };
  }),
  emprunteur: fiche({ pret: 120_000, taux: 0.1, ans: 20, age: 35 }, [
    { id: "pret", nom: "Montant du prêt", min: 10_000, max: 400_000, pas: 5_000, lire: argent },
    { id: "taux", nom: "Taux du prêt", min: 0.04, max: 0.15, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "ans", nom: "Durée", min: 2, max: 25, pas: 1, lire: (v) => `${nb(v)} ans` },
    { id: "age", nom: "Âge", min: 22, max: 55, pas: 1, lire: (v) => `${nb(v)} ans` },
  ], (v) => {
    const x = emprunteur(v), mi = Math.floor(v.ans / 2);
    return {
      lignes: [
        { nom: "Annuité du prêt", calcul: `${nb(v.ans)} versements`, montant: argent(x.annuite) },
        { nom: "Capital restant dû à mi-parcours", calcul: `après ${nb(mi)} an${mi > 1 ? "s" : ""}`, montant: argent(x.soldes[mi]!) },
        { nom: "Prime unique d'école", calcul: "prime pure ÷ (1 − 25 %)", montant: argent(x.unique), fort: true },
        { nom: "Rapportée au prêt", calcul: `${argent(x.unique)} ÷ ${argent(v.pret)}`, montant: pct(x.unique / v.pret, 1) },
      ],
      phrase: "L'**âge** et la **durée** pèsent plus que le taux. Table d'école : ce prix n'est le tarif d'aucune compagnie.",
    };
  }),
  produit: fiche({ prime: 60, frequence: 0.08, contrats: 2_000 }, [
    { id: "prime", nom: "Prime", min: 30, max: 150, pas: 1, lire: argent },
    { id: "frequence", nom: "Fréquence des sinistres", min: 0.02, max: 0.25, pas: 0.01, lire: (v) => pct(v) },
    { id: "contrats", nom: "Contrats vendus", min: 0, max: 15_000, pas: 250, lire: (v) => nb(v) },
  ], ({ prime, frequence, contrats }) => {
    const x = lancer({ ...PRODUIT, prime, frequence, contrats });
    return {
      lignes: [
        { nom: "Sinistres par contrat", calcul: `${pct(frequence)} × ${argent(PRODUIT.cout)}`, montant: dt(x.sinistre) },
        { nom: "Marge par contrat", calcul: "prime − commission − gestion − sinistres", montant: dt(x.marge) },
        { nom: "Seuil", calcul: `${argent(PRODUIT.fixes)} ÷ marge`, montant: x.seuil ? `${nb(x.seuil)} contrats` : "jamais" },
        { nom: "Résultat", calcul: "marge × contrats − frais fixes", montant: argent(x.resultat), fort: true },
      ],
      phrase: x.marge <= 0 ? "Chaque contrat perd de l'argent : **vendre plus aggrave la perte**." : x.resultat < 0 ? "Le produit est sain, mais il n'a pas encore payé son lancement." : "Le lancement est payé.",
    };
  }),
  usine: fiche({ a: 2, b: 2, c: 1, d: 2, e: 3 }, (["a", "b", "c", "d", "e"] as const).map((id, i) => ({ id, nom: ["Construction", "Activité et procédés", "Protection contre le feu", "Prévention et entretien", "Voisinage et nature"][i]!, min: 1, max: 5, pas: 1, lire: (v: number) => `${nb(v)} sur 5` })), (v) => {
    const notes = [v.a, v.b, v.c, v.d, v.e], x = noter(notes), k = placer(v.c === 1 ? 24 : 18, 2, 10);
    return {
      lignes: [
        { nom: "Note pondérée", calcul: "poids × notes", montant: nb(x.note, 2) },
        { nom: "Coefficient", calcul: "1 + (3 − note) × 15 %", montant: nb(x.coefficient, 3) },
        { nom: "Prime hors taxes", calcul: `36 000 × ${nb(x.coefficient, 3)}`, montant: argent(36_000 * x.coefficient), fort: true },
        { nom: "À placer hors traité", calcul: v.c === 1 ? "24 − 2 − 10" : "18 − 2 − 10", montant: `${nb(k.reste)} millions` },
      ],
      phrase: Math.min(...notes) === 1 ? "Une note de **1** suspend le dossier : on corrige ce défaut avant de parler du prix." : "Aucun défaut éliminatoire : le prix peut se discuter.",
    };
  }),
  credibilite: fiche({ n: 270, observe: 0.6, marche: 0.75 }, [
    { id: "n", nom: "Sinistres observés", min: 0, max: 1_500, pas: 10, lire: (v) => nb(v) },
    { id: "observe", nom: "Ratio du client", min: 0.2, max: 1.5, pas: 0.01, lire: (v) => pct(v) },
    { id: "marche", nom: "Ratio du marché", min: 0.4, max: 1.2, pas: 0.01, lire: (v) => pct(v) },
  ], ({ n, observe, marche }) => {
    const x = credible(observe, marche, n);
    return {
      lignes: [
        { nom: "Poids du client, Z", calcul: `√(${nb(n)} ÷ 1 082)`, montant: nb(x.z, 2) },
        { nom: "Part du client", calcul: `${nb(x.z, 2)} × ${pct(observe)}`, montant: pct(x.z * observe, 1) },
        { nom: "Part du marché", calcul: `${nb(1 - x.z, 2)} × ${pct(marche)}`, montant: pct((1 - x.z) * marche, 1) },
        { nom: "Ratio retenu", calcul: "somme des deux", montant: pct(x.retenu, 1), fort: true },
      ],
      phrase: x.z >= 1 ? "Assez de sinistres : on croit le client **entièrement**." : `On croit le client à **${pct(x.z, 0)}**, le marché fait le reste.`,
    };
  }),
  bornhuetter: fiche({ paye: 1_400, sp: 0.7, facteur: 1.932 }, [
    { id: "paye", nom: "Déjà payé", min: 200, max: 4_000, pas: 50, lire: (v) => nb(v) },
    { id: "sp", nom: "Ratio attendu", min: 0.4, max: 1.2, pas: 0.01, lire: (v) => pct(v) },
    { id: "facteur", nom: "Facteur jusqu'au terme", min: 1, max: 4, pas: 0.001, lire: (v) => nb(v, 3) },
  ], ({ paye, sp, facteur }) => {
    const reste = bornhuetter(3_600 * sp, facteur), cl = paye * facteur, bf = paye + reste;
    return {
      lignes: [
        { nom: "Coût attendu", calcul: `3 600 × ${pct(sp)}`, montant: nb(3_600 * sp, 0) },
        { nom: "Reste, Bornhuetter-Ferguson", calcul: `× (1 − 1 ÷ ${nb(facteur, 3)})`, montant: nb(reste, 0) },
        { nom: "Coût final, Bornhuetter-Ferguson", calcul: "payé + reste", montant: nb(bf, 0), fort: true },
        { nom: "Coût final, triangle", calcul: `${nb(paye)} × ${nb(facteur, 3)}`, montant: nb(cl, 0) },
      ],
      phrase: Math.abs(bf / cl - 1) < 0.05 ? "Les deux méthodes se tiennent à moins de 5 %." : `Écart de **${nb(Math.abs(cl - bf), 0)}** : cherchez ce que l'année a de particulier.`,
    };
  }),
  resistance: fiche({ baisse: 0.25, derive: 0.05, crue: 30 }, [
    { id: "baisse", nom: "Baisse des actions", min: 0, max: 0.6, pas: 0.01, lire: (v) => pct(v) },
    { id: "derive", nom: "Provisions trop faibles de", min: 0, max: 0.3, pas: 0.01, lire: (v) => pct(v) },
    { id: "crue", nom: "Coût de la crue", min: 0, max: 60, pas: 1, lire: (v) => `${nb(v)} millions` },
  ], ({ baisse, derive, crue }) => {
    const x = resister({ fp: 60, exige: 35, actions: 40, baisse, provisions: 120, derive, crue, retention: 4 });
    return {
      lignes: [
        { nom: "Actions", calcul: `40 × ${pct(baisse)}`, montant: `− ${nb(x.a, 1)}` },
        { nom: "Provisions", calcul: `120 × ${pct(derive)}`, montant: `− ${nb(x.p, 1)}` },
        { nom: "Crue, part gardée", calcul: "4 millions au plus", montant: `− ${nb(x.c, 1)}` },
        { nom: "Fonds propres après chocs", calcul: "60 − la somme", montant: `${nb(x.apres, 1)} millions`, fort: true },
        { nom: "Couverture", calcul: `${nb(x.apres, 1)} ÷ 35`, montant: pct(x.taux, 0) },
      ],
      phrase: x.taux < 1 ? "La compagnie passe **sous l'exigence**. Le plan de secours s'applique." : x.taux < 1.3 ? "Elle respecte la loi, mais plus sa propre limite de 130 %." : "Elle tient au-dessus de sa limite de 130 %.",
    };
  }),
  echeances: fiche({ ans: 3, taux: 0.04 }, [
    { id: "ans", nom: "Durée des placements", min: 1, max: 10, pas: 1, lire: (v) => `${nb(v)} an${v > 1 ? "s" : ""}` },
    { id: "taux", nom: "Taux ensuite", min: 0.01, max: 0.12, pas: 0.005, lire: (v) => pct(v, 1) },
  ], ({ ans, taux }) => {
    const debut = 100 / 1.07 ** 10, mi = debut * 1.07 ** ans, fin = mi * (1 + taux) ** (10 - ans), e = fin - 100;
    return {
      lignes: [
        { nom: "Somme placée", calcul: "100 ÷ 1,07 puissance 10", montant: nb(debut, 2) },
        { nom: `Après ${nb(ans)} an${ans > 1 ? "s" : ""} à 7 %`, calcul: `× 1,07 puissance ${nb(ans)}`, montant: nb(mi, 2) },
        { nom: "Au bout de dix ans", calcul: `× ${nb(1 + taux, 3)} puissance ${nb(10 - ans)}`, montant: nb(fin, 2), fort: true },
        { nom: "Écart avec la promesse", calcul: "− 100", montant: nb(e, 2) },
      ],
      phrase: ans === 10 ? "Placement et promesse ont la même date : **le taux futur ne change plus rien**." : e < -0.5 ? "Il manque de l'argent le jour venu : le placement était trop court." : e > 0.5 ? "Un gain, mais c'était un pari sur les taux." : "L'équilibre tient au hasard du taux.",
    };
  }),
  valoriser: fiche({ benefice: 8, multiple: 7.9, croissance: 0.05, depart: 0.15 }, [
    { id: "benefice", nom: "Bénéfice normal", min: 1, max: 20, pas: 0.5, lire: (v) => `${nb(v, 1)} millions` },
    { id: "multiple", nom: "Multiple", min: 4, max: 24, pas: 0.1, lire: (v) => nb(v, 1) },
    { id: "croissance", nom: "Croissance du dividende", min: 0, max: 0.11, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "depart", nom: "Clients qui partent chaque année", min: 0.05, max: 0.4, pas: 0.01, lire: (v) => pct(v) },
  ], ({ benefice, multiple, croissance, depart }) => {
    const b = benefice * multiple, d = gordon(5, 0.13, croissance), f = 68 + portefeuille(2, 1 - depart, 0.12, 10).valeur, tous = [68, f, b, d];
    return {
      lignes: [
        { nom: "Actif net corrigé", calcul: "60 + 12 − 4", montant: "68" },
        { nom: "Avec le portefeuille", calcul: "68 + valeur des clients", montant: nb(f, 1) },
        { nom: "Par les bénéfices", calcul: `${nb(benefice, 1)} × ${nb(multiple, 1)}`, montant: nb(b, 1) },
        { nom: "Par les dividendes", calcul: `5 ÷ (13 % − ${pct(croissance, 1)})`, montant: nb(d, 1) },
      ],
      phrase: `La fourchette va de **${nb(Math.min(...tous), 1)}** à **${nb(Math.max(...tous), 1)}** millions.`,
    };
  }),
  plafonds: fiche({ sinistre: 300, an: 500, x: 350, y: 120, z: 150 }, [
    { id: "sinistre", nom: "Plafond par sinistre", min: 50, max: 1_000, pas: 10, lire: (v) => `${nb(v)} mille DT` },
    { id: "an", nom: "Plafond par an", min: 50, max: 2_000, pas: 10, lire: (v) => `${nb(v)} mille DT` },
    { id: "x", nom: "Première réclamation", min: 0, max: 1_000, pas: 10, lire: (v) => `${nb(v)} mille DT` },
    { id: "y", nom: "Deuxième réclamation", min: 0, max: 1_000, pas: 10, lire: (v) => `${nb(v)} mille DT` },
    { id: "z", nom: "Troisième réclamation", min: 0, max: 1_000, pas: 10, lire: (v) => `${nb(v)} mille DT` },
  ], ({ sinistre, an, x, y, z }) => {
    const r = [x, y, z], k = plafonds(r, sinistre, an);
    return {
      lignes: [
        ...r.map((v, i) => ({ nom: `Réclamation ${i + 1}`, calcul: k.paye[i]! < v ? (k.paye[i] === sinistre ? "plafond par sinistre" : "plafond par an") : "payée en entier", montant: nb(k.paye[i]!) })),
        { nom: "Payé par l'assureur", calcul: "somme des trois", montant: nb(k.total), fort: true },
        { nom: "À la charge de l'assuré", calcul: `${nb(x + y + z)} − ${nb(k.total)}`, montant: nb(k.reste) },
      ],
      phrase: k.reste ? "Le reste sort de la poche de l'assuré. En milliers de dinars." : "Tout est payé : les plafonds suffisent.",
    };
  }),
  dinar: fiche({ perte: 0.08, ans: 3 }, [
    { id: "perte", nom: "Perte de valeur par an", min: 0, max: 0.2, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "ans", nom: "Durée", min: 1, max: 75, pas: 1, lire: (v) => `${nb(v)} an${v > 1 ? "s" : ""}` },
  ], ({ perte, ans }) => {
    const v = 100 * (1 - perte) ** ans;
    return {
      lignes: [
        { nom: "Départ", calcul: "pouvoir d'achat", montant: dt(100) },
        { nom: `Après ${nb(ans)} an${ans > 1 ? "s" : ""}`, calcul: `100 × ${nb(1 - perte, 3)} puissance ${nb(ans)}`, montant: dt(v, 2), fort: true },
        { nom: "Perte totale", calcul: `100 − ${nb(v, 2)}`, montant: pct(1 - v / 100, 1) },
      ],
      phrase: "Un capital assuré se **revalorise**, sinon la garantie s'éteint sans bruit.",
    };
  }),
  inventaire: fiche({ meubles: 26_000, appareils: 20_000, linge: 14_000, capital: 45_000, vol: 12_000 }, [
    { id: "meubles", nom: "Meubles et décoration", min: 1_000, max: 80_000, pas: 1_000, lire: argent },
    { id: "appareils", nom: "Électroménager, écrans, téléphones", min: 0, max: 50_000, pas: 500, lire: argent },
    { id: "linge", nom: "Vêtements, linge, objets de valeur", min: 0, max: 50_000, pas: 500, lire: argent },
    { id: "capital", nom: "Capital écrit au contrat", min: 5_000, max: 180_000, pas: 1_000, lire: argent },
    { id: "vol", nom: "Dommage subi", min: 500, max: 60_000, pas: 500, lire: argent },
  ], ({ meubles, appareils, linge, capital, vol }) => {
    const valeur = meubles + appareils + linge, perte = Math.min(vol, valeur), part = Math.min(1, capital / valeur), ind = perte * part;
    return {
      lignes: [
        { nom: "Valeur réelle du contenu", calcul: "somme des trois groupes", montant: argent(valeur) },
        { nom: "Part assurée", calcul: part < 1 ? `${nb(capital)} ÷ ${nb(valeur)}` : "capital suffisant", montant: pct(part, 0) },
        { nom: "Indemnité, avant franchise", calcul: `${nb(perte)} × ${pct(part, 0)}`, montant: argent(ind), fort: true },
        { nom: "Perte non remboursée", calcul: "dommage − indemnité", montant: argent(perte - ind) },
      ],
      phrase: part < 1 ? `Le capital est trop bas de **${argent(valeur - capital)}**. Si le contrat prévoit la règle proportionnelle, chaque sinistre sera réduit.` : "Le capital couvre tout le contenu. Refaites ce compte après chaque achat important.",
    };
  }),
  accident: fiche({ revenu: 1_500, mois: 3, taux: 0.15, capital: 60_000, jour: 25 }, [
    { id: "revenu", nom: "Revenu par mois", min: 500, max: 6_000, pas: 100, lire: argent },
    { id: "mois", nom: "Mois d'arrêt", min: 1, max: 12, pas: 1, lire: (v) => nb(v) },
    { id: "taux", nom: "Taux d'invalidité", min: 0, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "capital", nom: "Capital d'invalidité assuré", min: 0, max: 200_000, pas: 5_000, lire: argent },
    { id: "jour", nom: "Indemnité par jour", min: 0, max: 100, pas: 5, lire: argent },
  ], ({ revenu, mois, taux, capital, jour }) => {
    const perte = revenu * mois, jours = mois * 30 - 7, ij = jours * jour, inv = capital * taux, total = ij + inv;
    return {
      lignes: [
        { nom: "Revenu perdu pendant l'arrêt", calcul: `${nb(mois)} × ${nb(revenu)}`, montant: argent(perte) },
        { nom: "Indemnités journalières", calcul: `${nb(jours)} jours × ${nb(jour)}`, montant: argent(ij) },
        { nom: "Capital d'invalidité", calcul: `${nb(capital)} × ${pct(taux, 0)}`, montant: argent(inv) },
        { nom: "Versé par le contrat", calcul: `${nb(Math.round(ij))} + ${nb(Math.round(inv))}`, montant: argent(total), fort: true },
      ],
      phrase: ij < perte ? `Pendant l'arrêt, il manque **${argent(perte - ij)}**, sans compter ce que verse la caisse. Le capital d'invalidité, lui, sert à la suite.` : "Les indemnités dépassent le revenu perdu : une indemnité plus basse coûterait moins cher.",
      barres: { alt: "Revenu perdu et sommes versées.", unite: "DT", items: [{ nom: "Revenu perdu", v: perte, c: "cout" }, { nom: "Indemnités journalières", v: ij, c: "prix" }, { nom: "Capital d'invalidité", v: inv, c: "cie" }] },
    };
  }),
  litige: fiche({ enjeu: 9_000, chance: 0.7, frais: 2_500, plafond: 3_000 }, [
    { id: "enjeu", nom: "Somme en jeu", min: 500, max: 50_000, pas: 500, lire: argent },
    { id: "chance", nom: "Chance de gagner", min: 0.1, max: 0.95, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "frais", nom: "Frais du dossier", min: 200, max: 10_000, pas: 100, lire: argent },
    { id: "plafond", nom: "Plafond de la garantie", min: 500, max: 10_000, pas: 500, lire: argent },
  ], ({ enjeu, chance, frais, plafond }) => {
    const gain = enjeu * chance, seul = gain - frais, prise = Math.min(frais * 0.9, plafond), avec = gain - (frais - prise);
    return {
      lignes: [
        { nom: "Gain espéré", calcul: `${nb(enjeu)} × ${pct(chance, 0)}`, montant: argent(gain) },
        { nom: "Résultat espéré sans garantie", calcul: `${nb(Math.round(gain))} − ${nb(frais)}`, montant: argent(seul), fort: seul < 0 },
        { nom: "Frais payés par l'assureur", calcul: "90 % des frais, dans la limite du plafond", montant: argent(prise) },
        { nom: "Résultat espéré avec garantie", calcul: `${nb(Math.round(gain))} − ${nb(Math.round(frais - prise))}`, montant: argent(avec), fort: seul >= 0 },
      ],
      phrase: seul < 0 ? (avec > 0 ? "Seul, on renoncerait. Avec la garantie, l'affaire peut être menée." : "Même avec la garantie, les frais dépassent le gain espéré : mieux vaut négocier.") : `L'affaire se défend dans les deux cas. En cas d'échec, vous perdriez **${argent(frais)}** sans garantie, et ${argent(frais - prise)} avec elle.`,
    };
  }),
  voyage: fiche({ nuits: 12, nuit: 2_500, operation: 14_000, plafond: 30_000 }, [
    { id: "nuits", nom: "Nuits à l'hôpital", min: 1, max: 40, pas: 1, lire: (v) => nb(v) },
    { id: "nuit", nom: "Prix d'une nuit, en euros", min: 200, max: 6_000, pas: 100, lire: (v) => nb(v) },
    { id: "operation", nom: "Opération, en euros", min: 0, max: 60_000, pas: 1_000, lire: (v) => nb(v) },
    { id: "plafond", nom: "Plafond du contrat, en euros", min: 30_000, max: 200_000, pas: 10_000, lire: (v) => nb(v) },
  ], ({ nuits, nuit, operation, plafond }) => {
    const total = nuits * nuit + operation, reste = Math.max(0, total - plafond);
    return {
      lignes: [
        { nom: "Facture", calcul: `${nb(nuits)} × ${nb(nuit)} + ${nb(operation)}`, montant: `${nb(total)} €` },
        { nom: "Payé par le contrat", calcul: "dans la limite du plafond", montant: `${nb(total - reste)} €` },
        { nom: "Reste à payer", calcul: reste ? `${nb(total)} − ${nb(plafond)}` : "sous le plafond", montant: `${nb(reste)} €`, fort: true },
      ],
      phrase: reste ? `Il manque **${nb(reste)} euros**. Demandez le prix d'un plafond plus haut avant de partir.` : "Le plafond suffit. Essayez avec vingt nuits, ou avec un prix de nuit plus élevé.",
    };
  }),
  dependance: fiche({ heures: 4, prix: 8, vie: 600, pension: 850, epargne: 40_000 }, [
    { id: "heures", nom: "Heures d'aide par jour", min: 0, max: 24, pas: 1, lire: (v) => nb(v) },
    { id: "prix", nom: "Prix d'une heure", min: 3, max: 25, pas: 1, lire: argent },
    { id: "vie", nom: "Autres dépenses du mois", min: 200, max: 3_000, pas: 50, lire: argent },
    { id: "pension", nom: "Pension du mois", min: 0, max: 5_000, pas: 50, lire: argent },
    { id: "epargne", nom: "Épargne disponible", min: 0, max: 300_000, pas: 5_000, lire: argent },
  ], ({ heures, prix, vie, pension, epargne }) => {
    const aide = heures * prix * 30, manque = aide + vie - pension, mois = manque > 0 ? epargne / manque : 0;
    return {
      lignes: [
        { nom: "Aide à domicile", calcul: `${nb(heures)} × ${nb(prix)} × 30`, montant: argent(aide) },
        { nom: manque > 0 ? "Manque chaque mois" : "Reste chaque mois", calcul: `${nb(aide)} + ${nb(vie)} − ${nb(pension)}`, montant: argent(Math.abs(manque)), fort: true },
        { nom: "Durée de l'épargne", calcul: manque > 0 ? `${nb(epargne)} ÷ ${nb(manque)}` : "l'épargne n'est pas entamée", montant: manque > 0 ? `${nb(Math.floor(mois))} mois` : "illimitée" },
      ],
      phrase: manque <= 0 ? "La pension suffit. Augmentez les heures d'aide pour voir où l'équilibre se rompt." : `L'épargne tient environ **${nb(mois / 12, 1)} an${mois >= 24 ? "s" : ""}**, sans intérêts ni hausse des prix.`,
    };
  }),
  besoin: fiche({ revenu: 1_000, ans: 12, dettes: 20_000, epargne: 15_000, caisse: 32_000 }, [
    { id: "revenu", nom: "Revenu à remplacer par mois", min: 200, max: 6_000, pas: 100, lire: argent },
    { id: "ans", nom: "Années à couvrir", min: 1, max: 25, pas: 1, lire: (v) => nb(v) },
    { id: "dettes", nom: "Dettes non assurées", min: 0, max: 200_000, pas: 5_000, lire: argent },
    { id: "epargne", nom: "Épargne", min: 0, max: 200_000, pas: 5_000, lire: argent },
    { id: "caisse", nom: "Capital décès de la caisse", min: 0, max: 100_000, pas: 1_000, lire: argent },
  ], ({ revenu, ans, dettes, epargne, caisse }) => {
    const besoin = revenu * 12 * ans + dettes, acquis = epargne + caisse, capital = Math.max(0, besoin - acquis);
    return {
      lignes: [
        { nom: "Revenu à remplacer", calcul: `${nb(revenu)} × 12 × ${nb(ans)}`, montant: argent(revenu * 12 * ans) },
        { nom: "Besoins de la famille", calcul: `revenu + ${nb(dettes)} de dettes`, montant: argent(besoin) },
        { nom: "Ressources déjà acquises", calcul: `${nb(epargne)} + ${nb(caisse)}`, montant: argent(acquis) },
        { nom: "Capital à assurer", calcul: "besoins − ressources", montant: argent(capital), fort: true },
      ],
      phrase: capital ? `Dans cinq ans, le besoin aura baissé : il restera moins d'années à couvrir. Ce calcul se refait donc régulièrement.` : "Les ressources suffisent : une assurance décès n'est pas prioritaire ici.",
      barres: { alt: "Besoins, ressources et capital à assurer.", unite: "DT", items: [{ nom: "Besoins", v: besoin, c: "cout" }, { nom: "Ressources", v: acquis, c: "cie" }, { nom: "À assurer", v: capital, c: "prix" }] },
    };
  }),
  deuxpays: fiche({ ici: 6, ailleurs: 8, salaire: 1_000 }, [
    { id: "ici", nom: "Années cotisées en Tunisie", min: 1, max: 30, pas: 1, lire: (v) => nb(v) },
    { id: "ailleurs", nom: "Années cotisées à l'étranger", min: 0, max: 35, pas: 1, lire: (v) => nb(v) },
    { id: "salaire", nom: "Salaire moyen en Tunisie", min: 500, max: 3_000, pas: 50, lire: argent },
  ], ({ ici, ailleurs, salaire }) => {
    const total = (ici + ailleurs) * 12, ouvert = total >= 120, taux = ouvert ? Math.min(80, 40 + Math.floor((total - 120) / 3) * 0.5) : 0, theorique = (salaire * taux) / 100;
    return {
      lignes: [
        { nom: "Mois cotisés en tout", calcul: `(${nb(ici)} + ${nb(ailleurs)}) × 12`, montant: nb(total) },
        { nom: "Taux théorique", calcul: ouvert ? "40 % à 120 mois, + 0,5 par trimestre" : "moins de 120 mois", montant: `${nb(taux, 1)} %` },
        { nom: "Pension théorique", calcul: `${nb(salaire)} × ${nb(taux, 1)} %`, montant: argent(theorique) },
        { nom: "Part tunisienne", calcul: `× ${nb(ici)} ÷ ${nb(ici + ailleurs)}`, montant: argent((theorique * ici) / (ici + ailleurs)), fort: true },
      ],
      phrase: ouvert ? `La carrière totale ouvre le droit${ici < 10 ? ", alors que les années tunisiennes seules ne donneraient pas une pension complète" : ""}. L'autre pays calcule sa propre part. Modèle simplifié.` : "Même additionnées, les périodes ne donnent pas une pension complète. D'autres règles existent sous 120 mois : demandez à la CNSS.",
    };
  }),
  incapacite: fiche({ salaire: 14_400, jours: 60, taux: 30 }, [
    { id: "salaire", nom: "Salaire annuel", min: 6_500, max: 38_000, pas: 100, lire: argent },
    { id: "jours", nom: "Jours d'arrêt payés", min: 0, max: 365, pas: 5, lire: (v) => nb(v) },
    { id: "taux", nom: "Incapacité permanente", min: 0, max: 100, pas: 1, lire: (v) => `${nb(v)} %` },
  ], ({ salaire, jours, taux }) => {
    const ij = ((salaire / 360) * 2 * jours) / 3, utile = tauxUtile(taux), rente = (salaire * utile) / 100;
    return {
      lignes: [
        { nom: "Pendant l'arrêt", calcul: `${nb(jours)} jours à deux tiers du salaire`, montant: argent(ij) },
        { nom: "Taux corrigé", calcul: taux <= 50 ? `${nb(taux)} ÷ 2` : `25 + ${nb(taux - 50)} × 1,5`, montant: `${nb(utile, 1)} %` },
        taux <= 5 ? { nom: "Ensuite", calcul: "5 % ou moins", montant: "rien", fort: true }
          : taux < 15 ? { nom: "Capital versé une fois", calcul: `3 × ${nb(Math.round(rente))}`, montant: argent(3 * rente), fort: true }
            : { nom: "Rente chaque année", calcul: `${nb(salaire)} × ${nb(utile, 1)} %`, montant: argent(rente), fort: true },
      ],
      phrase: taux <= 5 ? "À 5 % ou moins, la loi ne prévoit aucune somme pour la gêne qui reste." : taux < 15 ? "Entre 5 et 15 %, la caisse verse un capital, une seule fois." : `La rente fait **${argent(rente / 12)}** par mois, soit ${nb(utile, 1)} % du salaire.`,
      barres: { alt: "Salaire et rente annuels.", unite: "DT", items: [{ nom: "Salaire", v: salaire, c: "cie" }, { nom: "Rente", v: taux >= 15 ? Math.round(rente) : 0, c: "prix" }] },
    };
  }),
  retraitecollective: fiche({ entreprise: 60, salarie: 40, ans: 20, taux: 0.05 }, [
    { id: "entreprise", nom: "Part de l'entreprise par mois", min: 0, max: 500, pas: 10, lire: argent },
    { id: "salarie", nom: "Part du salarié par mois", min: 10, max: 500, pas: 10, lire: argent },
    { id: "ans", nom: "Années de versement", min: 5, max: 40, pas: 1, lire: (v) => nb(v) },
    { id: "taux", nom: "Rendement supposé", min: 0, max: 0.1, pas: 0.005, lire: (v) => pct(v, 1) },
  ], ({ entreprise, salarie, ans, taux }) => {
    const an = 12 * (entreprise + salarie), net = an * 0.97, capital = capitaliser(net, taux, ans), moi = 12 * salarie * ans;
    return {
      lignes: [
        { nom: "Versé en un an", calcul: `12 × ${nb(entreprise + salarie)}`, montant: argent(an) },
        { nom: "Après 3 % de frais", calcul: `${nb(an)} × 97 %`, montant: argent(net) },
        { nom: "Payé par le salarié en tout", calcul: `12 × ${nb(salarie)} × ${nb(ans)}`, montant: argent(moi) },
        { nom: "Capital à la retraite", calcul: `${nb(ans)} ans à ${pct(taux, 1)}`, montant: argent(capital), fort: true },
      ],
      phrase: `Pour 1 DT sorti de sa poche, le salarié en retrouve **${nb(capital / moi, 1)}**. C'est une hypothèse, pas une promesse.`,
      barres: { alt: "Somme payée par le salarié et capital final.", unite: "DT", items: [{ nom: "Payé par le salarié", v: moi, c: "cout" }, { nom: "Capital", v: Math.round(capital), c: "prix" }] },
    };
  }),
  "homme-cle": fiche({ marge: 40_000, part: 0.5, mois: 18, recrutement: 30_000 }, [
    { id: "marge", nom: "Marge de l'entreprise par mois", min: 2_000, max: 200_000, pas: 1_000, lire: argent },
    { id: "part", nom: "Part qui dépend de la personne", min: 0.05, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "mois", nom: "Mois pour s'en remettre", min: 2, max: 36, pas: 1, lire: (v) => nb(v) },
    { id: "recrutement", nom: "Recruter et former", min: 0, max: 200_000, pas: 5_000, lire: argent },
  ], ({ marge, part, mois, recrutement }) => {
    const perdue = marge * part, tiers = mois / 3, forte = perdue * tiers, faible = perdue * 2 * tiers * 0.5, capital = forte + faible + recrutement;
    return {
      lignes: [
        { nom: "Marge perdue par mois", calcul: `${nb(marge)} × ${pct(part, 0)}`, montant: argent(perdue) },
        { nom: "Premier tiers : perte totale", calcul: `${nb(tiers, 1)} mois`, montant: argent(forte) },
        { nom: "Deux autres tiers : perte de moitié", calcul: `${nb(2 * tiers, 1)} mois × 50 %`, montant: argent(faible) },
        { nom: "Capital à assurer", calcul: `les deux, plus ${nb(recrutement)}`, montant: argent(capital), fort: true },
      ],
      phrase: "Divisez la durée par deux : c'est ce que permet un second déjà formé. Le capital, et donc la prime, suivent.",
      barres: { alt: "Composition du capital à assurer.", unite: "DT", items: [{ nom: "Perte totale", v: Math.round(forte), c: "cout" }, { nom: "Perte de moitié", v: Math.round(faible), c: "cout" }, { nom: "Remplacement", v: recrutement, c: "taxe" }] },
    };
  }),
  machine: fiche({ neuf: 400_000, declare: 300_000, reparation: 40_000, franchise: 3_000, jours: 30, marge: 1_500 }, [
    { id: "neuf", nom: "Prix du neuf aujourd'hui", min: 10_000, max: 1_000_000, pas: 10_000, lire: argent },
    { id: "declare", nom: "Valeur déclarée", min: 10_000, max: 1_000_000, pas: 10_000, lire: argent },
    { id: "reparation", nom: "Réparation", min: 1_000, max: 200_000, pas: 1_000, lire: argent },
    { id: "franchise", nom: "Franchise", min: 0, max: 20_000, pas: 500, lire: argent },
    { id: "jours", nom: "Jours d'arrêt", min: 0, max: 120, pas: 1, lire: (v) => nb(v) },
    { id: "marge", nom: "Marge par jour", min: 0, max: 10_000, pas: 100, lire: argent },
  ], ({ neuf, declare, reparation, franchise, jours, marge }) => {
    const dommage = Math.min(reparation, neuf), part = Math.min(1, declare / neuf), recu = Math.max(0, dommage * part - franchise), arret = jours * marge;
    return {
      lignes: [
        { nom: "Part assurée", calcul: declare >= neuf ? "valeur suffisante" : `${nb(declare)} ÷ ${nb(neuf)}`, montant: pct(part, 0) },
        { nom: "Indemnité de réparation", calcul: `${nb(dommage)} × ${pct(part, 0)} − ${nb(franchise)}`, montant: argent(recu), fort: true },
        { nom: "Réparation à votre charge", calcul: `${nb(dommage)} − ${nb(Math.round(recu))}`, montant: argent(dommage - recu) },
        { nom: "Marge perdue pendant l'arrêt", calcul: `${nb(jours)} × ${nb(marge)}`, montant: argent(arret) },
      ],
      phrase: reparation > neuf ? "Réparer coûterait plus que le neuf : on remplace, et l'âge de la machine compte alors dans l'indemnité." : arret > dommage ? "L'attente coûte plus que la réparation. Demandez une garantie de perte d'exploitation, et une pièce de rechange." : "Ici, la réparation pèse plus que l'attente. Vérifiez d'abord la valeur déclarée.",
    };
  }),
  abordage: fiche({ moi: 20_000, autre: 60_000, faute: 0.25 }, [
    { id: "moi", nom: "Dommages de mon bateau", min: 0, max: 300_000, pas: 1_000, lire: argent },
    { id: "autre", nom: "Dommages de l'autre", min: 0, max: 300_000, pas: 1_000, lire: argent },
    { id: "faute", nom: "Ma part de faute", min: 0, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
  ], ({ moi, autre, faute }) => {
    const dois = autre * faute, recois = moi * (1 - faute), solde = recois - dois;
    return {
      lignes: [
        { nom: "Je dois à l'autre", calcul: `${nb(autre)} × ${pct(faute, 0)}`, montant: argent(dois) },
        { nom: "L'autre me doit", calcul: `${nb(moi)} × ${pct(1 - faute, 0)}`, montant: argent(recois) },
        { nom: solde >= 0 ? "Solde en ma faveur" : "Solde à payer", calcul: "la différence", montant: argent(Math.abs(solde)), fort: true },
      ],
      phrase: Math.abs(solde) < 0.5 ? "Équilibre parfait : chacun a déjà supporté sa part." : solde > 0 ? "L'autre bateau me doit de l'argent." : "Je dois de l'argent, même si mon bateau est abîmé. Le contrat corps ou de responsabilité peut le payer.",
      barres: { alt: "Ce que chacun doit à l'autre.", unite: "DT", items: [{ nom: "Je dois", v: dois, c: "cout" }, { nom: "On me doit", v: recois, c: "prix" }] },
    };
  }),
  drone: fiche({ drones: 40, vols: 250, chutes: 4, casse: 600, blesse: 5_000 }, [
    { id: "drones", nom: "Nombre de drones", min: 1, max: 200, pas: 1, lire: (v) => nb(v) },
    { id: "vols", nom: "Vols par drone et par an", min: 10, max: 1_000, pas: 10, lire: (v) => nb(v) },
    { id: "chutes", nom: "Chutes pour 1 000 vols", min: 1, max: 30, pas: 1, lire: (v) => nb(v) },
    { id: "casse", nom: "Casse du drone par chute", min: 100, max: 10_000, pas: 100, lire: argent },
    { id: "blesse", nom: "Dommage causé à quelqu'un", min: 1_000, max: 100_000, pas: 1_000, lire: argent },
  ], ({ drones, vols, chutes, casse, blesse }) => {
    const n = (drones * vols * chutes) / 1_000, a = n * casse, b = (n / 10) * blesse;
    return {
      lignes: [
        { nom: "Chutes attendues par an", calcul: `${nb(drones * vols)} vols × ${nb(chutes)} ÷ 1 000`, montant: nb(n, 1) },
        { nom: "Drones abîmés", calcul: `${nb(n, 1)} × ${nb(casse)}`, montant: argent(a) },
        { nom: "Dommages aux autres", calcul: `une chute sur dix × ${nb(blesse)}`, montant: argent(b) },
        { nom: "Coût pur par drone", calcul: `${nb(Math.round(a + b))} ÷ ${nb(drones)}`, montant: argent((a + b) / drones), fort: true },
      ],
      phrase: b > a ? "Les dommages aux autres pèsent le plus : la responsabilité passe avant tout." : "La casse pèse plus en moyenne, mais elle est prévisible. Un seul blessé grave change tout : c'est lui qu'on assure d'abord.",
      barres: { alt: "Casse des drones et dommages aux autres.", unite: "DT", items: [{ nom: "Drones", v: a, c: "prix" }, { nom: "Les autres", v: b, c: "cout" }] },
    };
  }),
  caution: fiche({ marche: 600_000, definitif: 0.03, avance: 0.1, retenue: 0.05, mois: 18, taux: 0.02, rendement: 0.12 }, [
    { id: "marche", nom: "Montant du marché", min: 20_000, max: 5_000_000, pas: 10_000, lire: argent },
    { id: "definitif", nom: "Cautionnement définitif", min: 0, max: 0.05, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "avance", nom: "Avance garantie", min: 0, max: 0.2, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "retenue", nom: "Retenue de garantie", min: 0, max: 0.1, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "mois", nom: "Durée en mois", min: 1, max: 60, pas: 1, lire: (v) => nb(v) },
    { id: "taux", nom: "Prix de la caution par an", min: 0.005, max: 0.05, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "rendement", nom: "Ce que rapporte votre argent", min: 0, max: 0.3, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ marche, definitif, avance, retenue, mois, taux, rendement }) => {
    const total = marche * (definitif + avance + retenue), prix = (total * taux * mois) / 12, dort = (marche * (definitif + retenue) * rendement * mois) / 12;
    return {
      lignes: [
        { nom: "Garanties, au maximum", calcul: `${nb(marche)} × ${pct(definitif + avance + retenue, 1)}`, montant: argent(total) },
        { nom: "Commission, au maximum", calcul: `× ${pct(taux, 1)} × ${nb(mois)} ÷ 12`, montant: argent(prix), fort: true },
        { nom: "Gain perdu sans caution", calcul: "définitif et retenue bloqués", montant: argent(dort) },
      ],
      phrase: "Calcul prudent : il suppose toutes les garanties ouvertes du premier au dernier jour. En réalité, celle de l'avance diminue et la retenue se forme peu à peu.",
      barres: { alt: "Commission et gain perdu.", unite: "DT", items: [{ nom: "Commission", v: prix, c: "prix" }, { nom: "Gain perdu", v: dort, c: "cout" }] },
    };
  }),
  "deux-offres": fiche({ pa: 6_000, fa: 200, pb: 4_200, fb: 1_100, n: 1.5 }, [
    { id: "pa", nom: "Prime de l'offre A", min: 200, max: 20_000, pas: 100, lire: argent },
    { id: "fa", nom: "Franchise de l'offre A", min: 0, max: 5_000, pas: 50, lire: argent },
    { id: "pb", nom: "Prime de l'offre B", min: 200, max: 20_000, pas: 100, lire: argent },
    { id: "fb", nom: "Franchise de l'offre B", min: 0, max: 5_000, pas: 50, lire: argent },
    { id: "n", nom: "Sinistres par an, en moyenne", min: 0, max: 10, pas: 0.5, lire: (v) => nb(v, 1) },
  ], ({ pa, fa, pb, fb, n }) => {
    const a = pa + n * fa, b = pb + n * fb, seuil = fb !== fa ? (pa - pb) / (fb - fa) : -1;
    return {
      lignes: [
        { nom: "Coût d'un an, offre A", calcul: `${nb(pa)} + ${nb(n, 1)} × ${nb(fa)}`, montant: argent(a), fort: a <= b },
        { nom: "Coût d'un an, offre B", calcul: `${nb(pb)} + ${nb(n, 1)} × ${nb(fb)}`, montant: argent(b), fort: b < a },
        { nom: "Point d'égalité", calcul: seuil > 0 ? "écart de prime ÷ écart de franchise" : "aucun", montant: seuil > 0 ? `${nb(seuil, 1)} sinistres` : "la même offre gagne toujours" },
      ],
      phrase: a === b ? "Les deux offres coûtent la même chose. Prenez la petite franchise : elle surprend moins." : `L'offre **${a < b ? "A" : "B"}** coûte ${argent(Math.abs(a - b))} de moins. Vérifiez que vous pouvez payer la franchise demain matin.`,
      barres: { alt: "Coût annuel des deux offres.", unite: "DT", items: [{ nom: "Offre A", v: a, c: "prix" }, { nom: "Offre B", v: b, c: "cie" }] },
    };
  }),
  "trier-risque": fiche({ proba: 0.1, cout: 8_000, prime: 1_100, reserve: 3_000 }, [
    { id: "proba", nom: "Probabilité dans l'année", min: 0.01, max: 1, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "cout", nom: "Coût le jour où cela arrive", min: 100, max: 500_000, pas: 100, lire: argent },
    { id: "prime", nom: "Prime demandée", min: 50, max: 20_000, pas: 50, lire: argent },
    { id: "reserve", nom: "Réserve disponible", min: 0, max: 200_000, pas: 500, lire: argent },
  ], ({ proba, cout, prime, reserve }) => {
    const moyen = proba * cout, trou = Math.max(0, cout - reserve);
    return {
      lignes: [
        { nom: "Coût moyen par an", calcul: `${pct(proba, 0)} × ${nb(cout)}`, montant: argent(moyen) },
        { nom: prime >= moyen ? "La prime coûte en plus" : "La prime coûte en moins", calcul: `${nb(prime)} contre ${nb(Math.round(moyen))}`, montant: argent(Math.abs(prime - moyen)) },
        { nom: "Manque le pire jour", calcul: `${nb(cout)} − ${nb(reserve)}`, montant: argent(trou), fort: true },
      ],
      phrase: trou > 0 ? "La réserve ne suffit pas : **assurez**, même si la prime dépasse le coût moyen." : prime > moyen ? "La réserve suffit et la prime dépasse le coût moyen : ce risque peut se **garder**." : "La réserve suffit, mais la prime est inférieure au coût moyen : l'offre mérite d'être étudiée.",
      barres: { alt: "Coût du pire jour, réserve et prime.", unite: "DT", items: [{ nom: "Pire jour", v: cout, c: "cout" }, { nom: "Réserve", v: reserve, c: "cie" }, { nom: "Prime", v: prime, c: "prix" }] },
    };
  }),
  stock: fiche({ debut: 80_000, achats: 140_000, ventes: 210_000, marge: 0.3, sauve: 21_000 }, [
    { id: "debut", nom: "Dernier inventaire", min: 0, max: 300_000, pas: 5_000, lire: argent },
    { id: "achats", nom: "Achats depuis", min: 0, max: 400_000, pas: 5_000, lire: argent },
    { id: "ventes", nom: "Ventes depuis", min: 0, max: 600_000, pas: 5_000, lire: argent },
    { id: "marge", nom: "Marge sur le prix de vente", min: 0.05, max: 0.7, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "sauve", nom: "Marchandise sauvée", min: 0, max: 200_000, pas: 1_000, lire: argent },
  ], ({ debut, achats, ventes, marge, sauve }) => {
    const x = stockComptable(debut, achats, ventes, marge), perte = Math.max(0, x - sauve);
    return {
      lignes: [
        { nom: "Coût de ce qui a été vendu", calcul: `${nb(ventes)} × ${pct(1 - marge, 0)}`, montant: argent(ventes * (1 - marge)) },
        { nom: "Stock avant le sinistre", calcul: "inventaire + achats − coût des ventes", montant: argent(x) },
        { nom: "Perte", calcul: "stock − marchandise sauvée", montant: argent(perte), fort: true },
      ],
      phrase: x < 0 ? "Le stock calculé est **négatif** : les livres sont faux, ou la marge n'est pas la bonne. L'expert doit chercher." : x < sauve ? "On a retrouvé **plus** de marchandise que les livres n'en annoncent. Un achat n'a peut-être pas été noté." : `Un point de marge en moins change la perte de **${argent(ventes * 0.01)}**.`,
    };
  }),
  corporel: fiche({ age: 34, taux: 18, revenu: 14_400, degre: 3 }, [
    { id: "age", nom: "Âge de la victime", min: 18, max: 85, pas: 1, lire: (v) => `${nb(v)} ans` },
    { id: "taux", nom: "Incapacité permanente", min: 1, max: 100, pas: 1, lire: (v) => `${nb(v)} %` },
    { id: "revenu", nom: "Revenu annuel déclaré", min: SMIG40, max: 60_000, pas: 100, lire: argent },
    { id: "degre", nom: "Effet sur le métier", min: 1, max: 6, pas: 1, lire: (v) => `${nb(v)} : ${DEGRES[v - 1] ?? ""}` },
  ], ({ age, taux, revenu, degre }) => {
    const v = valeurPoint(age, taux), corps = corporelIpp(age, taux), part = partMetier(age, degre - 1), metier = (revenu * part) / 100, suivant = taux < 100 ? corporelIpp(age, taux + 1) - corps : 0;
    return {
      lignes: [
        { nom: "Un point", calcul: `${nb(v)} % de ${argent(SMIG40)}`, montant: dt((SMIG40 * v) / 100, 2) },
        { nom: "Préjudice corporel", calcul: `${nb(taux)} × ${nb((SMIG40 * v) / 100, 2)}`, montant: argent(corps) },
        { nom: "Préjudice professionnel", calcul: `${nb(revenu)} × ${nb(part)} %`, montant: argent(metier) },
        { nom: "Total des deux", calcul: "corps + métier", montant: argent(corps + metier), fort: true },
        ...(taux >= 80 ? [{ nom: "Aide d'une personne, si besoin", calcul: "20 % du préjudice corporel", montant: argent(corps * 0.2) }] : []),
      ],
      phrase: taux >= 100 ? "C'est le taux le plus élevé du barème." : `Un point d'incapacité de plus ajouterait **${argent(suivant)}**. Les autres postes (soins, arrêt, moral) s'ajoutent.`,
      barres: { alt: "Préjudice corporel et préjudice professionnel.", unite: "DT", items: [{ nom: "Le corps", v: Math.round(corps), c: "prix" }, { nom: "Le métier", v: Math.round(metier), c: "cout" }] },
    };
  }),
  recours: fiche({ dommage: 8_000, franchise: 500, part: 0.75, mois: 2 }, [
    { id: "dommage", nom: "Dommage", min: 1_000, max: 100_000, pas: 500, lire: argent },
    { id: "franchise", nom: "Franchise de l'assuré", min: 0, max: 1_000, pas: 50, lire: argent },
    { id: "part", nom: "Responsabilité de l'autre", min: 0, max: 1, pas: 0.25, lire: (v) => pct(v, 0) },
    { id: "mois", nom: "Mois de retard", min: 0, max: 24, pas: 1, lire: (v) => nb(v) },
  ], ({ dommage, franchise, part, mois }) => {
    const x = partagerRecours(dommage, franchise, part, mois);
    return {
      lignes: [
        { nom: "Payé par la compagnie", calcul: `${nb(dommage)} − ${nb(franchise)}`, montant: argent(x.paye) },
        { nom: "Récupéré chez l'autre", calcul: `${nb(dommage)} × ${pct(part, 0)}`, montant: argent(x.rendu) },
        { nom: "Pour la compagnie", calcul: "au prorata de ce qu'elle a payé", montant: argent(x.compagnie), fort: true },
        { nom: "Pour l'assuré", calcul: "au prorata de sa franchise", montant: argent(x.assure) },
        { nom: "Intérêt de retard", calcul: `${nb(x.rendu)} × 1 % × ${nb(mois)}`, montant: argent(x.interet) },
      ],
      phrase: part === 0 ? "L'autre n'est pas responsable : il n'y a **aucun** recours." : `Le dossier coûte finalement **${argent(x.reste)}** à la compagnie, au lieu de ${argent(x.paye)}.`,
    };
  }),
  porte: fiche({ demande: 90_000, offre: 60_000, chance: 0.8, ans: 4, frais: 9_000 }, [
    { id: "demande", nom: "Somme demandée", min: 5_000, max: 300_000, pas: 5_000, lire: argent },
    { id: "offre", nom: "Offre sur la table", min: 0, max: 300_000, pas: 1_000, lire: argent },
    { id: "chance", nom: "Chance de gagner", min: 0.05, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "ans", nom: "Durée du procès", min: 0, max: 10, pas: 1, lire: (v) => `${nb(v)} ${v > 1 ? "ans" : "an"}` },
    { id: "frais", nom: "Frais", min: 0, max: 40_000, pas: 500, lire: argent },
  ], ({ demande, offre, chance, ans, frais }) => {
    const gain = demande * chance, jour = valeurAujourdhui(gain, ans, 0.08), proces = jour - frais;
    return {
      lignes: [
        { nom: "Gain espéré", calcul: `${nb(demande)} × ${pct(chance, 0)}`, montant: argent(gain) },
        { nom: "Ramené à aujourd'hui", calcul: "à 8 % par an", montant: argent(jour) },
        { nom: "Valeur du procès", calcul: `moins ${nb(frais)} de frais`, montant: argent(proces), fort: true },
        { nom: "Offre", calcul: "payée tout de suite", montant: argent(offre) },
      ],
      phrase: Math.round(proces) > offre ? `Plaider vaut **${argent(proces - offre)}** de plus que l'offre. Mais on peut aussi tout perdre.` : `Signer vaut **${argent(offre - proces)}** de plus que plaider.`,
      barres: { alt: "Offre comparée à la valeur du procès.", unite: "DT", items: [{ nom: "Offre", v: offre, c: "prix" }, { nom: "Procès", v: Math.round(proces), c: "cout" }] },
    };
  }),
  preuve: fiche({ reel: 2_000, declare: 0, mois: 6 }, [
    { id: "reel", nom: "Revenu réel par mois", min: 500, max: 6_000, pas: 50, lire: argent },
    { id: "declare", nom: "Part déclarée", min: 0, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "mois", nom: "Mois d'arrêt", min: 1, max: 24, pas: 1, lire: (v) => nb(v) },
  ], ({ reel, declare, mois }) => {
    const an = declare > 0 ? reel * 12 * declare : SMIG40, recu = (an / 12) * mois * 0.75, plein = reel * mois * 0.75, ecart = Math.max(0, plein - recu);
    return {
      lignes: [
        { nom: "Revenu retenu pour l'année", calcul: declare > 0 ? "la somme déclarée" : "rien de déclaré : le SMIG", montant: argent(an) },
        { nom: "Indemnité d'arrêt", calcul: `${nb(mois)} mois × ¾`, montant: argent(recu), fort: true },
        { nom: "Avec tout déclaré", calcul: `${nb(reel)} × ${nb(mois)} × ¾`, montant: argent(plein) },
      ],
      phrase: Math.round(ecart) > 0 ? `Le revenu caché coûte **${argent(ecart)}** à la victime, au pire moment de sa vie.` : "La victime est indemnisée sur son revenu réel, ou un peu mieux.",
      barres: { alt: "Indemnité reçue et indemnité possible.", unite: "DT", items: [{ nom: "Reçue", v: Math.round(recu), c: "cout" }, { nom: "Avec tout déclaré", v: Math.round(plein), c: "prix" }] },
    };
  }),
  crise: fiche({ dossiers: 336, heures: 5, equipe: 6, renfort: 6 }, [
    { id: "dossiers", nom: "Dossiers reçus", min: 20, max: 3_000, pas: 10, lire: (v) => nb(v) },
    { id: "heures", nom: "Heures par dossier", min: 1, max: 20, pas: 1, lire: (v) => nb(v) },
    { id: "equipe", nom: "Équipe habituelle", min: 1, max: 40, pas: 1, lire: (v) => nb(v) },
    { id: "renfort", nom: "Renfort", min: 0, max: 60, pas: 1, lire: (v) => nb(v) },
  ], ({ dossiers, heures, equipe, renfort }) => {
    const total = dossiers * heures, seul = total / (equipe * 7), aide = total / ((equipe + renfort) * 7);
    return {
      lignes: [
        { nom: "Travail total", calcul: `${nb(dossiers)} × ${nb(heures)}`, montant: `${nb(total)} heures` },
        { nom: "Sans renfort", calcul: `${nb(total)} ÷ (${nb(equipe)} × 7)`, montant: `${nb(Math.ceil(seul))} jours` },
        { nom: "Avec le renfort", calcul: `${nb(total)} ÷ (${nb(equipe + renfort)} × 7)`, montant: `${nb(Math.ceil(aide))} jours`, fort: true },
      ],
      phrase: renfort ? `Le renfort fait gagner **${nb(Math.ceil(seul) - Math.ceil(aide))} jours ouvrés** au dernier client de la file.` : `Le dernier client attendra **${nb(Math.ceil(seul))} jours ouvrés**. Ajoutez un renfort.`,
      barres: { alt: "Jours ouvrés nécessaires avec et sans renfort.", unite: "", items: [{ nom: "Sans renfort", v: Math.ceil(seul), c: "cout" }, { nom: "Avec renfort", v: Math.ceil(aide), c: "prix" }] },
    };
  }),
  remise: fiche({ prime: 10_000, sinistres: 6_000, frais: 1_800, commission: 0.15, remise: 0.1 }, [
    { id: "prime", nom: "Prix demandé", min: 1_000, max: 50_000, pas: 500, lire: argent },
    { id: "sinistres", nom: "Sinistres attendus", min: 0, max: 40_000, pas: 100, lire: argent },
    { id: "frais", nom: "Frais de gestion", min: 0, max: 8_000, pas: 100, lire: argent },
    { id: "commission", nom: "Commission", min: 0, max: 0.3, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "remise", nom: "Remise accordée", min: 0, max: 0.4, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ prime, sinistres, frais, commission, remise }) => {
    const x = remiser(prime, sinistres, frais, commission, remise), limite = 1 - (sinistres + frais) / (prime * (1 - commission));
    return {
      lignes: [
        { nom: "Marge sans remise", calcul: "prix − commission − sinistres − frais", montant: argent(x.avant) },
        { nom: "Prix après remise", calcul: `${nb(prime)} × ${pct(1 - remise, 0)}`, montant: argent(x.nouvelle) },
        { nom: "Marge après remise", calcul: "même calcul", montant: argent(x.apres), fort: true },
      ],
      phrase: limite <= 0 ? "Même **sans remise**, ce contrat perd de l'argent. Le prix de départ est trop bas." : `La marge disparaît à partir de **${pct(limite, 1)}** de remise.`,
    };
  }),
  demarrage: fiche({ apport: 60_000, installation: 25_000, charges: 4_000, net: 360 }, [
    { id: "apport", nom: "Argent de départ", min: 0, max: 200_000, pas: 1_000, lire: argent },
    { id: "installation", nom: "Installation", min: 0, max: 100_000, pas: 1_000, lire: argent },
    { id: "charges", nom: "Charges par mois", min: 1_000, max: 15_000, pas: 100, lire: argent },
    { id: "net", nom: "Commissions en plus chaque mois", min: 50, max: 2_000, pas: 10, lire: argent },
  ], ({ apport, installation, charges, net }) => {
    const x = demarrer(apport, installation, charges, net, 400), vide = x.caisse.findIndex((v) => v < 0);
    return {
      lignes: [
        { nom: "Après l'installation", calcul: `${nb(apport)} − ${nb(installation)}`, montant: argent(apport - installation) },
        { nom: "Premier mois sans perte", calcul: `${nb(charges)} ÷ ${nb(net)}`, montant: `mois ${nb(x.equilibre)}` },
        { nom: "Point le plus bas de la caisse", calcul: `au mois ${nb(x.moisCreux)}`, montant: argent(x.creux) },
        { nom: "Argent de départ nécessaire", calcul: "sans aucune marge de sécurité", montant: argent(x.besoin), fort: true },
      ],
      phrase: vide === 0 ? "L'argent de départ ne paie même pas **l'installation**." : vide > 0 ? `La caisse est vide au mois **${nb(vide)}**. Il manque ${argent(-x.creux)} pour passer le creux.` : `L'agence passe le creux. Il lui reste **${argent(x.creux)}** au pire moment.`,
    };
  }),
  campagne: fiche({ budget: 6_000, contacts: 3_000, reponse: 0.08, signe: 0.25, marge: 40, fidelite: 0.8 }, [
    { id: "budget", nom: "Budget", min: 500, max: 50_000, pas: 500, lire: argent },
    { id: "contacts", nom: "Personnes contactées", min: 100, max: 20_000, pas: 100, lire: (v) => nb(v) },
    { id: "reponse", nom: "Demandent un rappel", min: 0.01, max: 0.5, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "signe", nom: "Signent ensuite", min: 0.01, max: 0.8, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "marge", nom: "Marge par client et par an", min: 5, max: 300, pas: 5, lire: argent },
    { id: "fidelite", nom: "Clients qui restent chaque année", min: 0.3, max: 0.95, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ budget, contacts, reponse, signe, marge, fidelite }) => {
    const x = mesurerCampagne(budget, contacts, reponse, signe, marge, fidelite);
    return {
      lignes: [
        { nom: "Clients gagnés", calcul: `${nb(contacts)} × ${pct(reponse, 0)} × ${pct(signe, 0)}`, montant: nb(x.clients) },
        { nom: "Coût d'un client", calcul: "budget ÷ clients", montant: argent(x.cout) },
        { nom: "Valeur d'un client", calcul: `${nb(marge)} ÷ ${pct(1 - fidelite, 0)}`, montant: argent(x.valeur) },
        { nom: "Résultat au fil des ans", calcul: "clients × valeur − budget", montant: argent(x.gain), fort: true },
      ],
      phrase: x.cout <= marge ? "Le budget est remboursé **dès la première année**." : x.gain >= 0 ? `Chaque client rembourse son coût en **${nb(x.cout / marge, 1)} ans**. D'ici là, il faut le garder.` : "Un client coûte **plus** qu'il ne rapportera. Améliorez la fidélité avant d'augmenter le budget.",
    };
  }),
  guichet: fiche({ clients: 4_000, taux: 0.12, prime: 180, commission: 0.25, minutes: 15, heure: 20 }, [
    { id: "clients", nom: "Clients de l'agence", min: 500, max: 20_000, pas: 100, lire: (v) => nb(v) },
    { id: "taux", nom: "Taux d'équipement", min: 0.01, max: 0.6, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "prime", nom: "Prime moyenne", min: 20, max: 1_000, pas: 10, lire: argent },
    { id: "commission", nom: "Commission", min: 0.05, max: 0.5, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "minutes", nom: "Minutes d'explication par contrat", min: 0, max: 60, pas: 5, lire: (v) => nb(v) },
    { id: "heure", nom: "Coût d'une heure de conseiller", min: 5, max: 60, pas: 1, lire: argent },
  ], ({ clients, taux, prime, commission, minutes, heure }) => {
    const contrats = clients * taux, gain = contrats * prime * commission, temps = (contrats * minutes * heure) / 60;
    return {
      lignes: [
        { nom: "Contrats", calcul: `${nb(clients)} × ${pct(taux, 0)}`, montant: nb(contrats) },
        { nom: "Commission", calcul: `${nb(contrats)} × ${nb(prime)} × ${pct(commission, 0)}`, montant: argent(gain) },
        { nom: "Temps passé à expliquer", calcul: `${nb((contrats * minutes) / 60)} heures`, montant: argent(temps) },
        { nom: "Reste", calcul: "commission − temps", montant: argent(gain - temps), fort: true },
      ],
      phrase: gain - temps < 0 ? "La commission ne paie pas le temps du conseiller. La prime est trop petite pour ce mode de vente." : `Expliquer prend **${pct(temps / gain, 0)}** de la commission. Un contrat bien compris se résilie moins.`,
    };
  }),
  offre: fiche({ qualite: 0.6, technique: 75, prix: 50_000 }, [
    { id: "qualite", nom: "Poids de la qualité", min: 0, max: 1, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "technique", nom: "Votre note technique", min: 0, max: 100, pas: 1, lire: (v) => nb(v) },
    { id: "prix", nom: "Votre prix", min: 30_000, max: 80_000, pas: 500, lire: argent },
  ], ({ qualite, technique, prix }) => {
    const bas = Math.min(prix, 45_000), moi = noterOffre(technique, prix, bas, qualite), bleue = noterOffre(90, 60_000, bas, qualite), grise = noterOffre(60, 45_000, bas, qualite), mieux = Math.max(bleue, grise);
    return {
      lignes: [
        { nom: "Votre note de prix", calcul: `${nb(bas)} ÷ ${nb(prix)} × 100`, montant: nb((bas / prix) * 100, 1) },
        { nom: "Votre note finale", calcul: `qualité ${pct(qualite, 0)}, prix ${pct(1 - qualite, 0)}`, montant: nb(moi, 1), fort: true },
        { nom: "Offre bleue", calcul: "technique 90, 60 000 DT", montant: nb(bleue, 1) },
        { nom: "Offre grise", calcul: "technique 60, 45 000 DT", montant: nb(grise, 1) },
      ],
      phrase: Math.abs(moi - mieux) < 0.05 ? "Vous êtes **à égalité** avec la meilleure offre adverse." : moi > mieux ? `Vous gagnez, avec **${nb(moi - mieux, 1)} points** d'avance.` : `Il vous manque **${nb(mieux - moi, 1)} points**. L'offre ${bleue > grise ? "bleue" : "grise"} gagne.`,
      barres: { alt: "Notes finales des trois offres.", unite: "", items: [{ nom: "Vous", v: Math.round(moi * 10) / 10, c: "prix" }, { nom: "Offre bleue", v: Math.round(bleue * 10) / 10, c: "cie" }, { nom: "Offre grise", v: Math.round(grise * 10) / 10, c: "taxe" }] },
    };
  }),
  attente: fiche({ arrivees: 10, minutes: 5, guichets: 1 }, [
    { id: "arrivees", nom: "Clients par heure", min: 1, max: 60, pas: 1, lire: (v) => nb(v) },
    { id: "minutes", nom: "Minutes par client", min: 1, max: 30, pas: 1, lire: (v) => nb(v) },
    { id: "guichets", nom: "Guichets ouverts", min: 1, max: 8, pas: 1, lire: (v) => nb(v) },
  ], ({ arrivees, minutes, guichets }) => {
    const minute = (v: number) => `${nb(v, v < 10 ? 1 : 0)} min`, dire = (v: number | null) => (v === null ? "file sans fin" : minute(v));
    const x = attendre(arrivees, minutes, guichets), y = attendre(arrivees, minutes, guichets + 1), taux = (arrivees * minutes) / 60 / guichets;
    return {
      lignes: [
        { nom: "Taux d'occupation", calcul: `${nb(arrivees)} × ${nb(minutes)} ÷ 60 ÷ ${nb(guichets)}`, montant: pct(taux, 0) },
        { nom: "Attente moyenne", calcul: "formule d'Erlang", montant: dire(x), fort: true },
        { nom: "Avec un guichet de plus", calcul: "même formule", montant: dire(y) },
      ],
      phrase: x === null ? "Il arrive plus de monde que l'on ne peut en servir : la file s'allonge **sans fin**." : taux > 0.8 ? "Au-dessus de 80 %, un seul client de plus **change tout**." : "Il reste du temps libre pour absorber les moments de foule.",
    };
  }),
  lancement: fiche({ capital: 12, depart: 6, pas: 3, sp: 0.65, variables: 0.2, fixes: 2 }, [
    { id: "capital", nom: "Capital versé", min: 3, max: 40, pas: 1, lire: md },
    { id: "depart", nom: "Primes de la première année", min: 1, max: 40, pas: 1, lire: md },
    { id: "pas", nom: "Primes en plus chaque année", min: 0, max: 20, pas: 1, lire: md },
    { id: "sp", nom: "Sinistres pour 100 DT de primes", min: 0.4, max: 1.1, pas: 0.01, lire: (v) => nb(v * 100, 0) },
    { id: "variables", nom: "Commissions et frais qui suivent les ventes", min: 0.05, max: 0.4, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "fixes", nom: "Frais fixes par an", min: 0.5, max: 10, pas: 0.5, lire: md },
  ], ({ capital, depart, pas, sp, variables, fixes }) => {
    const x = fonder(capital, depart, pas, sp, variables, fixes, 0.7), fin = x[4]!, garde = 1 - sp - variables, moitie = x.find((a) => a.fonds < capital / 2);
    return {
      lignes: [
        { nom: "Résultat de la première année", calcul: `${nb(depart)} × ${pct(garde, 0)} − ${nb(fixes)}`, montant: md(x[0]!.resultat) },
        { nom: "Résultat de la cinquième année", calcul: `${nb(fin.primes)} × ${pct(garde, 0)} − ${nb(fixes)}`, montant: md(fin.resultat) },
        { nom: "Fonds propres après cinq ans", calcul: "capital + les cinq résultats", montant: md(fin.fonds), fort: true },
        { nom: "Marge exigée, méthode des primes", calcul: `${nb(fin.primes)} × 20 % × 70 %`, montant: md(fin.marge) },
      ],
      phrase: moitie ? `Les fonds propres passent sous la moitié du capital dès l'année **${moitie.an}**. Les associés devront se réunir.` : fin.fonds < fin.marge ? "La compagnie vit encore, mais sa marge **ne suffit plus**." : garde > 0 && fin.resultat > 0 ? `La compagnie gagne de l'argent à partir de **${md(fixes / garde)}** de primes.` : "La compagnie tient cinq ans, mais elle **perd encore** de l'argent.",
      barres: { alt: "Fonds propres au bout de cinq ans et marge exigée.", unite: "MD", dec: 2, items: [{ nom: "Capital de départ", v: capital, c: "cie" }, { nom: "Après cinq ans", v: Math.round(fin.fonds * 100) / 100, c: fin.fonds < fin.marge ? "cout" : "prix" }, { nom: "Marge exigée", v: Math.round(fin.marge * 100) / 100, c: "taxe" }] },
    };
  }),
  recompense: fiche({ primes: 60, sp: 0.75, frais: 0.28, ventes: 0.001, resultat: 0.05 }, [
    { id: "primes", nom: "Primes vendues", min: 5, max: 200, pas: 5, lire: md },
    { id: "sp", nom: "Sinistres", min: 0.4, max: 1.1, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "frais", nom: "Frais et commissions", min: 0.1, max: 0.5, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "ventes", nom: "Prime sur les ventes", min: 0, max: 0.005, pas: 0.0005, lire: (v) => pct(v, 2) },
    { id: "resultat", nom: "Prime sur le résultat", min: 0, max: 0.2, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ primes, sp, frais, ventes, resultat }) => {
    const x = recompenser(primes, sp, frais, ventes, resultat);
    return {
      lignes: [
        { nom: "Résultat technique de la compagnie", calcul: `${nb(primes)} × (100 % − ${pct(sp, 0)} − ${pct(frais, 0)})`, montant: md(x.resultat), fort: true },
        { nom: "Prime sur les ventes", calcul: `${nb(primes)} MD × ${pct(ventes, 2)}`, montant: argent(x.ventes * 1e6) },
        { nom: "Prime sur le résultat", calcul: "rien si le résultat est négatif", montant: argent(x.technique * 1e6) },
      ],
      phrase: x.resultat < -1e-9 && x.ventes > 0 ? `Avec une prime sur les ventes, le chef gagne **${argent(x.ventes * 1e6)}** pendant que la compagnie perd.` : x.resultat < -1e-9 ? "La compagnie perd, et personne n'est récompensé." : "Le chef et la compagnie gagnent **ensemble**. Reste à vérifier les provisions.",
    };
  }),
  equipe: fiche({ dossiers: 12_000, minutes: 55, jours: 220, heures: 6, absence: 0 }, [
    { id: "dossiers", nom: "Dossiers par an", min: 500, max: 60_000, pas: 500, lire: (v) => nb(v) },
    { id: "minutes", nom: "Minutes par dossier", min: 5, max: 240, pas: 5, lire: (v) => nb(v) },
    { id: "jours", nom: "Jours de travail par an", min: 180, max: 240, pas: 5, lire: (v) => nb(v) },
    { id: "heures", nom: "Heures utiles par jour", min: 3, max: 8, pas: 0.5, lire: (v) => nb(v) },
    { id: "absence", nom: "Absences", min: 0, max: 0.3, pas: 0.01, lire: (v) => pct(v, 0) },
  ], ({ dossiers, minutes, jours, heures, absence }) => {
    const x = equiper(dossiers, minutes, jours, heures, absence), y = equiper(dossiers, minutes - 1, jours, heures, absence);
    return {
      lignes: [
        { nom: "Travail à faire", calcul: `${nb(dossiers)} × ${nb(minutes)} ÷ 60`, montant: `${nb(x.travail, 0)} heures` },
        { nom: "Une personne", calcul: `${nb(jours)} × ${nb(heures)} × ${pct(1 - absence, 0)}`, montant: `${nb(x.personne, 0)} heures` },
        { nom: "Équipe exacte", calcul: "travail ÷ personne", montant: nb(x.exact, 1) },
        { nom: "Équipe réelle", calcul: "arrondi vers le haut", montant: nb(x.equipe), fort: true },
      ],
      phrase: `Une minute gagnée par dossier libère **${nb(x.travail - y.travail, 0)} heures** par an.`,
    };
  }),
  panne: fiche({ rythme: 60, copie: 8, arret: 5, minutes: 6, personnes: 40, heure: 20 }, [
    { id: "rythme", nom: "Opérations par heure", min: 5, max: 500, pas: 5, lire: (v) => nb(v) },
    { id: "copie", nom: "Heures depuis la dernière copie", min: 0, max: 48, pas: 1, lire: (v) => nb(v) },
    { id: "arret", nom: "Heures d'arrêt", min: 0, max: 72, pas: 1, lire: (v) => nb(v) },
    { id: "minutes", nom: "Minutes pour retaper une opération", min: 1, max: 30, pas: 1, lire: (v) => nb(v) },
    { id: "personnes", nom: "Personnes bloquées", min: 1, max: 400, pas: 1, lire: (v) => nb(v) },
    { id: "heure", nom: "Coût d'une heure de travail", min: 5, max: 60, pas: 1, lire: argent },
  ], ({ rythme, copie, arret, minutes, personnes, heure }) => {
    const x = tomber(rythme, copie, arret, minutes, heure, personnes);
    return {
      lignes: [
        { nom: "Opérations perdues", calcul: `${nb(rythme)} × ${nb(copie)}`, montant: nb(x.perdues) },
        { nom: "Tout retaper", calcul: `${nb(x.ressaisie, 1)} heures × ${nb(heure)}`, montant: argent(x.reprise) },
        { nom: "Personnes qui attendent", calcul: `${nb(arret)} × ${nb(personnes)} × ${nb(heure)}`, montant: argent(x.immobile) },
        { nom: "Coût visible", calcul: "retaper + attendre", montant: argent(x.total), fort: true },
      ],
      phrase: x.total === 0 ? "Aucune perte : une copie à la minute et une machine de secours. C'est rare, et cher." : x.reprise > x.immobile ? "C'est la **vieille copie** qui coûte le plus. Copiez plus souvent." : "C'est **l'arrêt** qui coûte le plus. Préparez une machine de secours.",
    };
  }),
  impot: fiche({ comptable: 4_800_000, ajoute: 600_000, retire: 400_000, ca: 40_000_000 }, [
    { id: "comptable", nom: "Bénéfice avant impôt des comptes", min: -5_000_000, max: 30_000_000, pas: 100_000, lire: argent },
    { id: "ajoute", nom: "Dépenses refusées par l'impôt", min: 0, max: 5_000_000, pas: 50_000, lire: argent },
    { id: "retire", nom: "Pertes anciennes et autres déductions", min: 0, max: 10_000_000, pas: 50_000, lire: argent },
    { id: "ca", nom: "Chiffre d'affaires brut", min: 1_000_000, max: 400_000_000, pas: 1_000_000, lire: argent },
  ], ({ comptable, ajoute, retire, ca }) => {
    const x = imposer(comptable, ajoute, retire, ca);
    return {
      lignes: [
        { nom: "Résultat fiscal", calcul: "bénéfice + refusé − déduit", montant: argent(x.fiscal) },
        { nom: "Impôt sur les sociétés", calcul: x.auMinimum ? `minimum : ${nb(ca)} × 0,2 %` : `${nb(x.fiscal)} × 40 %`, montant: argent(x.impot) },
        { nom: "Contribution sociale solidaire", calcul: "4 %, au moins 500 DT", montant: argent(x.sociale) },
        { nom: "Contribution de 4 %", calcul: "au moins 10 000 DT", montant: argent(x.secu) },
        { nom: "Total", calcul: "les trois lignes", montant: argent(x.total), fort: true },
      ],
      phrase: x.auMinimum ? "Le **minimum d'impôt** prend la main : on paie, même avec peu ou pas de bénéfice." : comptable > 0 ? `L'État reçoit **${pct(x.total / comptable, 1)}** du bénéfice affiché dans les comptes.` : "Les comptes montrent une perte, mais le résultat fiscal est positif : on paie quand même.",
    };
  }),
  parite: fiche({ va: 120, na: 6, vb: 45, nb: 3 }, [
    { id: "va", nom: "Valeur de l'absorbante", min: 10, max: 500, pas: 5, lire: md },
    { id: "na", nom: "Ses actions, en millions", min: 1, max: 50, pas: 0.5, lire: (v) => nb(v) },
    { id: "vb", nom: "Valeur de l'absorbée", min: 5, max: 500, pas: 5, lire: md },
    { id: "nb", nom: "Ses actions, en millions", min: 1, max: 50, pas: 0.5, lire: (v) => nb(v) },
  ], (v) => {
    const x = echanger(v.va, v.na, v.vb, v.nb);
    return {
      lignes: [
        { nom: "Une action de l'absorbante", calcul: `${nb(v.va)} ÷ ${nb(v.na)}`, montant: dt(x.a, 2) },
        { nom: "Une action de l'absorbée", calcul: `${nb(v.vb)} ÷ ${nb(v.nb)}`, montant: dt(x.b, 2) },
        { nom: "Parité", calcul: `${nb(x.b, 2)} ÷ ${nb(x.a, 2)}`, montant: nb(x.parite, 3) },
        { nom: "Actions nouvelles, en millions", calcul: `${nb(v.nb)} × ${nb(x.parite, 3)}`, montant: nb(x.nouvelles, 3) },
        { nom: "Part des associés absorbés", calcul: "nouvelles ÷ total", montant: pct(x.part, 1), fort: true },
      ],
      phrase: x.part > 0.5 ? "Les associés de l'absorbée deviennent **majoritaires**. Qui absorbe qui, vraiment ?" : x.part >= 1 / 3 ? "Ils dépassent **un tiers** des voix : ils peuvent peser sur les grandes décisions." : `Ils détiennent **${pct(x.part, 1)}** du nouvel ensemble, soit exactement leur part de la valeur.`,
    };
  }),
  reconstitution: fiche({ sinistre: 3, priorite: 1, hauteur: 4, prime: 400_000, taux: 1 }, [
    { id: "sinistre", nom: "Montant du sinistre", min: 0, max: 60, pas: 0.5, lire: md },
    { id: "priorite", nom: "L'étage commence à", min: 0.5, max: 20, pas: 0.5, lire: md },
    { id: "hauteur", nom: "Hauteur de l'étage", min: 1, max: 40, pas: 0.5, lire: md },
    { id: "prime", nom: "Prime de l'étage", min: 50_000, max: 5_000_000, pas: 50_000, lire: argent },
    { id: "taux", nom: "Taux de reconstitution", min: 0, max: 1.5, pas: 0.25, lire: (v) => pct(v, 0) },
  ], ({ sinistre, priorite, hauteur, prime, taux }) => {
    const x = reconstituer(sinistre, priorite, hauteur, prime, taux), bas = Math.min(sinistre, priorite);
    return {
      lignes: [
        { nom: "Payé par le réassureur", calcul: `au-dessus de ${nb(priorite)}, ${nb(hauteur)} au plus`, montant: md(x.reassureur), fort: true },
        { nom: "Gardé par la compagnie", calcul: x.trou > 0 ? `${nb(bas)} en bas, ${nb(x.trou)} au-dessus du toit` : "sous l'étage", montant: md(bas + x.trou) },
        { nom: "Part de l'étage utilisée", calcul: `${nb(x.reassureur)} ÷ ${nb(hauteur)}`, montant: pct(x.usage, 0) },
        { nom: "Prime de reconstitution", calcul: `${nb(prime)} × ${pct(x.usage, 0)} × ${pct(taux, 0)}`, montant: argent(x.supplement) },
      ],
      phrase: x.trou > 0 ? `Le sinistre **dépasse le toit** : ${md(x.trou)} reviennent à la compagnie.` : x.reassureur === 0 ? "L'étage n'a pas servi : le sinistre reste au **rez-de-chaussée**." : `L'étage est de nouveau plein pour **${argent(x.supplement)}**.`,
      barres: { alt: "Partage du sinistre.", unite: "MD", dec: 1, items: [{ nom: "Compagnie", v: bas + x.trou, c: "cout" }, { nom: "Réassureur", v: x.reassureur, c: "prix" }] },
    };
  }),
  alerte: fiche({ rare: 0.001, detecte: 0.99, fausse: 0.02 }, [
    { id: "rare", nom: "Cas vrais, sur l'ensemble", min: 0.001, max: 0.3, pas: 0.001, lire: (v) => pct(v, 1) },
    { id: "detecte", nom: "Cas vrais que l'alarme voit", min: 0.5, max: 1, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "fausse", nom: "Cas calmes où elle sonne quand même", min: 0, max: 0.2, pas: 0.005, lire: (v) => pct(v, 1) },
  ], ({ rare, detecte, fausse }) => {
    const x = alerter(100_000, rare, detecte, fausse);
    return {
      lignes: [
        { nom: "Vrais cas sur 100 000", calcul: pct(rare, 1), montant: nb(x.vrais, 0) },
        { nom: "Vraies alertes", calcul: `${nb(x.vrais, 0)} × ${pct(detecte, 0)}`, montant: nb(x.justes, 0) },
        { nom: "Fausses alertes", calcul: `${nb(100_000 - x.vrais, 0)} × ${pct(fausse, 1)}`, montant: nb(x.fausses, 0) },
        { nom: "Une alerte est vraie", calcul: "vraies ÷ toutes", montant: pct(x.fiable, 1), fort: true },
      ],
      phrase: x.fiable < 0.5 ? "Quand elle sonne, c'est **plus souvent faux que vrai**. On vérifie, on n'accuse pas." : x.fiable > 0.95 ? "L'alerte est presque toujours vraie. Combien de cas laisse-t-elle passer ?" : "L'alerte est vraie **plus d'une fois sur deux**, mais pas toujours.",
      barres: { alt: "Vraies et fausses alertes.", unite: "", dec: 0, items: [{ nom: "Vraies", v: Math.round(x.justes), c: "cout" }, { nom: "Fausses", v: Math.round(x.fausses), c: "taxe" }] },
    };
  }),
  rythme: fiche({ moyenne: 2, limite: 4 }, [
    { id: "moyenne", nom: "Nombre moyen par mois", min: 0.5, max: 12, pas: 0.5, lire: (v) => nb(v) },
    { id: "limite", nom: "Ce que l'équipe absorbe", min: 0, max: 20, pas: 1, lire: (v) => nb(v) },
  ], (v) => {
    const trop = poissonAuDela(v.moyenne, v.limite), zero = poisson(v.moyenne, 0);
    return {
      lignes: [
        { nom: "Mois sans aucun événement", calcul: "loi de Poisson, 0", montant: pct(zero, 1) },
        { nom: "Mois tenables", calcul: `de 0 à ${nb(v.limite)}`, montant: pct(1 - trop, 1) },
        { nom: "Mois débordés", calcul: `${nb(v.limite + 1)} ou plus`, montant: pct(trop, 1), fort: true },
      ],
      phrase: trop < 1 / 120 ? "Un mois débordé arrive **moins d'une fois en dix ans**. L'équipe est peut-être trop grande." : trop > 0.5 ? "L'équipe est débordée **plus d'un mois sur deux**. Ce n'est plus du hasard." : `En moyenne, **${nb(trop * 12, 1)} mois** débordés par an.`,
    };
  }),
  automatiser: fiche({ main: 90, outil: 10, fois: 4, fabrication: 12, entretien: 20 }, [
    { id: "main", nom: "Minutes à la main", min: 5, max: 480, pas: 5, lire: (v) => nb(v) },
    { id: "outil", nom: "Minutes avec l'outil", min: 0, max: 120, pas: 5, lire: (v) => nb(v) },
    { id: "fois", nom: "Fois par mois", min: 1, max: 30, pas: 1, lire: (v) => nb(v) },
    { id: "fabrication", nom: "Heures pour fabriquer l'outil", min: 1, max: 120, pas: 1, lire: (v) => nb(v) },
    { id: "entretien", nom: "Minutes d'entretien par mois", min: 0, max: 300, pas: 10, lire: (v) => nb(v) },
  ], (v) => {
    const x = automatiser(v.main, v.outil, v.fois, v.fabrication, v.entretien / 60), h = (n: number) => `${nb(n, 1)} heures`;
    return {
      lignes: [
        { nom: "Gagné par mois", calcul: `${nb(v.fois)} × ${nb(v.main - v.outil)} min − ${nb(v.entretien)} min`, montant: h(x.gain) },
        { nom: "Remboursé en", calcul: "fabrication ÷ gain", montant: x.gain > 0 ? `${nb(x.mois, 1)} mois` : "jamais", fort: true },
        { nom: "Bilan de la première année", calcul: "12 mois de gain − fabrication", montant: h(x.an) },
      ],
      phrase: x.gain <= 0 ? "L'outil **prend plus de temps** qu'il n'en rend. Restez à la main." : x.mois <= 6 ? "Remboursé en **moins de six mois** : fabriquez-le." : x.mois <= 12 ? "Remboursé dans l'année. Vérifiez que le rapport existera encore." : "Plus d'un an pour le rembourser. Peut-on **supprimer** le rapport, plutôt ?",
    };
  }),
  wakala: fiche({ charges: 4.2, cotisations: 17.5, marge: 0.02, prevues: 20 }, [
    { id: "charges", nom: "Dépenses couvertes, l'an dernier", min: 0.5, max: 20, pas: 0.1, lire: md },
    { id: "cotisations", nom: "Cotisations, l'an dernier", min: 5, max: 100, pas: 0.5, lire: md },
    { id: "marge", nom: "Marge de bénéfice", min: 0, max: 0.1, pas: 0.005, lire: (v) => pct(v, 1) },
    { id: "prevues", nom: "Cotisations de cette année", min: 5, max: 120, pas: 0.5, lire: md },
  ], (v) => {
    const x = tauxWakala(v.charges, v.cotisations, v.marge, v.prevues);
    return {
      lignes: [
        { nom: "Coût de la gestion", calcul: `${nb(v.charges)} ÷ ${nb(v.cotisations)}`, montant: pct(x.base, 1) },
        { nom: "Avec la marge", calcul: `+ ${pct(v.marge, 1)}`, montant: pct(x.voulu, 1) },
        { nom: "Taux permis", calcul: "30 % au plus", montant: pct(x.taux, 1), fort: true },
        { nom: "Commission de l'année", calcul: `${nb(v.prevues)} × ${pct(x.taux, 1)}`, montant: md(x.commission) },
      ],
      phrase: x.base > 0.3 ? "La gestion coûte **plus que le plafond**. La compagnie travaille à perte : elle doit dépenser moins ou grandir." : x.plafonne ? "Le **plafond** mange une partie de la marge." : `Sur 100 DT de cotisations, **${nb(x.taux * 100, 1)} DT** paient la gestion.`,
    };
  }),
  pret: fiche({ pret: 900_000, surplus: 350_000, hausse: 0.2, fonds: 2_000_000 }, [
    { id: "pret", nom: "Prêt accordé à la caisse", min: 50_000, max: 5_000_000, pas: 50_000, lire: argent },
    { id: "surplus", nom: "Surplus de la première année", min: 0, max: 2_000_000, pas: 50_000, lire: argent },
    { id: "hausse", nom: "Hausse du surplus chaque année", min: -0.3, max: 0.5, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "fonds", nom: "Capitaux propres de la compagnie", min: 500_000, max: 10_000_000, pas: 100_000, lire: argent },
  ], (v) => {
    const permis = Math.min(v.pret, v.fonds), x = rembourser(permis, Array.from({ length: 10 }, (_, k) => v.surplus * (1 + v.hausse) ** k)), k = x.findIndex((a) => a.du < 0.5);
    return {
      lignes: [
        { nom: "Prêt possible", calcul: "limité aux capitaux propres", montant: argent(permis) },
        { nom: "Encore dû après un an", calcul: "prêt − surplus", montant: argent(x[0]!.du) },
        { nom: "Encore dû après trois ans", calcul: "", montant: argent(x[2]!.du) },
        { nom: "Prêt remboursé", calcul: "sans aucun intérêt", montant: k < 0 ? "pas en dix ans" : `année ${k + 1}`, fort: true },
      ],
      phrase: v.pret > v.fonds ? "La loi **interdit** de prêter plus que les capitaux propres : il faut une autre solution." : k < 0 ? "La caisse ne s'en sort pas seule. Il faut **revoir le tarif**." : k === 0 ? "Remboursé dès la première année : les adhérents peuvent partager le reste." : `Les adhérents attendent l'année **${k + 1}** pour revoir un surplus.`,
    };
  }),
  chocs: fiche({ marche: 30, defaut: 5, vie: 10, sante: 6, nonVie: 40, fonds: 80 }, [
    { id: "marche", nom: "Placements", min: 0, max: 100, pas: 1, lire: md },
    { id: "nonVie", nom: "Sinistres non-vie", min: 0, max: 100, pas: 1, lire: md },
    { id: "vie", nom: "Vie", min: 0, max: 60, pas: 1, lire: md },
    { id: "sante", nom: "Santé", min: 0, max: 60, pas: 1, lire: md },
    { id: "defaut", nom: "Réassureur qui ne paie pas", min: 0, max: 60, pas: 1, lire: md },
    { id: "fonds", nom: "Capital disponible", min: 5, max: 200, pas: 1, lire: md },
  ], (v) => {
    const somme = v.marche + v.defaut + v.vie + v.sante + v.nonVie, besoin = agreger([v.marche, v.defaut, v.vie, v.sante, v.nonVie]), taux = besoin > 0 ? v.fonds / besoin : Infinity;
    return {
      lignes: [
        { nom: "Somme simple des risques", calcul: "", montant: md(somme) },
        { nom: "Besoin de capital", calcul: "avec les liens", montant: md(besoin) },
        { nom: "Diversification", calcul: "somme − besoin", montant: md(somme - besoin) },
        { nom: "Taux de couverture", calcul: "capital ÷ besoin", montant: besoin > 0 ? pct(taux, 0) : "aucun risque", fort: true },
      ],
      phrase: besoin === 0 ? "Une compagnie **sans aucun risque** ne vend rien." : taux < 0.25 ? "Sous le **minimum** : trois mois pour remonter, ou l'agrément est retiré." : taux < 1 ? `Il manque **${md(besoin - v.fonds)}**. Un plan est dû sous deux mois.` : taux < 1.2 ? "La règle est respectée, mais **de peu**." : "La compagnie est **à l'aise**. Et si deux risques doublaient ?",
      barres: { alt: "Capital disponible face au besoin.", unite: "MD", dec: 0, items: [{ nom: "Capital", v: v.fonds, c: "prix" }, { nom: "Besoin", v: Math.round(besoin), c: "cout" }] },
    };
  }),
  petiteprime: fiche({ prime: 40, fixe: 30, commission: 0.15, sinistres: 0.6 }, [
    { id: "prime", nom: "Prime par an", min: 5, max: 300, pas: 5, lire: argent },
    { id: "fixe", nom: "Frais fixes par contrat", min: 0, max: 60, pas: 1, lire: argent },
    { id: "commission", nom: "Commission du vendeur", min: 0, max: 0.4, pas: 0.01, lire: (v) => pct(v, 0) },
    { id: "sinistres", nom: "Part rendue aux assurés", min: 0.05, max: 0.9, pas: 0.05, lire: (v) => pct(v, 0) },
  ], (v) => {
    const x = petitContrat(v.prime, v.fixe, v.commission, v.sinistres), vide = x.seuil === Infinity || x.seuil > 1e6;
    return {
      lignes: [
        { nom: "Rendu aux assurés", calcul: `${nb(v.prime)} × ${pct(v.sinistres, 0)}`, montant: argent(x.sinistres) },
        { nom: "Vendeur", calcul: `${nb(v.prime)} × ${pct(v.commission, 0)}`, montant: argent(x.commission) },
        { nom: "Reste à l'assureur", calcul: "après frais fixes", montant: argent(x.reste) },
        { nom: "Prime minimale", calcul: "frais fixes ÷ part qui reste", montant: vide ? "impossible" : argent(x.seuil), fort: true },
      ],
      phrase: vide ? "Commission et sinistres mangent **toute** la prime." : v.sinistres < 0.3 ? "Le contrat rend **moins de 30 %** aux assurés. Est-il encore utile ?" : x.reste < 0 ? "Chaque contrat **perd de l'argent**. Baissez d'abord les frais fixes." : "Le contrat **tient debout**. Pouvez-vous rendre davantage aux assurés ?",
    };
  }),
  choix: fiche({ supplement: 90, petite: 200, grande: 1000, chance: 0.05 }, [
    { id: "supplement", nom: "Supplément pour la petite franchise", min: 0, max: 400, pas: 5, lire: argent },
    { id: "petite", nom: "Petite franchise", min: 0, max: 1000, pas: 50, lire: argent },
    { id: "grande", nom: "Grande franchise", min: 100, max: 5000, pas: 100, lire: argent },
    { id: "chance", nom: "Chance de sinistre par an", min: 0.01, max: 0.5, pas: 0.01, lire: (v) => pct(v, 0) },
  ], (v) => {
    const x = choisirFranchise(v.supplement, v.petite, v.grande, v.chance), dix = v.supplement * 10;
    return {
      lignes: [
        { nom: "Ce que vaut la petite franchise", calcul: `${nb(Math.max(0, v.grande - v.petite))} × ${pct(v.chance, 0)}`, montant: argent(x.valeur) },
        { nom: "Prix de la tranquillité", calcul: "supplément − valeur", montant: argent(x.tranquillite), fort: true },
        { nom: "Suppléments sur dix ans", calcul: `${nb(v.supplement)} × 10`, montant: argent(dix) },
      ],
      phrase: v.grande <= v.petite ? "Les deux franchises sont **identiques ou inversées** : il n'y a pas de choix." : x.tranquillite <= 0 ? "En moyenne, la petite franchise est **une bonne affaire**." : x.equilibre > 1 ? "Même avec un sinistre **chaque année**, ce supplément serait trop cher." : `Équilibre : un sinistre **${pct(x.equilibre, 1)}** des années. Avez-vous ${argent(v.grande)} de côté ?`,
    };
  }),
  scenario: fiche({ prime: 900, moins: 0.6, plus: 0.5 }, [
    { id: "prime", nom: "Prime d'aujourd'hui", min: 200, max: 3000, pas: 50, lire: argent },
    { id: "moins", nom: "Accidents en moins", min: 0, max: 0.9, pas: 0.05, lire: (v) => pct(v, 0) },
    { id: "plus", nom: "Hausse du coût d'un accident", min: 0, max: 3, pas: 0.05, lire: (v) => pct(v, 0) },
  ], (v) => {
    const x = scenario(v.prime, v.moins, v.plus), e = x.prime / v.prime - 1;
    return {
      lignes: [
        { nom: "Accidents qui restent", calcul: `100 % − ${pct(v.moins, 0)}`, montant: pct(1 - v.moins, 0) },
        { nom: "Nouvelle prime", calcul: `× ${pct(1 - v.moins, 0)} × ${pct(1 + v.plus, 0)}`, montant: argent(x.prime), fort: true },
        { nom: "La prime ne bouge plus à", calcul: "hausse du coût", montant: `+ ${pct(x.equilibre, 0)}` },
      ],
      phrase: Math.abs(e) < 0.005 ? "La prime **ne bouge pas**, malgré la technologie." : e > 0 ? `La prime **monte** de ${pct(e, 0)} : les pièces coûtent plus que ce que la sécurité rapporte.` : `La prime **baisse** de ${pct(-e, 0)}.`,
      barres: { alt: "Prime avant et après.", unite: "DT", dec: 0, items: [{ nom: "Aujourd'hui", v: v.prime, c: "cie" }, { nom: "Demain", v: Math.round(x.prime), c: "prix" }] },
    };
  }),
  //SUITE
};
