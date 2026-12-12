// Página pública de seguimiento: el cliente ve su orden con el enlace que le mandó el taller.
// No usa sesión: solo puede leer lo que el servidor entrega para ese enlace (nunca costos ni notas internas).
// Dos nubes posibles: Ordenaíto (?s=<código>, servidor propio en /api/s/) o Supabase (?t=<token>, instalaciones antiguas).
import { SUPABASE_URL, SUPABASE_KEY } from './config-nube.js';
import * as instalacion from './config-nube.js';
import { ETAPAS, esc, pesos, fecha, enlaceWsp } from './util.js';
import { aplicarMarca, marcaTaller, PRODUCTO } from './marca.js';

// Mientras carga: la marca de la instalación (el cliente no tiene nada guardado en su teléfono)
aplicarMarca(null, { guardar: false });

const cont = document.getElementById('seg');
const token = new URLSearchParams(location.search).get('t') || '';
const ORDENAITO = instalacion.NUBE === 'ordenaito';
const codigo = new URLSearchParams(location.search).get('s') || '';
const API = '/api/s/' + encodeURIComponent(codigo);
const TIPOS_HALLAZGO = { hallazgo: 'Hallazgo', fuga: 'Fuga', pieza: 'Pieza en mal estado', repuesto: 'Repuesto adicional', nota: 'Aviso del taller' };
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

    ${(o.bitacora || []).length ? `<section class="tarjeta"><h2>Lo que encontramos en el taller</h2>
      <ul class="lista">${o.bitacora.map(b => `<li style="display:block"><b>${esc(TIPOS_HALLAZGO[b.tipo] || 'Aviso del taller')}</b> <span class="muted">· ${fecha(b.fecha, true)}</span>
        <p style="white-space:pre-wrap;margin:.2rem 0 0">${esc(b.texto)}</p>
        ${b.foto ? `<a href="${esc(b.foto)}" target="_blank" rel="noopener noreferrer"><img src="${esc(b.foto)}" alt="Foto del hallazgo" loading="lazy" style="max-width:100%;border-radius:12px;margin-top:.5rem"></a>` : ''}</li>`).join('')}</ul>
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
          <div id="robot" style="margin-top:.6rem"></div>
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
    if (instalacion.DEMO) {   // demostración: la respuesta queda solo en esta pantalla
      ejemplo.aprobacion = { estado, fecha: new Date().toISOString(), comentario: cont.querySelector('#com').value.trim() };
      pintar(ejemplo); return;
    }
    try {
      const comentario = cont.querySelector('#com').value.trim();
      if (ORDENAITO) {
        const turnstile = await noSoyRobot(o.turnstileSitekey, cont.querySelector('#robot'));
        const r = await fetch(API + '/responder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ estado, comentario, turnstile }) });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).mensaje || '');
      } else {
        const c = await cliente();
        const { error } = await c.rpc('responder_seguimiento', { p_token: token, p_estado: estado, p_comentario: comentario });
        if (error) throw new Error('');
      }
      ultimo = '';
      await cargar();
    } catch (err) {
      alert(err?.message || 'No se pudo enviar su respuesta. Revise su conexión e intente de nuevo.');
      cont.querySelectorAll('[data-resp]').forEach(x => { x.disabled = false; });
    }
  });
}

// "No soy robot" de Cloudflare (Turnstile): casi siempre se resuelve solo, sin que el cliente haga nada.
let guionRobot = null;
function noSoyRobot(sitekey, lugar) {
  if (!sitekey) return Promise.resolve('');
  guionRobot = guionRobot || new Promise((ok, mal) => {
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    sc.onload = ok; sc.onerror = () => { guionRobot = null; mal(new Error('No se pudo cargar la verificación. Revise su conexión.')); };
    document.head.append(sc);
  });
  return guionRobot.then(() => new Promise((ok, mal) => {
    lugar.innerHTML = '';
    const fin = setTimeout(() => mal(new Error('La verificación tardó demasiado. Intente de nuevo.')), 60000);
    window.turnstile.render(lugar, {
      sitekey, language: 'es',
      callback: t => { clearTimeout(fin); ok(t); },
      'error-callback': () => { clearTimeout(fin); mal(new Error('No pudimos verificar que no es un robot. Recargue la página e intente de nuevo.')); },
    });
  }));
}

// Demostración (instalaciones con DEMO = true): una orden inventada, sin nube. La etapa se elige con ?etapa=
// (ingreso, diagnostico, espera_aut, trabajos, calidad, terminado). Así se ve lo mismo que ve el cliente de un taller.
const ejemplo = instalacion.DEMO ? {
  numero: 5, etapa: new URLSearchParams(location.search).get('etapa') || 'espera_aut',
  creada: new Date(Date.now() - 22 * 36e5).toISOString(), fechaCompromiso: new Date(Date.now() + 864e5).toISOString().slice(0, 10),
  cliente: 'Ana', vehiculo: { patente: 'HHPL22', marca: 'Hyundai', modelo: 'Accent' },
  diagnostico: 'El alternador no carga: 11,8 V con el motor en marcha. Recomendamos cambiarlo.',
  presupuesto: { conIva: true, descuento: 0, items: [
    // Igual que la orden HHPL22 de js/ejemplo.js y que el video: $65.000 de mano de obra + $145.000 de repuesto + IVA = $249.900
    { tipo: 'mo', desc: 'Diagnóstico eléctrico', cant: 1, precio: 30000 }, { tipo: 'mo', desc: 'Mano de obra cambio de alternador', cant: 1, precio: 35000 },
    { tipo: 'repuesto', desc: 'Alternador reacondicionado', cant: 1, precio: 145000 }] },
  pagado: 0, fotos: [], aprobacion: null,
  taller: { nombre: 'Taller Los Robles', lema: 'Mecánica general y mantenciones', telefono: '912345678', direccion: 'Av. Los Robles 1234, Santiago', iva: 19 },
} : null;

let ultimo = '';   // lo último que se mostró, para no redibujar si no cambió nada
async function cargar(silencioso = false) {
  if (ejemplo) { pintar(ejemplo); return; }
  if (ORDENAITO) return cargarOrdenaito(silencioso);
  if (!token || token.length < 24) { cont.innerHTML = '<div class="tarjeta vacio">Este enlace no es válido. Pida uno nuevo al taller.</div>'; return; }
  try {
    const c = await cliente();
    const { data, error } = await c.rpc('ver_seguimiento', { p_token: token });
    if (error) throw error;
    if (!data) { if (silencioso) return; cont.innerHTML = '<div class="tarjeta vacio">Este enlace ya no está disponible. Pida uno nuevo al taller.</div>'; return; }
    const actual = JSON.stringify(data);
    if (silencioso && actual === ultimo) return;
    ultimo = actual;
    pintar(data);
  } catch {
    if (silencioso) return;   // sin señal un momento: se deja lo que ya se veía
    cont.innerHTML = '<div class="tarjeta vacio">No pudimos cargar la información. Revise su conexión e intente de nuevo.</div>';
  }
}

async function cargarOrdenaito(silencioso) {
  const fuera = t => { if (!silencioso) cont.innerHTML = `<div class="tarjeta vacio">${t}</div>`; };
  if (!/^[A-Za-z0-9_-]{38}$/.test(codigo)) { cont.innerHTML = '<div class="tarjeta vacio">Este enlace no es válido. Pida uno nuevo al taller.</div>'; return; }
  try {
    const r = await fetch(API, { cache: 'no-store' });
    if (r.status === 404 || r.status === 410) { ultimo = ''; cont.innerHTML = '<div class="tarjeta vacio">Este enlace ya no está disponible. Pida uno nuevo al taller.</div>'; return; }
    if (r.status === 423) { fuera('El seguimiento no está disponible por ahora. Consulte directamente al taller.'); return; }
    if (!r.ok) throw new Error();
    const texto = await r.text();
    if (silencioso && texto === ultimo) return;
    ultimo = texto;
    pintar(JSON.parse(texto));
  } catch {
    fuera('No pudimos cargar la información. Revise su conexión e intente de nuevo.');   // sin señal un momento: se deja lo que ya se veía
  }
}

cargar();

// Seguimiento en vivo: la página se actualiza sola cada minuto y al volver a mirarla,
// salvo que el cliente esté escribiendo su comentario. La demostración no consulta nada.
if (!ejemplo) {
  const refrescar = () => {
    const com = cont.querySelector('#com');
    if (document.hidden || (com && (com.value || document.activeElement === com))) return;
    cargar(true);
  };
  setInterval(refrescar, 60000);
  document.addEventListener('visibilitychange', refrescar);
}
