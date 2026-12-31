/** Une valeur gardée sur l'appareil et partagée entre les blocs d'une page. `valider` rend une valeur sûre, quoi que contienne le stockage. */
export interface Memoire<T> { lire: () => T; vide: () => T; suivre: (f: () => void) => () => void; /** Faux si l'appareil a refusé d'enregistrer. */ poser: (x: T) => boolean }
export function memoire<T>(cle: string, vide: T, valider: (lu: unknown) => T): Memoire<T> {
  let etat: T | undefined;
  const suivent = new Set<() => void>();
  const relire = () => { etat = undefined; for (const f of suivent) f(); };
  // le livre se lit souvent dans plusieurs onglets : chacun reprend ce que l'autre vient d'écrire
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => { if (e.key === cle || e.key === null) relire(); });
    window.addEventListener("pageshow", (e) => { if (e.persisted) relire(); });
  }
  return {
    lire: () => {
      if (etat === undefined) try { etat = valider(JSON.parse(localStorage.getItem(cle) ?? "null")); } catch { etat = vide; }
      return etat;
    },
    vide: () => vide,
    suivre: (f) => { suivent.add(f); return () => { suivent.delete(f); }; },
    poser: (x) => {
      etat = x;
      let garde = true;
      try { localStorage.setItem(cle, JSON.stringify(x)); } catch { garde = false; /* la valeur dure le temps de la page */ }
      for (const f of suivent) f();
      return garde;
    },
  };
}
