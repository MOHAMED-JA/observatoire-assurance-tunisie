import { autoParVehicule } from "@/lib/cours/auto";
import type { Chapitre } from "@/lib/cours/types";
import type { Marche } from "@/lib/cours/marche";
import { chapitre5 } from "./ch05";
import { utilite } from "./ch01";
import { risque } from "./ch02";
import { acteurs } from "./ch03";
import { contrat } from "./ch04";
import { sinistre } from "./ch06";
import { droit } from "./ch07";
import { auto } from "./ch08";
import { sante } from "./ch09";
import { incendie } from "./ch10";
import { transport } from "./ch11";
import { vie } from "./ch12";
import { takaful } from "./ch13";
import { distribution } from "./ch14";
import { reassurance } from "./ch15";
import { provisions } from "./ch16";
import { placements } from "./ch17";
import { comptabilite } from "./ch18";
import { comptes } from "./ch19";
import { ratios } from "./ch20";
import { solvabilite } from "./ch21";
import { conformite } from "./ch22";
import { fraude } from "./fraude";
import { numerique } from "./numerique";
import { marche } from "./ch23";
import { maghreb } from "./ch24";
import { climat } from "./climat";
import { metiers } from "./ch25";
import { responsabilites } from "./responsabilites";
import { emprunteur } from "./emprunteur";
import { habitation } from "./habitation";
import { voyage } from "./voyage";
import { accidentsvie } from "./accidentsvie";
import { protectionjuridique } from "./protectionjuridique";
import { handicap } from "./handicap";
import { etapesvie } from "./etapesvie";
import { frontieres } from "./frontieres";
import { accidentstravail } from "./accidentstravail";
import { prevoyance } from "./prevoyance";
import { dirigeants } from "./dirigeants";
import { machines } from "./machines";
import { navires } from "./navires";
import { avions } from "./avions";
import { caution } from "./caution";
import { pme } from "./pme";
import { activites } from "./activites";
import { expert } from "./expert";
import { corporel } from "./corporel";
import { recours } from "./recours";
import { proces } from "./proces";
import { jurisprudence } from "./jurisprudence";
import { sinistregeant } from "./sinistregeant";
import { negocier } from "./negocier";
import { ouvriragence } from "./ouvriragence";
import { marketing } from "./marketing";
import { banqueassurance } from "./banqueassurance";
import { appeloffres } from "./appeloffres";
import { accueil } from "./accueil";
import { creercompagnie } from "./creercompagnie";
import { gouvernance } from "./gouvernance";
import { equipes } from "./equipes";
import { systemes } from "./systemes";
import { fiscalite } from "./fiscalite";
import { fusion } from "./fusion";
import { reassurance2 } from "./reassurance2";
import { probabilites } from "./probabilites";
import { tableur } from "./tableur";
import { takaful2 } from "./takaful2";
import { monde } from "./monde";
import { micro } from "./micro";
import { ethique } from "./ethique";
import { demain } from "./demain";
import { produit } from "./produit";
import { grandrisque } from "./grandrisque";
import { actuariat } from "./actuariat";
import { valorisation } from "./valorisation";
import { risques } from "./risques";
import { histoire } from "./histoire";
import { examen } from "./examen";

/** Chapitres rédigés. Chacun reçoit les données de l'édition (donnees.json) : ses phrases commentent ces chiffres-là, elles ne doivent donc pas suivre la collecte. */
export const CHAPITRES: Record<string, (m: Marche) => Chapitre> = {
  utilite, risque, acteurs, contrat,
  prime: (m) => chapitre5(autoParVehicule(m.auto)),
  sinistre, droit,
  auto,
  sante,
  incendie,
  responsabilites,
  transport,
  vie,
  emprunteur,
  takaful,
  habitation,
  voyage,
  accidentsvie,
  protectionjuridique,
  handicap,
  etapesvie,
  frontieres,
  accidentstravail,
  prevoyance,
  dirigeants,
  machines,
  navires,
  avions,
  caution,
  pme,
  activites,
  expert,
  corporel,
  recours,
  proces,
  jurisprudence,
  sinistregeant,
  negocier,
  ouvriragence,
  marketing,
  banqueassurance,
  appeloffres,
  accueil,
  distribution,
  produit,
  reassurance,
  grandrisque,
  provisions,
  actuariat,
  placements,
  comptabilite,
  comptes,
  ratios,
  solvabilite,
  risques,
  valorisation,
  conformite,
  fraude,
  numerique,
  creercompagnie,
  gouvernance,
  equipes,
  systemes,
  fiscalite,
  fusion,
  reassurance2,
  probabilites,
  tableur,
  takaful2,
  monde,
  micro,
  ethique,
  demain,
  histoire,
  marche,
  maghreb,
  climat,
  metiers,
  examen: (m) => examen(m, (id) => CHAPITRES[id]!(m)),
};
