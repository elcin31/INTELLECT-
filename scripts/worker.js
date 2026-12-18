const name = "intellect-__ID__",
  urls = __LIST__;
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(name).then((c) => c.addAll(urls))),
);
self.addEventListener("message", (e) => {
  if (e.data === "update") self.skipWaiting();
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("intellect-") && k !== name) await caches.delete(k);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    e.request.method !== "GET" ||
    !urls.includes(u.pathname) ||
    e.request.headers.has("RSC") ||
    (u.pathname === "/" && e.request.mode !== "navigate")
  )
    return;
  e.respondWith(
    caches
      .open(name)
      .then(async (c) => (await c.match(u.pathname)) || fetch(e.request)),
  );
});
