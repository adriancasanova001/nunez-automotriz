// Permite abrir la app sin internet, instalarla y actualizarla.
// IMPORTANTE: al publicar una versión nueva, cambiar VERSION. Así los equipos instalados
// detectan la actualización y le muestran a Joel el aviso "Hay una actualización".
const VERSION = '2026.12.08-10';
const CACHE = 'nunez-taller-' + VERSION;
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/estilos.css',
  './guia.html', './js/ayuda.js', './js/documentos.js', './js/app.js', './js/db.js', './js/util.js', './js/nube.js', './js/config-nube.js', './js/vista.js',
  './js/vistas/torre.js', './js/vistas/ordenes.js', './js/vistas/agenda.js',
  './js/vistas/informes.js', './js/vistas/ajustes.js', './js/vistas/imprimir.js',
  './js/vistas/orden-extras.js', './js/vistas/repuestos.js', './js/vistas/danos.js',
  './img/icono-192.png', './img/icono-512.png', './img/logo-negro.jpg', './img/logo-blanco.jpg', './img/marca-negro.jpg', './img/icono-96.png', './img/auto/frente.jpg', './img/auto/lado.jpg', './img/auto/lado-der.jpg', './img/auto/atras.jpg', './img/auto/techo.jpg',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })));
    // Primera instalación: se activa de inmediato. Si ya había una versión, espera a que el usuario toque "Actualizar".
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'actualizar') self.skipWaiting();
  if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION);
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nunez-taller-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero la red (siempre lo último, revisando con el servidor); si no hay internet, lo guardado.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // La librería de Supabase (CDN, versión fija) se guarda la primera vez y se usa desde el equipo
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(resp => {
      const copia = resp.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return resp;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  const desdeRed = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache' }) : fetch(new Request(req, { cache: 'no-cache' }));
  e.respondWith(
    desdeRed
      .then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
