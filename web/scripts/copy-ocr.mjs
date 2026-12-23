// Copie le moteur de lecture d'images Tesseract.js (licence Apache 2.0) et ses modèles français, arabe et anglais dans
// public/ocr/ avant la construction : le détecteur de faux chiffres lit une photo dans le navigateur, sans service tiers.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const mods = join(dirname(fileURLToPath(import.meta.url)), "..", "node_modules");
const dst = join(mods, "..", "public", "ocr");
mkdirSync(dst, { recursive: true });
copyFileSync(join(mods, "tesseract.js", "dist", "worker.min.js"), join(dst, "worker.min.js"));
// trois variantes : le navigateur ne télécharge que celle qu'il sait exécuter
for (const v of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) copyFileSync(join(mods, "tesseract.js-core", `tesseract-core-${v}.wasm.js`), join(dst, `tesseract-core-${v}.wasm.js`));
for (const l of ["fra", "ara", "eng"]) copyFileSync(join(mods, "@tesseract.js-data", l, "4.0.0_best_int", `${l}.traineddata.gz`), join(dst, `${l}.traineddata.gz`));
console.log("Tesseract.js copié dans public/ocr/");
