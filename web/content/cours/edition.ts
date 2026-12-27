/** Édition du cours : les chapitres, calculés une fois sur les données figées de donnees.json. */
import donnees from "./donnees.json";
import { lireMarche } from "@/lib/cours/marche";
import type { Chapitre } from "@/lib/cours/types";
import { CHAPITRES } from "./index";

/** Date des données, format AAAA-MM-JJ. */
export const EDITION = "2026-12-27";
export const PDF_COURS = "documents/cours-assurance-tunisie.pdf";
export const MARCHE = lireMarche((f) => {
  const d = (donnees as Record<string, unknown>)[f];
  if (!d) throw new Error(`Données absentes de l'édition : ${f}`);
  return d;
});
export const lireChapitre = (id: string): Chapitre => {
  const f = CHAPITRES[id];
  if (!f) throw new Error(`Chapitre inconnu : ${id}`);
  return f(MARCHE);
};
