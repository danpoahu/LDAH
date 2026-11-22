// Service Worker for LDAH Progressive Web App — LIVE
const CACHE_NAME = 'ldah-v33';   // 2026-11-22 hide hidden drafts (active:false) in the app
// prev:   // 2026-11-14 consent forms download on the screening request Mahalo screen
const urlsToCache = [
  './',
  './index.html',
  './events.html',
  './faq.html',
  './volunteer.html',
  './howtohelp.html',
  './members-preview.html',
  './contact.html',
  './resources.html',
  './install.html',
  './whoweare.html',
  './whatwedo.html',
  './readiness.html',
  './specialed.html',
  './military.html',
  './pacific.html',
  './community.html',
  './site-theme.css',
  './js/app-shell.js',
  './accessibility.js',
  './logo_blue.png',
  './styles.css',
  './analytics-tracker.js',
  './logo_transparent.png',
  './background.png',
  './icon-192.png',
  './icon-512.png'
];

// Install event - cache resources, tolerate individual 404s
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      // addAll fails atomically on any 404, so cache one-by-one with tolerance
      return Promise.all(urlsToCache.map(url =>
        cache.add(url).catch(err => console.warn('SW skip', url, err.message))
      ));
    })
  );
});

// Fetch event:
//   HTML (navigation/document requests) — network-first so freshly-pushed STAGE always wins.
//   Everything else — stale-while-revalidate.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const isHTML = req.mode === 'navigate' || req.destination === 'document' ||
                 (req.url.endsWith('.html') || req.url.endsWith('/'));
  if (isHTML) {
    event.respondWith(
      fetch(req).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return networkResponse;
      }).catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      const fetchPromise = fetch(req).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return networkResponse;
      }).catch(() => {});
      return cachedResponse || fetchPromise;
    })
  );
});

// Activate event - clean up old caches and take control
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});
