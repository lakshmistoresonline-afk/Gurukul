/**
 * GURUKUL AI — Adaptive Offline Progressive Web App (PWA) Service Worker
 * Caches core app shell assets, static JSON curriculum files, concept maps, and master video links.
 */

const CACHE_NAME = 'gurukul-ai-v1.3.0';

const PRECACHE_ASSETS = [
  '/',
  '/curriculum',
  '/tutor',
  '/practice',
  '/subjects',
  '/manifest.json',
  '/illustrations/chapter_overview.svg',
  '/illustrations/science_plant_growth.svg',
  '/illustrations/maths_fraction_learning.svg',
  '/illustrations/vocabulary_cards.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('PWA Pre-cache partial warning:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Always bypass Service Worker for Next.js internal static JavaScript chunks to prevent ChunkLoadError
  if (url.pathname.includes('/_next/')) {
    return;
  }

  // Network-first strategy for ProcessedContent JSONs and masterVideoLinks.json with cache fallback
  if (url.pathname.includes('/ProcessedContent/') || url.pathname.includes('masterVideoLinks.json') || url.pathname.includes('/assets/images/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const resClone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return res;
        })
        .catch(() => {
          return caches.match(req).then((cachedRes) => {
            if (cachedRes) return cachedRes;
            return new Response(JSON.stringify({ error: 'Offline - Cached content available' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' }
            });
          });
        })
    );
    return;
  }

  // Stale-while-revalidate strategy for App Shell
  event.respondWith(
    caches.match(req).then((cachedRes) => {
      const fetchPromise = fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200 && req.method === 'GET') {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
        .catch(() => cachedRes);

      return cachedRes || fetchPromise;
    })
  );
});
