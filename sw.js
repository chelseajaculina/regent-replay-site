// Service worker: the app opens instantly and works offline.
//  - App files (pages, scripts, styles, icons): cached on install; served from cache, refreshed in the background.
//  - Published data (data/*.json): always tried on the network first so new stats show up, with the last copy as the offline fallback.
// Bump VERSION when the files change shape so old caches are dropped.
const VERSION = "v12";
const SHELL = `rr-shell-${VERSION}`;
const DATA = `rr-data-${VERSION}`;
const FILES = ["./", "index.html", "manifest.webmanifest", "css/site.css", "js/app.js", "js/views.js", "js/model.js", "js/report.js", "js/stats.js", "js/court.js", "js/clips.js", "js/dom.js",
  "img/notre-dame-regents-basketball.png", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => ![SHELL, DATA].includes(key)).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return; // Drive clips and fonts go straight to the network
  if (url.pathname.includes("/data/")) {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone();
      if (response.ok) caches.open(DATA).then(cache => cache.put(request, copy));
      return response;
    }).catch(() => caches.match(request).then(hit => hit || new Response("{}", { status: 503, headers: { "Content-Type": "application/json" } }))));
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true }).then(hit => {
    const refresh = fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(SHELL).then(cache => cache.put(request, copy)); }
      return response;
    }).catch(() => hit);
    return hit || refresh;
  }));
});
