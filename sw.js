/* STUDY SMART study-pages PWA: keeps every file for offline use.
   VERSION is replaced by tools/build_study_pwa.py with a hash of the content, so a
   new build installs a fresh cache and the page offers a reload. */
"use strict";
const VERSION = "72af77ac6858";
const CACHE = `ss-study-${VERSION}`;
const FILES = ["./", "index.html", "content.json", "sanitize.js", "manifest.json",
  "vendor/marked.min.js", "vendor/mermaid.min.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("ss-study-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === "navigate") {                    // the app is one page: always serve it
      return (await cache.match("index.html")) || fetch(req);
    }
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});
