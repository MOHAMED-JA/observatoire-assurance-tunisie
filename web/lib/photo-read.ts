// Photo d'un document : lecture du texte dans le navigateur (Tesseract.js), la photo ne quitte jamais l'appareil.
import type { SiteLocale } from "./format";

export type DocLang = "fr" | "ar" | "en";
/** Un document arabe tunisien mêle souvent des mots et des chiffres latins : les deux modèles sont chargés. */
const MODELS: Record<DocLang, string[]> = { fr: ["fra"], ar: ["ara", "fra"], en: ["eng"] };
export const docLang = (l: SiteLocale): DocLang => l;
/** Côté le plus long de l'image lue : assez pour de petits caractères, sans épuiser la mémoire d'un téléphone. */
export const MAX_SIDE = 2400, MIN_SIDE = 1400;

export const targetScale = (w: number, h: number) => {
  const side = Math.max(w, h);
  return side > MAX_SIDE ? MAX_SIDE / side : side < MIN_SIDE ? Math.min(3, MIN_SIDE / side) : 1;
};

export interface PhotoWord { text: string; confidence: number }
export interface PhotoText { text: string; /** nombres lus avec peu de certitude, à relire en premier */ doubts: string[] }

const SURE = 80;
/** Texte prêt à relire : lignes vides et traits de tableau retirés, espaces des nombres conservés. */
export function cleanText(raw: string): string {
  return raw.split("\n").map((l) => l.replace(/[|¦_~]+/g, " ").replace(/[ \t]+/g, " ").trim()).filter((l) => /[\p{L}\p{N}]/u.test(l)).join("\n");
}
export const doubtful = (words: PhotoWord[]): string[] =>
  [...new Set(words.filter((w) => /[0-9٠-٩]/.test(w.text) && w.confidence < SURE).map((w) => w.text.replace(/^[^\p{N}]+|[^\p{N}%]+$/gu, "")).filter(Boolean))].slice(0, 12);

async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = targetScale(bmp.width, bmp.height), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d");
  if (!g) throw new Error("canvas");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Lit une photo ; `progress` va de 0 à 1 (téléchargement du moteur compris dans la première partie). */
export async function readPhoto(file: Blob, lang: DocLang, base: string, progress: (v: number) => void): Promise<PhotoText> {
  const image = await prepare(file);
  const { createWorker, OEM } = await import("tesseract.js");
  const dir = `${window.location.origin}${base}/ocr`;
  const worker = await createWorker(MODELS[lang], OEM.LSTM_ONLY, {
    workerPath: `${dir}/worker.min.js`, corePath: dir, langPath: dir, workerBlobURL: false,
    logger: (m) => progress(m.status === "recognizing text" ? 0.3 + 0.7 * m.progress : 0.3 * Math.min(1, m.progress)),
  });
  try {
    // résolution indiquée : le moteur n'a pas à l'estimer (ni à l'écrire dans la console)
    await worker.setParameters({ user_defined_dpi: "300" });
    const { data } = await worker.recognize(image, { rotateAuto: true }, { text: true, blocks: true });
    const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
    return { text: cleanText(data.text), doubts: doubtful(words) };
  } finally { await worker.terminate(); }
}
