// Service Worker: cacht alle Dateien des Spiels, damit es ohne Netz läuft.
// Bei jeder Änderung an den Dateien VERSION erhöhen, sonst sehen die Tablets die alte Fassung.
const VERSION = '1.0.0';
const CACHE = `gipfelstuermer-${VERSION}`;
const PRAEFIX = 'gipfelstuermer-';

const DATEIEN = [
  './',
  'index.html',
  'spiel.json',
  'manifest.webmanifest',
  'icon.svg',
  'css/app.css',
  'js/app.js',
  'js/abbildungen.js',
  'js/daten.js',
  'js/dom.js',
  'js/lehrer.js',
  'js/regeln.js',
  'js/speicher.js',
  'js/teile.js',
  'js/zahl.js',
  'lib/katex/katex.min.css',
  'lib/katex/katex.min.js',
  'lib/katex/contrib/auto-render.min.js',
  'lib/katex/fonts/KaTeX_AMS-Regular.woff2',
  'lib/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  'lib/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  'lib/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  'lib/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  'lib/katex/fonts/KaTeX_Main-Bold.woff2',
  'lib/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  'lib/katex/fonts/KaTeX_Main-Italic.woff2',
  'lib/katex/fonts/KaTeX_Main-Regular.woff2',
  'lib/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  'lib/katex/fonts/KaTeX_Math-Italic.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  'lib/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  'lib/katex/fonts/KaTeX_Script-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size1-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size2-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size3-Regular.woff2',
  'lib/katex/fonts/KaTeX_Size4-Regular.woff2',
  'lib/katex/fonts/KaTeX_Typewriter-Regular.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Nur eigene alte Caches löschen (auf derselben Domain liegen weitere Projekte).
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PRAEFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Zuerst aus dem Cache, sonst aus dem Netz. Seitenaufrufe mit ?lehrer=1 liefern index.html.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const treffer = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (treffer) return treffer;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      throw err;
    }
  })());
});
