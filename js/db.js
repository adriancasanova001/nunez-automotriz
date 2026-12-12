// Capa de datos. Todo se guarda primero en el dispositivo (IndexedDB), así la app
// funciona sin internet. Cada cambio queda en una "cola" que nube.js sube a Supabase
// cuando hay conexión, y lo que llega de Supabase se guarda aquí sin volver a la cola.
import { marcaTaller } from './marca.js';
import { NOMBRE_BD } from './espacio.js';
import * as instalacion from './config-nube.js';

const VERSION_BD = 3;
export const TABLAS = ['ordenes', 'fotos', 'citas', 'servicios', 'tecnicos', 'vehiculos', 'config', 'repuestos'];
const INTERNAS = ['cola', 'meta'];

let bdPromesa = null;

function abrir() {
  if (bdPromesa) return bdPromesa;
  bdPromesa = new Promise((resolve, reject) => {
    const req = indexedDB.open(NOMBRE_BD, VERSION_BD);
    req.onupgradeneeded = () => {
      const bd = req.result;
      for (const t of TABLAS) {
        if (!bd.objectStoreNames.contains(t)) {
          const store = bd.createObjectStore(t, { keyPath: 'id' });
          if (t === 'fotos') store.createIndex('ordenId', 'ordenId');
        }
      }
      if (!bd.objectStoreNames.contains('cola')) bd.createObjectStore('cola', { keyPath: 'clave' });
      if (!bd.objectStoreNames.contains('meta')) bd.createObjectStore('meta', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return bdPromesa;
}

function tx(tablas, modo, fn) {
  return abrir().then(bd => new Promise((resolve, reject) => {
    const t = bd.transaction(tablas, modo);
    let resultado;
    Promise.resolve(fn(t)).then(r => { resultado = r; });
    t.oncomplete = () => resolve(resultado);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

function pedir(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// nube.js se suscribe aquí para enterarse de que hay cambios por subir
let avisarCambio = () => {};
export function alCambiar(fn) { avisarCambio = fn; }

export const db = {
  todos(tabla) {
    return tx(tabla, 'readonly', t => pedir(t.objectStore(tabla).getAll()));
  },
  obtener(tabla, id) {
    return tx(tabla, 'readonly', t => pedir(t.objectStore(tabla).get(id)));
  },
  // Guarda y deja el cambio en la cola para subirlo
  async guardar(tabla, obj) {
    if (!obj.id) obj.id = nuevoId();
    obj.actualizado = new Date().toISOString();
    await tx([tabla, 'cola'], 'readwrite', t => {
      t.objectStore(tabla).put(obj);
      t.objectStore('cola').put({ clave: tabla + ':' + obj.id, tabla, id: obj.id, borrado: false });
    });
    avisarCambio();
    return obj;
  },
  async borrar(tabla, id) {
    await tx([tabla, 'cola'], 'readwrite', t => {
      t.objectStore(tabla).delete(id);
      t.objectStore('cola').put({ clave: tabla + ':' + id, tabla, id, borrado: true });
    });
    avisarCambio();
  },
  fotosDeOrden(ordenId) {
    return tx('fotos', 'readonly', t => pedir(t.objectStore('fotos').index('ordenId').getAll(ordenId)));
  },
  async borrarFotosDeOrden(ordenId) {
    const fotos = await this.fotosDeOrden(ordenId);
    for (const f of fotos) await this.borrar('fotos', f.id);
  },

  // --- Uso interno de la sincronización (no pasan por la cola) ---
  guardarLocal(tabla, obj) {
    return tx(tabla, 'readwrite', t => pedir(t.objectStore(tabla).put(obj)));
  },
  borrarLocal(tabla, id) {
    return tx(tabla, 'readwrite', t => pedir(t.objectStore(tabla).delete(id)));
  },
  cola() {
    return tx('cola', 'readonly', t => pedir(t.objectStore('cola').getAll()));
  },
  quitarDeCola(clave) {
    return tx('cola', 'readwrite', t => pedir(t.objectStore('cola').delete(clave)));
  },
  async encolarTodo() {
    for (const tabla of TABLAS) {
      const filas = await this.todos(tabla);
      await tx('cola', 'readwrite', t => {
        for (const f of filas) t.objectStore('cola').put({ clave: tabla + ':' + f.id, tabla, id: f.id, borrado: false });
      });
    }
    avisarCambio();
  },
  async leerMeta(id) {
    const r = await tx('meta', 'readonly', t => pedir(t.objectStore('meta').get(id)));
    return r ? r.valor : null;
  },
  escribirMeta(id, valor) {
    return tx('meta', 'readwrite', t => pedir(t.objectStore('meta').put({ id, valor })));
  },

  // --- Respaldo ---
  async exportar() {
    const datos = { app: 'nunez-automotriz', version: 1, fecha: new Date().toISOString() };
    for (const t of TABLAS) datos[t] = await this.todos(t);
    return datos;
  },
  async importar(datos) {
    if (!datos || datos.app !== 'nunez-automotriz') throw new Error('El archivo no es un respaldo de esta app.');
    for (const tabla of TABLAS) {
      if (!Array.isArray(datos[tabla])) continue;
      await tx(tabla, 'readwrite', t => { const s = t.objectStore(tabla); s.clear(); for (const o of datos[tabla]) s.put(o); });
    }
    await this.encolarTodo();
  },
  async borrarTodoLocal() {
    await tx([...TABLAS, ...INTERNAS], 'readwrite', t => { for (const n of [...TABLAS, ...INTERNAS]) t.objectStore(n).clear(); });
  },
};

// Datos iniciales la primera vez que se usa la app (si la nube ya tiene datos, no se ejecuta)
export async function sembrar() {
  const config = await db.obtener('config', 'taller');
  if (config) return;
  await db.guardar('config', {
    id: 'taller',
    nombre: marcaTaller(null).nombre,
    lema: '',
    rut: '',
    direccion: '',
    telefono: '',
    correo: '',
    iva: 19,
    valorHora: 25000,
    proximoNumero: 1,
  });
  const servicios = [
    ['Mantenimiento', 2, 60000],
    ['Diagnóstico mecánico', 1, 25000],
    ['Diagnóstico eléctrico', 1, 30000],
    ['Inspección vacaciones', 1, 25000],
    ['Inspección pre compra', 1.5, 35000],
  ];
  for (const [nombre, horas, valor] of servicios) {
    await db.guardar('servicios', { nombre, horas, valor, activo: true });
  }
  // Demostración: además, datos de ejemplo inventados (solo instalaciones con DEMO = true)
  if (instalacion.DEMO) await (await import('./ejemplo.js')).sembrarEjemplo(db);
}
