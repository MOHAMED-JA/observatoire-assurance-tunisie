/** Une valeur gardée sur l'appareil et partagée entre les blocs d'une page. `valider` rend une valeur sûre, quoi que contienne le stockage. */
export interface Memoire<T> { lire: () => T; vide: () => T; suivre: (f: () => void) => () => void; poser: (x: T) => void }
export function memoire<T>(cle: string, vide: T, valider: (lu: unknown) => T): Memoire<T> {
  let etat: T | undefined;
  const suivent = new Set<() => void>();
  return {
    lire: () => {
      if (etat === undefined) try { etat = valider(JSON.parse(localStorage.getItem(cle) ?? "null")); } catch { etat = vide; }
      return etat;
    },
    vide: () => vide,
    suivre: (f) => { suivent.add(f); return () => { suivent.delete(f); }; },
    poser: (x) => {
      etat = x;
      try { localStorage.setItem(cle, JSON.stringify(x)); } catch { /* stockage refusé : la valeur dure le temps de la page */ }
      for (const f of suivent) f();
    },
  };
}
