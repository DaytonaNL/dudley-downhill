import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';

// Lists every built file in the service worker so the whole game works offline after one visit.
const offline = () => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', ...Object.keys(bundle).filter((f) => f !== 'index.html').map((f) => `./${f}`), './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
    const id = createHash('sha256').update(Object.values(bundle).map((b) => b.code || String(b.source || '')).join()).digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const CACHE = 'dudley-${id}', FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('dudley-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true }))); return; }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then((r) => r || fetch(e.request)));
});
` });
  },
});
export default defineConfig({ base: './', plugins: [offline()], build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: (f) => (f.endsWith('latin-wght-normal.woff2') || f.endsWith('.webp') ? true : undefined) } });
