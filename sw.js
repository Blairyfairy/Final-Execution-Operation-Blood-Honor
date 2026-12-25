/* GitHub Pages-friendly offline shell, relative to the repository's own scope. */
"use strict";
const PREFIX = "blood-honor-shell:" + self.registration.scope + ":";
const CACHE = PREFIX + "v1.7.0";
const FILES = [
  "./", "./index.html", "./style.css", "./src/campaign.js", "./src/game.js",
  "./src/audio.js", "./src/app-shell.js", "./manifest.webmanifest", "./favicon.ico",
  "./favicon-16x16.png", "./favicon-32x32.png", "./favicon-48x48.png",
  "./apple-touch-icon.png", "./assets/icons/command-crest.png",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png",
  "./assets/icons/maskable-512.png", "./assets/mission-plan.png",
  "./assets/fusion-underscore.mp3", "./assets/battle-score.mp3",
  "./assets/sfx/alert.mp3", "./assets/sfx/blaster.mp3", "./assets/sfx/boost.mp3", "./assets/sfx/boss.mp3", "./assets/sfx/click.mp3", "./assets/sfx/cloak.mp3", "./assets/sfx/detonation.mp3", "./assets/sfx/explosion.mp3", "./assets/sfx/gate.mp3", "./assets/sfx/hostile.mp3", "./assets/sfx/impact.mp3", "./assets/sfx/missile.mp3", "./assets/sfx/pickup.mp3", "./assets/sfx/pulse.mp3", "./assets/sfx/victory.mp3"
];
const URLS = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
async function cachedRange(request, cache) {
  const resource = await cache.match(request.url);
  if (!resource) return fetch(request);
  const bytes = await resource.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!match || (!match[1] && !match[2])) return resource;
  const length = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  if (start >= length || start > end || start < 0) {
    return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + length}});
  }
  return new Response(bytes.slice(start, end + 1), {
    status:206, headers:{
      "Content-Type": resource.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + length,
      "Content-Length": String(end-start+1), "Accept-Ranges":"bytes"
    }
  });
}
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || !URLS.has(url.href)) return;
  if (request.headers.has("range")) {
    event.respondWith(caches.open(CACHE).then(cache => cachedRange(request, cache)));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request.url)) || (await cache.match(new URL("./index.html", self.registration.scope).href));
    }));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => {
    return (await cache.match(request)) || fetch(request);
  }));
});
