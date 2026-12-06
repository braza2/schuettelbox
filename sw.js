const SCOPE = self.registration.scope;
const CACHE_PREFIX = `schuettelbox:${SCOPE}:`;
const CACHE = `${CACHE_PREFIX}v1`;
const SHELL = [
  "./index.html",
  "./css/styles.css",
  "./js/app.js",
  "./js/compositions.js",
  "./js/renderer.js",
  "./js/rng.js",
  "./js/session.js",
  "./js/shuffle.js",
  "./js/storage.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

const indexUrl = new URL('./index.html', SCOPE).href;
const shellUrls = new Set(SHELL.map((file) => new URL(file, SCOPE).href));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...shellUrls].map((url) => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';

  const isEntry = request.mode === 'navigate' && (url.href === SCOPE || url.href === indexUrl);
  const cacheKey = isEntry ? indexUrl : url.href;
  if (!shellUrls.has(cacheKey)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(cacheKey)) ?? fetch(request);
  })());
});
