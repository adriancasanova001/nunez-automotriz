// Informes del mes: autos hechos, tiempos, trabajos más rentables y técnicos.
import { db } from '../db.js';
import { esc, pesos, duracion, totales, fechaEtapa, fecha } from '../util.js';

function mesActual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const NOMBRE_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Todos los pagos registrados en las órdenes, con su fecha de pago
function todosLosPagos(ordenes) {
  return ordenes.flatMap(o => (o.pagos || []).map(p => ({ ...p, orden: o })));
}

// Barras verticales (un solo color) de lo cobrado por mes; el valor sale al pasar el mouse o tocar
function graficoMeses(pagos, mesElegido) {
  const [a, m] = mesElegido.split('-').map(Number);
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(a, m - 1 - i, 1);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    meses.push({ clave, etiqueta: NOMBRE_MES[d.getMonth()], total: pagos.filter(p => String(p.fecha).slice(0, 7) === clave).reduce((s, p) => s + (Number(p.monto) || 0), 0) });
  }
  const max = Math.max(...meses.map(x => x.total), 1);
  const W = 380, H = 200, base = 168, alto = 132, ancho = 30, paso = W / meses.length;
  const guias = [0.5, 1].map(f => `<line class="guia" x1="0" x2="${W}" y1="${base - alto * f}" y2="${base - alto * f}"/>`).join('');
  const barras = meses.map((x, i) => {
    const h = x.total ? Math.max(4, (x.total / max) * alto) : 0;
    const cx = paso * i + paso / 2;
    const actual = x.clave === mesElegido;
    return `<g tabindex="0" role="img" aria-label="${x.etiqueta}: ${pesos(x.total)}">
      <title>${x.etiqueta}: ${pesos(x.total)}</title>
      <rect x="${cx - paso / 2}" y="0" width="${paso}" height="${H}" fill="transparent"/>
      ${h ? `<path d="M${cx - ancho / 2},${base} v${-(h - 4)} q0,-4 4,-4 h${ancho - 8} q4,0 4,4 v${h - 4} z" fill="${actual ? 'url(#grad-barra)' : 'rgba(255,255,255,.22)'}"/>` : ''}
      ${actual || x.total === max ? `<text class="val" x="${cx}" y="${base - h - 8}" text-anchor="middle">${pesos(x.total)}</text>` : ''}
      <text class="eje" x="${cx}" y="${base + 18}" text-anchor="middle">${x.etiqueta}</text>
    </g>`;
  }).join('');
  return `<svg class="grafico" viewBox="0 0 ${W} ${H + 6}" role="group" aria-label="Ingresos cobrados por mes">
    <defs><linearGradient id="grad-barra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4a2e"/><stop offset="1" stop-color="#9e0500"/></linearGradient></defs>
    ${guias}<line class="guia" x1="0" x2="${W}" y1="${base}" y2="${base}" style="stroke:rgba(255,255,255,.2)"/>${barras}</svg>`;
}

// Cuándo se terminó el auto (si se saltó "Terminado", se usa "Facturado")
function fechaTermino(o) {
  return fechaEtapa(o, 'terminado') || fechaEtapa(o, 'facturado');
}

export async function informes(el, _p, ctx) {
  const [ordenes, servicios, tecnicos] = await Promise.all([db.todos('ordenes'), db.todos('servicios'), db.todos('tecnicos')]);

  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>Informes</h1><p>Se cuentan los vehículos terminados en el mes elegido</p></div>
      <div class="acciones">
        <input type="month" id="mes" value="${mesActual()}" aria-label="Mes" style="width:auto">
        <button class="btn" id="b-csv">Descargar Excel (CSV)</button>
      </div>
    </div>
    <div id="contenido"></div>`;

  let filas = [];

  const pintar = () => {
    const mes = el.querySelector('#mes').value;
    const delMes = ordenes.filter(o => { const f = fechaTermino(o); return f && f.slice(0, 7) === mes; });
    filas = delMes.map(o => {
      const t = totales(o, ctx.config);
      const fin = fechaTermino(o);
      return { o, t, tiempo: new Date(fin) - new Date(o.creada), fin };
    }).sort((a, b) => a.o.numero - b.o.numero);

    const cont = el.querySelector('#contenido');
    // Ingresos cobrados (según la fecha de cada pago)
    const pagos = todosLosPagos(ordenes);
    const pagosMes = pagos.filter(p => String(p.fecha).slice(0, 7) === mes);
    const cobradoMes = pagosMes.reduce((s, p) => s + (Number(p.monto) || 0), 0);
    const porForma = {};
    for (const p of pagosMes) porForma[p.forma || 'Otro'] = (porForma[p.forma || 'Otro'] || 0) + (Number(p.monto) || 0);
    const formas = Object.entries(porForma).sort((a, b) => b[1] - a[1]);
    const maxForma = Math.max(...formas.map(f => f[1]), 1);
    const seccionCobros = `
      <div class="grilla grilla-2">
        <section class="tarjeta">
          <h2>Ingresos cobrados · últimos 6 meses</h2>
          ${graficoMeses(pagos, mes)}
          <p class="muted" style="margin:.3rem 0 0">Según la fecha de cada pago registrado en Caja. Pasa el mouse o toca una barra para ver el monto.</p>
        </section>
        <section class="tarjeta">
          <h2>Cobrado en el mes: ${pesos(cobradoMes)}</h2>
          ${formas.length ? formas.map(([f, v]) => `
            <div class="barra-h"><span>${esc(f)}</span>
              <div class="pista"><div class="relleno" style="width:${Math.max(2, (v / maxForma) * 100)}%"></div></div>
              <span class="val">${pesos(v)}</span></div>`).join('')
          : '<p class="muted">No hay pagos registrados en este mes.</p>'}
          ${pagosMes.length ? `<p class="muted">${pagosMes.length} pago(s) de ${new Set(pagosMes.map(p => p.orden.id)).size} orden(es).</p>` : ''}
        </section>
      </div>`;
    if (!filas.length) { cont.innerHTML = seccionCobros + '<div class="tarjeta vacio">No hay vehículos terminados en este mes.</div>'; return; }

    const facturacion = filas.reduce((s, f) => s + f.t.total, 0);
    const utilidad = filas.reduce((s, f) => s + f.t.utilidad, 0);
    const promedio = filas.reduce((s, f) => s + f.tiempo, 0) / filas.length;

    // Rentabilidad por tipo de trabajo: la utilidad de cada orden se reparte entre sus servicios
    const porServicio = {};
    for (const f of filas) {
      const ids = f.o.servicios?.length ? f.o.servicios : ['otros'];
      for (const id of ids) {
        const nombre = id === 'otros' ? 'Otros trabajos' : (servicios.find(s => s.id === id)?.nombre || 'Servicio eliminado');
        const r = porServicio[nombre] = porServicio[nombre] || { autos: 0, utilidad: 0, venta: 0, tiempo: 0 };
        r.autos += 1;
        r.utilidad += f.t.utilidad / ids.length;
        r.venta += f.t.neto / ids.length;
        r.tiempo += f.tiempo;
      }
    }
    const rankServ = Object.entries(porServicio).sort((a, b) => b[1].utilidad - a[1].utilidad);
    const maxServ = Math.max(...rankServ.map(([, r]) => r.utilidad), 1);

    const porTec = {};
    for (const f of filas) {
      const nombre = tecnicos.find(t => t.id === f.o.tecnicoId)?.nombre || 'Sin asignar';
      const r = porTec[nombre] = porTec[nombre] || { autos: 0, venta: 0, ayudante: 0 };
      r.autos += 1; r.venta += f.t.neto; r.ayudante += f.t.ayudante;
    }
    const pagoAyudantes = filas.reduce((s, f) => s + f.t.ayudante, 0);

    cont.innerHTML = `
      <div class="kpis">
        <div class="kpi"><div class="num">${filas.length}</div><div class="eti">Autos terminados</div></div>
        <div class="kpi" style="border-left-color:var(--celeste)"><div class="num">${duracion(promedio)}</div><div class="eti">Tiempo promedio por auto</div></div>
        <div class="kpi" style="border-left-color:var(--gris-900)"><div class="num">${pesos(facturacion)}</div><div class="eti">Facturado (con IVA)</div></div>
        <div class="kpi" style="border-left-color:var(--verde)"><div class="num">${pesos(utilidad)}</div><div class="eti">Utilidad del taller</div></div>
      </div>
      ${seccionCobros}

      <div class="grilla grilla-2">
        <section class="tarjeta">
          <h2>Trabajos más rentables</h2>
          ${rankServ.map(([nombre, r]) => `
            <div class="barra-h"><span>${esc(nombre)} <span class="muted">(${r.autos})</span></span>
              <div class="pista"><div class="relleno" style="width:${Math.max(2, (r.utilidad / maxServ) * 100)}%"></div></div>
              <span class="val">${pesos(r.utilidad)}</span></div>`).join('')}
          <p class="muted">Utilidad = venta neta − costo de repuestos − pago a ayudantes. Si una orden tiene varios servicios, se reparte en partes iguales.</p>
        </section>
        <section class="tarjeta">
          <h2>Por técnico</h2>
          <table><thead><tr><th>Técnico</th><th class="num">Autos</th><th class="num">Venta neta</th></tr></thead>
          <tbody>${Object.entries(porTec).map(([n, r]) => `<tr><td>${esc(n)}</td><td class="num">${r.autos}</td><td class="num">${pesos(r.venta)}</td></tr>`).join('')}</tbody></table>
          ${pagoAyudantes ? `<p class="muted" style="margin-top:.75rem">Pagado a ayudantes en el mes: <b>${pesos(pagoAyudantes)}</b> (ya descontado de la utilidad).</p>` : ''}
        </section>
      </div>

      <section class="tarjeta">
        <h2>Detalle por auto</h2>
        <div class="tabla-wrap"><table>
          <thead><tr><th>N°</th><th>Patente</th><th>Vehículo</th><th>Terminado</th><th class="num">Demora</th><th class="num">Total</th><th class="num">Repuestos (costo)</th><th class="num">Ayudante</th><th class="num">Utilidad</th></tr></thead>
          <tbody>${filas.map(f => `<tr class="fila-link" data-id="${f.o.id}">
            <td>${f.o.numero}</td><td><b>${esc(f.o.vehiculo?.patente)}</b></td><td>${esc([f.o.vehiculo?.marca, f.o.vehiculo?.modelo].filter(Boolean).join(' '))}</td>
            <td>${fecha(f.fin)}</td><td class="num">${duracion(f.tiempo)}</td><td class="num">${pesos(f.t.total)}</td>
            <td class="num">${pesos(f.t.costoRepuestos)}</td><td class="num">${pesos(f.t.ayudante)}</td><td class="num"><b>${pesos(f.t.utilidad)}</b></td></tr>`).join('')}</tbody>
        </table></div>
      </section>`;
  };

  el.querySelector('#mes').addEventListener('change', pintar);
  el.querySelector('#contenido').addEventListener('click', ev => {
    const fila = ev.target.closest('tr[data-id]');
    if (fila) ctx.navegar('#/orden/' + fila.dataset.id);
  });
  el.querySelector('#b-csv').addEventListener('click', () => {
    if (!filas.length) return;
    const cab = ['N°', 'Patente', 'Marca', 'Modelo', 'Cliente', 'Ingreso', 'Terminado', 'Horas', 'Neto', 'IVA', 'Total', 'Costo repuestos', 'Ayudante', 'Utilidad'];
    const lineas = filas.map(f => [
      f.o.numero, f.o.vehiculo?.patente, f.o.vehiculo?.marca, f.o.vehiculo?.modelo, f.o.cliente?.nombre,
      fecha(f.o.creada, true), fecha(f.fin, true), (f.tiempo / 36e5).toFixed(1).replace('.', ','),
      f.t.neto, f.t.iva, f.t.total, f.t.costoRepuestos, f.t.ayudante, f.t.utilidad,
    ]);
    const csv = [cab, ...lineas].map(l => l.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `informe-${el.querySelector('#mes').value}.csv` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  pintar();
}
