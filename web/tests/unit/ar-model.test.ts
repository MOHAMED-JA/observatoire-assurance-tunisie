import { describe, expect, it } from "vitest";
// @ts-expect-error pas de types publiés pour le validateur Khronos
import { validateBytes } from "gltf-validator";
import { buildGlb, cube, layoutBars, linear, type ArBar } from "@/lib/ar-model";

// DEMO-TEST : parts inventées pour les tests, jamais affichées sur le site
const bars: ArBar[] = Array.from({ length: 23 }, (_, i) => ({ key: `d${i}`, nom: `DEMO-TEST ${i + 1}`, part: 12 - i * 0.5, rang: i + 1, couleur: i % 2 ? "#162972" : "#fd951e" }));

describe("maquette 3D du marché (GLB)", () => {
  it("donne un fichier glTF 2.0 valide selon le validateur Khronos", async () => {
    const glb = buildGlb(bars, "DEMO-TEST");
    expect(new TextDecoder().decode(glb.subarray(0, 4))).toBe("glTF");
    expect(new DataView(glb.buffer).getUint32(8, true)).toBe(glb.byteLength);
    const report = await validateBytes(glb);
    expect(report.issues.numErrors).toBe(0);
    expect(report.issues.numWarnings).toBe(0);
    expect(report.info.meshCount ?? report.info.resources.length).toBeGreaterThan(0);
  });
  it("faces du cube tournées vers l'extérieur (sinon on voit l'intérieur des barres)", () => {
    const { pos, nor, idx } = cube();
    const v = (i: number) => [pos[3 * i]!, pos[3 * i + 1]!, pos[3 * i + 2]!];
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [v(idx[t]!), v(idx[t + 1]!), v(idx[t + 2]!)];
      const e1 = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], e2 = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
      const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      const k = 3 * idx[t]!;
      expect(n[0]! * nor[k]! + n[1]! * nor[k + 1]! + n[2]! * nor[k + 2]!).toBeGreaterThan(0);
    }
  });
  it("une barre par compagnie, hauteur proportionnelle à la part, rangées par rang", () => {
    const l = layoutBars(bars);
    expect(l.bars).toHaveLength(23);
    expect(l.bars[0]!.h).toBeCloseTo(0.2, 6);                       // la plus grande part : 20 cm
    expect(l.bars[1]!.h / l.bars[0]!.h).toBeCloseTo(11.5 / 12, 6);
    expect(l.bars[0]!.z).toBeGreaterThan(l.bars[6]!.z);             // la première rangée devant
    expect(l.width).toBeLessThan(0.45);                              // tient sur un bureau
  });
  it("convertit les couleurs en composantes linéaires", () => {
    expect(linear("#ffffff")).toEqual([1, 1, 1]);
    expect(linear("#000000")).toEqual([0, 0, 0]);
    expect(linear("#808080")[0]).toBeCloseTo(0.2159, 3);
  });
});
