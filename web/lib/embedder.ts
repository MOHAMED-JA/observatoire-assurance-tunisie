// Modèle « de sens » exécuté dans le navigateur (recherche par le sens, compréhension avancée du copilote).
// Un seul chargement par visite ; ensuite le navigateur le garde en cache.
import { SEMANTIC_MODEL } from "./semantic";

export type Embed = (text: string) => Promise<Float32Array>;
let loading: Promise<Embed> | null = null;
let listeners: ((percent: number) => void)[] = [];

/** Télécharge (ou relit du cache) le modèle ; `onProgress` reçoit le pourcentage. Un échec n'est pas gardé. */
export function loadEmbedder(onProgress?: (percent: number) => void): Promise<Embed> {
  if (onProgress) listeners.push(onProgress);
  loading ??= (async () => {
    const { pipeline, env } = await import("@huggingface/transformers");
    env.allowLocalModels = false;
    const files = new Map<string, [number, number]>();
    const extractor = await pipeline("feature-extraction", SEMANTIC_MODEL, {
      dtype: "q8",
      progress_callback: (e: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (e.status !== "progress" || !e.file) return;
        files.set(e.file, [e.loaded ?? 0, e.total ?? 0]);
        let a = 0, b = 0;
        for (const [l, tot] of files.values()) { a += l; b += tot; }
        if (b) listeners.forEach((f) => f(Math.round((a / b) * 100)));
      },
    });
    return async (text: string) => (await extractor(`query: ${text}`, { pooling: "mean", normalize: true })).data as Float32Array;
  })();
  loading.catch(() => { loading = null; }).finally(() => { listeners = []; });
  return loading;
}
