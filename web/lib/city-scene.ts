// Scène three.js de la ville (chargée à la demande, jamais sur les autres pages).
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FOOTPRINT, MAX_HEIGHT, PITCH, heightOf, walk, type City } from "./city";

export type Mode = "over" | "walk";
export interface SceneApi {
  setYear(values: Map<string, number>, animate: boolean): void;
  setMode(m: Mode): void;
  focus(key: string | null): void;
  /** marche : avance (1/-1) et rotation (1/-1), maintenues tant que la touche l'est */
  move(fwd: number, turn: number): void;
  enterVr(): Promise<void>;
  dispose(): void;
}
export interface SceneOptions {
  box: HTMLElement; canvas: HTMLCanvasElement; labels: HTMLElement; city: City; colors: Record<string, string>; dark: boolean; reduced: boolean;
  onPick(key: string | null): void; onVr(on: boolean): void;
}

/** Façade : fenêtres dessinées une fois, répétées selon la hauteur (décor, sans donnée). */
function facade(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#aeb9c9";
  for (let x = 0; x < 4; x++) g.fillRect(4 + x * 15, 16, 10, 34);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createScene(o: SceneOptions): SceneApi {
  const { city, box, canvas } = o;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.xr.enabled = true;
  const scene = new THREE.Scene();
  const sky = new THREE.Color(o.dark ? "#0b1530" : "#cfe0f5");
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, city.half * 5, city.half * 12);
  scene.add(new THREE.HemisphereLight(0xffffff, o.dark ? 0x1a2747 : 0x9aa7bb, o.dark ? 1.6 : 2.1));
  const sun = new THREE.DirectionalLight(0xfff4e0, o.dark ? 1.3 : 1.9);
  sun.position.set(city.half, city.half * 1.6, city.half * 0.7);
  scene.add(sun);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => { disposables.push(x); return x; };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); scene.add(mesh); return mesh; };
  // sol, rues et trottoirs
  add(keep(new THREE.PlaneGeometry(city.half * 30, city.half * 30).rotateX(-Math.PI / 2)), keep(new THREE.MeshLambertMaterial({ color: o.dark ? "#13213f" : "#b9cbb6" })), 0, -0.06, 0);
  add(keep(new THREE.PlaneGeometry(city.half * 2 + 4, city.half * 2 + 4).rotateX(-Math.PI / 2)), keep(new THREE.MeshLambertMaterial({ color: o.dark ? "#27324d" : "#7d8797" })), 0, 0, 0);
  const pave = keep(new THREE.BoxGeometry(FOOTPRINT + 1.6, 0.16, FOOTPRINT + 1.6));
  const paveMat = keep(new THREE.MeshLambertMaterial({ color: o.dark ? "#46536f" : "#d9dfe8" }));
  const base = keep(new THREE.BoxGeometry(FOOTPRINT, 1, FOOTPRINT).translate(0, 0.5, 0));
  const roof = keep(new THREE.BoxGeometry(FOOTPRINT * 1.04, 0.3, FOOTPRINT * 1.04));
  const windows = keep(facade());

  interface Tower { key: string; mesh: THREE.Mesh; top: THREE.Mesh; tex: THREE.Texture; mats: THREE.MeshLambertMaterial[]; h: number; target: number; label: HTMLElement; seen: boolean; x: number; z: number }
  const towers: Tower[] = city.lots.map((l) => {
    add(pave, paveMat, l.x, 0.08, l.z);
    const tex = keep(windows.clone());
    const color = o.colors[l.key] ?? (o.dark ? "#8b99b8" : "#5d6b85");
    const side = keep(new THREE.MeshLambertMaterial({ color, map: tex }));
    const plain = keep(new THREE.MeshLambertMaterial({ color }));
    const mesh = add(base, side, l.x, 0.16, l.z);
    mesh.userData.key = l.key;
    const top = add(roof, plain, l.x, 0, l.z);
    top.userData.key = l.key;
    const label = document.createElement("span");
    label.textContent = l.nom;
    label.className = "city-label";
    label.setAttribute("aria-hidden", "true");
    o.labels.append(label);
    return { key: l.key, mesh, top, tex, mats: [side, plain], h: 0, target: 0, label, seen: true, x: l.x, z: l.z };
  });
  const place = (t: Tower) => {
    const on = t.h > 0.02;
    t.mesh.visible = t.top.visible = on;
    if (!on) return;
    t.mesh.scale.y = t.h;
    t.top.position.y = 0.16 + t.h + 0.15;
    t.tex.repeat.set(1, Math.max(1, Math.round(t.h / 1.1)));
  };

  // caméra : sur un support déplaçable (marche et casque)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, city.half * 20);
  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = !o.reduced;
  orbit.maxPolarAngle = Math.PI / 2 - 0.05;
  orbit.minDistance = 8;
  orbit.maxDistance = city.half * 7;
  orbit.enablePan = false;
  let mode: Mode = "over", yaw = 0, pitch = 0.12, fwd = 0, turn = 0, w = 1, h = 1, vr = false;
  let goal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  let picked: string | null = null;
  const overview = () => ({ pos: new THREE.Vector3(city.half * 1.5, MAX_HEIGHT * 1.05, city.half * 1.9).multiplyScalar(w < 640 ? 1.75 : 1.3), target: new THREE.Vector3(0, MAX_HEIGHT * 0.4, 0) });
  const walkStart = () => rig.position.set(PITCH / 2, 0, city.half - 0.5);

  const resize = () => {
    w = Math.max(1, box.clientWidth); h = Math.max(1, box.clientHeight);
    if (renderer.xr.isPresenting) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();
  { const v = overview(); camera.position.copy(v.pos); orbit.target.copy(v.target); }
  const ro = new ResizeObserver(resize);
  ro.observe(box);

  // toucher un immeuble ; un glissement n'est pas un choix
  const ray = new THREE.Raycaster();
  let down: { x: number; y: number; lx: number; ly: number } | null = null;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; goal = null; if (mode === "walk") canvas.setPointerCapture(e.pointerId); };
  const onMove = (e: PointerEvent) => {
    if (!down || mode !== "walk") return;
    yaw += (e.clientX - down.lx) * 0.005; pitch = Math.max(-0.6, Math.min(1.2, pitch + (e.clientY - down.ly) * 0.004));
    down.lx = e.clientX; down.ly = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    const d = down; down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(towers.filter((t) => t.mesh.visible).flatMap((t) => [t.mesh, t.top]), false)[0];
    o.onPick((hit?.object.userData.key as string | undefined) ?? null);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);

  const step = (forward: number, angle: number, dt: number) => {
    const dist = forward * 9 * dt;
    const to: [number, number] = [rig.position.x - Math.sin(angle) * dist, rig.position.z - Math.cos(angle) * dist];
    const [x, z] = walk([rig.position.x, rig.position.z], to, towers.filter((t) => t.mesh.visible), city.half + 1);
    rig.position.x = x; rig.position.z = z;
  };
  const dir = new THREE.Vector3(), v3 = new THREE.Vector3();
  let prev = performance.now(), visible = true;
  const io = new IntersectionObserver((e) => { visible = e.at(-1)!.isIntersecting; });
  io.observe(box);

  // un nom n'est écrit que si son immeuble est vraiment visible (rien devant lui)
  const eye = new THREE.Vector3();
  const anchor = (t: Tower) => v3.set(t.x, mode === "walk" ? Math.min(0.16 + t.h * 0.6, 5) : 0.16 + t.h + 0.9, t.z);
  const look = () => {
    const solid = towers.filter((t) => t.mesh.visible).flatMap((t) => [t.mesh, t.top]);
    camera.getWorldPosition(eye);
    for (const t of towers) {
      if (!t.mesh.visible) continue;
      dir.copy(anchor(t)).sub(eye);
      const far = dir.length();
      ray.set(eye, dir.normalize());
      const hit = ray.intersectObjects(solid, false)[0];
      t.seen = !hit || hit.distance > far || hit.object.userData.key === t.key;
    }
  };
  const drawLabels = () => {
    const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const list = towers.map((t) => {
      if (!t.mesh.visible) return { t, ok: false, x: 0, y: 0, d: 0 };
      anchor(t).project(camera);
      return { t, ok: (picked ? t.key === picked : t.seen) && v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1, x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h, d: t.key === picked ? -1 : mode === "walk" ? camera.getWorldPosition(dir).distanceTo(t.mesh.position) : -t.h };
    }).sort((a, b) => (mode === "walk" ? a.d - b.d : a.t.key === picked ? -1 : b.t.key === picked ? 1 : a.d - b.d));
    let n = 0;
    const max = w < 640 ? 6 : 14;
    for (const l of list) {
      const hw = (l.t.label.textContent!.length * 6.4) / 2 + 6;
      const b = { x0: l.x - hw, x1: l.x + hw, y0: l.y - 20, y1: l.y };
      const show = l.ok && !vr && n < max && b.x0 > 0 && b.x1 < w && b.y0 > 0 && !placed.some((q) => b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0);
      l.t.label.style.display = show ? "" : "none";
      if (!show) continue;
      n++; placed.push(b);
      l.t.label.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -100%)`;
    }
  };

  let snapped = 0, frame = 0;
  renderer.setAnimationLoop((now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now;
    if (!visible && !vr) return;
    const ease = 1 - Math.pow(0.004, dt);
    for (const t of towers) if (t.h !== t.target) { t.h += (t.target - t.h) * ease; if (Math.abs(t.target - t.h) < 0.01) t.h = t.target; place(t); }
    if (vr) {
      camera.getWorldDirection(dir);
      const heading = Math.atan2(-dir.x, -dir.z);
      for (const s of renderer.xr.getSession()?.inputSources ?? []) {
        const ax = s.gamepad?.axes; if (!ax) continue;
        const x = ax[2] ?? ax[0] ?? 0, y = ax[3] ?? ax[1] ?? 0;
        // rotation par crans de 30°, plus confortable qu'une rotation continue
        if (s.handedness === "right") { if (Math.abs(x) > 0.7 && now - snapped > 350) { rig.rotation.y -= Math.sign(x) * Math.PI / 6; snapped = now; } }
        else if (Math.abs(y) > 0.2) step(-y * 0.6, heading, dt);
      }
    } else if (mode === "walk") {
      yaw += turn * 1.5 * dt;
      if (fwd) step(fwd, yaw, dt);
      camera.position.set(0, 1.7, 0);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
    } else {
      if (goal) {
        const k = o.reduced ? 1 : ease * 0.7;
        camera.position.lerp(goal.pos, k); orbit.target.lerp(goal.target, k);
        if (camera.position.distanceTo(goal.pos) < 0.1) goal = null;
      }
      orbit.update();
    }
    renderer.render(scene, camera);
    if (!vr) { if (frame++ % 8 === 0 && !picked) look(); drawLabels(); }
  });

  const setMode = (m: Mode) => {
    mode = m; goal = null; fwd = turn = 0;
    orbit.enabled = m === "over";
    rig.rotation.y = 0;
    if (m === "walk") { walkStart(); yaw = 0.12; pitch = 0.16; camera.fov = 65; }
    else { rig.position.set(0, 0, 0); camera.fov = 50; const v = overview(); camera.position.copy(v.pos); orbit.target.copy(v.target); }
    camera.updateProjectionMatrix();
  };
  const onEnd = () => { vr = false; rig.rotation.y = 0; resize(); setMode("over"); o.onVr(false); };
  renderer.xr.addEventListener("sessionend", onEnd);

  return {
    setYear(values, animate) {
      for (const t of towers) { t.target = heightOf(values.get(t.key) ?? 0, city.max); if (!animate || o.reduced) t.h = t.target; place(t); }
    },
    setMode,
    focus(key) {
      picked = key;
      // les autres immeubles deviennent translucides : celui choisi se voit même au milieu de la ville
      for (const t of towers) for (const m of t.mats) {
        const faded = key !== null && t.key !== key;
        if (m.transparent !== faded) { m.transparent = faded; m.needsUpdate = true; }
        m.opacity = faded ? 0.16 : 1; m.depthWrite = !faded;
      }
      const t = towers.find((x) => x.key === key);
      if (!t) { if (mode === "over") goal = overview(); return; }
      if (mode === "over") goal = { target: new THREE.Vector3(t.x, t.target * 0.5, t.z), pos: new THREE.Vector3(t.x + 24, t.target + 16, t.z + 38) };
    },
    move(f, r) { fwd = f; turn = r; },
    async enterVr() {
      const xr = (navigator as unknown as { xr: { requestSession(m: string, o: object): Promise<unknown> } }).xr;
      const session = await xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] });
      setMode("walk");
      vr = true;
      for (const t of towers) t.label.style.display = "none";
      await renderer.xr.setSession(session as Parameters<typeof renderer.xr.setSession>[0]);
      o.onVr(true);
    },
    dispose() {
      renderer.xr.removeEventListener("sessionend", onEnd);
      void renderer.xr.getSession()?.end();
      renderer.setAnimationLoop(null);
      ro.disconnect(); io.disconnect(); orbit.dispose();
      canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp);
      towers.forEach((t) => t.label.remove());
      disposables.forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
