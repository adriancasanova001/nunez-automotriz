// Nube en Supabase (instalaciones antiguas, un proyecto por taller): sesión con correo y contraseña, cola de cambios,
// bajar lo que cambió en otros equipos y avisos en vivo.
import { db, alCambiar, TABLAS } from './db.js';
import { dataUrlAArchivo } from './util.js';
import { clave } from './espacio.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config-nube.js';

const BUCKET = 'fotos';
let sb = null;
let canal = null;
let sincronizando = null;
let pendienteOtra = false;
let temporizador = null;
const oyentes = new Set();

export const estado = { conectado: false, ultimo: null, error: null, pendientes: 0 };

export function configurada() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function emitir(tipo, detalle) {
  for (const fn of oyentes) fn(tipo, detalle);
}
export function escuchar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }

async function cliente() {
  if (!configurada()) return null;
  if (sb) return sb;
  const { createClient } = await import('../lib/supabase.js');
  sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: clave('taller-sesion') },
  });
  return sb;
}

// ---------- Sesión ----------
export async function sesion() {
  if (!configurada()) return null;
  try {
    const c = await cliente();
    const { data } = await c.auth.getSession();
    return data.session;
  } catch {
    // Sin internet y sin la librería en caché: se usa la sesión guardada para trabajar sin conexión
    try { return JSON.parse(localStorage.getItem(clave('taller-sesion'))); } catch { return null; }
  }
}

export async function entrar(correo, clave) {
  const c = await cliente();
  const { data, error } = await c.auth.signInWithPassword({ email: correo, password: clave });
  if (error) throw new Error(traducirError(error.message));
  const { data: yo, error: e2 } = await c.from('miembros').select('user_id').eq('user_id', data.user.id).maybeSingle();
  if (e2 || !yo) {
    await c.auth.signOut();
    throw new Error('Tu usuario existe, pero aún no tiene acceso al taller. Pídele a Adrián que te agregue.');
  }
  return data.session;
}

// Cerrar sesión: primero se sube todo lo pendiente. Si algo no se pudo subir, NO se borra nada del equipo.
export async function salir() {
  await sincronizar();
  const pendientes = (await db.cola()).length;
  if (pendientes) throw new Error(`Hay ${pendientes} cambio(s) que aún no se suben a la nube. Conéctate a internet y vuelve a intentarlo.`);
  const c = await cliente();
  if (canal) { await c.removeChannel(canal); canal = null; }
  await c.auth.signOut();
  await db.borrarTodoLocal();
}

// ---------- Respaldos y recuperación ----------
async function rpc(nombre, args) {
  if (!configurada()) throw new Error('La nube no está configurada.');
  const c = await cliente();
  const { data, error } = await c.rpc(nombre, args);
  if (error) throw new Error(traducirError(error.message));
  return data;
}
export const papelera = () => rpc('papelera');
export const versiones = (tabla, id) => rpc('versiones', { p_tabla: tabla, p_id: id });
export const listaRespaldos = () => rpc('lista_respaldos');
export const obtenerRespaldo = fecha => rpc('obtener_respaldo', { p_fecha: fecha });
export async function restaurarVersion(hid) {
  const r = await rpc('restaurar_version', { p_hid: hid });
  await sincronizar(); // baja la versión restaurada a este equipo
  return r;
}

function traducirError(msg) {
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(msg)) return 'Falta confirmar el correo.';
  if (/fetch|network/i.test(msg)) return 'Sin conexión a internet.';
  return msg;
}

// ---------- Fotos ----------
function rutaFoto(id) { return `${id}.jpg`; }

async function subirFoto(c, foto) {
  // Sin fetch(): pedir una dirección data: choca con la política de seguridad del servidor de Ordenaíto (connect-src)
  const blob = dataUrlAArchivo(foto.datos, rutaFoto(foto.id));
  const { error } = await c.storage.from(BUCKET).upload(rutaFoto(foto.id), blob, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
}

// Baja una foto que se sacó en otro equipo y la deja guardada en este
export async function descargarFoto(foto) {
  if (foto.datos) return foto.datos;
  if (!configurada()) return null;
  let data;
  try {
    const c = await cliente();
    const r = await c.storage.from(BUCKET).download(foto.ruta || rutaFoto(foto.id));
    if (r.error) return null;
    data = r.data;
  } catch { return null; }
  const datos = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(data); });
  await db.guardarLocal('fotos', { ...foto, datos });
  return datos;
}

// ---------- Sincronización ----------
async function subirCola(c) {
  const cola = await db.cola();
  estado.pendientes = cola.length;
  for (const item of cola) {
    let datos = {};
    if (!item.borrado) {
      const local = await db.obtener(item.tabla, item.id);
      if (!local) { await db.quitarDeCola(item.clave); continue; }
      datos = { ...local };
      if (item.tabla === 'fotos') {
        if (datos.datos && !datos.subida) {
          await subirFoto(c, datos);
          await db.guardarLocal('fotos', { ...local, subida: true, ruta: rutaFoto(local.id) });
        }
        delete datos.datos;
        datos.ruta = rutaFoto(local.id);
        datos.subida = true;
      }
      if (item.tabla === 'ordenes') {
        // Si el cliente respondió desde su enlace mientras se editaba la orden, no perder su respuesta
        const { data: srv } = await c.from('registros').select('datos->aprobacion').eq('tabla', 'ordenes').eq('id', item.id).maybeSingle();
        const remota = srv?.aprobacion;
        if (remota && (!datos.aprobacion || remota.fecha > datos.aprobacion.fecha)) {
          datos.aprobacion = remota;
          await db.guardarLocal('ordenes', { ...local, aprobacion: remota });
        }
      }
    }
    // Las fotos borradas NO se eliminan del almacenamiento: así se pueden recuperar desde la papelera.
    const { error } = await c.from('registros').upsert({ tabla: item.tabla, id: item.id, datos, borrado: item.borrado });
    if (error) throw error;
    await db.quitarDeCola(item.clave);
    estado.pendientes -= 1;
  }
}

async function bajarCambios(c) {
  const desde = (await db.leerMeta('ultimaSync')) || '1970-01-01T00:00:00Z';
  const enCola = new Set((await db.cola()).map(x => x.clave));
  let hubo = false;
  let ultimo = desde;
  for (let pagina = 0; ; pagina++) {
    const { data, error } = await c.from('registros')
      .select('tabla,id,datos,borrado,actualizado')
      .gt('actualizado', desde)
      .order('actualizado', { ascending: true })
      .range(pagina * 500, pagina * 500 + 499);
    if (error) throw error;
    for (const fila of data) {
      ultimo = fila.actualizado > ultimo ? fila.actualizado : ultimo;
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
    if (data.length < 500) break;
  }
  await db.escribirMeta('ultimaSync', ultimo);
  return hubo;
}

export async function sincronizar() {
  if (!configurada()) return;
  if (sincronizando) { pendienteOtra = true; return sincronizando; }
  sincronizando = (async () => {
    try {
      const c = await cliente();
      if (!(await sesion())) return;
      await subirCola(c);
      const hubo = await bajarCambios(c);
      estado.conectado = true;
      estado.error = null;
      estado.ultimo = new Date();
      if (hubo) emitir('datos-remotos');
    } catch (err) {
      estado.conectado = false;
      estado.error = traducirError(err.message || String(err));
      console.warn('Sincronización:', err);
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
    const c = await cliente();
    const primera = !(await db.leerMeta('ultimaSync'));
    await bajarCambios(c);
    if (primera) {
      // Si este equipo ya tenía datos de antes, súbelos
      const { count } = await c.from('registros').select('id', { count: 'exact', head: true }).eq('tabla', 'config');
      const local = await db.obtener('config', 'taller');
      if (!count && local) await db.encolarTodo();
    }
    estado.conectado = true;
  } catch (err) {
    estado.conectado = false;
    estado.error = traducirError(err.message || String(err));
  }
}

export async function iniciarAuto() {
  if (!configurada()) return;
  alCambiar(() => programar());
  window.addEventListener('online', () => { conectarVivo(); programar(100); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) programar(100); });
  setInterval(() => sincronizar(), 60000);
  await conectarVivo();
  await sincronizar();
}

async function conectarVivo() {
  if (canal) return;
  try {
    const c = await cliente();
    canal = c.channel('registros-cambios')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registros' }, () => programar(400))
      .subscribe();
  } catch { /* sin internet: se intenta de nuevo al volver la conexión */ }
}

// ---------- Enlace de seguimiento para el cliente ----------
function tokenAzar() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function crearSeguimiento(orden) {
  if (!configurada()) throw new Error('La nube no está configurada.');
  if (!navigator.onLine) throw new Error('Se necesita internet para crear el enlace.');
  const c = await cliente();
  await sincronizar(); // la orden y sus fotos tienen que estar en la nube
  if ((await db.cola()).some(x => x.tabla === 'ordenes' && x.id === orden.id)) throw new Error('La orden aún no se sube a la nube. Intenta de nuevo en un momento.');

  const fotos = await db.fotosDeOrden(orden.id);
  let enlaces = [];
  if (fotos.length) {
    const { data, error } = await c.storage.from(BUCKET).createSignedUrls(fotos.map(f => rutaFoto(f.id)), 60 * 60 * 24 * 60); // 60 días
    if (error) throw error;
    enlaces = (data || []).filter(x => x.signedUrl).map(x => x.signedUrl);
  }
  const { data: existente } = await c.from('seguimientos').select('token').eq('orden_id', orden.id).eq('activo', true).maybeSingle();
  const token = existente?.token || tokenAzar();
  const { error } = await c.from('seguimientos').upsert({ token, orden_id: orden.id, fotos: enlaces, activo: true });
  if (error) throw error;
  return new URL('seguimiento.html?t=' + encodeURIComponent(token), location.href).href;
}

// Número de orden correlativo compartido entre equipos
export async function siguienteNumeroOrden(config) {
  const local = config.proximoNumero || 1;
  if (configurada() && navigator.onLine) {
    try {
      const c = await cliente();
      const { data, error } = await c.rpc('siguiente_numero_orden');
      if (!error && data) {
        if (local > data) { await c.rpc('fijar_numero_orden', { minimo: local }); return local; }
        return data;
      }
    } catch { /* sin conexión: se usa el número local */ }
  }
  return local;
}

export async function fijarNumeroOrden(proximo) {
  if (!configurada() || !navigator.onLine) return;
  try {
    const c = await cliente();
    await c.rpc('fijar_numero_orden', { minimo: Math.max(0, proximo - 1) });
  } catch { /* se reintenta al abrir la próxima orden */ }
}
