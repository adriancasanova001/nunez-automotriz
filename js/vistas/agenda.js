// Agenda de ingresos: citas por día; una cita se convierte en orden de trabajo con un toque.
import { db } from '../db.js';
import { ico } from '../iconos.js';
import { esc, hoyISO, aviso, modal, confirmar, datosFormulario, patente, enlaceWsp, fecha } from '../util.js';

// Mantenciones que vencen dentro de 7 días (o ya vencieron) y aún no se avisan.
// Si el auto volvió al taller después, no se cuenta.
export function mantencionesPorAvisar(ordenes) {
  const limite = new Date(); limite.setDate(limite.getDate() + 7);
  const lim = limite.toISOString().slice(0, 10);
  return ordenes
    .filter(o => o.proximaMantencion?.fecha && !o.proximaMantencion.avisado && o.proximaMantencion.fecha <= lim)
    .filter(o => !ordenes.some(x => x.id !== o.id && x.vehiculo?.patente === o.vehiculo?.patente && x.creada > o.creada))
    .sort((a, b) => a.proximaMantencion.fecha.localeCompare(b.proximaMantencion.fecha));
}

export async function agenda(el, _p, ctx) {
  const [citas, servicios, ordenes] = await Promise.all([db.todos('citas'), db.todos('servicios'), db.todos('ordenes')]);
  const hoy = hoyISO();
  let verPasadas = false;
  const mants = mantencionesPorAvisar(ordenes);

  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>Agenda de ingresos</h1><p>Vehículos que van a llegar al taller</p></div>
      <button class="btn btn-rojo" id="b-nueva">+ Agendar ingreso</button>
    </div>
    ${mants.length ? `<section class="tarjeta">
      <h2>${ico('campana')} Mantenciones por avisar</h2>
      <ul class="lista">${mants.map(o => {
        const pm = o.proximaMantencion;
        const vencida = pm.fecha < hoy;
        return `<li><span><b>${esc(o.vehiculo?.patente)}</b> · ${esc(o.cliente?.nombre || '')}<br>
          <span class="muted">${esc(pm.nota || 'Mantención')} · ${vencida ? '<b class="txt-mal">venció</b>' : 'toca'} el ${fecha(pm.fecha + 'T12:00')}${pm.km ? ' o a los ' + Number(pm.km).toLocaleString('es-CL') + ' km' : ''}</span></span>
          <span class="acciones">${o.cliente?.telefono ? `<button class="btn btn-chico btn-verde" data-avisar="${o.id}">Avisar</button>` : ''}
          <button class="btn btn-chico" data-avisado="${o.id}">Ya avisé</button></span></li>`;
      }).join('')}</ul>
    </section>` : ''}
    <label class="check"><input type="checkbox" id="pasadas"> Mostrar días anteriores</label>
    <div id="dias"></div>`;

  const nombreServ = id => servicios.find(s => s.id === id)?.nombre || '';

  const pintar = () => {
    const lista = citas
      .filter(c => verPasadas || c.fecha >= hoy)
      .sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')));
    const cont = el.querySelector('#dias');
    if (!lista.length) { cont.innerHTML = '<div class="tarjeta vacio">No hay ingresos agendados.</div>'; return; }
    const porDia = {};
    for (const c of lista) (porDia[c.fecha] = porDia[c.fecha] || []).push(c);
    cont.innerHTML = Object.entries(porDia).map(([dia, cs]) => `
      <div class="dia">
        <h3>${dia === hoy ? 'Hoy · ' : ''}${new Date(dia + 'T12:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        ${cs.map(c => `
          <div class="cita" style="${c.ordenId ? 'border-left-color:var(--verde);opacity:.75' : ''}">
            <div class="hora">${esc(c.hora || '—')}</div>
            <div class="info">
              <b>${esc(c.patente || 'Sin patente')}</b> ${esc(c.vehiculo || '')}<br>
              <span class="muted">${esc(c.cliente || '')}${c.telefono ? ' · ' + esc(c.telefono) : ''}${c.servicioId ? ' · ' + esc(nombreServ(c.servicioId)) : ''}</span>
              ${c.nota ? `<br><span class="muted">${esc(c.nota)}</span>` : ''}
              <div class="acciones" style="margin-top:.5rem">
                ${c.ordenId ? `<a class="btn btn-chico" href="#/orden/${c.ordenId}">Ver orden</a>`
                  : `<button class="btn btn-chico btn-rojo" data-ingresar="${c.id}">Llegó: abrir orden</button>`}
                ${c.telefono && !c.ordenId ? `<button class="btn btn-chico btn-verde" data-recordar="${c.id}">Recordar</button>` : ''}
                <button class="btn btn-chico" data-editar="${c.id}">Editar</button>
                <button class="btn btn-chico" data-borrar="${c.id}">Borrar</button>
              </div>
            </div>
          </div>`).join('')}
      </div>`).join('');
  };

  const formularioCita = (c = {}) => {
    const m = modal(c.id ? 'Editar ingreso' : 'Agendar ingreso', `
      <form autocomplete="off">
        <div class="fila-campos">
          <div class="campo"><label for="c-f">Fecha *</label><input id="c-f" name="fecha" type="date" required value="${esc(c.fecha || hoy)}"></div>
          <div class="campo"><label for="c-h">Hora</label><input id="c-h" name="hora" type="time" value="${esc(c.hora || '')}"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="c-p">Patente</label><input id="c-p" name="patente" value="${esc(c.patente || '')}" style="text-transform:uppercase"></div>
          <div class="campo"><label for="c-v">Vehículo</label><input id="c-v" name="vehiculo" value="${esc(c.vehiculo || '')}" placeholder="Marca y modelo"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="c-c">Cliente *</label><input id="c-c" name="cliente" required value="${esc(c.cliente || '')}"></div>
          <div class="campo"><label for="c-t">Teléfono</label><input id="c-t" name="telefono" type="tel" value="${esc(c.telefono || '')}"></div>
        </div>
        <div class="campo"><label for="c-s">Servicio</label>
          <select id="c-s" name="servicioId"><option value="">— Elegir —</option>
            ${servicios.filter(s => s.activo !== false).map(s => `<option value="${s.id}" ${c.servicioId === s.id ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}
          </select></div>
        <div class="campo"><label for="c-n">Nota</label><input id="c-n" name="nota" value="${esc(c.nota || '')}" placeholder="Ej: ruido en tren delantero"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Guardar</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const cita = Object.assign(c, f, { patente: patente(f.patente) });
      await db.guardar('citas', cita);
      if (!citas.includes(cita)) citas.push(cita);
      m.cerrar();
      aviso('Ingreso agendado');
      pintar();
    });
  };

  el.addEventListener('click', async ev => {
    const av = ev.target.closest('[data-avisar]');
    const ok = ev.target.closest('[data-avisado]');
    if (!av && !ok) return;
    const o = ordenes.find(x => x.id === (av || ok).dataset.avisar || x.id === (av || ok).dataset.avisado);
    if (av) {
      const pm = o.proximaMantencion;
      const txt = `Hola ${o.cliente?.nombre?.split(' ')[0] || ''}, le saluda ${ctx.config?.nombre || 'el taller'}. ` +
        `Le recordamos que a su vehículo ${o.vehiculo?.patente} le toca ${pm.nota || 'su mantención'}` +
        `${pm.fecha ? ' el ' + new Date(pm.fecha + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }) : ''}` +
        `${pm.km ? ' o a los ' + Number(pm.km).toLocaleString('es-CL') + ' km' : ''}. ¿Le agendamos una hora?`;
      window.open(enlaceWsp(o.cliente.telefono, txt), '_blank', 'noopener');
    }
    o.proximaMantencion.avisado = true;
    o.proximaMantencion.fechaAviso = new Date().toISOString();
    await db.guardar('ordenes', o);
    aviso('Marcado como avisado');
    ctx.refrescar();
  });

  el.querySelector('#b-nueva').addEventListener('click', () => formularioCita());
  el.querySelector('#pasadas').addEventListener('change', ev => { verPasadas = ev.target.checked; pintar(); });
  el.querySelector('#dias').addEventListener('click', async ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    const buscar = id => citas.find(c => c.id === id);
    if (b.dataset.editar) formularioCita(buscar(b.dataset.editar));
    if (b.dataset.borrar && await confirmar('¿Borrar este ingreso agendado?')) {
      await db.borrar('citas', b.dataset.borrar);
      citas.splice(citas.findIndex(c => c.id === b.dataset.borrar), 1);
      pintar();
    }
    if (b.dataset.ingresar) {
      sessionStorage.setItem('citaParaOrden', JSON.stringify(buscar(b.dataset.ingresar)));
      ctx.navegar('#/orden/nueva');
    }
    if (b.dataset.recordar) {
      const c = buscar(b.dataset.recordar);
      const dia = new Date(c.fecha + 'T12:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
      const txt = `Hola ${c.cliente?.split(' ')[0] || ''}, le recordamos su hora en ${ctx.config?.nombre || 'el taller'} el ${dia}${c.hora ? ' a las ' + c.hora : ''}${c.patente ? ' para el vehículo ' + c.patente : ''}. ¡Lo esperamos!`;
      window.open(enlaceWsp(c.telefono, txt), '_blank', 'noopener');
    }
  });
  pintar();
}
