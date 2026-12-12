// Bitácora de la orden: lo que se va encontrando en el vehículo una vez en el taller
// (fugas, piezas en mal estado, repuestos adicionales, notas). Con todas las órdenes de una patente
// forma la hoja de vida del vehículo. Se guarda en o.bitacora = [{ id, fecha, tipo, texto, autor, alCliente, fotoId }].
import { db, nuevoId } from '../db.js';
import { ico } from '../iconos.js';
import { esc, aviso, fecha, confirmar, comprimirFoto } from '../util.js';
import { clave } from '../espacio.js';

export const TIPOS_BITACORA = [
  { id: 'hallazgo', nombre: 'Hallazgo', color: '#0284c7' },
  { id: 'fuga', nombre: 'Fuga', color: '#d97706' },
  { id: 'pieza', nombre: 'Pieza en mal estado', color: '#dc2626' },
  { id: 'repuesto', nombre: 'Repuesto adicional', color: '#7c3aed' },
  { id: 'nota', nombre: 'Nota', color: '#52525b' },
];
export const tipoBitacora = id => TIPOS_BITACORA.find(t => t.id === id) || TIPOS_BITACORA[0];
// Entradas que se le muestran al cliente (PDF), de la más antigua a la más nueva
export const bitacoraCliente = o => (o.bitacora || []).filter(b => b.alCliente).sort((a, b) => a.fecha.localeCompare(b.fecha));

export async function montarBitacora(cont, o, guardar, { alCambiarFotos, alPasarAPresupuesto } = {}) {
  o.bitacora = o.bitacora || [];
  const personal = (await db.todos('tecnicos')).filter(p => p.activo !== false);
  let ultimoAutor = '';
  try { ultimoAutor = localStorage.getItem(clave('autor-bitacora')) || ''; } catch { /* sin almacenamiento */ }
  let fotoNueva = null;

  cont.innerHTML = `
    <section class="tarjeta" id="bitacora">
      <h2>${ico('historial')} Bitácora del vehículo</h2>
      <p class="muted" style="margin-top:-.3rem">Anota lo que vayas encontrando en el taller: una fuga, una pieza mala, un repuesto adicional. Queda con fecha y forma la hoja de vida del vehículo.</p>
      <form id="f-bit">
        <div class="campo"><label>¿Qué es?</label>
          <div class="segmentos">${TIPOS_BITACORA.map((t, i) => `<label><input type="radio" name="tipo" value="${t.id}" ${i === 0 ? 'checked' : ''}><span>${t.nombre}</span></label>`).join('')}</div>
        </div>
        <div class="campo"><label for="bit-txt">Detalle *</label><textarea id="bit-txt" name="texto" required placeholder="Ej: fuga de aceite por el retén del cigüeñal"></textarea></div>
        <div class="fila-campos">
          <div class="campo"><label for="bit-autor">Quién lo anota</label>
            <select id="bit-autor" name="autor"><option value="">—</option>${personal.map(p => `<option ${p.nombre === ultimoAutor ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></div>
          <div class="campo"><label>Foto (opcional)</label>
            <div class="acciones">
              <label class="btn btn-chico">${ico('camara')} <span id="bit-foto-txt">Tomar foto</span><input type="file" accept="image/*" capture="environment" class="oculto" id="bit-foto"></label>
              <label class="btn btn-chico">${ico('imagen')} Desde galería<input type="file" accept="image/*" class="oculto" id="bit-galeria"></label>
            </div></div>
        </div>
        <label class="check"><input type="checkbox" name="alCliente" checked> Mostrar al cliente en el PDF</label>
        <div class="acciones"><button class="btn btn-rojo" type="submit">${ico('mas')} Agregar a la bitácora</button></div>
      </form>
      <ul class="bitacora" id="bit-lista"></ul>
    </section>`;

  const lista = cont.querySelector('#bit-lista');
  const pintar = () => {
    const orden = [...o.bitacora].sort((a, b) => b.fecha.localeCompare(a.fecha));
    lista.innerHTML = orden.length ? orden.map(b => {
      const t = tipoBitacora(b.tipo);
      return `<li>
        <div class="bit-cab"><span class="chip" style="background:${t.color}">${esc(t.nombre)}</span><span class="muted">${fecha(b.fecha, true)}${b.autor ? ' · ' + esc(b.autor) : ''}</span></div>
        <p>${esc(b.texto)}</p>
        <div class="bit-pie"><span class="muted">${b.alCliente ? 'Se muestra al cliente' : 'Solo interno'}${b.fotoId ? ' · ' + ico('camara') + ' con foto' : ''}${b.enPresupuesto ? ' · ya está en el presupuesto' : ''}</span>
          <span class="acciones">${b.tipo === 'repuesto' && !b.enPresupuesto && alPasarAPresupuesto ? `<button class="btn btn-chico" type="button" data-pasar="${b.id}">Pasar al presupuesto</button>` : ''}
          <button class="btn-icono" type="button" data-borrar-bit="${b.id}" aria-label="Borrar de la bitácora">${ico('basura')}</button></span></div>
      </li>`;
    }).join('') : '<li class="muted">Aún no hay anotaciones.</li>';
  };
  pintar();

  for (const inp of cont.querySelectorAll('#bit-foto, #bit-galeria')) inp.addEventListener('change', async ev => {
    const archivo = ev.target.files[0];
    ev.target.value = '';
    if (!archivo) return;
    try { fotoNueva = await comprimirFoto(archivo); cont.querySelector('#bit-foto-txt').textContent = 'Foto lista ✓'; }
    catch { aviso('No se pudo leer la foto', 'error'); }
  });

  cont.querySelector('#f-bit').addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) return;
    const entrada = { id: nuevoId(), fecha: new Date().toISOString(), tipo: fd.get('tipo') || 'hallazgo', texto, autor: fd.get('autor') || '', alCliente: fd.get('alCliente') === 'on' };
    if (fotoNueva) {
      const foto = await db.guardar('fotos', { ordenId: o.id, datos: fotoNueva, fecha: entrada.fecha, etapa: o.etapa, nota: 'Bitácora: ' + texto.slice(0, 60) });
      entrada.fotoId = foto.id;
    }
    o.bitacora.push(entrada);
    await guardar();
    try { if (entrada.autor) localStorage.setItem(clave('autor-bitacora'), entrada.autor); } catch { /* sin almacenamiento */ }
    const conFoto = !!fotoNueva;
    fotoNueva = null;
    ev.target.querySelector('#bit-txt').value = '';
    cont.querySelector('#bit-foto-txt').textContent = 'Tomar foto';
    pintar();
    aviso('Anotado en la bitácora');
    if (conFoto && alCambiarFotos) alCambiarFotos();
  });

  lista.addEventListener('click', async ev => {
    const borrar = ev.target.closest('[data-borrar-bit]');
    if (borrar) {
      if (!(await confirmar('¿Borrar esta anotación de la bitácora?'))) return;
      o.bitacora = o.bitacora.filter(b => b.id !== borrar.dataset.borrarBit);
      await guardar(); pintar(); return;
    }
    const pasar = ev.target.closest('[data-pasar]');
    if (pasar) {
      const b = o.bitacora.find(x => x.id === pasar.dataset.pasar);
      if (!b) return;
      b.enPresupuesto = true;
      await alPasarAPresupuesto(b);
      pintar();
    }
  });
}

// Hoja de vida: lo anotado en órdenes anteriores del mismo vehículo
export function htmlBitacoraAnterior(anteriores) {
  const filas = anteriores.flatMap(x => (x.bitacora || []).map(b => ({ ...b, numero: x.numero, ordenId: x.id }))).sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (!filas.length) return '';
  return `<h3 style="margin-top:1rem">Hallazgos de visitas anteriores</h3>
    <ul class="bitacora">${filas.map(b => `<li>
      <div class="bit-cab"><span class="chip" style="background:${tipoBitacora(b.tipo).color}">${esc(tipoBitacora(b.tipo).nombre)}</span><span class="muted">${fecha(b.fecha)} · <a href="#/orden/${b.ordenId}">Orden N° ${b.numero}</a>${b.autor ? ' · ' + esc(b.autor) : ''}</span></div>
      <p>${esc(b.texto)}</p></li>`).join('')}</ul>`;
}
