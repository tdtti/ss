const CACHE_NAME = 'tdtti-news-v5';
const PRECACHE_ASSETS = [
    './',
    './manifest.json',
    './logo%20192.png',
    './logo%20512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => Promise.all(
                PRECACHE_ASSETS.map((url) => cache.add(url).catch(() => {}))
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const reqUrl = new URL(event.request.url);

    // Network-first for page navigations
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
                    return response;
                })
                .catch(() => caches.match(event.request).then((res) => res || caches.match('./')))
        );
        return;
    }

    // Cache-first fallback for local PWA assets (manifest & icons)
    if (reqUrl.origin === self.location.origin &&
        (reqUrl.pathname.endsWith('/manifest.json') ||
         reqUrl.pathname.endsWith('.png'))) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                return cached || fetch(event.request).then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
                    }
                    return response;
                });
            })
        );
    }
});
