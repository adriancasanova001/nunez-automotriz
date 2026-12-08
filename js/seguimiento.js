// Página pública de seguimiento: el cliente ve su orden con el enlace que le mandó el taller.
// No usa sesión: solo puede leer lo que entrega la función ver_seguimiento para ese enlace.
import { SUPABASE_URL, SUPABASE_KEY } from './config-nube.js';
import { ETAPAS, esc, pesos, fecha, enlaceWsp } from './util.js';
import { aplicarMarca, marcaTaller, PRODUCTO } from './marca.js';

// Mientras carga: la marca de la instalación (el cliente no tiene nada guardado en su teléfono)
aplicarMarca(null, { guardar: false });

const cont = document.getElementById('seg');
const token = new URLSearchParams(location.search).get('t') || '';
// Pasos que se le muestran al cliente (más simples que las etapas internas)
const PASOS = [
  { nombre: 'Recibido', etapas: ['ingreso', 'taller'] },
  { nombre: 'Diagnóstico', etapas: ['diagnostico', 'espera_aut'] },
  { nombre: 'En reparación', etapas: ['espera_rep', 'cliente_rep', 'trabajos'] },
  { nombre: 'Control de calidad', etapas: ['calidad'] },
  { nombre: 'Listo', etapas: ['terminado', 'facturado'] },
];

let sb;
async function cliente() {
  if (!sb) {
    const { createClient } = await import('../lib/supabase.js');
    sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  }
  return sb;
}

function totales(o) {
  const items = o.presupuesto?.items || [];
  const neto0 = items.reduce((s, it) => s + (Number(it.cant) || 0) * (Number(it.precio) || 0), 0);
  const descuento = Number(o.presupuesto?.descuento) || 0;
  const neto = Math.max(0, neto0 - descuento);
  const iva = o.presupuesto?.conIva ? Math.round(neto * (Number(o.taller?.iva ?? 19) / 100)) : 0;
  return { neto, descuento, iva, total: neto + iva };
}

function pintar(o) {
  // La marca del taller que atiende esta orden (nombre, logo y color)
  const m = aplicarMarca(o.taller || null, { guardar: false });
  const paso = Math.max(0, PASOS.findIndex(p => p.etapas.includes(o.etapa)));
  const etapaInterna = ETAPAS.find(e => e.id === o.etapa);
  const t = totales(o);
  const saldo = Math.max(0, t.total - (Number(o.pagado) || 0));
  const v = o.vehiculo || {};
  const items = o.presupuesto?.items || [];
  const respondido = o.aprobacion?.estado;
  const puedeResponder = items.length && !['terminado', 'facturado'].includes(o.etapa);

  cont.innerHTML = `
    <div class="cab-vista">
      <div>
        <p style="margin:0">Hola ${esc(o.cliente || '')}</p>
        <h1>${esc([v.marca, v.modelo].filter(Boolean).join(' ') || 'Su vehículo')} · ${esc(v.patente || '')}</h1>
        <p>Orden N° ${esc(o.numero)} · Ingresó el ${fecha(o.creada)}${o.fechaCompromiso ? ` · Entrega estimada: <b>${fecha(o.fechaCompromiso + 'T12:00')}</b>` : ''}</p>
      </div>
    </div>

    <section class="tarjeta">
      <h2>Estado: <span style="color:var(--acento-texto)">${esc(PASOS[paso].nombre)}</span></h2>
      <ol class="pasos">${PASOS.map((p, i) => `<li class="${i < paso ? 'hecho' : i === paso ? 'actual' : ''}"><i>${i < paso || (i === PASOS.length - 1 && i === paso) ? '✓' : i + 1}</i><span>${esc(p.nombre)}</span></li>`).join('')}</ol>
      ${o.etapa === 'espera_aut' && !respondido ? '<p class="aviso-cliente ok" style="margin:.8rem 0 0">Estamos esperando su aprobación del presupuesto para continuar.</p>' : ''}
      ${o.etapa === 'espera_rep' || o.etapa === 'cliente_rep' ? '<p class="muted" style="margin:.8rem 0 0">Estamos esperando que lleguen los repuestos.</p>' : ''}
      ${o.etapa === 'terminado' ? '<p class="aviso-cliente ok" style="margin:.8rem 0 0">¡Su vehículo está listo para retiro!</p>' : ''}
    </section>

    ${o.diagnostico || o.motivo ? `<section class="tarjeta">
      ${o.motivo ? `<h3>Lo que nos pidió</h3><p style="white-space:pre-wrap;margin:0 0 .8rem">${esc(o.motivo)}</p>` : ''}
      ${o.diagnostico ? `<h3>Diagnóstico</h3><p style="white-space:pre-wrap;margin:0">${esc(o.diagnostico)}</p>` : ''}
    </section>` : ''}

    ${(o.fotos || []).length ? `<section class="tarjeta"><h2>Fotos</h2>
      <div class="galeria">${o.fotos.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img src="${esc(u)}" alt="Foto de su vehículo" loading="lazy"></a>`).join('')}</div>
    </section>` : ''}

    ${items.length ? `<section class="tarjeta"><h2>Presupuesto</h2>
      <div class="tabla-wrap"><table>
        <thead><tr><th>Detalle</th><th class="num">Cant.</th><th class="num">Valor</th></tr></thead>
        <tbody>${items.map(it => `<tr><td>${esc(it.desc || (it.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra'))}<br><span class="muted">${it.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra'}</span></td>
          <td class="num">${esc(it.cant)}</td><td class="num">${pesos((Number(it.cant) || 0) * (Number(it.precio) || 0))}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="resumen" style="margin-top:.6rem">
        ${t.descuento ? `<div><span>Descuento</span><span>−${pesos(t.descuento)}</span></div>` : ''}
        <div><span>Neto</span><span>${pesos(t.neto)}</span></div>
        ${t.iva ? `<div><span>IVA</span><span>${pesos(t.iva)}</span></div>` : ''}
        <div class="total"><span>Total</span><span>${pesos(t.total)}</span></div>
        ${o.pagado ? `<div class="interno"><span>Abonado</span><span>${pesos(o.pagado)}</span></div><div><span><b>Saldo</b></span><span><b>${pesos(saldo)}</b></span></div>` : ''}
      </div>
      ${respondido ? `<p class="aviso-cliente ${respondido === 'aprobado' ? 'ok' : 'no'}" style="margin-top:1rem">
          ${respondido === 'aprobado' ? '✓ Usted aprobó este presupuesto' : '✕ Usted rechazó este presupuesto'} el ${fecha(o.aprobacion.fecha, true)}</p>` : ''}
      ${puedeResponder ? `<div id="responder" style="margin-top:1rem">
          <div class="campo"><label for="com">Comentario (opcional)</label><input id="com" maxlength="500" placeholder="Ej: proceda, pero llámeme antes de cambiar la batería"></div>
          <div class="acciones">
            <button class="btn btn-verde" data-resp="aprobado">${respondido === 'aprobado' ? 'Aprobado ✓' : 'Aprobar presupuesto'}</button>
            <button class="btn" data-resp="rechazado">${respondido === 'rechazado' ? 'Rechazado' : 'No por ahora'}</button>
          </div>
        </div>` : ''}
    </section>` : ''}

    <section class="tarjeta" style="text-align:center">
      <p style="margin:0 0 .6rem"><b>${esc(m.nombre)}</b><br><span class="muted">${esc(o.taller?.lema || '')}${o.taller?.direccion ? '<br>' + esc(o.taller.direccion) : ''}</span></p>
      ${o.taller?.telefono ? `<a class="btn btn-verde" href="${enlaceWsp(o.taller.telefono, `Hola, consulto por mi vehículo ${v.patente} (orden N° ${o.numero}).`)}" target="_blank" rel="noopener">Escribir al taller por WhatsApp</a>` : ''}
    </section>
    <p class="pie-producto">${PRODUCTO.nombre} · ${PRODUCTO.firma}</p>`;

  cont.querySelector('#responder')?.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-resp]');
    if (!b) return;
    const estado = b.dataset.resp;
    if (!confirm(estado === 'aprobado' ? `¿Aprobar el presupuesto por ${pesos(t.total)}?` : '¿Rechazar el presupuesto por ahora?')) return;
    cont.querySelectorAll('[data-resp]').forEach(x => { x.disabled = true; });
    try {
      const c = await cliente();
      const { error } = await c.rpc('responder_seguimiento', { p_token: token, p_estado: estado, p_comentario: cont.querySelector('#com').value.trim() });
      if (error) throw error;
      await cargar();
    } catch {
      alert('No se pudo enviar su respuesta. Revise su conexión e intente de nuevo.');
      cont.querySelectorAll('[data-resp]').forEach(x => { x.disabled = false; });
    }
  });
}

async function cargar() {
  if (!token || token.length < 24) { cont.innerHTML = '<div class="tarjeta vacio">Este enlace no es válido. Pida uno nuevo al taller.</div>'; return; }
  try {
    const c = await cliente();
    const { data, error } = await c.rpc('ver_seguimiento', { p_token: token });
    if (error) throw error;
    if (!data) { cont.innerHTML = '<div class="tarjeta vacio">Este enlace ya no está disponible. Pida uno nuevo al taller.</div>'; return; }
    pintar(data);
  } catch {
    cont.innerHTML = '<div class="tarjeta vacio">No pudimos cargar la información. Revise su conexión e intente de nuevo.</div>';
  }
}

cargar();
