/* স্ক্যানপ্রো service worker: offline shell, same-origin + a short allowlist of CDNs only */
const V = 'scanpro-v10';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const CDN = new Set(['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'tessdata.projectnaptha.com', 'fonts.googleapis.com', 'fonts.gstatic.com']);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.protocol !== 'https:' && u.hostname !== 'localhost') return;
  if (u.origin !== self.location.origin && !CDN.has(u.hostname)) return;
  e.respondWith(caches.match(r, { ignoreSearch: u.origin === self.location.origin }).then(hit => {
    const net = fetch(r).then(n => {
      if (n && (n.ok || n.type === 'opaque') && n.status !== 206) { const c = n.clone(); caches.open(V).then(x => x.put(r, c)).catch(() => {}); }
      return n;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()));
    return hit || net;
  }));
});
