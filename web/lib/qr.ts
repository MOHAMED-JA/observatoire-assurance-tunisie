import qrcode from "qrcode-generator";

/** Marge blanche exigée autour du code (norme ISO 18004 : 4 modules). */
export const QUIET = 4;
/** Grille du QR code (vrai : module noir), correction d'erreur moyenne ; null si l'adresse ne tient pas. */
export function qrGrid(text: string): boolean[][] | null {
  try {
    const q = qrcode(0, "M");
    // les lettres accentuées ou arabes d'une adresse sont déjà écrites en %XX
    q.addData(encodeURI(decodeURI(text)));
    q.make();
    const n = q.getModuleCount();
    return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
  } catch { return null; }
}
/** Tracé SVG d'une grille, un module = une unité. */
export const qrPath = (g: boolean[][]) => g.flatMap((row, r) => row.map((on, c) => (on ? `M${c + QUIET} ${r + QUIET}h1v1h-1z` : ""))).join("");
