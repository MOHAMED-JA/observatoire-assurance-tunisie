// Vidéo du mois : fabrique une vidéo 16:9 d'environ trois minutes et demie à partir du site construit (out/).
//  1. lit le scénario calculé par le site (/video/scenario.json : chiffres FTUSA, BCT, INS, publications du mois) ;
//  2. capture de vraies pages du site (1920×1080) ;
//  3. voix off française avec Piper (modèle libre fr_FR-tom-medium, chemin dans PIPER_MODEL) ;
//  4. dessine chaque image dans video/studio.html (canevas), musique synthétisée par video/music.mjs ;
//  5. assemble avec ffmpeg (voix au-dessus de la musique, -14 LUFS).
// Sorties : public/videos/video-AAAA-MM.{json,jpg,vtt,txt} (enregistrées avec le site) et video-out/video-AAAA-MM.mp4
// (publié dans une version GitHub par le workflow « Vidéo du mois », puis copié dans le site à la publication).
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { music, readWav, wav } from "../video/music.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const port = Number(process.env.VIDEO_PORT ?? 4397);
const FPS = Number(process.env.VIDEO_FPS ?? 30);
const PIPER = process.env.PIPER_BIN ?? "piper";
const MODEL = process.env.PIPER_MODEL;
if (!MODEL) throw new Error("PIPER_MODEL : chemin du modèle de voix Piper (fr_FR-tom-medium.onnx)");
// durée minimale (s) par type de scène ; une phrase plus longue allonge la scène
const MIN = { intro: 4.4, sommaire: 5, primes: 8, barres: 8, fiche: 8.5, tuiles: 7.5, carte: 7.5, lignes: 7.5, liste: 7, decouvrir: 6.5, outro: 6 };
const LEAD = 0.5, TAIL = 0.7;

const tmp = mkdtempSync(join(tmpdir(), "video-mois-"));
const studioDir = join(out, "_studio");
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: ["pipe", "inherit", "inherit"], ...opts });
  if (r.status !== 0) throw new Error(`${cmd} a échoué (${r.status})`);
};

// studio servi avec le site : polices du site (fontsource), logo, page de dessin
mkdirSync(studioDir, { recursive: true });
for (const f of ["studio.html", "studio.js", "logo.svg"]) copyFileSync(join(root, "video", f), join(studioDir, f));
copyFileSync(join(root, "lib", "tunisia-map.json"), join(studioDir, "tunisia-map.json"));
copyFileSync(join(root, "node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2"), join(studioDir, "unbounded.woff2"));
copyFileSync(join(root, "node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2"), join(studioDir, "plex-400.woff2"));
copyFileSync(join(root, "node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2"), join(studioDir, "plex-600.woff2"));

const server = spawn(process.execPath, [join(root, "scripts", "serve.mjs"), out, String(port)], { stdio: "ignore" });
const site = `http://localhost:${port}`;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`${site}/fr/`)).ok) break; } catch { /* serveur pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const sc = await (await fetch(`${site}/video/scenario.json`)).json();
  const name = `video-${sc.mois}`;
  console.log(`${sc.titre} : ${sc.scenes.length} scènes`);

  // 1. voix off, scène par scène
  const voices = sc.scenes.map((s, i) => {
    const f = join(tmp, `voix-${i}.wav`);
    run(PIPER, ["-m", MODEL, "-f", f, "--length-scale", "0.94", "--sentence-silence", "0.2"], { input: s.voix });
    return readWav(readFileSync(f));
  });

  // 2. chronologie : chaque scène dure au moins MIN, et assez pour sa phrase
  let t = 0;
  const scenes = sc.scenes.map((s, i) => {
    const vd = voices[i].samples.length / voices[i].sr;
    const dur = Math.max(MIN[s.type] ?? 6, LEAD + vd + TAIL);
    const e = { id: s.id, index: i, start: t, dur, voice: { start: t + LEAD, dur: vd } };
    t += dur;
    return e;
  });
  const total = t;
  // sous-titres : phrases puis morceaux de 80 caractères au plus, minutés au prorata des caractères
  const cues = [];
  for (const s of scenes) {
    const txt = sc.scenes[s.index].texte;
    const chunks = txt.split(/(?<=[.!?:])\s+/).filter(Boolean).flatMap((p) => {
      if (p.length <= 80) return [p];
      const words = p.split(" "), parts = [];
      let cur = "";
      for (const w of words) { if ((cur + " " + w).trim().length > 80) { parts.push(cur.trim()); cur = w; } else cur += " " + w; }
      if (cur.trim()) parts.push(cur.trim());
      return parts;
    });
    const chars = chunks.reduce((a, c) => a + c.length, 0);
    let c0 = s.voice.start;
    for (const c of chunks) { const d = (c.length / chars) * s.voice.dur; cues.push({ start: c0, end: c0 + d, text: c }); c0 += d; }
  }

  // 3. voix complète (Piper : mono) placée sur la chronologie
  const vsr = voices[0].sr, vtrack = new Float32Array(Math.ceil(total * vsr));
  scenes.forEach((s, i) => vtrack.set(voices[i].samples.subarray(0, vtrack.length - Math.floor(s.voice.start * vsr)), Math.floor(s.voice.start * vsr)));
  writeFileSync(join(tmp, "voix.wav"), wav(vsr, [vtrack]));
  const m = music(total, scenes.slice(1).map((s) => s.start));
  writeFileSync(join(tmp, "musique.wav"), wav(m.sr, [m.L, m.R]));

  // 4. images : captures réelles, puis rendu image par image
  const browser = await chromium.launch();
  const caps = [];
  {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1240 }, deviceScaleFactor: 1.4, colorScheme: "dark" });
    for (const c of sc.captures) {
      await page.goto(`${site}${c.path}`, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: "*{animation:none!important;transition:none!important} [data-testid=tab-bar]{display:none!important}" });
      await page.waitForTimeout(1500);
      const f = join(studioDir, `capture-${c.id}.jpg`);
      await page.screenshot({ path: f, type: "jpeg", quality: 88 });
      caps.push({ id: c.id, src: `capture-${c.id}.jpg` });
    }
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${site}/_studio/studio.html`);
  await page.evaluate(([s, tl]) => { window.SC = s; window.TL = tl; }, [sc, { scenes, cues, total, subtitles: true }]);
  await page.evaluate((c) => window.loadAssets(c), caps);
  const canvas = page.locator("#c");

  const silent = join(tmp, "images.mp4");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-r", String(FPS), silent], { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.round(total * FPS);
  const started = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate((x) => window.renderAt(x), f / FPS);
    const jpg = await canvas.screenshot({ type: "jpeg", quality: 92 });
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % (FPS * 10) === 0) console.log(`image ${f}/${frames} (${Math.round((Date.now() - started) / 1000)} s)`);
  }
  ff.stdin.end();
  await new Promise((ok, ko) => ff.on("close", (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg ${c}`)))));
  // miniature : le titre de l'intro, sans sous-titre
  await page.evaluate(([x, tl]) => { window.TL = tl; window.renderAt(x); }, [Math.min(2.6, scenes[0].dur - 0.8), { scenes, cues: [], total, subtitles: false }]);
  const pubDir = join(root, "public", "videos");
  mkdirSync(pubDir, { recursive: true });
  await canvas.screenshot({ path: join(pubDir, `${name}.jpg`), type: "jpeg", quality: 82 });
  await browser.close();

  // 5. son : voix nette au-dessus de la musique (compression par la voix), puis -14 LUFS
  const mp4Dir = join(root, "video-out");
  mkdirSync(mp4Dir, { recursive: true });
  const mp4 = join(mp4Dir, `${name}.mp4`);
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-i", join(tmp, "musique.wav"), "-i", join(tmp, "voix.wav"), "-filter_complex",
    "[2:a]aresample=48000,highpass=f=80,acompressor=threshold=0.1:ratio=3:attack=5:release=120,volume=1.6,asplit=2[v][vk];" +
    "[1:a][vk]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350[mu];" +
    "[mu][v]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]",
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", mp4]);

  // sous-titres, texte de la voix off, fiche de la vidéo
  const ts = (x) => new Date(Math.round(x * 1000)).toISOString().slice(11, 23);
  writeFileSync(join(pubDir, `${name}.vtt`), "WEBVTT\n\n" + cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join("\n"));
  writeFileSync(join(pubDir, `${name}.txt`), `${sc.titre}\n\n${sc.scenes.map((s) => s.texte).join("\n\n")}\n\nSources :\n${sc.sources.map((s) => `- ${s.libelle} : ${s.url}`).join("\n")}\n`);
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:format=size", "-of", "json", mp4], { encoding: "utf8" });
  const fmt = JSON.parse(probe.stdout).format;
  writeFileSync(join(pubDir, `${name}.json`), JSON.stringify({
    mois: sc.mois, libelle: sc.libelle, titre: sc.titre, genere_le: sc.genere_le, periode: sc.periode,
    duree_s: Math.round(Number(fmt.duration) * 10) / 10, taille_o: Number(fmt.size), fichier: `${name}.mp4`,
    voix: sc.scenes.map((s) => s.texte), chapitres: scenes.map((s) => ({ debut_s: Math.round(s.start * 10) / 10, titre: sc.scenes[s.index].chapitre })), sources: sc.sources,
  }, null, 2) + "\n");
  console.log(`${mp4} : ${Math.round(Number(fmt.duration))} s, ${(Number(fmt.size) / 1e6).toFixed(1)} Mo`);
} finally {
  server.kill();
  rmSync(studioDir, { recursive: true, force: true });
  rmSync(tmp, { recursive: true, force: true });
}
