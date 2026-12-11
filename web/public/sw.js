// Service worker de l'Observatoire : le site reste consultable hors connexion (pages déjà visitées).
// Pages : réseau d'abord (données du jour), mémoire de l'appareil en secours.
// Fichiers statiques (_next/static, logos, textes) : mémoire d'abord, mise à jour en arrière-plan.
const VERSION = "oat-v1";
const SCOPE = new URL(self.registration.scope).pathname; // « / » ou « /observatoire-assurance-tunisie/ »
const START = [`${SCOPE}fr/`, `${SCOPE}ar/`, `${SCOPE}manifest.webmanifest`, `${SCOPE}icon-192.png`];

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

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true }))
      ?? (await caches.match(`${SCOPE}${url.pathname.slice(SCOPE.length).startsWith("ar") ? "ar" : "fr"}/`))
      ?? Response.error()));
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
