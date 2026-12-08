import { ico } from './iconos.js';
// Utilidades comunes: etapas, formatos, teléfonos, fotos y avisos.

export const ETAPAS = [
  { id: 'ingreso', nombre: 'Ingreso', color: '#6b7280' },
  { id: 'taller', nombre: 'Ingreso a taller', color: '#2563eb' },
  { id: 'diagnostico', nombre: 'En diagnóstico', color: '#7c3aed' },
  { id: 'espera_aut', nombre: 'Espera de autorización', color: '#d97706' },
  { id: 'espera_rep', nombre: 'Espera de repuestos', color: '#ea580c' },
  { id: 'cliente_rep', nombre: 'Con el cliente, espera repuestos', color: '#a16207' },
  { id: 'trabajos', nombre: 'Autorizado, en trabajos', color: '#dc2626' },
  { id: 'calidad', nombre: 'Prueba de ruta / control de calidad', color: '#0891b2' },
  { id: 'terminado', nombre: 'Terminado', color: '#16a34a' },
  { id: 'facturado', nombre: 'Facturado', color: '#111827' },
];

export const ETAPAS_ACTIVAS = ETAPAS.filter(e => e.id !== 'facturado').map(e => e.id);

export function etapa(id) {
  return ETAPAS.find(e => e.id === id) || ETAPAS[0];
}

export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function pesos(n) {
  return '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
}

export function fecha(iso, conHora = false) {
  if (!iso) return '';
  const d = new Date(iso);
  const opc = { day: '2-digit', month: '2-digit', year: 'numeric' };
  if (conHora) Object.assign(opc, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('es-CL', opc);
}

export function hoyISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function duracion(ms) {
  if (!ms || ms < 0) return '—';
  const horas = ms / 36e5;
  if (horas < 24) return horas.toFixed(1).replace('.', ',') + ' h';
  return (horas / 24).toFixed(1).replace('.', ',') + ' días';
}

export function patente(txt) {
  return String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// Deja el teléfono listo para WhatsApp (Chile): 9 1234 5678 -> 56912345678
export function telefonoWsp(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9 && d.startsWith('9')) d = '56' + d;
  if (d.length === 8) d = '569' + d;
  return d;
}

export function enlaceWsp(tel, texto) {
  const n = telefonoWsp(tel);
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}

// Achica la foto antes de guardarla para no llenar el celular
export function comprimirFoto(archivo, maxLado = 1600, calidad = 0.75) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', calidad));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la foto')); };
    img.src = url;
  });
}

export function dataUrlAArchivo(dataUrl, nombre) {
  const [cab, b64] = dataUrl.split(',');
  const tipo = cab.match(/:(.*?);/)[1];
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new File([arr], nombre, { type: tipo });
}

export function aviso(texto, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = 'aviso aviso-' + tipo;
  el.textContent = texto;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('visible'));
  setTimeout(() => { el.classList.remove('visible'); setTimeout(() => el.remove(), 300); }, 2600);
}

// Ventana emergente simple. Devuelve el elemento del contenido.
export function modal(titulo, html, { onCerrar } = {}) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-cab"><h3>${esc(titulo)}</h3><button class="btn-icono" data-cerrar aria-label="Cerrar">${ico('x')}</button></div>
      <div class="modal-cuerpo">${html}</div>
    </div>`;
  const cerrar = () => { fondo.remove(); onCerrar && onCerrar(); };
  fondo.addEventListener('click', e => { if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar(); });
  document.body.appendChild(fondo);
  const cuerpo = fondo.querySelector('.modal-cuerpo');
  cuerpo.cerrar = cerrar;
  const primero = cuerpo.querySelector('input, select, textarea');
  if (primero) setTimeout(() => primero.focus(), 50);
  return cuerpo;
}

export function confirmar(texto) {
  return Promise.resolve(window.confirm(texto));
}

export function datosFormulario(form) {
  const obj = {};
  for (const [k, v] of new FormData(form).entries()) obj[k] = typeof v === 'string' ? v.trim() : v;
  return obj;
}

// Totales del presupuesto de una orden
export function totales(orden, config) {
  const items = orden.presupuesto?.items || [];
  let manoObra = 0, repuestos = 0, costoRepuestos = 0;
  for (const it of items) {
    const sub = (Number(it.cant) || 0) * (Number(it.precio) || 0);
    if (it.tipo === 'repuesto') {
      repuestos += sub;
      costoRepuestos += (Number(it.cant) || 0) * (Number(it.costo) || 0);
    } else {
      manoObra += sub;
    }
  }
  const descuento = Number(orden.presupuesto?.descuento) || 0;
  const neto = Math.max(0, manoObra + repuestos - descuento);
  const conIva = orden.presupuesto?.conIva !== false;
  const iva = conIva ? Math.round(neto * (Number(config?.iva ?? 19) / 100)) : 0;
  const total = neto + iva;
  const ayudante = Number(orden.ayudante?.monto) || 0;
  const utilidad = neto - costoRepuestos - ayudante;
  return { manoObra, repuestos, costoRepuestos, descuento, neto, iva, total, ayudante, utilidad, conIva };
}

// Personal del taller: cada persona puede ser asesor de servicio, técnico o ambos.
// (Los registros antiguos sin roles cuentan como ambos.)
export function esAsesor(p) { return p?.roles ? !!p.roles.asesor : true; }
export function esTecnico(p) { return p?.roles ? !!p.roles.tecnico : true; }

// Momento en que la orden entró a una etapa (la primera vez)
export function fechaEtapa(orden, idEtapa) {
  const h = (orden.historial || []).find(x => x.etapa === idEtapa);
  return h ? h.fecha : null;
}
