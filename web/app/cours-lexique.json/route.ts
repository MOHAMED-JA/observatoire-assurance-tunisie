// Lexique, index des textes de loi et parties du livre, pour la recherche (chargé à la première saisie).
import { termesDuLivre, textesDuLivre } from "@/content/cours/lexique";
import { PLAN, numero } from "@/content/cours/plan";
import { typo } from "@/lib/cours/typo";

export const dynamic = "force-static";
export const GET = () => Response.json({
  termes: termesDuLivre(), textes: textesDuLivre(),
  parties: PLAN.map((p) => ({ titre: typo(p.titre), de: numero(p.chapitres[0]!.id), a: numero(p.chapitres.at(-1)!.id) })),
});
