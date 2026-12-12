/* Cache offline (PWA): o jogo funciona sem internet depois da primeira visita. */
const CACHE = 'arenaki-v1';
const FILES = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png',
  './js/sprites.js', './js/characters.js', './js/fx.js', './js/audio.js', './js/input.js', './js/stage.js',
  './js/fighter.js', './js/shots.js', './js/ai.js', './js/battle.js', './js/menus.js', './js/main.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });
