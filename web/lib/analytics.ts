// Mesure d'audience GoatCounter (sans cookie, sans donnée personnelle). Le code du compte n'est pas un secret : il
// figure dans toute page qui compte les visites.
export const GOATCOUNTER_CODE = "oat-tunisie";
export const GOATCOUNTER_ORIGIN = `https://${GOATCOUNTER_CODE}.goatcounter.com`;
export const GOATCOUNTER_SCRIPT = "https://gc.zgo.at/count.js";
// total public du site (option « Allow adding visitor counts on your website » activée sur le compte)
export const VISITS_URL = `${GOATCOUNTER_ORIGIN}/counter/TOTAL.json`;
// date de mise en service du compteur : le total ne couvre que les visites depuis ce jour
export const VISITS_SINCE = "2026-12-08";

/** Nombre lu dans la réponse du compteur (« 1 234 », « 1,234 » selon le format du service), sinon null. */
export function parseVisits(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = (payload as { count?: unknown }).count;
  if (typeof raw === "number") return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : null;
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : null;
}
