/** Calculs partagés par les chapitres « L'entreprise » et leurs simulateurs. */

/** Taux retenu pour la rente d'accident du travail : moitié jusqu'à 50 %, une fois et demie au-delà (loi n° 94-28, article 42). */
export const tauxUtile = (t: number): number => (t <= 50 ? t / 2 : 25 + (t - 50) * 1.5);

/** Capital formé par un versement annuel en fin d'année. */
export const capitaliser = (versement: number, taux: number, ans: number): number => (taux ? (versement * ((1 + taux) ** ans - 1)) / taux : versement * ans);
