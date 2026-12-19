// Musique de la vidéo du mois, synthétisée par le code (aucun échantillon) : nappe, basse, arpège, percussions
// douces, et un impact à chaque changement de scène. Déterministe : même chronologie, même fichier.
const SR = 48000;

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
// la mineur – fa – do – sol (i–VI–III–VII), une mesure chacun
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Pistes stéréo Float32 (gauche, droite) de durée `total` secondes ; `hits` = instants des changements de scène. */
export function music(total, hits, bpm = 96) {
  const n = Math.ceil(total * SR), L = new Float32Array(n), R = new Float32Array(n);
  const beat = 60 / bpm, bar = beat * 4;
  const rand = rng(2026);
  const add = (i, l, r = l) => { if (i >= 0 && i < n) { L[i] += l; R[i] += r; } };
  const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

  // nappe : trois scies désaccordées par note, filtre passe-bas qui s'ouvre doucement
  let lpL = 0, lpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = Math.floor(t / bar), ch = CHORDS[b % 4], tb = t - b * bar;
    let l = 0, r = 0;
    for (const note of ch) {
      const f = midi(note);
      for (const [det, pan] of [[-0.12, 0.8], [0, 0.5], [0.12, 0.2]]) {
        const ph = (t * f * 2 ** (det / 12)) % 1, s = 2 * ph - 1;
        l += s * pan; r += s * (1 - pan);
      }
    }
    const fade = Math.min(1, tb / 0.35, (bar - tb) / 0.08 + 0.6);
    const cut = 0.035 + 0.03 * (0.5 + 0.5 * Math.sin(t * 0.4));
    lpL += cut * (l * fade - lpL); lpR += cut * (r * fade - lpR);
    add(i, lpL * 0.05, lpR * 0.05);
  }
  // basse : racine en croches, sinus + légère saturation
  for (let k = 0; k * beat / 2 < total; k++) {
    const t0 = k * beat / 2, b = Math.floor(t0 / bar), f = midi(CHORDS[b % 4][0] - 24);
    for (let j = 0; j < SR * beat * 0.45; j++) {
      const t = j / SR, s = Math.tanh(2 * Math.sin(2 * Math.PI * f * t)) * env(t, 0.005, 0.12);
      add(Math.floor(t0 * SR) + j, s * 0.11);
    }
  }
  // arpège en doubles croches (marimba douce), entre l'intro et la fin
  for (let k = 0; k * beat / 4 < total; k++) {
    const t0 = k * beat / 4;
    if (t0 < bar * 2 || t0 > total - bar * 1.5) continue;
    const b = Math.floor(t0 / bar), ch = CHORDS[b % 4], note = ch[[0, 1, 2, 1, 2, 0, 1, 2][k % 8]] + 12 + (k % 16 >= 12 ? 12 : 0);
    const f = midi(note), pan = 0.3 + 0.4 * ((k % 4) / 3);
    for (let j = 0; j < SR * 0.4; j++) {
      const t = j / SR, s = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env(t, 0.002, 0.09);
      add(Math.floor(t0 * SR) + j, s * 0.045 * pan, s * 0.045 * (1 - pan));
    }
  }
  // grosse caisse sur chaque temps, charleston sur les contretemps (après l'intro)
  for (let k = 0; k * beat < total - bar; k++) {
    const t0 = k * beat;
    if (t0 < bar) continue;
    for (let j = 0; j < SR * 0.3; j++) {
      const t = j / SR, f = 50 + 90 * Math.exp(-t * 30);
      add(Math.floor(t0 * SR) + j, Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) * 0.26);
    }
    for (let j = 0; j < SR * 0.05; j++) {
      const t = j / SR, s = (rand() * 2 - 1) * Math.exp(-t * 80) * 0.035;
      add(Math.floor((t0 + beat / 2) * SR) + j, s * 0.7, s);
    }
  }
  // impact + souffle à chaque changement de scène
  for (const h of hits) {
    let lp = 0;
    for (let j = 0; j < SR * 1.2; j++) {
      const t = j / SR, wn = rand() * 2 - 1;
      lp += 0.08 * (wn - lp);
      const boom = Math.sin(2 * Math.PI * (40 + 60 * Math.exp(-t * 12)) * t) * Math.exp(-t * 4) * 0.3;
      add(Math.floor(h * SR) + j, boom + lp * Math.exp(-t * 5) * 0.12);
    }
    for (let j = 0; j < SR * 0.6; j++) {   // souffle montant juste avant
      const t = j / SR, s = (rand() * 2 - 1) * (t / 0.6) ** 2 * 0.04;
      add(Math.floor((h - 0.6) * SR) + j, s, s * 0.8);
    }
  }
  // fondus d'entrée et de sortie
  for (let i = 0; i < n; i++) { const t = i / SR, g = Math.min(1, t / 1.2, (total - t) / 2.5); L[i] *= g; R[i] *= g; }
  return { sr: SR, L, R };
}

/** Écrit un WAV PCM 16 bits. */
export function wav(sr, channels) {
  const n = channels[0].length, c = channels.length, buf = Buffer.alloc(44 + n * c * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * c * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(c, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * c * 2, 28);
  buf.writeUInt16LE(c * 2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[k][i])) * 32767), 44 + (i * c + k) * 2);
  return buf;
}

/** Lit un WAV PCM 16 bits mono (sortie de Piper) : échantillons Float32 et fréquence. */
export function readWav(buf) {
  let off = 12, sr = 22050, ch = 1, data = null;
  while (off < buf.length) {
    const id = buf.toString("ascii", off, off + 4), size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") { ch = buf.readUInt16LE(off + 10); sr = buf.readUInt32LE(off + 12); }
    if (id === "data") { data = buf.subarray(off + 8, off + 8 + size); break; }
    off += 8 + size;
  }
  const n = Math.floor(data.length / 2 / ch), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = data.readInt16LE(i * ch * 2) / 32768;
  return { sr, samples: out };
}
