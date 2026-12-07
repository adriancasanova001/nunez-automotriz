// Inventario de repuestos: stock, costo, precio de venta y alertas de stock bajo.
import { db } from '../db.js';
import { esc, pesos, fecha, aviso, modal, confirmar, datosFormulario } from '../util.js';

const num = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;

export async function repuestos(el, _p, ctx) {
  const lista = (await db.todos('repuestos')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const bajos = lista.filter(r => (Number(r.stock) || 0) <= (Number(r.minimo) || 0));
  const valorBodega = lista.reduce((s, r) => s + Math.max(0, Number(r.stock) || 0) * (Number(r.costo) || 0), 0);

  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>Repuestos</h1><p>Inventario de la bodega del taller</p></div>
      <button class="btn btn-rojo" id="b-nuevo">+ Agregar repuesto</button>
    </div>
    <div class="kpis">
      <div class="kpi"><div class="num">${lista.length}</div><div class="eti">Repuestos distintos</div></div>
      <div class="kpi" style="border-left-color:${bajos.length ? 'var(--ambar)' : 'var(--verde)'}"><div class="num">${bajos.length}</div><div class="eti">Con stock bajo</div></div>
      <div class="kpi" style="border-left-color:var(--celeste)"><div class="num">${pesos(valorBodega)}</div><div class="eti">Valor en bodega (costo)</div></div>
      <div class="kpi" style="border-left-color:var(--gris-900)"><div class="num">${lista.reduce((s, r) => s + Math.max(0, Number(r.stock) || 0), 0)}</div><div class="eti">Unidades en total</div></div>
    </div>
    <div class="filtros">
      <input type="search" id="f-txt" placeholder="Buscar por nombre o código" aria-label="Buscar repuesto">
      <label class="check" style="margin:0"><input type="checkbox" id="f-bajos"> Solo stock bajo</label>
    </div>
    <div class="tarjeta"><div class="tabla-wrap" id="tabla"></div></div>`;

  const pintar = () => {
    const txt = el.querySelector('#f-txt').value.trim().toLowerCase();
    const soloBajos = el.querySelector('#f-bajos').checked;
    const filas = lista.filter(r => (!soloBajos || bajos.includes(r)) && (!txt || [r.nombre, r.codigo, r.marca].some(x => String(x || '').toLowerCase().includes(txt))));
    el.querySelector('#tabla').innerHTML = filas.length ? `<table>
      <thead><tr><th>Repuesto</th><th>Código</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Costo</th><th class="num">Precio venta</th><th class="num">Margen</th><th></th></tr></thead>
      <tbody>${filas.map(r => {
        const bajo = bajos.includes(r);
        const margen = Number(r.precio) && Number(r.costo) ? Math.round((1 - r.costo / r.precio) * 100) : null;
        return `<tr>
          <td><b>${esc(r.nombre)}</b>${r.marca ? `<br><span class="muted">${esc(r.marca)}</span>` : ''}</td>
          <td>${esc(r.codigo || '—')}</td>
          <td class="num"><span class="chip" style="background:${bajo ? (Number(r.stock) <= 0 ? '#dc2626' : '#d97706') : '#16a34a'}">${Number(r.stock) || 0}</span></td>
          <td class="num">${Number(r.minimo) || 0}</td>
          <td class="num">${pesos(r.costo)}</td><td class="num">${pesos(r.precio)}</td>
          <td class="num">${margen === null ? '—' : margen + '%'}</td>
          <td class="num"><button class="btn btn-chico" data-entrada="${r.id}">+ Entrada</button> <button class="btn btn-chico" data-editar="${r.id}">Editar</button></td>
        </tr>`;
      }).join('')}</tbody></table>`
      : `<div class="vacio">${lista.length ? 'Ningún repuesto coincide.' : 'Aún no hay repuestos. Agrega los que tienes en bodega para descontarlos solos al terminar cada orden.'}</div>`;
  };

  const formulario = (r = {}) => {
    const m = modal(r.id ? 'Editar repuesto' : 'Nuevo repuesto', `
      <form autocomplete="off">
        <div class="campo"><label for="r-n">Nombre *</label><input id="r-n" name="nombre" required value="${esc(r.nombre || '')}" placeholder="Ej: Pastillas de freno delanteras"></div>
        <div class="fila-campos">
          <div class="campo"><label for="r-c">Código</label><input id="r-c" name="codigo" value="${esc(r.codigo || '')}"></div>
          <div class="campo"><label for="r-m">Marca / compatible con</label><input id="r-m" name="marca" value="${esc(r.marca || '')}" placeholder="Ej: Nissan Versa"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="r-s">Stock actual</label><input id="r-s" name="stock" inputmode="numeric" value="${esc(r.stock ?? '')}"></div>
          <div class="campo"><label for="r-mi">Avisar cuando queden</label><input id="r-mi" name="minimo" inputmode="numeric" value="${esc(r.minimo ?? 1)}"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="r-co">Costo ($)</label><input id="r-co" name="costo" inputmode="numeric" value="${esc(r.costo ?? '')}"></div>
          <div class="campo"><label for="r-p">Precio de venta ($)</label><input id="r-p" name="precio" inputmode="numeric" value="${esc(r.precio ?? '')}"></div>
        </div>
        ${(r.movimientos || []).length ? `<h3>Últimos movimientos</h3><ul class="lista">${[...r.movimientos].reverse().slice(0, 8).map(mv => `<li><span>${fecha(mv.fecha, true)} · ${esc(mv.nota || '')}</span><b style="color:${mv.cant < 0 ? '#ff7b72' : '#4ade80'}">${mv.cant > 0 ? '+' : ''}${mv.cant}</b></li>`).join('')}</ul>` : ''}
        <div class="acciones" style="margin-top:.8rem"><button class="btn btn-rojo" type="submit">Guardar</button>
        ${r.id ? '<button class="btn" type="button" id="r-borrar">Eliminar</button>' : ''}</div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const stockAntes = Number(r.stock) || 0;
      Object.assign(r, { nombre: f.nombre, codigo: f.codigo, marca: f.marca, stock: num(f.stock), minimo: num(f.minimo), costo: num(f.costo), precio: num(f.precio) });
      if (r.stock !== stockAntes) r.movimientos = [...(r.movimientos || []), { fecha: new Date().toISOString(), cant: r.stock - stockAntes, nota: 'Ajuste manual' }].slice(-50);
      await db.guardar('repuestos', r);
      m.cerrar(); aviso('Repuesto guardado'); ctx.refrescar();
    });
    m.querySelector('#r-borrar')?.addEventListener('click', async () => {
      if (!(await confirmar(`¿Eliminar "${r.nombre}" del inventario?`))) return;
      await db.borrar('repuestos', r.id); m.cerrar(); ctx.refrescar();
    });
  };

  const entrada = r => {
    const m = modal(`Entrada de "${r.nombre}"`, `
      <form>
        <div class="fila-campos">
          <div class="campo"><label for="e-c">Cantidad que llegó *</label><input id="e-c" name="cant" inputmode="numeric" required></div>
          <div class="campo"><label for="e-co">Costo unitario ($)</label><input id="e-co" name="costo" inputmode="numeric" value="${esc(r.costo ?? '')}"></div>
        </div>
        <div class="campo"><label for="e-n">Nota</label><input id="e-n" name="nota" placeholder="Ej: compra a proveedor X, factura 123"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Sumar al stock</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const cant = num(f.cant);
      if (!cant) return;
      r.stock = (Number(r.stock) || 0) + cant;
      if (num(f.costo)) r.costo = num(f.costo);
      r.movimientos = [...(r.movimientos || []), { fecha: new Date().toISOString(), cant, nota: f.nota || 'Entrada' }].slice(-50);
      await db.guardar('repuestos', r);
      m.cerrar(); aviso(`Stock de "${r.nombre}": ${r.stock}`); ctx.refrescar();
    });
  };

  el.querySelector('#b-nuevo').addEventListener('click', () => formulario());
  el.querySelector('#f-txt').addEventListener('input', pintar);
  el.querySelector('#f-bajos').addEventListener('change', pintar);
  el.querySelector('#tabla').addEventListener('click', ev => {
    const e = ev.target.closest('[data-editar]');
    if (e) formulario(lista.find(r => r.id === e.dataset.editar));
    const n = ev.target.closest('[data-entrada]');
    if (n) entrada(lista.find(r => r.id === n.dataset.entrada));
  });
  pintar();
}
