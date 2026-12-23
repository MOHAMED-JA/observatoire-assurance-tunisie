// Service worker de l'Observatoire : le site reste consultable hors connexion (pages déjà visitées).
// Pages : réseau d'abord (données du jour), mémoire de l'appareil en secours.
// Fichiers à nom unique (_next/static, images, polices) : mémoire d'abord, mise à jour en arrière-plan.
// Tout le reste (données JSON, pages lues lors d'une navigation interne « .txt ») : réseau d'abord,
// sinon une page déjà visitée garderait son ancienne mise en forme.
const VERSION = "oat-v3";
const SCOPE = new URL(self.registration.scope).pathname; // « / » ou « /observatoire-assurance-tunisie/ »
const START = [`${SCOPE}fr/`, `${SCOPE}ar/`, `${SCOPE}en/`, `${SCOPE}manifest.webmanifest`, `${SCOPE}icon-192.png`];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(START)).catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  // moteur SQL (≈ 36 Mo) : laissé au cache HTTP du navigateur, jamais retéléchargé en arrière-plan
  if (url.pathname.startsWith(`${SCOPE}duckdb/`)) return;
  if (url.pathname.startsWith(`${SCOPE}ocr/`)) return;
  // numéro de version du site : toujours lu sur le serveur (carte « Nouvelle version disponible »)
  if (url.pathname === `${SCOPE}version.json`) return;
  // vidéos et maquettes 3D : lues par morceaux (requêtes Range) ou volumineuses, laissées au navigateur
  if (/\.(mp4|glb)$/.test(url.pathname)) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true }))
      ?? (await caches.match(`${SCOPE}${url.pathname.slice(SCOPE.length).startsWith("ar") ? "ar" : "fr"}/`))
      ?? Response.error()));
    return;
  }

  const immutable = url.pathname.startsWith(`${SCOPE}_next/static/`) || /\.(png|svg|jpe?g|webp|ico|woff2)$/.test(url.pathname);
  if (!immutable) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req)) ?? Response.error()));
    return;
  }

  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit ?? Response.error());
    return hit ?? net;
  }));
});
