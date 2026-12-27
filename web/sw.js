/* Service worker: keeps the game's files so it starts at once and works
   offline. The build puts its version and a hash of the files in CACHE, so
   each build gets its own cache; a new one waits until the launcher (not a
   running game) tells it to take over, then the old cache is deleted. Game
   files and saves are in IndexedDB, not here. */

const CACHE = '1oom-web-@VERSION@-@BUILD_ID@';
const FILES = [
  './',
  '1oom.js',
  '1oom.wasm',
  'TimGM6mb.sf2',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((k) => k.startsWith('1oom-web-') && k !== CACHE)
      .map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* the launcher, with or without index.html and ?arg= debug options */
  const nav = req.mode === 'navigate';
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(nav ? './' : req, { ignoreSearch: nav }))
    .then((hit) => hit || fetch(req)));
});
