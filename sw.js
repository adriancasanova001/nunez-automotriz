// Permite abrir la app sin internet, instalarla y actualizarla.
// IMPORTANTE: al publicar una versión nueva, cambiar VERSION. Así los equipos instalados
// detectan la actualización y le muestran al taller el aviso "Hay una actualización".
const VERSION = '2026.12.16-3';
// Un caché por instalación (varias comparten la dirección): el prefijo incluye la carpeta de esta app
const PREFIJO = /github\.io$/.test(location.hostname) ? 'nunez-taller-' : 'tad-' + new URL('./', location.href).pathname + '-';
const CACHE = PREFIJO + VERSION;
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/estilos.css',
  './guia.html', './js/ayuda.js', './js/ayuda-dibujos.js', './js/documentos.js', './js/app.js', './js/db.js', './js/util.js', './js/nube.js', './js/nube-supabase.js', './js/nube-ordenaito.js', './js/config-nube.js', './js/vista.js', './js/marca.js', './js/marcas.js', './js/nivel.js', './js/espacio.js', './js/ejemplo.js', './lib/supabase.js', './lib/jspdf.js', './js/seguimiento.js', './seguimiento.html', './js/iconos.js', './fuentes/inter.woff2', './img/producto/icono.svg',
  './js/vistas/torre.js', './js/vistas/ordenes.js', './js/vistas/agenda.js',
  './js/vistas/informes.js', './js/vistas/ajustes.js', './js/vistas/imprimir.js',
  './js/vistas/orden-extras.js', './js/vistas/repuestos.js', './js/vistas/danos.js', './js/vistas/bienvenida.js', './js/vistas/bitacora.js', './img/moto/frente.jpg', './img/moto/lado.jpg', './img/moto/lado-der.jpg', './img/moto/atras.jpg',
  './img/icono-192.png', './img/icono-512.png', './img/icono-96.png', './img/auto/frente.jpg', './img/auto/lado.jpg', './img/auto/lado-der.jpg', './img/auto/atras.jpg', './img/auto/techo.jpg',
];

const OPCIONALES = ['./img/maskable-192.png', './img/maskable-512.png', './img/logo-negro.jpg', './img/logo-blanco.jpg', './img/marca-negro.jpg'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })));
    // Imágenes propias de la instalación (logo del taller piloto): si no existen, no pasa nada
    await Promise.all(OPCIONALES.map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})));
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
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero la red (siempre lo último, revisando con el servidor); si no hay internet, lo guardado.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const desdeRed = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache' }) : fetch(new Request(req, { cache: 'no-cache' }));
  e.respondWith(
    desdeRed
      .then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
