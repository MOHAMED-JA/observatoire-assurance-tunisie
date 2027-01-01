// Questions du jour du Grand Livre, dans l'ordre où elles sont posées (chargé après l'affichage de l'onglet Cours).
import { questionsDuJour } from "@/content/cours/jour";

export const dynamic = "force-static";
export const GET = () => Response.json(questionsDuJour());
