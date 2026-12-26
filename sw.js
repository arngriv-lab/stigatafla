// Lætur appið opnast án nets. Hver útgáfa er sótt í heilu lagi og afgreidd úr einu afriti,
// svo skrár úr ólíkum útgáfum blandist aldrei. HÆKKA ÞARF VERSION við hverja breytingu á appinu.
// Forskeytið skiptir máli: önnur öpp á sama léni geta átt sín eigin afrit.
const VERSION = "v5";
const PREFIX = "stigatafla-";
const CACHE = PREFIX + VERSION;
const SHELL = ["./", "style.css", "app.js", "logic.js", "store.js", "kinds.js", "yatzy.js", "xlsx.js", "export.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then(c => c.match(req.mode === "navigate" ? "./" : req))
    .then(hit => hit || fetch(req)));
});
