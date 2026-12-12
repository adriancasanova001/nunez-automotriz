// Secciones extra del detalle de una orden: caja (pagos), recepción con firma,
// próxima mantención, historial del vehículo, respuesta del cliente y descuento de stock.
import { db, nuevoId } from '../db.js';
import { esc, pesos, fecha, hoyISO, etapa, totales, aviso, modal, confirmar, datosFormulario } from '../util.js';
import { montarDanos } from './danos.js';
import { htmlBitacoraAnterior } from './bitacora.js';

export const FORMAS_PAGO = ['Efectivo', 'Transferencia', 'Débito', 'Crédito', 'Otro'];

export function pagado(o) {
  return (o.pagos || []).reduce((s, p) => s + (Number(p.monto) || 0), 0);
}

const CHEQUEOS = [
  ['rayones', 'Rayones'], ['abolladuras', 'Abolladuras'], ['vidrios', 'Vidrios trizados'],
  ['luces', 'Luces malas'], ['tablero', 'Testigos encendidos'], ['radio', 'Radio / pantalla'],
  ['repuesto', 'Rueda de repuesto'], ['gata', 'Gata y llave'], ['documentos', 'Documentos'],
];
// Para motos cambia lo que se revisa al recibir
const CHEQUEOS_MOTO = [
  ['rayones', 'Rayones'], ['abolladuras', 'Golpes o señales de caída'], ['luces', 'Luces malas'],
  ['tablero', 'Testigos encendidos'], ['espejos', 'Espejos dañados o faltantes'], ['casco', 'Deja casco'],
  ['maleta', 'Maleta / top case'], ['herramientas', 'Herramientas'], ['documentos', 'Documentos'],
];
const chequeosDe = o => (o.vehiculo?.tipo === 'moto' ? CHEQUEOS_MOTO : CHEQUEOS);
const COMBUSTIBLE = ['Reserva', '1/4', '1/2', '3/4', 'Lleno'];

// ---------- Recepción: piezas que usan la orden nueva (todo en una pantalla) y el detalle de la orden ----------
export const htmlChequeos = (o, rec = {}) => chequeosDe(o).map(([k, n]) => `<label class="check"><input type="checkbox" name="${k}" ${rec[k] ? 'checked' : ''}> ${n}</label>`).join('');

export function htmlRecepcion(o, rec = {}) {
  return `
        <div class="campo"><label>Combustible</label>
          <div class="segmentos">${COMBUSTIBLE.map(n => `<label><input type="radio" name="combustible" value="${n}" ${rec.combustible === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
        </div>
        <div class="campo"><label>Estado al recibir (marca lo que corresponda)</label>
          <div class="chequeos" id="rec-chequeos">${htmlChequeos(o, rec)}</div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="r-obj">Objetos de valor dentro</label><input id="r-obj" name="objetos" value="${esc(rec.objetos || '')}" placeholder="Ej: lentes, cargador"></div>
          <div class="campo"><label for="r-obs">Observaciones</label><input id="r-obs" name="observaciones" value="${esc(rec.observaciones || '')}" placeholder="Ej: rayón puerta trasera izq."></div>
        </div>
        <div class="campo" id="campo-firma"><label>Firma del cliente</label>
          <div class="firma-caja">
            ${rec.firma ? `<img src="${rec.firma}" alt="Firma del cliente" id="firma-img">` : ''}
            <canvas id="firma" class="${rec.firma ? 'oculto' : ''}" aria-label="Espacio para firmar con el dedo"></canvas>
          </div>
          <div class="acciones" style="margin-top:.4rem">
            <button class="btn btn-borrar-firma" type="button" id="b-firma-limpiar">✕ Borrar firma</button>
          </div>
          <p class="muted" id="nota-firma" style="margin:.35rem 0 0;font-size:.84rem">${rec.firma ? 'Para cambiarla, toca Borrar firma y el cliente firma de nuevo.' : 'El cliente firma con el dedo en el recuadro blanco. Si queda mal, toca Borrar firma.'}</p>
        </div>`;
}

/** Pasa lo marcado en el formulario (combustible, estado, objetos, observaciones) a la recepción. */
export function leerRecepcion(fd, o, rec) {
  rec.combustible = fd.get('combustible') || '';
  for (const [k] of chequeosDe(o)) rec[k] = fd.get(k) === 'on';
  rec.objetos = String(fd.get('objetos') || '').trim();
  rec.observaciones = String(fd.get('observaciones') || '').trim();
}

/** Recuadro para firmar con el dedo. */
export function lienzoFirma(canvas) {
  const c = canvas.getContext('2d');
  let firmado = false, dibujando = false;
  const preparar = () => {
    const r = canvas.getBoundingClientRect();
    const escala = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, r.width * escala); canvas.height = Math.max(1, r.height * escala);
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#111';
    firmado = false;
  };
  requestAnimationFrame(preparar);
  const pos = ev => { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  canvas.addEventListener('pointerdown', ev => {
    if (!firmado && Math.abs(canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1) - canvas.width) > 2) preparar();   // cambió el tamaño (giró el celular)
    dibujando = true; canvas.setPointerCapture(ev.pointerId); c.beginPath(); c.moveTo(...pos(ev));
  });
  canvas.addEventListener('pointermove', ev => { if (!dibujando) return; c.lineTo(...pos(ev)); c.stroke(); firmado = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => canvas.addEventListener(t, () => { dibujando = false; }));
  return {
    hayFirma: () => firmado,
    limpiar: () => { preparar(); c.clearRect(0, 0, canvas.width, canvas.height); },
    png: () => {   // firma en PNG chica para que no pese
      const t = document.createElement('canvas'); t.width = 600; t.height = 200;
      const tc = t.getContext('2d'); tc.fillStyle = '#fff'; tc.fillRect(0, 0, 600, 200); tc.drawImage(canvas, 0, 0, 600, 200);
      return t.toDataURL('image/png');
    },
  };
}

// ---------- Respuesta del cliente (desde el enlace de seguimiento) ----------
export function bannerAprobacion(o) {
  const a = o.aprobacion;
  if (!a) return '';
  const ok = a.estado === 'aprobado';
  return `<div class="tarjeta aviso-cliente ${ok ? 'ok' : 'no'}">
    <b>${ok ? '✓ El cliente APROBÓ el presupuesto' : '✕ El cliente RECHAZÓ el presupuesto'}</b>
    <span class="muted"> · ${fecha(a.fecha, true)}</span>
    ${a.comentario ? `<p style="margin:.4rem 0 0">“${esc(a.comentario)}”</p>` : ''}
  </div>`;
}

export async function marcarAprobacionVista(o) {
  if (o.aprobacion && !o.aprobacion.visto) {
    o.aprobacion.visto = true;
    await db.guardar('ordenes', o);
  }
}

// ---------- Descontar repuestos del inventario al terminar ----------
export async function descontarStock(o) {
  if (o.stockDescontado) return 0;
  let n = 0;
  for (const it of o.presupuesto?.items || []) {
    if (it.tipo !== 'repuesto' || !it.repuestoId) continue;
    const r = await db.obtener('repuestos', it.repuestoId);
    if (!r) continue;
    r.stock = (Number(r.stock) || 0) - (Number(it.cant) || 0);
    r.movimientos = [...(r.movimientos || []), { fecha: new Date().toISOString(), cant: -(Number(it.cant) || 0), nota: `OT N° ${o.numero}` }].slice(-50);
    await db.guardar('repuestos', r);
    n++;
  }
  o.stockDescontado = true;
  return n;
}

// ---------- Secciones ----------
export async function extras(cont, o, ctx, guardar, alCambiarFotos) {
  const todas = await db.todos('ordenes');
  const pat = o.vehiculo?.patente;
  const anteriores = todas.filter(x => x.id !== o.id && pat && x.vehiculo?.patente === pat).sort((a, b) => b.creada.localeCompare(a.creada));
  o.recepcion = o.recepcion || {};
  const rec = o.recepcion;

  cont.innerHTML = `
    <div class="grilla grilla-2">
      <section class="tarjeta solo-pro" id="caja">
        <div class="cab-vista" style="margin-bottom:.4rem"><h2 style="margin:0">Caja</h2><button class="btn btn-chico btn-rojo" id="b-pago">+ Registrar pago</button></div>
        <div id="caja-cuerpo"></div>
      </section>

      <section class="tarjeta">
        <h2>Próxima mantención</h2>
        <p class="muted" style="margin-top:-.3rem">La app te recuerda en la Agenda cuando toque avisarle al cliente.</p>
        <form id="f-mant">
          <div class="fila-campos">
            <div class="campo"><label for="pm-f">Fecha</label><input id="pm-f" name="fecha" type="date" value="${esc(o.proximaMantencion?.fecha || '')}"></div>
            <div class="campo"><label for="pm-k">Kilometraje</label><input id="pm-k" name="km" inputmode="numeric" value="${esc(o.proximaMantencion?.km || '')}" placeholder="${o.vehiculo?.km ? 'Ej: ' + (Number(o.vehiculo.km) + 10000) : ''}"></div>
          </div>
          <div class="campo"><label for="pm-n">Qué toca</label><input id="pm-n" name="nota" value="${esc(o.proximaMantencion?.nota || '')}" placeholder="Ej: cambio de aceite y filtros"></div>
          <div class="acciones">
            <button class="btn btn-chico" type="submit">Guardar</button>
            <button class="btn btn-chico" type="button" data-sugerir="6">En 6 meses</button>
            <button class="btn btn-chico" type="button" data-sugerir="12">En 1 año</button>
          </div>
        </form>
      </section>
    </div>

    <section class="tarjeta">
      <div class="cab-vista" style="margin-bottom:.4rem"><h2 style="margin:0">Recepción del vehículo</h2>
        ${rec.firma ? `<span class="chip" style="background:var(--verde)">Firmada ${fecha(rec.fechaFirma, true)}</span>` : '<span class="chip" style="background:#52525b">Sin firma</span>'}</div>
      <div id="danos-auto"></div>
      <form id="f-rec">
        ${htmlRecepcion(o, rec)}
        <div class="acciones barra-guardar"><button class="btn btn-rojo" type="submit">Guardar recepción</button></div>
      </form>
    </section>

    <section class="tarjeta">
      <h2>Hoja de vida del vehículo ${esc(pat || '')}</h2>
      ${anteriores.length ? `<div class="tabla-wrap"><table>
        <thead><tr><th>N°</th><th>Fecha</th><th class="num">Km</th><th>Trabajo</th><th>Etapa</th><th class="num">Total</th></tr></thead>
        <tbody>${anteriores.map(x => `<tr class="fila-link" data-ir="${x.id}">
          <td>${x.numero}</td><td>${fecha(x.creada)}</td><td class="num">${x.vehiculo?.km ? Number(x.vehiculo.km).toLocaleString('es-CL') : '—'}</td>
          <td>${esc((x.presupuesto?.items || []).map(i => i.desc).filter(Boolean).slice(0, 3).join(', ') || x.motivo || '—')}</td>
          <td><span class="chip" style="background:${etapa(x.etapa).color}">${esc(etapa(x.etapa).nombre)}</span></td>
          <td class="num">${pesos(totales(x, ctx.config).total)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted" style="margin:0">Es la primera vez que este vehículo viene al taller.</p>'}
      ${htmlBitacoraAnterior(anteriores)}
    </section>`;

  // --- Esquema del vehículo para marcar daños ---
  montarDanos(cont.querySelector('#danos-auto'), o, guardar, alCambiarFotos);

  // --- Caja ---
  const cajaCuerpo = cont.querySelector('#caja-cuerpo');
  const pintarCaja = () => {
    const total = totales(o, ctx.config).total;
    const pag = pagado(o);
    const saldo = total - pag;
    cajaCuerpo.innerHTML = `
      <div class="caja-resumen">
        <div><span class="muted">Total</span><b>${pesos(total)}</b></div>
        <div><span class="muted">Pagado</span><b class="txt-ok">${pesos(pag)}</b></div>
        <div><span class="muted">Saldo</span><b class="${saldo > 0 ? 'txt-mal' : 'txt-ok'}">${pesos(saldo)}</b></div>
      </div>
      ${(o.pagos || []).length ? `<ul class="lista">${o.pagos.map(p => `
        <li><span>${fecha(p.fecha)} · <b>${esc(p.forma)}</b>${p.nota ? ` <span class="muted">· ${esc(p.nota)}</span>` : ''}</span>
        <span style="white-space:nowrap">${pesos(p.monto)} <button class="btn-icono" data-quitar-pago="${p.id}" aria-label="Quitar pago">✕</button></span></li>`).join('')}</ul>`
      : '<p class="muted" style="margin:.5rem 0 0">Sin pagos registrados.</p>'}`;
  };
  pintarCaja();
  cont.querySelector('#b-pago').addEventListener('click', () => {
    const saldo = totales(o, ctx.config).total - pagado(o);
    const m = modal('Registrar pago', `
      <form>
        <div class="fila-campos">
          <div class="campo"><label for="p-m">Monto ($) *</label><input id="p-m" name="monto" inputmode="numeric" required value="${saldo > 0 ? saldo : ''}"></div>
          <div class="campo"><label for="p-f">Fecha</label><input id="p-f" name="fecha" type="date" value="${hoyISO()}"></div>
        </div>
        <div class="campo"><label>Forma de pago</label>
          <div class="segmentos">${FORMAS_PAGO.map((f, i) => `<label><input type="radio" name="forma" value="${f}" ${i === 0 ? 'checked' : ''}><span>${f}</span></label>`).join('')}</div></div>
        <div class="campo"><label for="p-n">Nota</label><input id="p-n" name="nota" placeholder="Ej: abono inicial"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Guardar pago</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const monto = Number(String(f.monto).replace(/\D/g, '')) || 0;
      if (!monto) { aviso('Escribe el monto', 'error'); return; }
      o.pagos = [...(o.pagos || []), { id: nuevoId(), monto, fecha: f.fecha || hoyISO(), forma: f.forma || 'Efectivo', nota: f.nota }];
      await guardar();
      m.cerrar(); pintarCaja(); aviso('Pago registrado');
    });
  });
  cajaCuerpo.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-quitar-pago]');
    if (!b || !(await confirmar('¿Quitar este pago?'))) return;
    o.pagos = (o.pagos || []).filter(p => p.id !== b.dataset.quitarPago);
    await guardar(); pintarCaja();
  });

  // --- Próxima mantención ---
  const fMant = cont.querySelector('#f-mant');
  fMant.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sugerir]');
    if (!b) return;
    const d = new Date(); d.setMonth(d.getMonth() + Number(b.dataset.sugerir));
    fMant.querySelector('#pm-f').value = d.toISOString().slice(0, 10);
    if (!fMant.querySelector('#pm-k').value && o.vehiculo?.km) fMant.querySelector('#pm-k').value = Number(o.vehiculo.km) + (b.dataset.sugerir === '6' ? 5000 : 10000);
  });
  fMant.addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = datosFormulario(ev.target);
    o.proximaMantencion = f.fecha || f.km ? { fecha: f.fecha || null, km: Number(String(f.km).replace(/\D/g, '')) || null, nota: f.nota, avisado: false } : null;
    await guardar(); aviso(o.proximaMantencion ? 'Mantención agendada' : 'Mantención quitada');
  });

  // --- Recepción con firma ---
  const canvas = cont.querySelector('#firma');
  const firma = lienzoFirma(canvas);
  cont.querySelector('#b-firma-limpiar').addEventListener('click', async () => {
    const guardada = Boolean(rec.firma);
    if (!guardada && !firma.hayFirma()) { aviso('Todavía no hay firma'); return; }
    if (!(await confirmar(guardada ? '¿Borrar la firma del cliente? Tendrá que firmar de nuevo.' : '¿Borrar lo que se firmó?'))) return;
    if (guardada) {   // la firma ya estaba guardada: se borra y se guarda de inmediato, sin esperar "Guardar recepción"
      rec.firma = null; rec.fechaFirma = null;
      delete rec.borrarFirma;
      await guardar();
      // La tarjeta de recepción se muestra fuera de "cont" (la orden la mueve a su pestaña): se busca desde el lienzo
      const tarjeta = canvas.closest('section');
      tarjeta?.querySelector('#firma-img')?.remove();
      canvas.classList.remove('oculto');
      const chip = tarjeta?.querySelector('.cab-vista .chip');
      if (chip) { chip.textContent = 'Sin firma'; chip.style.background = '#52525b'; }
      const nota = tarjeta?.querySelector('#nota-firma');
      if (nota) nota.textContent = 'El cliente firma con el dedo en el recuadro blanco. Si queda mal, toca Borrar firma.';
    }
    firma.limpiar();
    aviso(guardada ? 'Firma borrada' : 'Listo, puede firmar de nuevo');
  });
  cont.querySelector('#f-rec').addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    leerRecepcion(fd, o, rec);
    if (firma.hayFirma()) { rec.firma = firma.png(); rec.fechaFirma = new Date().toISOString(); }
    else if (rec.borrarFirma) { rec.firma = null; rec.fechaFirma = null; }
    delete rec.borrarFirma;
    await guardar();
    aviso('Recepción guardada');
    ctx.refrescar();
  });

  cont.addEventListener('click', ev => {
    const fila = ev.target.closest('[data-ir]');
    if (fila) ctx.navegar('#/orden/' + fila.dataset.ir);
  });
}
