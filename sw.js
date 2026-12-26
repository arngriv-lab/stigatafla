// Lætur appið opnast án nets. Sækir nýjustu útgáfu ef net er til staðar, annars afritið.
// Forskeytið skiptir máli: önnur öpp á sama léni geta átt sín eigin afrit.
const PREFIX = "stigatafla-";
const CACHE = PREFIX + "v1";
const SHELL = ["./", "style.css", "app.js", "logic.js", "store.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === "navigate" ? "./" : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(async res => { if (res.ok) await cache.put(key, res.clone()); return res; });
    net.catch(() => {});
    const hit = await cache.match(key);
    if (!hit) return net;
    // Lélegt samband má ekki tefja opnun
    const slow = new Promise(r => setTimeout(r, 2500, hit));
    return Promise.race([net.catch(() => hit), slow]);
  })());
});
