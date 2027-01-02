const CACHE = 'msp-obby-v60';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './js/saves.js',
  './js/game.js',
  './js/parkour2.js',
  './js/immortal.js',
  './js/coop.js',
  './js/lift.js',
  './js/net.js',
  './js/arenas.js',
  './js/classroom.js',
  './js/emotes.js',
  './js/buckle.js',
  './js/fireworks2027.js',
  './js/afk.js',
  './js/daynight.js',
  './js/village.js',
  './js/nyvillage.js',
  './js/winter.js',
  './js/newyear.js',
  './js/marsbot.js',
  './js/bunker.js',
  './js/marsboss.js',
  './js/marsworld.js',
  './js/crouch.js',
  './js/comfort.js',
  './js/uilayout.js',
  './js/band.js',
  './js/camview.js',
  './js/tpmenu.js',
  './js/endworld.js',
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
  './audio/wasted.mp3',
  './sounds/ms-memes/bruh.mp3',
  './sounds/ms-memes/buckle-my-shoe.mp3',
  './sounds/ms-memes/buckle-dance.mp3',
  './sounds/ms-memes/huh-cat.mp3',
  './sounds/ms-memes/noice.mp3',
  './sounds/ms-memes/nope.mp3',
  './sounds/ms-memes/tadaah.mp3',
  './sounds/ms-memes/sad-violin.mp3',
  './sounds/ms-memes/heavenly.mp3',
  './sounds/ms-memes/crickets.mp3',
  './sounds/ms-memes/wilhelm.mp3',
  './sounds/ms-memes/just-do-it.mp3',
  './sounds/ms-memes/milk.mp3',
  './sounds/ms-memes/rue-whistle.mp3',
  './sounds/ms-memes/what-are-those.mp3',
  './sounds/ms-memes/legitness.mp3',
  './sounds/ms-memes/sheep.mp3',
  './sounds/ms-memes/ez.mp3',
  './sounds/ms-memes/vader-no.mp3',
  './sounds/ms-memes/fbi.mp3',
  './sounds/ms-memes/wasted-gta.mp3',
  './sounds/ms-memes/sparta.mp3',
  './stickers/afk.png',
  './stickers/christmas.png',
  './stickers/creeper_lets.png',
  './stickers/faaa.png',
  './stickers/face_hat.png',
  './stickers/ghast_careful.png',
  './stickers/hello.png',
  './stickers/herobrine_study.png',
  './stickers/kaboom.png',
  './stickers/omg.png',
  './stickers/peak.png',
  './stickers/proud.png',
  './stickers/science.png',
  './stickers/skeleton_drink.png',
  './stickers/skelly_lol.png',
  './stickers/slime_santa.png',
  './stickers/slime_yum.png',
  './stickers/wait_for_me.png',
  './stickers/what_da.png',
  './stickers/what_did_you_say.png',
  './stickers/wither_sword.png',
  './stickers/zombie_best.png'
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
