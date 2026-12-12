// Nube de Ordenaíto (Cloudflare): el servidor vive en este mismo dominio, bajo /api/. Contrato en servidor/NUBE.md.
// Sin contraseñas: el equipo se activa una vez con un link y queda recordado 30 días (cookie que la página no puede leer).
import { db, alCambiar, TABLAS } from './db.js';
import { dataUrlAArchivo } from './util.js';
import { clave } from './espacio.js';
import * as instalacion from './config-nube.js';

const API = '/api/';
const LOTE = 20;            // registros por subida (tope del servidor)
const CADA_MS = 25000;      // cada cuánto se pregunta si hay cambios de otros equipos
const K_ACTIVO = clave('taller-activo');
let sincronizando = null;
let pendienteOtra = false;
let temporizador = null;
let infoPlan = null;
const oyentes = new Set();

export const estado = { conectado: false, ultimo: null, error: null, pendientes: 0, soloLectura: false };
export const configurada = () => instalacion.NUBE === 'ordenaito';
export const plan = () => infoPlan;

function emitir(tipo, detalle) { for (const fn of oyentes) fn(tipo, detalle); }
export function escuchar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }

class ErrorNube extends Error { constructor(msg, status, codigo) { super(msg); this.status = status; this.codigo = codigo; } }
const MENSAJES = {
  no_autorizado: 'Este equipo ya no está activado. Pide un link nuevo para volver a entrar.',
  plan_vencido: 'El plan del taller no está activo: puedes ver tus datos, pero los cambios no se guardan en la nube.',
  demasiados_intentos: 'Demasiados intentos seguidos. Espera unos minutos.',
  fotos_sin_configurar: 'Las fotos aún no se pueden subir a la nube.',
  limite_fotos: 'El taller llegó al máximo de espacio para fotos.',
};
async function pedir(ruta, { metodo = 'GET', cuerpo, binario } = {}) {
  let r;
  try {
    r = await fetch(API + ruta, {
      method: metodo, credentials: 'same-origin', cache: 'no-store',
      headers: cuerpo === undefined ? {} : { 'Content-Type': binario ? 'image/jpeg' : 'application/json' },
      body: cuerpo === undefined ? undefined : binario ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch { throw new ErrorNube('Sin conexión a internet.', 0, 'sin_red'); }
  if (r.ok) return r;
  let j = null; try { j = await r.json(); } catch { /* sin cuerpo */ }
  const codigo = j?.error || '';
  if (r.status === 401) { olvidar(); emitir('sesion-vencida'); }
  throw new ErrorNube(j?.mensaje || MENSAJES[codigo] || `El servidor respondió ${r.status}.`, r.status, codigo);
}
const pedirJson = async (ruta, op) => (await pedir(ruta, op)).json();

// ---------- Sesión ----------
function recordar(taller) { try { localStorage.setItem(K_ACTIVO, JSON.stringify({ taller })); } catch { /* sin almacenamiento */ } }
function olvidar() { try { localStorage.removeItem(K_ACTIVO); } catch { /* sin almacenamiento */ } }
function recordado() { try { return JSON.parse(localStorage.getItem(K_ACTIVO)); } catch { return null; } }

/** Devuelve {taller: {id, nombre}} si este equipo está activado; null si no. Sin internet vale lo recordado. */
export async function sesion() {
  if (!configurada()) return null;
  try {
    const yo = await pedirJson('yo');
    infoPlan = { ...yo.plan, pago: yo.pago, aparatos: yo.aparatos };
    estado.soloLectura = !['activo', 'gracia'].includes(yo.plan?.estado);
    recordar(yo.taller);
    return { taller: yo.taller, user: { email: yo.taller.nombre } };
  } catch (e) {
    if (e.status === 401) return null;
    const r = recordado();
    return r ? { taller: r.taller, user: { email: r.taller?.nombre } } : null;
  }
}

/** Acepta el link completo, lo que viene después de # o el código solo. */
export function tokenDeLink(texto) {
  const m = /(?:activar=)?([A-Za-z0-9_-]{43})\s*$/.exec(String(texto || '').trim());
  return m ? m[1] : '';
}
export async function activar(token) {
  if (!tokenDeLink(token)) throw new Error('El link no es válido. Cópialo completo.');
  const r = await pedirJson('activar', { metodo: 'POST', cuerpo: { token: tokenDeLink(token) } });
  recordar(r.taller);
  return r;
}
export async function vincular() { return pedirJson('vincular', { metodo: 'POST', cuerpo: {} }); }

// Cerrar sesión: primero se sube todo lo pendiente. Si algo no se pudo subir, NO se borra nada del equipo.
export async function salir() {
  await sincronizar();
  const pendientes = (await db.cola()).length;
  if (pendientes) throw new Error(`Hay ${pendientes} cambio(s) que aún no se suben a la nube. Conéctate a internet y vuelve a intentarlo.`);
  await pedir('salir', { metodo: 'POST', cuerpo: {} });
  olvidar();
  await db.borrarTodoLocal();
}
export async function cerrarTodas() { await pedir('sesiones/cerrar-todas', { metodo: 'POST', cuerpo: {} }); olvidar(); }

// ---------- Respaldos y recuperación ----------
export const papelera = () => pedirJson('papelera');
export const versiones = (tabla, id) => pedirJson(`versiones?tabla=${encodeURIComponent(tabla)}&id=${encodeURIComponent(id)}`);
export const listaRespaldos = () => pedirJson('respaldos');
export const obtenerRespaldo = fecha => pedirJson('respaldo?fecha=' + encodeURIComponent(fecha));
export async function restaurarVersion(hid) {
  const r = await pedirJson('restaurar', { metodo: 'POST', cuerpo: { hid } });
  await sincronizar(); // baja la versión restaurada a este equipo
  return r;
}

// ---------- Fotos ----------
const rutaFoto = id => 'foto/' + encodeURIComponent(id);
async function subirFoto(foto) {
  await pedir(rutaFoto(foto.id), { metodo: 'PUT', cuerpo: dataUrlAArchivo(foto.datos, foto.id + '.jpg'), binario: true });
}
// Baja una foto que se sacó en otro equipo y la deja guardada en este
export async function descargarFoto(foto) {
  if (foto.datos) return foto.datos;
  if (!configurada()) return null;
  let blob;
  try { blob = await (await pedir(rutaFoto(foto.id))).blob(); } catch { return null; }
  const datos = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  await db.guardarLocal('fotos', { ...foto, datos });
  return datos;
}

// ---------- Sincronización ----------
async function subirCola() {
  const cola = await db.cola();
  estado.pendientes = cola.length;
  for (let i = 0; i < cola.length; i += LOTE) {
    const grupo = cola.slice(i, i + LOTE), registros = [], listos = [];
    for (const item of grupo) {
      if (item.borrado) { registros.push({ tabla: item.tabla, id: item.id, borrado: true }); listos.push(item); continue; }
      const local = await db.obtener(item.tabla, item.id);
      if (!local) { await db.quitarDeCola(item.clave); continue; }
      const datos = { ...local };
      if (item.tabla === 'fotos') {
        if (datos.datos && !datos.subida) {
          await subirFoto(datos);
          await db.guardarLocal('fotos', { ...local, subida: true, ruta: local.id });
        }
        delete datos.datos;
        datos.ruta = local.id;
        datos.subida = true;
      }
      registros.push({ tabla: item.tabla, id: item.id, datos });
      listos.push(item);
    }
    // Las fotos borradas NO se eliminan del almacén: así se pueden recuperar desde la papelera.
    // La respuesta del cliente (aprobó o rechazó) la protege el servidor: un equipo atrasado no la pisa.
    if (registros.length) await pedir('sync', { metodo: 'PUT', cuerpo: { registros } });
    for (const item of listos) await db.quitarDeCola(item.clave);
    estado.pendientes -= grupo.length;
  }
}

async function bajarCambios() {
  let desde = Number(await db.leerMeta('revNube')) || 0;
  const enCola = new Set((await db.cola()).map(x => x.clave));
  let hubo = false;
  for (let vueltas = 0; vueltas < 500; vueltas++) {
    const r = await pedirJson('sync?desde=' + desde);
    if (r.plan) { infoPlan = { ...(infoPlan || {}), ...r.plan }; estado.soloLectura = !['activo', 'gracia'].includes(r.plan.estado); }
    for (const fila of r.registros) {
      if (enCola.has(fila.tabla + ':' + fila.id)) continue; // hay un cambio local más nuevo por subir
      if (!TABLAS.includes(fila.tabla)) continue;
      if (fila.borrado) {
        await db.borrarLocal(fila.tabla, fila.id);
      } else if (fila.tabla === 'fotos') {
        const local = await db.obtener('fotos', fila.id);
        await db.guardarLocal('fotos', { ...fila.datos, id: fila.id, datos: local?.datos || null });
      } else {
        await db.guardarLocal(fila.tabla, { ...fila.datos, id: fila.id });
      }
      hubo = true;
    }
    desde = r.rev;
    await db.escribirMeta('revNube', desde);
    if (!r.mas) break;
  }
  return hubo;
}

export async function sincronizar() {
  if (!configurada()) return;
  if (sincronizando) { pendienteOtra = true; return sincronizando; }
  sincronizando = (async () => {
    try {
      if (!recordado()) return;
      let errorSubida = null;
      // Con el plan vencido no se puede subir, pero sí se sigue bajando lo que haya.
      try { await subirCola(); } catch (e) { if (e.status === 423) { errorSubida = e; estado.soloLectura = true; } else throw e; }
      const hubo = await bajarCambios();
      estado.conectado = true;
      estado.error = errorSubida ? errorSubida.message : null;
      estado.ultimo = new Date();
      if (hubo) emitir('datos-remotos');
    } catch (err) {
      estado.conectado = false;
      estado.error = err.message || String(err);
      if (err.codigo !== 'sin_red') console.warn('Sincronización:', err);
    } finally {
      estado.pendientes = (await db.cola()).length;
      emitir('estado', estado);
      sincronizando = null;
      if (pendienteOtra) { pendienteOtra = false; sincronizar(); }
    }
  })();
  return sincronizando;
}

function programar(ms = 800) {
  clearTimeout(temporizador);
  temporizador = setTimeout(sincronizar, ms);
}

// Primera vez en un equipo: baja todo antes de crear los datos iniciales
export async function primeraCarga() {
  try {
    const primera = !(await db.leerMeta('revNube'));
    const hubo = await bajarCambios();
    // Si el taller está vacío en la nube y este equipo ya tenía datos de antes, súbelos
    if (primera && !hubo && (await db.obtener('config', 'taller'))) await db.encolarTodo();
    estado.conectado = true;
  } catch (err) {
    estado.conectado = false;
    estado.error = err.message || String(err);
  }
}

export async function iniciarAuto() {
  if (!configurada()) return;
  alCambiar(() => programar());
  window.addEventListener('online', () => programar(100));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) programar(100); });
  // No hay aviso instantáneo: se pregunta cada 25 segundos, solo con la app a la vista y con internet.
  setInterval(() => { if (!document.hidden && navigator.onLine) sincronizar(); }, CADA_MS);
  await sincronizar();
}

// ---------- Enlace de seguimiento para el cliente ----------
export async function crearSeguimiento(orden) {
  if (!configurada()) throw new Error('La nube no está configurada.');
  if (!navigator.onLine) throw new Error('Se necesita internet para crear el enlace.');
  await sincronizar(); // la orden y sus fotos tienen que estar en la nube
  if ((await db.cola()).some(x => x.tabla === 'ordenes' && x.id === orden.id)) throw new Error(estado.error || 'La orden aún no se sube a la nube. Intenta de nuevo en un momento.');
  const r = await pedirJson('seguimiento', { metodo: 'POST', cuerpo: { ordenId: orden.id } });
  // El enlace se arma con la carpeta de ESTA instalación (el servidor entrega el código).
  return new URL('seguimiento.html?s=' + encodeURIComponent(r.codigo), location.href).href;
}

// Número de orden correlativo compartido entre equipos
export async function siguienteNumeroOrden(config) {
  const local = config.proximoNumero || 1;
  if (configurada() && navigator.onLine) {
    try {
      const { numero } = await pedirJson('numero/siguiente', { metodo: 'POST', cuerpo: {} });
      if (local > numero) { await pedir('numero/fijar', { metodo: 'POST', cuerpo: { minimo: local } }); return local; }
      return numero;
    } catch { /* sin conexión o plan vencido: se usa el número local */ }
  }
  return local;
}

export async function fijarNumeroOrden(proximo) {
  if (!configurada() || !navigator.onLine) return;
  try { await pedir('numero/fijar', { metodo: 'POST', cuerpo: { minimo: Math.max(0, proximo - 1) } }); } catch { /* se reintenta al abrir la próxima orden */ }
}
