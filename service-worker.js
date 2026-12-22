// WERSJA: zwiększ przy każdej publikacji (ta sama liczba co APP_VERSION w index.html).
// NOTES: jedno zdanie „co nowego” — pokazuje się w okienku aktualizacji.
const VERSION = 15;
const NOTES = 'Numer wersji w ustawieniach i okienko z informacją o aktualizacji.';
const CACHE = 'bass-trainer-v' + VERSION;
// Wersje starsze niż ta nie umieją pokazać okienka — je aktualizujemy od razu, jak dawniej.
const PROMPT_SINCE = 15;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './samples/piano/C1.mp3',
  './samples/piano/Ds1.mp3',
  './samples/piano/Fs1.mp3',
  './samples/piano/A1.mp3',
  './samples/piano/C2.mp3',
  './samples/piano/Ds2.mp3',
  './samples/piano/Fs2.mp3',
  './samples/piano/A2.mp3',
  './samples/piano/C3.mp3',
  './samples/piano/Ds3.mp3',
  './samples/piano/Fs3.mp3',
  './samples/piano/A3.mp3',
  './samples/piano/C4.mp3',
  './samples/piano/Ds4.mp3',
  './samples/piano/Fs4.mp3',
  './samples/piano/A4.mp3',
  './samples/piano/C5.mp3',
  './samples/piano/Ds5.mp3',
  './samples/piano/Fs5.mp3',
  './samples/piano/A5.mp3',
  './samples/piano/C6.mp3',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const keys = await caches.keys();
    // Próbki fortepianu się nie zmieniają — bierzemy je z poprzedniej wersji zamiast pobierać 1,7 MB od nowa.
    await Promise.all(ASSETS.map(async u => {
      if (u.includes('/samples/')) {
        for (const k of keys) {
          if (k === CACHE) continue;
          const hit = await (await caches.open(k)).match(u);
          if (hit) return cache.put(u, hit);
        }
      }
      const res = await fetch(new Request(u, { cache: 'reload' }));
      if (!res.ok) throw new Error(u + ' ' + res.status);
      return cache.put(u, res);
    }));
    const old = keys.map(k => +(k.match(/^bass-trainer-v(\d+)$/) || [])[1]).filter(n => n && n !== VERSION);
    if (old.length && Math.max(...old) < PROMPT_SINCE) self.skipWaiting();
  })());
});

// Strona pyta o wersję oczekującej aktualizacji i może kazać jej się włączyć.
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
  if (event.data === 'version' && event.ports[0]) event.ports[0].postMessage({ version: VERSION, notes: NOTES });
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first: appka działa offline i zawsze w jednej, spójnej wersji.
// Nowe pliki przychodzą wyłącznie razem z nową wersją service workera.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const key = req.mode === 'navigate' ? './index.html' : req;
      const cached = await cache.match(key, { ignoreSearch: true });
      return cached || fetch(req);
    })
  );
});
