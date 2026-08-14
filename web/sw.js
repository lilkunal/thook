/* THOOK service worker — makes the campaign work with no signal,
   which matters when you are standing on a platform in a basement. */
// Bump this on every shell change. The fetch handler is cache-first, so a
// stale version number means returning visitors keep serving the old HTML —
// which would silently undo the social tags and icon updates for them.
const CACHE = 'thook-v2';
const SHELL = [
  'index.html', 'report.html', 'wall.html', 'gyaan.html', 'why.html', 'pledge.html',
  'css/thook.css', 'js/app.js', 'js/quotes.js', 'js/report.js', 'js/wall.js',
  'assets/logo-mark.svg', 'assets/icon-512.svg', 'assets/logo-lockup.svg',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      // addAll is all-or-nothing; add individually so one 404 can't kill the install
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;      // let fonts/CDN go to network

  // API is always live — never serve a stale report list.
  // includes() not startsWith(): under GitHub Pages the site lives at a
  // subpath, so the API path is /<repo>/api/... rather than /api/...
  if (url.pathname.includes('/api/')) {
    e.respondWith(fetch(request).catch(() => new Response('[]', {
      headers: { 'Content-Type': 'application/json' }
    })));
    return;
  }

  // Shell: cache first, revalidate in the background
  e.respondWith(
    caches.match(request).then(hit => {
      const net = fetch(request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
