const name = "intellect-__ID__",
  urls = __LIST__;
// An open tab still imports lazy chunks by their previous content hashes.
const chunk = /^\/_next\/static\/chunks\/[\w-]+[.-][a-f0-9]{16}\.js$/;
async function olderBuilds() {
  const keys = await caches.keys();
  // CacheStorage lists keys in creation order. Exclude any installing build.
  return keys
    .slice(0, Math.max(0, keys.indexOf(name)))
    .filter((k) => k.startsWith("intellect-"));
}
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(name).then((c) => c.addAll(urls))),
);
self.addEventListener("message", (e) => {
  if (e.data === "update") self.skipWaiting();
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      const old = await olderBuilds();
      if (
        old.length &&
        (await clients.matchAll({ type: "window", includeUncontrolled: true }))
          .length
      ) {
        const previous = await caches.open(old.pop());
        for (const request of await previous.keys()) {
          const path = new URL(request.url).pathname;
          if (!chunk.test(path) || urls.includes(path))
            await previous.delete(request);
        }
      }
      for (const k of old) await caches.delete(k);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    e.request.method !== "GET" ||
    e.request.headers.has("RSC") ||
    (u.pathname === "/" && e.request.mode !== "navigate")
  )
    return;
  if (!urls.includes(u.pathname)) {
    if (!chunk.test(u.pathname)) return;
    e.respondWith(
      (async () => {
        const previous = (await olderBuilds()).pop();
        const cached =
          previous && (await caches.match(u.pathname, { cacheName: previous }));
        return cached || fetch(e.request);
      })(),
    );
    return;
  }
  e.respondWith(
    caches
      .open(name)
      .then(async (c) => (await c.match(u.pathname)) || fetch(e.request)),
  );
});
