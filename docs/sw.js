const CACHE_NAME = 'deutsch-cloze-v13';
const APP_ASSETS = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './fsrs.js',
  './adapt.js',
  './level.js',
  './translate.js',
  './fun.js',
  './companions.js',
  './ambient.js',
  './cards_codec.js',
  './cards.json',
  './topics.json',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
];
const IMAGE_ASSETS = [
  './img/char_honig.webp',
  './img/char_bombonig.webp',
  './img/char_corazonig.webp',
  './img/char_coconig.webp',
  './img/char_gemeinonig.webp',
  './img/char_squad.webp',
  './img/scene_juist.webp',
  './img/scene_almtal.webp',
  './img/scene_almtal_ski.webp',
  './img/scene_heide.webp',
  './img/scene_tretboot.webp',
  './img/scene_fidelio_pferde.webp',
  './img/scene_lutzhansa.webp',
  './img/scene_oldenburg_essen.webp',
  './img/scene_weihnachten_kamin.svg',
  './img/topic_grammatik.webp',
  './img/topic_alltag.webp',
  './img/topic_essen.webp',
  './img/topic_reisen.webp',
  './img/topic_arbeit.webp',
  './img/topic_menschen.webp',
  './img/topic_gesundheit.webp',
  './img/topic_freizeit.webp',
  './img/topic_natur.webp',
  './img/topic_deutschland.webp',
  './img/topic_ausdruecke.webp',
  './img/topic_gesellschaft.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(APP_ASSETS.map((a) => new Request(a, { cache: 'no-cache' })))
          .then(() => Promise.allSettled(IMAGE_ASSETS.map((img) => cache.add(new Request(img, { cache: 'no-cache' })))))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Cache-first with background refresh for WebP/SVG artwork (fast offline & snappy UI)
  if (url.pathname.includes('/img/') && (url.pathname.endsWith('.webp') || url.pathname.endsWith('.svg'))) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        const net = fetch(e.request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Network-first for HTML, JS modules, and JSON data so phone updates arrive immediately
  const cacheMode = (url.pathname.endsWith('cards.json') || url.pathname.endsWith('topics.json')) ? 'no-store' : 'no-cache';
  e.respondWith(
    fetch(e.request, { cache: cacheMode })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
