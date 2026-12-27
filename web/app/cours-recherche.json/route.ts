// Texte du cours, section par section, pour la recherche par mots-clés (chargé à la première saisie).
import { indexCours } from "@/content/cours/recherche";

export const dynamic = "force-static";
export const GET = () => Response.json(indexCours());
