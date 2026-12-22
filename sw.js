// Offline support. The whole app is one versioned set of files: a new version is downloaded
// completely before it replaces the old one, so files of two versions are never mixed.
// CACHE is written by `npm run stamp` from the content of ASSETS.
const CACHE = 'dowog-26617151d8';
const ASSETS = [
  './',
  'styles.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/data.js',
  'js/engine.js',
  'js/figure.js',
  'js/poses.js',
  'js/store.js',
  'js/measures.js',
  'js/sealed.js',
  'js/vault.js',
  'js/videos.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // `reload` bypasses the HTTP cache: the set must come from the server as it is now.
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Clips are streamed by the browser (range requests): not kept offline.
  if (request.headers.has('range') || url.pathname.includes('/videos/')) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const key = /\/(index\.html)?$/.test(url.pathname) ? './' : request;
      const cached = await cache.match(key, { ignoreSearch: true });
      if (cached) return cached;
      // The system may have emptied the cache: fill it again as files are asked for.
      const response = await fetch(request);
      if (response.ok) cache.put(key, response.clone());
      return response;
    }),
  );
});
