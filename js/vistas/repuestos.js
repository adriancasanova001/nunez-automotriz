// Bodegas del taller: repuestos (se venden en las órdenes), insumos (se gastan) y herramientas (se prestan).
// Las tres se guardan en la misma tabla "repuestos"; el campo "bodega" las distingue (sin campo = repuesto),
// así no cambia nada en la nube ni en los respaldos.
import { db } from '../db.js';
import { esc, pesos, fecha, aviso, modal, confirmar, datosFormulario } from '../util.js';

export const bodegaDe = r => r.bodega || 'repuesto';
const entero = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;
// Cantidades con decimales (3,5 litros): acepta coma o punto
const decimal = v => { const n = Number(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const cant = n => (Number(n) || 0).toLocaleString('es-CL', { maximumFractionDigits: 2 });
const mesDe = iso => String(iso || '').slice(0, 7);
const LIMITE_MOV = 200;

const BODEGAS = {
  repuesto: { ruta: 'repuestos', titulo: 'Bodega de repuestos', sub: 'Lo que compras para vender en las órdenes', corto: 'Repuestos', uno: 'repuesto', nuevo: '+ Agregar repuesto', ejemplo: 'Ej: Bomba de agua' },
  insumo: { ruta: 'insumos', titulo: 'Bodega de insumos', sub: 'Lo que se gasta en el taller: aceites, líquidos, limpiadores, abrazaderas', corto: 'Insumos', uno: 'insumo', nuevo: '+ Agregar insumo', ejemplo: 'Ej: Limpia contactos' },
  herramienta: { ruta: 'herramientas', titulo: 'Herramientas', sub: 'Inventario de herramientas y a quién se le prestó cada una', corto: 'Herramientas', uno: 'herramienta', nuevo: '+ Agregar herramienta', ejemplo: 'Ej: Calador de sincronización' },
};

// Gasto de un insumo en un mes (AAAA-MM): lo que salió, al costo que tenía cuando se usó
const usadoEnMes = (r, mes) => (r.movimientos || []).filter(m => m.cant < 0 && mesDe(m.fecha) === mes).reduce((s, m) => s - m.cant, 0);
const gastoEnMes = (r, mes) => (r.movimientos || []).filter(m => m.cant < 0 && mesDe(m.fecha) === mes).reduce((s, m) => s - m.cant * (Number(m.costo ?? r.costo) || 0), 0);

async function bodega(tipo, el, ctx) {
  const B = BODEGAS[tipo];
  const todos = await db.todos('repuestos');
  const lista = todos.filter(r => bodegaDe(r) === tipo).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const esHerr = tipo === 'herramienta', esIns = tipo === 'insumo';
  const bajos = esHerr ? [] : lista.filter(r => (Number(r.stock) || 0) <= (Number(r.minimo) || 0));
  const prestadas = lista.filter(r => r.prestamo);
  const valorBodega = lista.reduce((s, r) => s + Math.max(0, Number(r.stock) || 0) * (Number(r.costo) || 0), 0);
  const ahora = new Date();
  const mes = ahora.toISOString().slice(0, 7);
  const mesAnt = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 15).toISOString().slice(0, 7);
  const tecnicos = esHerr ? await db.todos('tecnicos') : [];

  const kpis = esHerr ? `
      <div class="kpi"><div class="num">${lista.length}</div><div class="eti">Herramientas distintas</div></div>
      <div class="kpi"><div class="num">${cant(lista.reduce((s, r) => s + (Number(r.stock) || 0), 0))}</div><div class="eti">Unidades en total</div></div>
      <div class="kpi ${prestadas.length ? 'k-ambar' : 'k-verde'}"><div class="num">${prestadas.length}</div><div class="eti">Prestadas ahora</div></div>`
    : esIns ? `
      <div class="kpi"><div class="num">${lista.length}</div><div class="eti">Insumos distintos</div></div>
      <div class="kpi ${bajos.length ? 'k-ambar' : 'k-verde'}"><div class="num">${bajos.length}</div><div class="eti">Por acabarse</div></div>
      <div class="kpi k-celeste"><div class="num">${pesos(lista.reduce((s, r) => s + gastoEnMes(r, mes), 0))}</div><div class="eti">Gastado este mes</div></div>
      <div class="kpi"><div class="num">${pesos(lista.reduce((s, r) => s + gastoEnMes(r, mesAnt), 0))}</div><div class="eti">Gastado el mes pasado</div></div>`
    : `
      <div class="kpi"><div class="num">${lista.length}</div><div class="eti">Repuestos distintos</div></div>
      <div class="kpi ${bajos.length ? 'k-ambar' : 'k-verde'}"><div class="num">${bajos.length}</div><div class="eti">Con stock bajo</div></div>
      <div class="kpi k-celeste"><div class="num">${pesos(valorBodega)}</div><div class="eti">Valor en bodega (costo)</div></div>
      <div class="kpi"><div class="num">${cant(lista.reduce((s, r) => s + Math.max(0, Number(r.stock) || 0), 0))}</div><div class="eti">Unidades en total</div></div>`;

  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>${B.titulo}</h1><p>${B.sub}</p></div>
      <button class="btn btn-rojo" id="b-nuevo">${B.nuevo}</button>
    </div>
    <nav class="bodegas" aria-label="Bodegas">${Object.entries(BODEGAS).map(([id, b]) => `<a href="#/${b.ruta}" class="${id === tipo ? 'activa' : ''}" ${id === tipo ? 'aria-current="page"' : ''}>${b.corto}</a>`).join('')}</nav>
    <div class="kpis">${kpis}</div>
    <div class="filtros">
      <input type="search" id="f-txt" placeholder="${esHerr ? 'Buscar por nombre, marca o persona' : 'Buscar por nombre, marca o código'}" aria-label="Buscar">
      <label class="check" style="margin:0"><input type="checkbox" id="f-bajos"> ${esHerr ? 'Solo prestadas' : esIns ? 'Solo por acabarse' : 'Solo stock bajo'}</label>
    </div>
    <div id="tabla"></div>`;

  const colorStock = r => bajos.includes(r) ? (Number(r.stock) <= 0 ? '#dc2626' : '#d97706') : '#16a34a';
  // "1 tarro", "2 tarros": con una sola unidad se escribe en singular
  const singular = u => /des$/i.test(u) ? u.slice(0, -2) : /s$/i.test(u) ? u.slice(0, -1) : u;
  const unidad = (r, n = r.stock) => esIns && r.unidad ? ' ' + esc(Number(n) === 1 ? singular(r.unidad) : r.unidad) : '';
  const utilidad = r => Number(r.precio) && Number(r.costo) ? { pesos: r.precio - r.costo, pct: Math.round((1 - r.costo / r.precio) * 100) } : null;
  const botones = r => esHerr
    ? `${r.prestamo ? `<button class="btn btn-chico btn-negro" data-devolver="${r.id}">Devolvió</button>` : `<button class="btn btn-chico" data-prestar="${r.id}">Prestar</button>`}<button class="btn btn-chico" data-editar="${r.id}">Editar</button>`
    : `${esIns ? `<button class="btn btn-chico btn-negro" data-usar="${r.id}">− Usar</button>` : ''}<button class="btn btn-chico" data-entrada="${r.id}">+ Entrada</button><button class="btn btn-chico" data-editar="${r.id}">Editar</button>`;

  const pintar = () => {
    const txt = el.querySelector('#f-txt').value.trim().toLowerCase();
    const soloMarcados = el.querySelector('#f-bajos').checked;
    const marcados = esHerr ? prestadas : bajos;
    const filas = lista.filter(r => (!soloMarcados || marcados.includes(r)) && (!txt || [r.nombre, r.codigo, r.marca, r.ubicacion, r.prestamo?.a].some(x => String(x || '').toLowerCase().includes(txt))));
    const vacio = `<div class="tarjeta vacio">${lista.length ? 'Nada coincide con la búsqueda.'
      : esHerr ? 'Aún no hay herramientas. Anota las que tienes y para qué marca sirven; cuando prestes una, queda escrito quién la tiene.'
      : esIns ? 'Aún no hay insumos. Anota lo que compras para el taller (aceites, líquidos, limpiadores, abrazaderas) y ve rebajando lo que usas: así sabes cuánto gastas al mes.'
      : 'Aún no hay repuestos. Agrega los que tienes en bodega para descontarlos solos al terminar cada orden.'}</div>`;
    if (!filas.length) { el.querySelector('#tabla').innerHTML = vacio; return; }

    // Celular: tarjetas (la tabla no cabe). Tablet y PC: tabla.
    const tarjeta = r => {
      const u = utilidad(r);
      if (esHerr) return `
        <div class="ot-fila">
          <span class="ot-fila-1"><b>${esc(r.nombre)}</b><span class="chip" style="background:${r.prestamo ? '#d97706' : '#16a34a'}">${r.prestamo ? 'Prestada' : 'En el taller'}</span></span>
          <span class="ot-fila-2">${esc([r.marca, r.ubicacion].filter(Boolean).join(' · ') || 'Sin detalle')} · cantidad ${cant(r.stock || 1)}</span>
          ${r.prestamo ? `<span class="ot-fila-3"><span>La tiene <b>${esc(r.prestamo.a)}</b></span><span>desde ${fecha(r.prestamo.fecha, true)}</span></span>` : ''}
          <span class="acciones" style="margin-top:.35rem">${botones(r)}</span>
        </div>`;
      return `
        <div class="ot-fila">
          <span class="ot-fila-1"><b>${esc(r.nombre)}</b><span class="chip" style="background:${colorStock(r)}">${cant(r.stock)}${unidad(r)}${esIns ? '' : ' en stock'}</span></span>
          <span class="ot-fila-2">${esc([r.marca, r.codigo].filter(Boolean).join(' · ') || (esIns ? 'Sin marca' : 'Sin código'))} · avisar con ${cant(r.minimo)}</span>
          ${esIns
            ? `<span class="ot-fila-3"><span>Usado este mes: ${cant(usadoEnMes(r, mes))}${unidad(r, usadoEnMes(r, mes))}</span><b>${pesos(gastoEnMes(r, mes))}</b></span>`
            : `<span class="ot-fila-3"><span>Costo ${pesos(r.costo)} · venta ${pesos(r.precio)}</span><b>${u ? 'Ganas ' + pesos(u.pesos) : '—'}</b></span>`}
          <span class="acciones" style="margin-top:.35rem">${botones(r)}</span>
        </div>`;
    };
    const cab = esHerr ? '<th>Herramienta</th><th>Sirve para</th><th>Dónde se guarda</th><th class="num">Cantidad</th><th>Estado</th><th></th>'
      : esIns ? '<th>Insumo</th><th class="num">Quedan</th><th class="num">Avisar con</th><th class="num">Costo c/u</th><th class="num">Usado este mes</th><th class="num">Gasto del mes</th><th></th>'
      : '<th>Repuesto</th><th>Código</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Costo</th><th class="num">Precio venta</th><th class="num">Utilidad</th><th></th>';
    const fila = r => {
      const u = utilidad(r);
      const chip = `<span class="chip" style="background:${colorStock(r)}">${cant(r.stock)}${unidad(r)}</span>`;
      const nombre = `<td><b>${esc(r.nombre)}</b>${r.marca && !esHerr ? `<br><span class="muted">${esc(r.marca)}</span>` : ''}</td>`;
      if (esHerr) return `<tr>${nombre}<td>${esc(r.marca || '—')}</td><td>${esc(r.ubicacion || '—')}</td><td class="num">${cant(r.stock || 1)}</td>
        <td>${r.prestamo ? `<span class="chip" style="background:#d97706">Prestada</span> ${esc(r.prestamo.a)}<br><span class="muted">desde ${fecha(r.prestamo.fecha, true)}</span>` : '<span class="chip" style="background:#16a34a">En el taller</span>'}</td>
        <td class="num">${botones(r)}</td></tr>`;
      if (esIns) return `<tr>${nombre}<td class="num">${chip}</td><td class="num">${cant(r.minimo)}</td><td class="num">${pesos(r.costo)}</td>
        <td class="num">${cant(usadoEnMes(r, mes))}${unidad(r, usadoEnMes(r, mes))}</td><td class="num">${pesos(gastoEnMes(r, mes))}</td><td class="num">${botones(r)}</td></tr>`;
      return `<tr>${nombre}<td>${esc(r.codigo || '—')}</td><td class="num">${chip}</td><td class="num">${cant(r.minimo)}</td>
        <td class="num">${pesos(r.costo)}</td><td class="num">${pesos(r.precio)}</td>
        <td class="num">${u ? `${pesos(u.pesos)}<br><span class="muted">${u.pct}%</span>` : '—'}</td><td class="num">${botones(r)}</td></tr>`;
    };
    el.querySelector('#tabla').innerHTML = `<div class="lista-ot solo-celular">${filas.map(tarjeta).join('')}</div>
      <div class="tarjeta no-celular"><div class="tabla-wrap"><table><thead><tr>${cab}</tr></thead><tbody>${filas.map(fila).join('')}</tbody></table></div></div>`;
  };

  const movimiento = (r, datos) => { r.movimientos = [...(r.movimientos || []), { fecha: new Date().toISOString(), ...datos }].slice(-LIMITE_MOV); };
  const htmlMovimientos = r => (r.movimientos || []).length ? `<h3>Últimos movimientos</h3><ul class="lista">${[...r.movimientos].reverse().slice(0, 10).map(mv => `<li><span>${fecha(mv.fecha, true)} · ${esc(mv.nota || '')}</span>${mv.cant ? `<b class="${mv.cant < 0 ? 'txt-mal' : 'txt-ok'}">${mv.cant > 0 ? '+' : '−'}${cant(Math.abs(mv.cant))}</b>` : ''}</li>`).join('')}</ul>` : '';

  const formulario = (r = {}) => {
    const leer = esIns ? decimal : entero;
    const campos = esHerr ? `
        <div class="campo"><label for="r-m">Sirve para (marca o uso)</label><input id="r-m" name="marca" value="${esc(r.marca || '')}" placeholder="Ej: Nissan, Renault, uso general"></div>
        <div class="fila-campos">
          <div class="campo"><label for="r-s">Cantidad</label><input id="r-s" name="stock" inputmode="numeric" value="${esc(r.stock ?? 1)}"></div>
          <div class="campo"><label for="r-u">Dónde se guarda</label><input id="r-u" name="ubicacion" value="${esc(r.ubicacion || '')}" placeholder="Ej: carro rojo, cajón 2"></div>
        </div>
        <div class="campo"><label for="r-no">Nota</label><input id="r-no" name="nota" value="${esc(r.nota || '')}" placeholder="Ej: comprada en marzo, con maletín"></div>`
      : `
        <div class="fila-campos">
          ${esIns
            ? `<div class="campo"><label for="r-un">Se mide en</label><input id="r-un" name="unidad" list="r-unidades" value="${esc(r.unidad || '')}" placeholder="unidades, litros, kilos"><datalist id="r-unidades"><option value="unidades"><option value="litros"><option value="kilos"><option value="metros"><option value="cajas"><option value="tarros"></datalist></div>`
            : `<div class="campo"><label for="r-c">Código</label><input id="r-c" name="codigo" value="${esc(r.codigo || '')}"></div>`}
          <div class="campo"><label for="r-m">${esIns ? 'Marca' : 'Marca del vehículo (para cuál sirve)'}</label><input id="r-m" name="marca" value="${esc(r.marca || '')}" placeholder="${esIns ? 'Ej: Würth' : 'Ej: Chery, Nissan Versa'}"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="r-s">${esIns ? 'Cuánto tienes ahora' : 'Stock actual'}</label><input id="r-s" name="stock" inputmode="${esIns ? 'decimal' : 'numeric'}" value="${esc(r.stock ?? '')}"></div>
          <div class="campo"><label for="r-mi">Avisar cuando queden</label><input id="r-mi" name="minimo" inputmode="${esIns ? 'decimal' : 'numeric'}" value="${esc(r.minimo ?? 1)}"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="r-co">${esIns ? 'Costo de cada uno ($)' : 'Costo, lo que te costó ($)'}</label><input id="r-co" name="costo" inputmode="numeric" value="${esc(r.costo ?? '')}"></div>
          ${esIns ? '' : `<div class="campo"><label for="r-p">Precio de venta ($)</label><input id="r-p" name="precio" inputmode="numeric" value="${esc(r.precio ?? '')}"></div>`}
        </div>
        ${esIns ? '' : '<p class="muted" id="r-util" style="margin:-.2rem 0 .6rem"></p>'}`;
    const m = modal(r.id ? `Editar ${B.uno}` : `${esHerr ? 'Nueva' : 'Nuevo'} ${B.uno}`, `
      <form autocomplete="off">
        <div class="campo"><label for="r-n">Nombre *</label><input id="r-n" name="nombre" required value="${esc(r.nombre || '')}" placeholder="${B.ejemplo}"></div>
        ${campos}
        ${htmlMovimientos(r)}
        <div class="acciones" style="margin-top:.8rem"><button class="btn btn-rojo" type="submit">Guardar</button>
        ${r.id ? '<button class="btn" type="button" id="r-borrar">Eliminar</button>' : ''}</div>
      </form>`);
    // Repuestos: muestra al tiro cuánto se gana con ese costo y ese precio
    const util = m.querySelector('#r-util');
    if (util) {
      const ver = () => {
        const c = entero(m.querySelector('#r-co').value), p = entero(m.querySelector('#r-p').value);
        util.innerHTML = c && p ? `Utilidad por unidad: <b class="${p >= c ? 'txt-ok' : 'txt-mal'}">${pesos(p - c)}</b> (${Math.round((1 - c / p) * 100)}% del precio de venta)` : 'Con el costo y el precio de venta, aquí ves cuánto ganas por unidad.';
      };
      m.querySelector('#r-co').addEventListener('input', ver);
      m.querySelector('#r-p').addEventListener('input', ver);
      ver();
    }
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const stockAntes = Number(r.stock) || 0, nuevoRegistro = !r.id;
      Object.assign(r, { nombre: f.nombre, marca: f.marca, stock: leer(f.stock) });
      if (tipo !== 'repuesto') r.bodega = tipo;
      if (esHerr) Object.assign(r, { stock: r.stock || 1, ubicacion: f.ubicacion, nota: f.nota });
      else Object.assign(r, { minimo: leer(f.minimo), costo: entero(f.costo) });
      if (esIns) r.unidad = f.unidad;
      if (tipo === 'repuesto') Object.assign(r, { codigo: f.codigo, precio: entero(f.precio) });
      if (!esHerr && r.stock !== stockAntes) movimiento(r, { cant: Math.round((r.stock - stockAntes) * 100) / 100, nota: nuevoRegistro ? 'Stock inicial' : 'Ajuste manual', ...(nuevoRegistro || r.stock > stockAntes ? {} : { costo: 0 }) });
      await db.guardar('repuestos', r);
      m.cerrar(); aviso(`${B.corto.slice(0, -1)} ${esHerr ? 'guardada' : 'guardado'}`); ctx.refrescar();
    });
    m.querySelector('#r-borrar')?.addEventListener('click', async () => {
      if (!(await confirmar(`¿Eliminar "${r.nombre}" del inventario?`))) return;
      await db.borrar('repuestos', r.id); m.cerrar(); ctx.refrescar();
    });
  };

  const entrada = r => {
    const leer = esIns ? decimal : entero;
    const m = modal(`Entrada de "${r.nombre}"`, `
      <form>
        <div class="fila-campos">
          <div class="campo"><label for="e-c">Cantidad que llegó${esIns && r.unidad ? ` (${esc(r.unidad)})` : ''} *</label><input id="e-c" name="cant" inputmode="${esIns ? 'decimal' : 'numeric'}" required></div>
          <div class="campo"><label for="e-co">Costo de cada uno ($)</label><input id="e-co" name="costo" inputmode="numeric" value="${esc(r.costo ?? '')}"></div>
        </div>
        <div class="fila-campos">
          <div class="campo"><label for="e-f">N° de factura o boleta</label><input id="e-f" name="factura" inputmode="numeric"></div>
          <div class="campo"><label for="e-n">Proveedor o nota</label><input id="e-n" name="nota" placeholder="Ej: Repuestos Central"></div>
        </div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Sumar al stock</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const c = leer(f.cant);
      if (!c) return;
      r.stock = Math.round(((Number(r.stock) || 0) + c) * 100) / 100;
      if (entero(f.costo)) r.costo = entero(f.costo);
      movimiento(r, { cant: c, nota: [f.factura ? 'Factura ' + f.factura : '', f.nota].filter(Boolean).join(' · ') || 'Entrada' });
      await db.guardar('repuestos', r);
      m.cerrar(); aviso(`Ahora hay ${cant(r.stock)} de "${r.nombre}"`); ctx.refrescar();
    });
  };

  // Insumos: rebajar lo que se usó (queda con la fecha, y con la orden si se anota)
  const usar = r => {
    const m = modal(`Usar "${r.nombre}"`, `
      <form>
        <p class="muted" style="margin-top:0">Quedan <b>${cant(r.stock)}${unidad(r)}</b>.</p>
        <div class="fila-campos">
          <div class="campo"><label for="u-c">Cuánto usaste${r.unidad ? ` (${esc(r.unidad)})` : ''} *</label><input id="u-c" name="cant" inputmode="decimal" required value="1"></div>
          <div class="campo"><label for="u-o">En la orden N° (opcional)</label><input id="u-o" name="ot" inputmode="numeric" placeholder="Ej: 152"></div>
        </div>
        <div class="campo"><label for="u-n">Nota (opcional)</label><input id="u-n" name="nota" placeholder="Ej: limpieza de inyectores"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Rebajar del stock</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      const c = decimal(f.cant);
      if (!c) return;
      r.stock = Math.round(((Number(r.stock) || 0) - c) * 100) / 100;
      const ot = entero(f.ot);
      movimiento(r, { cant: -c, costo: Number(r.costo) || 0, ...(ot ? { ot } : {}), nota: [ot ? 'OT N° ' + ot : '', f.nota].filter(Boolean).join(' · ') || 'Uso en el taller' });
      await db.guardar('repuestos', r);
      m.cerrar();
      aviso((Number(r.stock) || 0) <= (Number(r.minimo) || 0) ? `Quedan ${cant(r.stock)} de "${r.nombre}": ya toca comprar` : `Quedan ${cant(r.stock)} de "${r.nombre}"`);
      ctx.refrescar();
    });
  };

  // Herramientas: quién se la llevó y cuándo
  const prestar = r => {
    const m = modal(`Prestar "${r.nombre}"`, `
      <form>
        <div class="campo"><label for="p-a">¿Quién se la lleva? *</label><input id="p-a" name="a" required list="p-tecnicos" placeholder="Nombre del técnico"><datalist id="p-tecnicos">${tecnicos.map(t => `<option value="${esc(t.nombre)}">`).join('')}</datalist></div>
        <div class="campo"><label for="p-n">Nota (opcional)</label><input id="p-n" name="nota" placeholder="Ej: para la orden 152"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Anotar préstamo</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      if (!f.a.trim()) return;
      r.prestamo = { a: f.a.trim(), fecha: new Date().toISOString(), nota: f.nota };
      movimiento(r, { cant: 0, nota: `Prestada a ${r.prestamo.a}${f.nota ? ' · ' + f.nota : ''}` });
      await db.guardar('repuestos', r);
      m.cerrar(); aviso(`"${r.nombre}" quedó a nombre de ${r.prestamo.a}`); ctx.refrescar();
    });
  };
  const devolver = async r => {
    if (!(await confirmar(`¿${r.prestamo.a} devolvió "${r.nombre}"?`))) return;
    movimiento(r, { cant: 0, nota: `Devuelta por ${r.prestamo.a}` });
    r.prestamo = null;
    await db.guardar('repuestos', r);
    aviso(`"${r.nombre}" está de vuelta en el taller`); ctx.refrescar();
  };

  el.querySelector('#b-nuevo').addEventListener('click', () => formulario());
  el.querySelector('#f-txt').addEventListener('input', pintar);
  el.querySelector('#f-bajos').addEventListener('change', pintar);
  el.querySelector('#tabla').addEventListener('click', ev => {
    for (const [dato, fn] of [['editar', formulario], ['entrada', entrada], ['usar', usar], ['prestar', prestar], ['devolver', devolver]]) {
      const b = ev.target.closest(`[data-${dato}]`);
      if (b) { fn(lista.find(r => r.id === b.dataset[dato])); return; }
    }
  });
  pintar();
}

export const repuestos = (el, _p, ctx) => bodega('repuesto', el, ctx);
export const insumos = (el, _p, ctx) => bodega('insumo', el, ctx);
export const herramientas = (el, _p, ctx) => bodega('herramienta', el, ctx);
