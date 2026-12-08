// Offline support. App files: network first (so updates show), cache when offline.
// Python runtime: cache first, because the versioned files never change.
const CACHE = 'cyberquest-v4';
const PYCACHE = 'cyberquest-python-0.27.7';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/db.js', 'js/md.js', 'js/content.js', 'js/tools.js', 'js/study.js', 'js/practice.js', 'js/report.js', 'js/pyworker.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cyberquest') && k !== CACHE && k !== PYCACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function python(url) {
  const cache = await caches.open(PYCACHE);
  const hit = await cache.match(url);
  if (hit) return hit;
  const res = await fetch(url, { mode: 'cors' });
  if (res.ok) await cache.put(url, res.clone());
  return res;
}

async function shell(request) {
  const cache = await caches.open(CACHE);
  try {
    // 'no-cache' asks the server each time, so old and new app files never get mixed.
    const res = await fetch(request.url, { cache: 'no-cache', signal: AbortSignal.timeout(3000) });
    if (res.ok) await cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.href.startsWith('https://cdn.jsdelivr.net/pyodide/')) e.respondWith(python(url.href));
  else if (url.origin === location.origin) e.respondWith(shell(e.request));
});
