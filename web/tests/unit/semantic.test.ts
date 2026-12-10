import { describe, expect, it } from "vitest";
import { SemVectors, cleanText, closeness, topK, type SemIndex, type SemPassage } from "@/lib/semantic";

// DEMO-TEST : petits vecteurs construits pour le test.
function pack(vectors: number[][], dim: number): ArrayBuffer {
  const buf = new ArrayBuffer(vectors.length * (4 + dim));
  const view = new DataView(buf);
  const ints = new Int8Array(buf);
  vectors.forEach((v, k) => {
    const scale = Math.max(...v.map(Math.abs)) / 127 || 1;
    view.setFloat32(k * (4 + dim), scale, true);
    v.forEach((x, d) => { ints[k * (4 + dim) + 4 + d] = Math.round(x / scale); });
  });
  return buf;
}

const passages: SemPassage[] = [
  ["r", "loi-a", "fr", 1, 0, 10, "h1"],
  ["r", "loi-a", "fr", 1, 10, 10, "h2"],   // même bloc que le précédent
  ["r", "loi-b", "ar", 3, 0, 10, "h3"],
  ["p", "cga-2024", "fr", 12, 0, 10, "h4"],
];
const index: SemIndex = { modele: "test", dim: 3, nb: 4, genere_le: "2026-12-10", passages };
const vec = new SemVectors(pack([[1, 0, 0], [0.9, 0.1, 0], [0, 1, 0], [0.6, 0.8, 0]], 3), 3);

describe("recherche par le sens", () => {
  it("décode les vecteurs quantifiés", () => {
    expect(vec.n).toBe(4);
    expect(vec.dot(0, [1, 0, 0])).toBeCloseTo(1, 2);
    expect(vec.dot(2, [1, 0, 0])).toBeCloseTo(0, 2);
  });

  it("classe par proximité, un seul passage par bloc", () => {
    const hits = topK(vec, index, [1, 0, 0], 10);
    expect(hits.map((h) => h.passage[6])).toEqual(["h1", "h4", "h3"]);
  });

  it("filtre par type", () => {
    const hits = topK(vec, index, [0, 1, 0], 10, (p) => p[0] === "p");
    expect(hits.map((h) => h.passage[1])).toEqual(["cga-2024"]);
  });

  it("proximité affichée bornée entre 0 et 100", () => {
    expect(closeness(0.5)).toBe(0);
    expect(closeness(0.99)).toBe(100);
    expect(closeness(0.835)).toBe(50);
    expect(cleanText("Art. 1 ........ page\n\n 2")).toBe("Art. 1 … page 2");
  });
});
