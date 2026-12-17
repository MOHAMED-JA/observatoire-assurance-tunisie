// Données telles que publiées à une date (N6) : lecture de millesimes.json (collecteur). Chaque série
// (indicateur, société, période) garde toutes ses versions ; la valeur « au JJ/MM/AAAA » est la dernière version
// dont la date officielle de publication est antérieure ou égale à ce jour.
import { periodKey } from "./format";

/** [date de publication AAAA-MM-JJ, valeur, indice du document ou null, page ou null] */
export type Version = [string, string, number | null, number | null];

export interface Millesimes {
  methode: string;
  depuis: string | null;
  jusqu_a: string | null;
  indicateurs: { code: string; fr: string; ar: string; unite: string }[];
  documents: string[];
  series: Record<string, Version[]>;
  nb_revisions: number;
}

export interface Ligne {
  periode: string;
  /** Version publiée à la date choisie ; null si la valeur n'était pas encore publiée. */
  aDate: Version | null;
  actuelle: Version;
  /** La valeur publiée à la date a été corrigée depuis. */
  corrigee: boolean;
  versions: Version[];
}

export interface Correction {
  code: string;
  companyId: number;
  periode: string;
  avant: Version;
  apres: Version;
}

const cle = (code: string, companyId: number, periode: string) => `${code}|${companyId}|${periode}`;

export function parseCle(k: string): { code: string; companyId: number; periode: string } {
  const [code, c, periode] = k.split("|");
  return { code: code!, companyId: Number(c), periode: periode! };
}

/** Dernière version publiée au plus tard le jour `date` (AAAA-MM-JJ). */
export function versionA(versions: Version[], date: string): Version | null {
  let out: Version | null = null;
  for (const v of versions) if (v[0] <= date) out = v;
  return out;
}

/** Sociétés qui ont au moins une série pour l'indicateur. */
export function societes(m: Millesimes, code: string): number[] {
  const ids = new Set<number>();
  for (const k of Object.keys(m.series)) {
    const p = parseCle(k);
    if (p.code === code) ids.add(p.companyId);
  }
  return [...ids].sort((a, b) => a - b);
}

/** Tableau d'une société pour un indicateur, de la période la plus récente à la plus ancienne. */
export function lignes(m: Millesimes, code: string, companyId: number, date: string): Ligne[] {
  const out: Ligne[] = [];
  const prefix = `${code}|${companyId}|`;
  for (const [k, versions] of Object.entries(m.series)) {
    if (!k.startsWith(prefix) || !versions.length) continue;
    const aDate = versionA(versions, date);
    const actuelle = versions[versions.length - 1]!;
    out.push({ periode: k.slice(prefix.length), aDate, actuelle, corrigee: aDate !== null && aDate[1] !== actuelle[1], versions });
  }
  return out.sort((a, b) => periodKey(b.periode) - periodKey(a.periode));
}

/** Toutes les corrections (ancienne → nouvelle version), de la plus récente à la plus ancienne. */
export function corrections(m: Millesimes): Correction[] {
  const out: Correction[] = [];
  for (const [k, versions] of Object.entries(m.series)) {
    const p = parseCle(k);
    for (let i = 1; i < versions.length; i++) {
      out.push({ code: p.code, companyId: p.companyId, periode: p.periode, avant: versions[i - 1]!, apres: versions[i]! });
    }
  }
  return out.sort((a, b) => b.apres[0].localeCompare(a.apres[0]) || periodKey(b.periode) - periodKey(a.periode));
}

/** Date proposée à l'ouverture : la veille de la correction la plus récente, pour qu'un écart soit visible. */
export function dateParDefaut(m: Millesimes): string | null {
  const c = corrections(m)[0];
  if (!c) return m.jusqu_a;
  const d = new Date(`${c.apres[0]}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Valeur en millions de dinars selon l'unité publiée (kTND ou TND). */
export function enMDT(valeur: string, unite: string): number {
  const n = Number(valeur);
  return unite === "kTND" ? n / 1000 : unite === "TND" ? n / 1e6 : n;
}

export { cle as cleSerie };
