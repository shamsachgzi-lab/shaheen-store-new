/* شاهین فروشگاه — نسخه ۲۴: خوندي پاڼه ژر ښکاره کړه، تازه نسخه شاته واخله */
const CACHE_NAME = "shaheen-store-v24";
const APP_INDEX = new URL("./index.html", self.registration.scope);
const CORE_FILES = ["./index.html", "./manifest.webmanifest"];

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
      keys.filter(key => key.startsWith("shaheen-store-") && key !== CACHE_NAME)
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
    const appRoot = new URL("./", self.registration.scope);
    const isAppPage = url.pathname === appRoot.pathname || url.pathname === APP_INDEX.pathname;
    if (!isAppPage) { event.respondWith(fetch(request)); return; }

    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(APP_INDEX.href);
      const refresh = fetch(request, { cache: "no-store" }).then(async response => {
        if (response && response.ok) await cache.put(APP_INDEX.href, response.clone());
        return response;
      });
      if (saved) {
        event.waitUntil(refresh.catch(() => {}));
        return saved;
      }
      return refresh;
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
