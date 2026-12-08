/* Mundwerk – Service Worker: App-Hülle und Audiopaket vorab speichern, danach alles aus dem Speicher.
   Bei jeder Änderung an Dateien VERSION hochzählen. */
const VERSION = 'v0.2.0';
const HUELLE = 'mundwerk-app-' + VERSION;
const AUDIO = 'mundwerk-audio-' + VERSION;
const EXTERN = 'mundwerk-extern';
const DATEIEN = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'js/main.js', 'js/ui.js', 'js/db.js', 'js/zustand.js', 'js/seiten.js', 'js/einstufung.js', 'js/einheit.js', 'js/sprechen.js', 'js/vollbild.js', 'js/rasch.js', 'js/wortschatz.js', 'js/fsrs.js',
  'data/woerter.js', 'data/items.js', 'data/vokabeltest.js', 'data/restaurant.js', 'vendor/ts-fsrs.mjs', 'vendor/ts-fsrs.LICENSE.txt', 'audio/liste.json'];
const frisch = u => new Request(u, { cache: 'reload' });

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(HUELLE)).addAll(DATEIEN.map(frisch));
    const liste = await (await fetch(frisch('audio/liste.json'))).json();
    const a = await caches.open(AUDIO);
    for (let i = 0; i < liste.length; i += 24) await a.addAll(liste.slice(i, i + 24).map(n => frisch(`audio/${n}.m4a`)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('mundwerk-app-') && k !== HUELLE) || (k.startsWith('mundwerk-audio-') && k !== AUDIO)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* iOS fordert Audio mit Range an */
async function mitRange(req, treffer) {
  const range = req.headers.get('Range');
  if (!range) return treffer;
  const buf = await treffer.arrayBuffer(), n = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (!m[1] && m[2]) { a = Math.max(0, n - +m[2]); b = n - 1; }
  if (a >= n || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': 'audio/mp4', 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) {
    // Whisper-Bibliothek (nur auf Wunsch geladen) für spätere Offline-Nutzung merken; das Modell speichert die Bibliothek selbst
    if (url.hostname === 'cdn.jsdelivr.net') e.respondWith(caches.open(EXTERN).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  e.respondWith((async () => {
    const treffer = await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await caches.match('index.html') : null);
    if (treffer) return url.pathname.endsWith('.m4a') ? mitRange(e.request, treffer) : treffer;
    return fetch(e.request);
  })());
});
