
/* Service Worker da demonstração estática. */
importScripts('./demo-backend.js');

const CACHE = 'silvestre-static-v1';
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([
    './', './index.html', './demo-backend.js', './demo-intercept.js', './host.js',
    './Build/unity.loader.js', './Build/unity.data.unityweb', './Build/unity.framework.js.unityweb', './Build/unity.wasm.unityweb',
    './images/quarto.jpg', './images/banheiro.jpg', './images/vista.jpg'
  ]).catch(() => {})));
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) {
    event.respondWith((async () => {
      let body = '';
      if (event.request.method !== 'GET' && event.request.method !== 'HEAD') body = await event.request.clone().text();
      const result = await self.SilvestreStatic.handleAsync(event.request.method, event.request.url, body);
      if (!result) return new Response(JSON.stringify({ error: 'Não encontrado.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      return new Response(result.body, { status: result.status, headers: result.headers });
    })());
  }
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
