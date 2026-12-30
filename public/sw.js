// Guarda só a tela offline e o ícone. Nenhuma página nem dado financeiro vai para o cache.
const CACHE = "offline-v1";
const ARQUIVOS = ["/offline.html", "/icone.svg"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
  else if (new URL(e.request.url).pathname === "/icone.svg") e.respondWith(fetch(e.request).catch(() => caches.match("/icone.svg")));
});
