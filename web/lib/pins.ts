// Tableau de bord personnel : épingles gardées sur l'appareil (localStorage), jamais envoyées ailleurs.
// Deux sortes d'épingles : une société (carte de chiffres clés) ou une vue du site (adresse avec ses filtres).

export type Pin =
  | { kind: "company"; id: number; at: string }
  | { kind: "view"; path: string; title: string; at: string };

export const PINS_KEY = "oat-pins";
export const PINS_MAX = 40;
const EVENT = "oat-pins-change";

export const pinKey = (p: Pin) => (p.kind === "company" ? `c:${p.id}` : `v:${p.path}`);

/** Adresse d'une vue sans préfixe de publication ni langue : « compagnies/5/?onglet=x » (la même vue dans l'autre langue). */
export function viewPath(pathname: string, search: string, base = ""): string {
  let p = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  p = p.replace(/^\/(fr|ar|en)(\/|$)/, "").replace(/^\//, "");
  return `${p}${search}`;
}

/** Épingles valides seulement (données abîmées ou d'une autre version ignorées), sans doublon, au plus PINS_MAX. */
export function sanitize(raw: unknown): Pin[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Pin[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const at = typeof o.at === "string" ? o.at : new Date(0).toISOString();
    let pin: Pin | null = null;
    if (o.kind === "company" && Number.isInteger(o.id) && (o.id as number) > 0) pin = { kind: "company", id: o.id as number, at };
    else if (o.kind === "view" && typeof o.path === "string" && !/^[a-z]+:|^\/\//i.test(o.path) && o.path.length < 500)
      pin = { kind: "view", path: o.path.replace(/^\/+/, ""), title: typeof o.title === "string" ? o.title.slice(0, 200) : o.path, at };
    if (!pin || seen.has(pinKey(pin))) continue;
    seen.add(pinKey(pin));
    out.push(pin);
    if (out.length >= PINS_MAX) break;
  }
  return out;
}

export function hasPin(pins: Pin[], key: string): boolean {
  return pins.some((p) => pinKey(p) === key);
}

/** Ajoute en tête (la plus récente d'abord) ; sans effet si déjà épinglée ou si la limite est atteinte. */
export function addPin(pins: Pin[], pin: Pin): Pin[] {
  if (hasPin(pins, pinKey(pin)) || pins.length >= PINS_MAX) return pins;
  return [pin, ...pins];
}

export function removePin(pins: Pin[], key: string): Pin[] {
  return pins.filter((p) => pinKey(p) !== key);
}

/** Déplace une épingle d'un cran parmi celles de même sorte (-1 : vers le haut, +1 : vers le bas). */
export function movePin(pins: Pin[], key: string, delta: -1 | 1): Pin[] {
  const i = pins.findIndex((p) => pinKey(p) === key);
  if (i < 0) return pins;
  let j = i + delta;
  while (j >= 0 && j < pins.length && pins[j]!.kind !== pins[i]!.kind) j += delta;
  if (j < 0 || j >= pins.length) return pins;
  const next = [...pins];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/** Fusion d'un fichier importé : les épingles déjà présentes gardent leur place, les nouvelles s'ajoutent à la fin. */
export function mergePins(current: Pin[], imported: unknown): Pin[] {
  const incoming = sanitize(Array.isArray(imported) ? imported : (imported as { pins?: unknown } | null)?.pins);
  return sanitize([...current, ...incoming]);
}

// ---- stockage (navigateur) ----

export function readPins(): Pin[] {
  try { return sanitize(JSON.parse(localStorage.getItem(PINS_KEY) ?? "[]")); } catch { return []; }
}

export function writePins(pins: Pin[]): boolean {
  try {
    localStorage.setItem(PINS_KEY, JSON.stringify(sanitize(pins)));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch { return false; }
}

let cache: { raw: string | null; pins: Pin[] } = { raw: null, pins: [] };
/** Instantané stable pour useSyncExternalStore (même tableau tant que le stockage n'a pas changé). */
export function pinsSnapshot(): Pin[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(PINS_KEY); } catch { /* stockage indisponible */ }
  if (raw !== cache.raw) cache = { raw, pins: readPins() };
  return cache.pins;
}
const EMPTY: Pin[] = [];
export const pinsServerSnapshot = () => EMPTY;

export function subscribePins(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key === PINS_KEY) cb(); };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", onStorage); };
}
