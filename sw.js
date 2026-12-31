
/* Service Worker da demonstração estática. */
importScripts('./demo-backend.js?v=7ed40bb28d29');

const CACHE = 'silvestre-static-7ed40bb28d29';
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([
    './', './index.html',
    ...['./demo-backend.js', './demo-intercept.js', './host.js', './Build/unity.loader.js', './Build/unity.data.unityweb',
      './Build/unity.framework.js.unityweb', './Build/unity.wasm.unityweb'].map(file => file + '?v=7ed40bb28d29')
  ]).catch(() => {})));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('silvestre-static-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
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
    return;
  }
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
