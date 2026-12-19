// Maquette 3D du marché pour la réalité augmentée : une barre par compagnie, de hauteur proportionnelle à sa part
// des primes (classement FTUSA), posée sur un socle de 40 cm environ. Écrite directement au format glTF binaire
// (GLB 2.0), sans bibliothèque : un cube unité partagé, mis à l'échelle et coloré pour chaque compagnie.

export interface ArBar { key: string; nom: string; part: number; rang: number; couleur: string }
export interface ArLayout { key: string; nom: string; part: number; rang: number; x: number; z: number; h: number; couleur: string }

const COLS = 6;
const SIZE = 0.036, GAP = 0.016;      // mètres : barre de 3,6 cm, 1,6 cm entre deux barres
const MAX_H = 0.2;                    // la plus grande part fait 20 cm de haut
const BASE_H = 0.008, MARGIN = 0.03;

/** Position des barres : par rang, 6 par rangée, la première rangée devant ; centrées sur l'origine. */
export function layoutBars(bars: ArBar[]): { bars: ArLayout[]; width: number; depth: number } {
  const sorted = [...bars].sort((a, b) => a.rang - b.rang);
  const max = Math.max(...sorted.map((b) => b.part), 1e-9);
  const rows = Math.ceil(sorted.length / COLS);
  const step = SIZE + GAP;
  const width = COLS * step - GAP, depth = rows * step - GAP;
  return {
    width: width + 2 * MARGIN, depth: depth + 2 * MARGIN,
    bars: sorted.map((b, i) => {
      const c = i % COLS, r = Math.floor(i / COLS);
      return { ...b, x: -width / 2 + SIZE / 2 + c * step, z: depth / 2 - SIZE / 2 - r * step, h: Math.max(0.002, (b.part / max) * MAX_H) };
    }),
  };
}

/** sRGB (#rrggbb) vers les composantes linéaires attendues par glTF. */
export function linear(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const v = m ? parseInt(m[1]!, 16) : 0x8a94a6;
  return [16, 8, 0].map((s) => {
    const c = ((v >> s) & 255) / 255;
    return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 10000) / 10000;
  }) as [number, number, number];
}

/** Cube unité posé sur le sol (y de 0 à 1, x et z de -0,5 à 0,5), 24 sommets pour des normales nettes. */
export function cube(): { pos: Float32Array; nor: Float32Array; idx: Uint16Array } {
  const faces: [number[], number[][]][] = [
    [[1, 0, 0], [[0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5], [0.5, 0, 0.5]]],
    [[-1, 0, 0], [[-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5], [-0.5, 0, -0.5]]],
    [[0, 1, 0], [[-0.5, 1, -0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5]]],
    [[0, -1, 0], [[-0.5, 0, 0.5], [-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5]]],
    [[0, 0, 1], [[0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], [-0.5, 0, 0.5]]],
    [[0, 0, -1], [[-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5], [0.5, 0, -0.5]]],
  ];
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  faces.forEach(([n, vs], f) => {
    for (const v of vs) { pos.push(...v); nor.push(...n); }
    const o = f * 4;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);   // sens trigonométrique vu de l'extérieur
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx) };
}

/** Fichier GLB : un nœud par compagnie (nommé d'après elle) et le socle. */
export function buildGlb(bars: ArBar[], title: string): Uint8Array {
  const lay = layoutBars(bars);
  const { pos, nor, idx } = cube();
  const bin = new Uint8Array(pos.byteLength + nor.byteLength + idx.byteLength + 2);
  bin.set(new Uint8Array(pos.buffer), 0);
  bin.set(new Uint8Array(nor.buffer), pos.byteLength);
  bin.set(new Uint8Array(idx.buffer), pos.byteLength + nor.byteLength);
  const binLen = Math.ceil((pos.byteLength + nor.byteLength + idx.byteLength) / 4) * 4;
  const materials = [
    { name: "socle", pbrMetallicRoughness: { baseColorFactor: [...linear("#dfe5ee"), 1], metallicFactor: 0, roughnessFactor: 0.85 } },
    ...lay.bars.map((b) => ({ name: b.nom, pbrMetallicRoughness: { baseColorFactor: [...linear(b.couleur), 1], metallicFactor: 0.1, roughnessFactor: 0.45 } })),
  ];
  const meshes = materials.map((m, i) => ({ name: m.name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: i }] }));
  const nodes = [
    { name: "socle", mesh: 0, translation: [0, 0, 0], scale: [lay.width, BASE_H, lay.depth] },
    ...lay.bars.map((b, i) => ({ name: `${b.rang}. ${b.nom}`, mesh: i + 1, translation: [b.x, BASE_H, b.z], scale: [SIZE, b.h, SIZE] })),
  ];
  const gltf = {
    asset: { version: "2.0", generator: "Observatoire Assurance Tunisie", extras: { title } },
    scene: 0, scenes: [{ name: title, nodes: nodes.map((_, i) => i) }], nodes, meshes, materials,
    buffers: [{ byteLength: binLen }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 },
      { buffer: 0, byteOffset: pos.byteLength, byteLength: nor.byteLength, target: 34962 },
      { buffer: 0, byteOffset: pos.byteLength + nor.byteLength, byteLength: idx.byteLength, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: "VEC3", min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] },
      { bufferView: 1, componentType: 5126, count: 24, type: "VEC3" },
      { bufferView: 2, componentType: 5123, count: 36, type: "SCALAR" },
    ],
  };
  let json = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonLen = Math.ceil(json.length / 4) * 4;
  const jsonPadded = new Uint8Array(jsonLen).fill(0x20);
  jsonPadded.set(json);
  json = jsonPadded;
  const total = 12 + 8 + jsonLen + 8 + binLen;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, 0x4e4f534a, true); out.set(json, 20);
  const o = 20 + jsonLen;
  dv.setUint32(o, binLen, true); dv.setUint32(o + 4, 0x004e4942, true); out.set(bin.subarray(0, binLen), o + 8);
  return out;
}

/** Point haut d'une barre (pour placer son étiquette dans la vue 3D), en mètres. */
export const barTop = (b: ArLayout) => [b.x, BASE_H + b.h + 0.012, b.z] as const;
