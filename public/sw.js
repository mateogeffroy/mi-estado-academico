// Service worker: guarda en el dispositivo las pantallas de la app y el
// catálogo de planes para poder abrirla sin conexión. Los datos del usuario
// no pasan por acá (los guarda la app, ver src/infrastructure/offline).
const CACHE = 'mi-estado-v1';
const PANTALLAS = ['/', '/horario', '/eventos', '/plan', '/cuatrimestre', '/perfil'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(precargar());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Baja cada pantalla y todo lo de /_next/static que nombra (JS y CSS), así
// también se abren sin conexión las que todavía no se visitaron.
// ponytail: los archivos de versiones viejas quedan en la caché; si pesa, borrar
// en activate lo que ninguna pantalla actual nombre.
async function precargar() {
  const cache = await caches.open(CACHE);
  await Promise.all(PANTALLAS.map(async (url) => {
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok || res.redirected) return;
      const html = await res.clone().text();
      await cache.put(url, res);
      const recursos = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? []);
      await Promise.all([...recursos].map(async (r) => {
        if (await cache.match(r)) return;
        const x = await fetch(r);
        if (x.ok) await cache.put(r, x);
      }));
    } catch { /* sin red: se completa en la próxima visita */ }
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/static/') || /\.(png|svg|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(primeroCache(req));
  } else if (req.mode === 'navigate') {
    e.respondWith(primeroRed(req, url.pathname));
  } else if (url.pathname === '/api/catalogo' || url.pathname.startsWith('/api/planes/')) {
    e.respondWith(primeroRed(req, req));
  }
});

// Los archivos de /_next/static llevan un hash en el nombre: no cambian nunca.
async function primeroCache(req) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(req);
  if (guardada) return guardada;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

// Pantallas y catálogo: siempre lo último de la red; sin red, la copia.
async function primeroRed(req, clave) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) cache.put(clave, res.clone());
    return res;
  } catch {
    const guardada = await cache.match(clave);
    if (guardada) return guardada;
    // Una pantalla que nunca se abrió (ej. una materia): el Inicio.
    if (req.mode === 'navigate') return (await cache.match('/')) ?? Response.error();
    return Response.error();
  }
}
