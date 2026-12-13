const C = "salome15-v3";
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/img/invitacion.jpg", "/img/icon-192.png", "/fonts/GreatVibes.ttf",
  ...Array.from({ length: 15 }, (_, i) => `/img/mini-${String(i + 1).padStart(2, "0")}.jpg`)];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/") || u.pathname.startsWith("/audio/")) return;
  if (u.origin === location.origin && u.pathname.startsWith("/img/")) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res; })));
    return;
  }
  e.respondWith(fetch(e.request).then(res => { if (u.origin === location.origin) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request).then(r => r || caches.match("/index.html"))));
});
