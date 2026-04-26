// Money Heist v10 — Service Worker
const CACHE = 'mh-v10-2';

const PRECACHE = [
  'https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js',
  'https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js',
  'https://cdn.jsdelivr.net/npm/@babel/standalone@7/babel.min.js',
];

// Install: pre-cache React/Babel so app loads fast offline
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(PRECACHE).catch(() => {})) // ignore if CDN unreachable
      .then(() => self.skipWaiting())
  );
});

// Activate: delete old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch: network-first for live data, cache-first for static assets
self.addEventListener('fetch', e => {
  const url = e.request.url;

  // Always go to network for live trading data — never serve stale
  const isLive =
    url.includes('binaryws.com') ||
    url.includes('ws.derivws.com') ||
    url.includes('faireconomy.media') ||
    url.includes('yahoo') ||
    url.includes('twelve') ||
    url.startsWith('wss://');

  if (isLive) {
    e.respondWith(
      fetch(e.request).catch(() => new Response('', { status: 503 }))
    );
    return;
  }

  // Cache-first for CDN assets (React, fonts, etc.)
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200 && e.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => new Response('', { status: 503 }));
    })
  );
});
