/* PawRecord web/PWA service worker.
   Navigation network-first hai taaki naya version turant mile,
   hashed assets cache-first hain taaki app offline bhi khule.
   User data yahan nahi rehta, wo browser local storage me hai. */
const CACHE = 'pawrecord-web-v0.1.3-2';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './paw-icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;


  // Photos/icons GitHub par text (.b64) roop me hain; yahan asli image banti hai.
  if (/\.(jpg|jpeg|png)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request.url + '.b64')
          .then((r) => r.text())
          .then((b64) => {
            const bin = atob(b64.trim());
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const type = /\.png$/i.test(url.pathname) ? 'image/png' : 'image/jpeg';
            const response = new Response(bytes, { headers: { 'Content-Type': type } });
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return response;
          });
      })
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
