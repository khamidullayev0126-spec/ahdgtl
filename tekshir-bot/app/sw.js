// Tekshir — service worker: ilova internet sekin yoki yo'q bo'lsa ham ochiladi.
// Tekshiruvning o'zi (/api/check) hech qachon keshlanmaydi.
const VERSION = "tekshir-v3";   // v3 — ingliz tili
// engine.js va yordam.js keshda — tekshiruv va yordam bo'limlari internetsiz ham ishlaydi (iPhone ham)
const SHELL = ["/", "/maslahatlar.js", "/engine.js", "/yordam.js", "/manifest.webmanifest", "/icon-180.png", "/icon-192.png", "/icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname.startsWith("/telegram/")) return;
  // Avval internetdan (yangi versiya), bo'lmasa — keshdan
  e.respondWith(fetch(e.request).then(r => { if (r.ok && u.pathname !== "/share") { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("/"))));
});
