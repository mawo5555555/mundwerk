/* Mundwerk Gerätetest – Service Worker */
const VERSION = 'v0.1.3';
const CACHE = 'mundwerk-' + VERSION;
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const AUDIO = [1, 2, 3, 4, 5, 6].map(i => `audio/s${i}.m4a`);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('sprachpilot-') || k.startsWith('mundwerk-')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function ausCacheMitRange(req) {
  const treffer = await caches.match(req.url, { ignoreSearch: true });
  if (!treffer) return fetch(req);
  const range = req.headers.get('Range');
  if (!range) return treffer;
  const buf = await treffer.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const n = buf.byteLength;
  let a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (!m[1] && m[2]) { a = Math.max(0, n - +m[2]); b = n - 1; }
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': 'audio/mp4', 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  if (url.pathname.includes('/audio/')) { e.respondWith(ausCacheMitRange(e.request)); return; }
  // Netz zuerst, offline aus dem Cache
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Mundwerk', { body: d.body || 'Zeit für 5 Minuten Englisch.', icon: 'icon-192.png', tag: 'mundwerk', data: d }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
