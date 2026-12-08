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

// ---------- Tema: claro / oscuro / automático, color de acento y fondo ----------
export const TEMAS = [
  { id: 'auto', nombre: 'Automático', detalle: 'Claro de día u oscuro de noche, según el equipo' },
  { id: 'claro', nombre: 'Claro', detalle: 'Fondo blanco, ideal con mucha luz' },
  { id: 'oscuro', nombre: 'Oscuro', detalle: 'Fondo negro, descansa la vista' },
];
export const ACENTOS = [
  { id: 'rojo', nombre: 'Rojo taller', color: '#e10600' },
  { id: 'celeste', nombre: 'Celeste', color: '#0288d1' },
  { id: 'grafito', nombre: 'Grafito', color: '#52525b' },
  { id: 'verde', nombre: 'Verde', color: '#16a34a' },
  { id: 'naranjo', nombre: 'Naranjo', color: '#ea580c' },
  { id: 'morado', nombre: 'Morado', color: '#7c3aed' },
];
export const FONDOS = [
  { id: 'suave', nombre: 'Degradado suave', detalle: 'Un toque de color, tenue' },
  { id: 'liso', nombre: 'Liso', detalle: 'Sin degradado' },
  { id: 'intenso', nombre: 'Degradado intenso', detalle: 'Más color en el fondo' },
];
const PREF = { tema: ['nunez-tema', 'auto'], acento: ['nunez-acento', 'rojo'], fondo: ['nunez-fondo', 'suave'] };

export function preferencia(tipo) {
  const [clave, def] = PREF[tipo];
  return localStorage.getItem(clave) || def;
}

export function cambiarPreferencia(tipo, valor) {
  const [clave, def] = PREF[tipo];
  if (valor === def) localStorage.removeItem(clave); else localStorage.setItem(clave, valor);
  aplicarTema();
}

const oscuroDelSistema = matchMedia('(prefers-color-scheme: dark)');

export function temaActual() {
  const t = preferencia('tema');
  return t === 'auto' ? (oscuroDelSistema.matches ? 'oscuro' : 'claro') : t;
}

export function aplicarTema() {
  const html = document.documentElement;
  html.dataset.tema = temaActual();
  const acento = preferencia('acento');
  if (acento === 'rojo') delete html.dataset.acento; else html.dataset.acento = acento;
  html.dataset.fondo = preferencia('fondo');
  // Color de la barra del navegador / del iPhone
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = html.dataset.tema === 'claro' ? '#f3f4f7' : '#0a0a0d';
}

export function iniciarVista() {
  aplicarTema();
  oscuroDelSistema.addEventListener('change', () => { if (preferencia('tema') === 'auto') aplicarTema(); });
  aplicarVista();
  let t;
  const reajustar = () => { clearTimeout(t); t = setTimeout(aplicarVista, 120); };
  window.addEventListener('resize', reajustar);
  window.addEventListener('orientationchange', reajustar);
  medirMenu();
}

// Celular: mide el menú de abajo para que nada quede tapado por él,
// y lo esconde mientras se escribe (el teclado ya ocupa media pantalla).
function medirMenu() {
  const menu = document.querySelector('.menu');
  if (!menu) return;
  const raiz = document.documentElement;
  const medir = () => {
    if (raiz.dataset.vista !== 'celular') return;
    const r = menu.getBoundingClientRect();
    if (r.height) raiz.style.setProperty('--espacio-menu', Math.ceil(innerHeight - r.top) + 'px');
  };
  if ('ResizeObserver' in window) new ResizeObserver(medir).observe(menu);
  window.addEventListener('resize', medir);
  medir();
  const esCampo = el => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'button', 'submit', 'range', 'color'].includes(el.type)));
  document.addEventListener('focusin', e => { if (esCampo(e.target)) document.body.classList.add('escribiendo'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!esCampo(document.activeElement)) document.body.classList.remove('escribiendo'); }, 50));
}

// ---------- Actualizaciones ----------
let registro = null;

export function mostrarAvisoActualizacion(trabajador) {
  if (document.getElementById('aviso-actualizacion')) return;
  const el = document.createElement('div');
  el.id = 'aviso-actualizacion';
  el.className = 'aviso-actualizacion';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span><b>Hay una actualización</b><br><span class="muted">Tus datos no se tocan</span></span>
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
