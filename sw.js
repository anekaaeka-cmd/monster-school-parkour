const CACHE = 'msp-obby-v15';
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
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
