import Link from "next/link";
import { NB_CHAPITRES, numero, PLAN } from "@/content/cours/plan";
import { typo } from "@/lib/cours/typo";

/** Tous les chapitres. `lien` donne l'adresse d'un chapitre. */
export function PlanCours({ lien }: { lien: (id: string) => string }) {
  return (
    <section className="c-plan" lang="fr" dir="ltr" id="plan" aria-labelledby="plan-titre">
      <h2 id="plan-titre">Les {NB_CHAPITRES} chapitres du cours</h2>
      <p>{typo("Quatre parties, à lire dans l'ordre ou au besoin. Chaque chapitre a ses exemples, ses exercices corrigés et ses sources.")}</p>
      {PLAN.map((p, i) => (
        <section key={p.titre} className="c-partie-plan">
          <h3>{typo(`Partie ${i + 1} : ${p.titre}`)}</h3>
          <p>{typo(p.x)}</p>
          <ol>
            {p.chapitres.map((c) => (
              <li key={c.id}>
                <span>{numero(c.id)}</span>
                <div>
                  <h4><Link href={lien(c.id)}>{typo(c.titre)}</Link></h4>
                  <p>{typo(c.x)}</p>
                  {c.calculs && <p>{typo(`Calculs : ${c.calculs}.`)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}
