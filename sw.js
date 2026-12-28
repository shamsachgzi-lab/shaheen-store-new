/* شاهین فروشگاه — د پرانیستلو لپاره خوندي آفلاین لومړیتوب */
const CACHE_NAME = "shaheen-store-v20";
const CORE_FILES = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith("shaheen-store-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const indexURL = new URL("./index.html", self.registration.scope).href;

      // د اپ اصلي پاڼه لومړی له خوندي Cache څخه پرانیزه؛
      // انټرنېټ یوازې هغه وخت وکاروه چې خوندي پاڼه موجوده نه وي.
      const savedPage =
        await cache.match(indexURL) ||
        await cache.match(request) ||
        await caches.match(indexURL);

      if (savedPage) return savedPage;

      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(indexURL, response.clone());
      }
      return response;
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
