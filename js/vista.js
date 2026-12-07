// Tamaño de pantalla (celular, tablet o computador) y aviso de actualización de la app.

const CLAVE_VISTA = 'nunez-vista';
export const VISTAS = [
  { id: 'auto', nombre: 'Automática', detalle: 'Se ajusta sola al tamaño de la pantalla' },
  { id: 'celular', nombre: 'Celular', detalle: 'Menú abajo, todo en una columna' },
  { id: 'tablet', nombre: 'Tablet', detalle: 'Menú angosto al costado, botones grandes' },
  { id: 'pc', nombre: 'Computador', detalle: 'Menú completo al costado' },
];

export function preferenciaVista() {
  return localStorage.getItem(CLAVE_VISTA) || 'auto';
}

function detectar() {
  const ancho = window.innerWidth;
  if (ancho < 700) return 'celular';
  if (ancho < 1100) return 'tablet';
  return 'pc';
}

export function vistaActual() {
  const p = preferenciaVista();
  return p === 'auto' ? detectar() : p;
}

export function aplicarVista() {
  const html = document.documentElement;
  html.dataset.vista = vistaActual();
  // Pantalla táctil (celular/tablet): botones un poco más grandes
  html.classList.toggle('tactil', matchMedia('(pointer: coarse)').matches);
}

export function cambiarVista(id) {
  if (id === 'auto') localStorage.removeItem(CLAVE_VISTA); else localStorage.setItem(CLAVE_VISTA, id);
  aplicarVista();
}

export function iniciarVista() {
  aplicarVista();
  let t;
  const reajustar = () => { clearTimeout(t); t = setTimeout(aplicarVista, 120); };
  window.addEventListener('resize', reajustar);
  window.addEventListener('orientationchange', reajustar);
}

// ---------- Actualizaciones ----------
let registro = null;

function mostrarAvisoActualizacion(trabajador) {
  if (document.getElementById('aviso-actualizacion')) return;
  const el = document.createElement('div');
  el.id = 'aviso-actualizacion';
  el.className = 'aviso-actualizacion';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span><b>Hay una actualización</b><br><span class="muted">Mejoras nuevas en la app</span></span>
    <button class="btn btn-rojo btn-chico" type="button">Actualizar</button>`;
  el.querySelector('button').addEventListener('click', () => {
    el.querySelector('button').disabled = true;
    el.querySelector('button').textContent = 'Actualizando…';
    trabajador.postMessage('actualizar');
  });
  document.body.appendChild(el);
}

export async function iniciarActualizaciones() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  try {
    registro = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch (err) {
    console.warn('Sin modo sin conexión:', err);
    return;
  }
  const vigilar = trabajador => {
    if (!trabajador) return;
    const revisar = () => {
      // "installed" con una versión ya funcionando = hay actualización esperando
      if (trabajador.state === 'installed' && navigator.serviceWorker.controller) mostrarAvisoActualizacion(trabajador);
    };
    revisar();
    trabajador.addEventListener('statechange', revisar);
  };
  vigilar(registro.waiting);
  registro.addEventListener('updatefound', () => vigilar(registro.installing));

  // Cuando la versión nueva toma el control, se recarga la página una sola vez
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recargando) return;
    recargando = true;
    location.reload();
  });

  // Buscar versiones nuevas al volver a la app (clave en iPhone, que la deja en segundo plano) y cada 30 min
  const buscar = () => registro.update().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
  window.addEventListener('online', buscar);
  setInterval(buscar, 30 * 60 * 1000);
}

export async function versionInstalada() {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) return null;
  return new Promise(resolve => {
    const canal = new MessageChannel();
    canal.port1.onmessage = e => resolve(e.data);
    sw.postMessage('version', [canal.port2]);
    setTimeout(() => resolve(null), 1500);
  });
}

export async function buscarActualizacion() {
  if (!registro) return false;
  await registro.update();
  return Boolean(registro.waiting || registro.installing);
}
