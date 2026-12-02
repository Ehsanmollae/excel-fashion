/* Service worker: app works offline after the first visit. Bump VERSION when files change. */
const VERSION = 'v1.0.5';
const SHELL = `xl-fashion-shell-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/engine.js', 'js/lessons-util.js', 'js/checks.js', 'js/xlsx.js',
  'js/lessons-1.js', 'js/lessons-2.js', 'js/lessons-3.js', 'js/lessons-4.js', 'js/lessons-5.js', 'js/lessons-6.js', 'js/lessons-7.js',
  'js/grid.js', 'js/tools.js', 'js/cheat.js', 'js/app.js',
  'fonts/Vazirmatn-Variable.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'img/hero.webp', 'img/emblem.webp', 'img/award.webp',
  'img/ic1.webp', 'img/ic2.webp', 'img/ic3.webp', 'img/ic4.webp', 'img/ic5.webp', 'img/ic6.webp', 'img/ic7.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('xl-fashion-shell-') && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match('index.html'))));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
