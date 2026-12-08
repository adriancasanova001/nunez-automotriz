// Hoja para imprimir o guardar como PDF (orden de trabajo / presupuesto).
import { db } from '../db.js';
import { marcaTaller } from '../marca.js';
import { descargarFoto } from '../nube.js';
import { pagado } from './orden-extras.js';
import { esc, pesos, fecha, etapa, totales } from '../util.js';

export async function imprimir(el, [id], ctx) {
  const o = await db.obtener('ordenes', id);
  if (!o) { el.innerHTML = '<div class="vacio">Orden no encontrada.</div>'; return; }
  const [todasFotos, tecnicos] = await Promise.all([db.fotosDeOrden(o.id), db.todos('tecnicos')]);
  for (const f of todasFotos) if (!f.datos) f.datos = await descargarFoto(f);
  const fotos = todasFotos.filter(f => f.datos);
  const cfg = ctx.config || {};
  const t = totales(o, cfg);
  const v = o.vehiculo || {}, c = o.cliente || {};
  const items = o.presupuesto?.items || [];
  const pag = pagado(o);
  const rec = o.recepcion || {};
  const NOMBRES = { rayones: 'rayones', abolladuras: 'abolladuras', vidrios: 'vidrios trizados', luces: 'luces malas', tablero: 'testigos encendidos', radio: 'radio/pantalla', repuesto: 'rueda de repuesto', gata: 'gata y llave', documentos: 'documentos' };
  const marcados = Object.keys(NOMBRES).filter(k => rec[k]).map(k => NOMBRES[k]);
  const esPresupuesto = ['ingreso', 'taller', 'diagnostico', 'espera_aut'].includes(o.etapa);

  el.innerHTML = `
    <div class="solo-pantalla acciones">
      <button class="btn btn-rojo" id="b-print">Guardar PDF / Imprimir</button>
      <label class="check" style="margin:0 .5rem"><input type="checkbox" id="con-fotos" ${fotos.length ? 'checked' : ''}> Incluir fotos</label>
      <a class="btn" href="#/orden/${o.id}">Volver a la orden</a>
    </div>
    <p class="solo-pantalla muted">Para PDF: en la ventana de impresión elige "Guardar como PDF". En el celular, usa "Compartir" para mandarlo por WhatsApp.</p>

    <article class="hoja">
      <header class="hoja-cab">
        ${marcaTaller(cfg).logoDoc ? `<img src="${marcaTaller(cfg).logoDoc}" alt="${esc(cfg.nombre)}">` : `<b style="font-size:1.2rem">${esc(cfg.nombre)}</b>`}
        <div class="datos-taller">
          <b style="color:var(--gris-900);font-size:1rem">${esc(cfg.nombre)}</b><br>
          ${esc(cfg.lema || '')}<br>
          ${[cfg.rut && 'RUT ' + cfg.rut, cfg.direccion, cfg.telefono, cfg.correo].filter(Boolean).map(esc).join('<br>')}
        </div>
      </header>

      <h1>${esPresupuesto ? 'Presupuesto' : 'Orden de trabajo'} N° ${o.numero}</h1>
      <p class="muted">Fecha: ${fecha(new Date().toISOString())} · Ingreso: ${fecha(o.creada, true)} · Estado: ${esc(etapa(o.etapa).nombre)}</p>

      <div class="grilla grilla-2 bloque">
        <div><h3>Cliente</h3>
          ${esc(c.nombre)}<br>${c.rut ? 'RUT ' + esc(c.rut) + '<br>' : ''}${esc(c.telefono || '')}${c.correo ? '<br>' + esc(c.correo) : ''}</div>
        <div><h3>Vehículo</h3>
          <b>${esc(v.patente)}</b> · ${esc([v.marca, v.modelo, v.anio].filter(Boolean).join(' '))}<br>
          ${v.km ? 'Kilometraje: ' + Number(v.km).toLocaleString('es-CL') + ' km<br>' : ''}${v.color ? 'Color: ' + esc(v.color) + '<br>' : ''}${v.vin ? 'VIN: ' + esc(v.vin) : ''}</div>
      </div>

      ${o.motivo ? `<div class="bloque"><h3>Solicitud del cliente</h3><p style="white-space:pre-wrap;margin:0">${esc(o.motivo)}</p></div>` : ''}
      ${o.diagnostico ? `<div class="bloque"><h3>Diagnóstico</h3><p style="white-space:pre-wrap;margin:0">${esc(o.diagnostico)}</p></div>` : ''}

      ${items.length ? `<div class="bloque"><h3>Detalle</h3>
        <table><thead><tr><th>Descripción</th><th>Tipo</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead>
        <tbody>${items.map(it => `<tr><td>${esc(it.desc || '')}</td><td>${it.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra'}</td>
          <td class="num">${esc(it.cant)}</td><td class="num">${pesos(it.precio)}</td><td class="num">${pesos((Number(it.cant) || 0) * (Number(it.precio) || 0))}</td></tr>`).join('')}</tbody></table>
        <div class="resumen" style="margin-top:.5rem">
          ${t.descuento ? `<div><span>Descuento</span><span>−${pesos(t.descuento)}</span></div>` : ''}
          <div><span>Neto</span><span>${pesos(t.neto)}</span></div>
          ${t.conIva ? `<div><span>IVA ${cfg.iva ?? 19}%</span><span>${pesos(t.iva)}</span></div>` : ''}
          <div class="total"><span>Total</span><span>${pesos(t.total)}</span></div>
          ${pag ? `<div><span>Abonado</span><span>${pesos(pag)}</span></div><div><span><b>Saldo</b></span><span><b>${pesos(Math.max(0, t.total - pag))}</b></span></div>` : ''}
        </div></div>` : ''}

      ${rec.combustible || rec.firma || marcados.length || rec.objetos || rec.observaciones ? `<div class="bloque"><h3>Recepción del vehículo</h3>
        ${rec.combustible ? `Combustible: <b>${esc(rec.combustible)}</b><br>` : ''}
        ${marcados.length ? `Al recibir: ${esc(marcados.join(', '))}<br>` : ''}
        ${rec.objetos ? `Objetos de valor: ${esc(rec.objetos)}<br>` : ''}
        ${rec.observaciones ? `Observaciones: ${esc(rec.observaciones)}<br>` : ''}
        ${rec.firma ? `<img src="${rec.firma}" alt="Firma del cliente" style="width:220px;margin-top:.4rem;border-bottom:1px solid #9ca3af"><br><span style="font-size:.8rem;color:#4b5563">Firma del cliente al recibir · ${fecha(rec.fechaFirma, true)}</span>` : ''}
      </div>` : ''}

      <div class="bloque" id="bloque-fotos" ${fotos.length ? '' : 'hidden'}><h3>Fotos</h3>
        <div class="fotos-pdf">${fotos.map(f => `<img src="${f.datos}" alt="">`).join('')}</div></div>

      <div class="pie">
        ${esPresupuesto ? 'Presupuesto válido por 15 días. Los valores de repuestos pueden variar según disponibilidad.' : ''}
        Técnico: ${esc(tecnicos.find(x => x.id === o.tecnicoId)?.nombre || '—')}.
        <br><br><br>__________________________ &nbsp;&nbsp;&nbsp; __________________________<br>
        Firma cliente &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ${esc(cfg.nombre)}
      </div>
    </article>`;

  el.querySelector('#con-fotos').addEventListener('change', ev => {
    el.querySelector('#bloque-fotos').hidden = !ev.target.checked || !fotos.length;
  });
  el.querySelector('#b-print').addEventListener('click', () => {
    const anterior = document.title;
    document.title = `${esPresupuesto ? 'Presupuesto' : 'OT'} ${o.numero} - ${v.patente} - ${cfg.nombre || ''}`;
    window.print();
    setTimeout(() => { document.title = anterior; }, 1000);
  });
}
