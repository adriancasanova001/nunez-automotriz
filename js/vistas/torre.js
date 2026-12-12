// Torre de control: todos los vehículos del taller agrupados por etapa.
import { db } from '../db.js';
import { ico } from '../iconos.js';
import { ETAPAS, esc, pesos, fecha, hoyISO, totales, duracion } from '../util.js';
import { pagado } from './orden-extras.js';
import { mantencionesPorAvisar } from './agenda.js';
import { esPro } from '../nivel.js';

export async function torre(el, _p, ctx) {
  const [ordenes, citas, tecnicos, repuestos] = await Promise.all([db.todos('ordenes'), db.todos('citas'), db.todos('tecnicos'), db.todos('repuestos')]);
  const activas = ordenes.filter(o => o.etapa !== 'facturado');
  const hoy = hoyISO();
  const citasHoy = citas.filter(c => c.fecha === hoy && !c.ordenId).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  const atrasadas = activas.filter(o => o.fechaCompromiso && o.fechaCompromiso < hoy && o.etapa !== 'terminado');
  const vuelven = activas.filter(o => o.etapa === 'cliente_rep' && o.fechaRegreso && o.fechaRegreso <= hoy);
  const respuestas = activas.filter(o => o.aprobacion && !o.aprobacion.visto);
  const stockBajo = (esPro() ? repuestos : []).filter(r => r.bodega !== 'herramienta' && (Number(r.stock) || 0) <= (Number(r.minimo) || 0));
  const mantenciones = mantencionesPorAvisar(ordenes);
  const porCobrar = ordenes.filter(o => ['terminado', 'facturado'].includes(o.etapa))
    .reduce((s, o) => s + Math.max(0, totales(o, ctx.config).total - pagado(o)), 0);
  const nombreTec = id => tecnicos.find(t => t.id === id)?.nombre;

  const tarjeta = o => {
    const tiempo = Date.now() - new Date(o.creada).getTime();
    const alertas = [];
    if (o.fechaCompromiso && o.fechaCompromiso < hoy && o.etapa !== 'terminado') alertas.push('Atrasado');
    if (o.etapa === 'cliente_rep' && o.fechaRegreso) alertas.push('Vuelve ' + fecha(o.fechaRegreso + 'T12:00'));
    const color = ETAPAS.find(e => e.id === o.etapa)?.color;
    return `<a class="ot-mini" href="#/orden/${o.id}" style="--etapa:${color}">
      <div style="display:flex;justify-content:space-between"><span class="pat">${esc(o.vehiculo?.patente)}</span><span class="muted">N° ${o.numero}</span></div>
      <div class="lin">${esc([o.vehiculo?.marca, o.vehiculo?.modelo].filter(Boolean).join(' ') || '—')}</div>
      <div class="lin">${esc(o.cliente?.nombre || '')}${nombreTec(o.tecnicoId) ? ' · ' + ico('llave') + ' ' + esc(nombreTec(o.tecnicoId)) : ''}</div>
      <div class="lin">${ico('cronometro')} ${duracion(tiempo)} en taller</div>
      ${alertas.map(a => `<div class="alerta">${esc(a)}</div>`).join('')}
    </a>`;
  };

  el.innerHTML = `
    <div class="hero">
      <div><span class="eyebrow">${esc(ctx.config?.nombre || 'Mi taller')}</span><h1>Torre de control</h1><p>${new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
    </div>

    <div class="kpis">
      <div class="kpi"><i class="kpi-ico">${ico('auto')}</i><div class="num">${activas.length}</div><div class="eti">Vehículos en taller</div></div>
      <div class="kpi k-celeste"><i class="kpi-ico">${ico('calendario')}</i><div class="num">${citasHoy.length}</div><div class="eti">Ingresos agendados hoy</div></div>
      <div class="kpi k-ambar"><i class="kpi-ico">${ico('espera')}</i><div class="num">${activas.filter(o => o.etapa === 'espera_aut').length}</div><div class="eti">Esperan autorización</div></div>
      <div class="kpi k-verde solo-pro"><i class="kpi-ico">${ico('checkCirculo')}</i><div class="num">${pesos(porCobrar)}</div><div class="eti">Por cobrar (saldos)</div></div>
    </div>

    ${citasHoy.length || atrasadas.length || vuelven.length || respuestas.length || stockBajo.length || mantenciones.length ? `
    <div class="grilla grilla-2">
      ${citasHoy.length ? `<section class="tarjeta"><h2>Hoy llegan</h2><ul class="lista">
        ${citasHoy.map(c => `<li><span><b>${esc(c.hora || '—')}</b> · ${esc(c.patente || '')} ${esc(c.cliente || '')}</span><a class="btn btn-chico" href="#/agenda">Ver</a></li>`).join('')}
      </ul></section>` : ''}
      ${atrasadas.length || vuelven.length || respuestas.length || stockBajo.length || mantenciones.length ? `<section class="tarjeta"><h2>Atención</h2><ul class="lista">
        ${respuestas.map(o => `<li><span>${o.aprobacion.estado === 'aprobado' ? ico('checkCirculo', 'txt-ok') : ico('xCirculo', 'txt-mal')} <b>${esc(o.vehiculo?.patente)}</b>: el cliente ${o.aprobacion.estado === 'aprobado' ? 'aprobó' : 'rechazó'} el presupuesto</span><a class="btn btn-chico" href="#/orden/${o.id}">Abrir</a></li>`).join('')}
        ${mantenciones.length ? `<li><span>${ico('campana')} <b>${mantenciones.length}</b> cliente(s) para recordarles su mantención</span><a class="btn btn-chico" href="#/agenda">Ver</a></li>` : ''}
        ${stockBajo.length ? `<li><span>${ico('caja')} Stock bajo: ${esc(stockBajo.slice(0, 3).map(r => `${r.nombre} (${Number(r.stock) || 0})`).join(', '))}${stockBajo.length > 3 ? ` y ${stockBajo.length - 3} más` : ''}</span><a class="btn btn-chico" href="#/repuestos">Ver</a></li>` : ''}
        ${atrasadas.map(o => `<li><span>${ico('alerta')} <b>${esc(o.vehiculo?.patente)}</b> pasó su fecha de entrega (${fecha(o.fechaCompromiso + 'T12:00')})</span><a class="btn btn-chico" href="#/orden/${o.id}">Abrir</a></li>`).join('')}
        ${vuelven.map(o => `<li><span>${ico('auto')} <b>${esc(o.vehiculo?.patente)}</b> debe volver al taller (${fecha(o.fechaRegreso + 'T12:00')})</span><a class="btn btn-chico" href="#/orden/${o.id}">Abrir</a></li>`).join('')}
      </ul></section>` : ''}
    </div>` : ''}

    <h2>Vehículos por etapa</h2>
    ${activas.length ? `<div class="tablero">
      ${ETAPAS.filter(e => e.id !== 'facturado').map(e => {
        const lista = activas.filter(o => o.etapa === e.id).sort((a, b) => a.creada.localeCompare(b.creada));
        return `<div class="columna${lista.length ? '' : ' vacia'}">
          <div class="columna-cab"><span><span class="punto" style="background:${e.color}"></span>${esc(e.nombre)}</span><span class="cuenta">${lista.length}</span></div>
          ${lista.map(tarjeta).join('')}
        </div>`;
      }).join('')}
    </div>` : `<div class="tarjeta vacio">No hay vehículos en el taller.<br><br><a class="btn btn-rojo" href="#/orden/nueva">Abrir la primera orden</a></div>`}`;
}
