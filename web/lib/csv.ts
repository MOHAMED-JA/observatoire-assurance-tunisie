// Export tabulaire : logique pure, partagée par les tableaux et testée unitairement.

export interface Cell {
  /** Valeur exportée (nombre brut ou texte). */
  raw: string | number | null;
  /** Texte affiché. */
  text: string;
  href?: string;
  /** Lien interne au site (pas de nouvel onglet). */
  internal?: boolean;
  /** Valeur cliquable (ex. preuve du calcul) et ce que fait le clic. */
  onClick?: () => void;
  hint?: string;
}

export interface Column {
  label: string;
  numeric?: boolean;
}

export function toCsv(columns: Column[], rows: Cell[][]): string {
  const esc = (v: string | number | null) => {
    const s = v === null ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // Séparateur « ; » et BOM UTF-8 : lecture directe par Excel en français et en arabe.
  return "﻿" + [columns.map((c) => esc(c.label)).join(";"), ...rows.map((r) => r.map((c) => esc(c.raw)).join(";"))].join("\r\n");
}
