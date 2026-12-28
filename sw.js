const CACHE = 'msp-obby-v17';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './js/game.js',
  './manifest.webmanifest',
  './vendor/three.module.js',
  './vendor/three.core.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './audio/meme-oh-my-gawd.mp3',
  './audio/meme-omg.mp3',
  './audio/meme-omg-2.mp3',
  './audio/meme-what-the-hell.mp3',
  './audio/meme-wat-da.mp3',
  './audio/meme-trigger.mp3',
  './audio/meme-pretty-good.mp3',
  './audio/wasted.mp3'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function isFreshFirst(req) {
  if (req.mode === 'navigate') return true;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return false;
  const p = url.pathname;
  return p.endsWith('/') || /\.(html|js|css|webmanifest)$/i.test(p);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (isFreshFirst(e.request)) {
    // network-first: always try the newest version, fall back to cache only when offline
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
