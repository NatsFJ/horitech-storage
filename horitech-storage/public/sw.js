// Só a página pública de reconexão fica no dispositivo.
const cacheName = 'horitech-rede-v1'
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(cacheName).then((cache) => cache.add(new Request('/rede.html', { cache: 'reload' }))),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (
    request.mode !== 'navigate' ||
    request.method !== 'GET' ||
    ![
      '/',
      '/dashboard',
      '/estoque',
      '/movimentacoes',
      '/solicitacoes',
      '/relatorios',
    ].includes(new URL(request.url).pathname)
  )
    return
  event.respondWith(
    fetch(request).catch(() => caches.match('/rede.html', { cacheName })),
  )
})
