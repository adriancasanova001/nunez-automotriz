// Marca: el PRODUCTO (la app que se vende a muchos talleres) y la marca de CADA TALLER (su nombre, logo y color).
// La app nunca lleva escrito el nombre de un taller: sale de Ajustes (config) o, en una instalación piloto,
// de TALLER_PILOTO en config-nube.js (archivo propio de cada instalación).
import * as instalacion from './config-nube.js';
import { clave } from './espacio.js';

export const PRODUCTO = {
  nombre: 'Taller al Día',
  lema: 'Tu taller, ordenaíto.',
  icono: 'img/producto/icono.svg',
  color: '#0f766e',
  firma: 'Hecho con Ordenaíto',
};

const PILOTO = instalacion.TALLER_PILOTO || null;
// Colores con nombre que antes se elegían por equipo (se respetan si el taller aún no fija su color)
const COLORES_ANTIGUOS = { rojo: '#e10600', celeste: '#0288d1', grafito: '#3f3f46', verde: '#16a34a', naranjo: '#ea580c', morado: '#7c3aed' };
export const COLORES_SUGERIDOS = [
  { nombre: 'Rojo', color: '#e10600' }, { nombre: 'Naranjo', color: '#ea580c' }, { nombre: 'Ámbar', color: '#d97706' },
  { nombre: 'Verde', color: '#15803d' }, { nombre: 'Esmeralda', color: '#0f766e' }, { nombre: 'Celeste', color: '#0284c7' },
  { nombre: 'Azul', color: '#2563eb' }, { nombre: 'Morado', color: '#7c3aed' }, { nombre: 'Grafito', color: '#3f3f46' },
];
const CLAVE_CACHE = clave('marca');

// Un logo solo puede ser una imagen incrustada (la que sube el taller) o un archivo propio de la app.
// Nunca una dirección externa ni texto con comillas: el valor llega desde la base y se escribe en el HTML.
export function logoSeguro(v) {
  if (typeof v !== 'string' || v.length > 400000) return '';
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return v;
  if (/^img\/[\w-]+(\/[\w-]+)*\.(png|jpe?g|webp|svg)$/.test(v)) return v;
  return '';
}

const esHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
export function hexARgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function iniciales(nombre) {
  const p = String(nombre || '').replace(/taller|automotriz|mecánic[oa]|servicio/gi, ' ').trim().split(/\s+/).filter(Boolean);
  const base = p.length ? p : String(nombre || 'T').split(/\s+/);
  return (base[0]?.[0] || 'T').toUpperCase() + (base[1]?.[0] || '').toUpperCase();
}

// Marca efectiva del taller: lo guardado en Ajustes manda; si falta, lo de la instalación; si no, el producto.
export function marcaTaller(config) {
  const nombre = config?.nombre || PILOTO?.nombre || 'Mi taller';
  let color = esHex(config?.color) ? config.color : '';
  if (!color) {
    let antiguo = '';
    try { antiguo = COLORES_ANTIGUOS[localStorage.getItem(clave('acento'))] || ''; } catch { /* sin almacenamiento */ }
    color = antiguo || (esHex(PILOTO?.color) ? PILOTO.color : PRODUCTO.color);
  }
  const propio = logoSeguro(config?.logo);
  return {
    nombre,
    lema: config?.lema || '',
    logo: propio || logoSeguro(PILOTO?.logo),                                                  // cuadrado chico (barra superior)
    logoGrande: propio || logoSeguro(PILOTO?.logoGrande) || logoSeguro(PILOTO?.logo),         // pantalla de entrada
    logoDoc: propio || logoSeguro(PILOTO?.logoDoc) || logoSeguro(PILOTO?.logo),               // PDF e impresión (fondo blanco)
    color,
    iniciales: iniciales(nombre),
  };
}

// Pone el color del taller en toda la app (los tonos claros y oscuros se derivan en el CSS)
export function aplicarColor(hex) {
  if (!esHex(hex)) return;
  const [r, g, b] = hexARgb(hex);
  const luz = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const s = document.documentElement.style;
  s.setProperty('--acento', hex);
  s.setProperty('--acento-rgb', `${r} ${g} ${b}`);
  s.setProperty('--sobre-acento', luz > 0.62 ? '#111827' : '#ffffff');
}

function htmlLogo(m, lado = 38) {
  return m.logo
    ? `<img src="${m.logo}" alt="" width="${lado}" height="${lado}">`
    : `<i class="marca-ini" aria-hidden="true">${m.iniciales}</i>`;
}

// Dibuja la marca del taller en la barra superior, el título y el color. Se guarda una copia liviana
// para que la próxima vez aparezca al instante, antes de abrir la base de datos.
export function aplicarMarca(config, { guardar = true } = {}) {
  const m = marcaTaller(config);
  aplicarColor(m.color);
  document.querySelectorAll('[data-marca]').forEach(el => {
    el.innerHTML = `${htmlLogo(m)}<span>${m.nombre.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</span>`;
  });
  if (!document.body.classList.contains('guia')) document.title = `${m.nombre} · ${PRODUCTO.nombre}`;
  if (guardar) {
    try {
      localStorage.setItem(CLAVE_CACHE, JSON.stringify({ nombre: m.nombre, color: m.color, logo: m.logo.length < 60000 ? m.logo : '' }));
    } catch { /* sin espacio: no importa */ }
  }
  return m;
}

// Al abrir: usa la copia guardada (o la marca de la instalación) mientras cargan los datos
export function marcaInicial() {
  let cache = null;
  try { cache = JSON.parse(localStorage.getItem(CLAVE_CACHE)); } catch { /* nada guardado */ }
  return aplicarMarca(cache || null, { guardar: false });
}

// Achica el logo que sube el taller: cabe en 512 px y conserva la transparencia
export function prepararLogo(archivo, lado = 512) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * f)); c.height = Math.max(1, Math.round(img.height * f));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let datos = c.toDataURL('image/webp', 0.9);
      if (!datos.startsWith('data:image/webp')) datos = c.toDataURL('image/png');
      resolve(datos);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

// Para el PDF: cualquier logo (con o sin transparencia) como JPEG sobre blanco, con su tamaño
export function logoParaDocumento(src, lado = 600) {
  return new Promise((resolve, reject) => {
    if (!src) { reject(new Error('sin logo')); return; }
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      resolve({ datos: c.toDataURL('image/jpeg', 0.9), ancho: c.width, alto: c.height });
    };
    img.onerror = () => reject(new Error('logo ilegible'));
    img.src = src;
  });
}
