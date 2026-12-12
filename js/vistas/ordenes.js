// Órdenes de trabajo: lista, formulario (nueva/editar) y detalle.
import { db, nuevoId } from '../db.js';
import { clave } from '../espacio.js';
import { ico } from '../iconos.js';
import { marcaTaller } from '../marca.js';
import { esPro } from '../nivel.js';
import { siguienteNumeroOrden, descargarFoto, crearSeguimiento, configurada, versiones, restaurarVersion, sincronizar } from '../nube.js';
import { extras, bannerAprobacion, marcarAprobacionVista, descontarStock, htmlRecepcion, htmlChequeos, leerRecepcion, lienzoFirma } from './orden-extras.js';
import { montarDanos, TIPOS_VEHICULO } from './danos.js';
import { marcasDe, modelosDe, montarSugerencias } from '../marcas.js';
import { montarBitacora } from './bitacora.js';
import { TIPOS_DOC, documentoSugerido, mensajeCliente, generarPDF, compartir, puedeCompartirArchivos, descargarArchivo, copiarTexto, precargarPDF } from '../documentos.js';
import {
  ETAPAS, etapa, esc, pesos, fecha, hoyISO, patente, enlaceWsp, comprimirFoto, dataUrlAArchivo,
  aviso, modal, confirmar, datosFormulario, totales, esAsesor, esTecnico,
} from '../util.js';

// ---------- LISTA ----------
export async function lista(el, _p, ctx) {
  const ordenes = (await db.todos('ordenes')).sort((a, b) => (b.numero || 0) - (a.numero || 0));
  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>Órdenes de trabajo</h1><p>${ordenes.length} en total</p></div>
    </div>
    <div class="filtros">
      <input type="search" id="f-texto" placeholder="Buscar patente, cliente o N°" aria-label="Buscar">
      <select id="f-etapa" aria-label="Etapa">
        <option value="">Todas las etapas</option>
        <option value="activas" selected>Solo en taller (sin facturar)</option>
        ${ETAPAS.map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join('')}
      </select>
    </div>
    <div id="tabla"></div>`;

  const pintar = () => {
    const txt = el.querySelector('#f-texto').value.trim().toLowerCase();
    const et = el.querySelector('#f-etapa').value;
    const filtradas = ordenes.filter(o => {
      if (et === 'activas' && o.etapa === 'facturado') return false;
      if (et && et !== 'activas' && o.etapa !== et) return false;
      if (!txt) return true;
      return [o.numero, o.vehiculo?.patente, o.cliente?.nombre, o.vehiculo?.marca, o.vehiculo?.modelo]
        .some(v => String(v || '').toLowerCase().includes(txt));
    });
    const cont = el.querySelector('#tabla');
    if (!filtradas.length) {
      cont.innerHTML = `<div class="vacio">No hay órdenes con ese filtro.<br><br><a class="btn btn-rojo" href="#/orden/nueva">Abrir una orden</a></div>`;
      return;
    }
    // Celular: tarjetas (patente grande, vehículo, cliente y etapa). Tablet y PC: tabla.
    cont.innerHTML = `<div class="lista-ot solo-celular">${filtradas.map(o => {
        const e = etapa(o.etapa);
        return `<a class="ot-fila" href="#/orden/${o.id}">
          <span class="ot-fila-1"><b class="pat">${esc(o.vehiculo?.patente)}</b><span class="chip" style="background:${e.color}">${esc(e.nombre)}</span></span>
          <span class="ot-fila-2">${o.vehiculo?.tipo === 'moto' ? 'Moto · ' : ''}${esc([o.vehiculo?.marca, o.vehiculo?.modelo].filter(Boolean).join(' ') || '—')} · ${esc(o.cliente?.nombre || '')}</span>
          <span class="ot-fila-3"><span>N° ${o.numero} · ${fecha(o.creada)}</span><b>${pesos(totales(o, ctx.config).total)}</b></span>
        </a>`;
      }).join('')}</div>
    <div class="tarjeta no-celular"><div class="tabla-wrap"><table>
      <thead><tr><th>N°</th><th>Fecha</th><th>Patente</th><th>Vehículo</th><th>Cliente</th><th>Etapa</th><th class="num">Total</th></tr></thead>
      <tbody>${filtradas.map(o => {
        const e = etapa(o.etapa);
        return `<tr class="fila-link" data-id="${o.id}">
          <td>${o.numero}</td><td>${fecha(o.creada)}</td><td><b>${esc(o.vehiculo?.patente)}</b></td>
          <td>${esc([o.vehiculo?.marca, o.vehiculo?.modelo].filter(Boolean).join(' '))}</td>
          <td>${esc(o.cliente?.nombre)}</td>
          <td><span class="chip" style="background:${e.color}">${esc(e.nombre)}</span></td>
          <td class="num">${pesos(totales(o, ctx.config).total)}</td></tr>`;
      }).join('')}</tbody></table></div></div>`;
  };
  el.querySelector('#f-texto').addEventListener('input', pintar);
  el.querySelector('#f-etapa').addEventListener('change', pintar);
  el.querySelector('#tabla').addEventListener('click', e => {
    const fila = e.target.closest('tr[data-id]');
    if (fila) ctx.navegar('#/orden/' + fila.dataset.id);
  });
  pintar();
}

// ---------- FORMULARIO ----------
export async function formulario(el, [id], ctx) {
  const [servicios, tecnicos, vehiculos] = await Promise.all([
    db.todos('servicios'), db.todos('tecnicos'), db.todos('vehiculos'),
  ]);
  let orden = id ? await db.obtener('ordenes', id) : null;
  if (id && !orden) { el.innerHTML = '<div class="vacio">Orden no encontrada.</div>'; return; }

  // Si viene desde la agenda, precargar datos de la cita
  let desdeCita = null;
  if (!orden) {
    const raw = sessionStorage.getItem('citaParaOrden');
    if (raw) { desdeCita = JSON.parse(raw); sessionStorage.removeItem('citaParaOrden'); }
  }
  const o = orden || {
    cliente: { nombre: desdeCita?.cliente || '', telefono: desdeCita?.telefono || '' },
    vehiculo: { patente: desdeCita?.patente || '', marca: '', modelo: desdeCita?.vehiculo || '' },
    servicios: desdeCita?.servicioId ? [desdeCita.servicioId] : [],
    motivo: desdeCita?.nota || '',
    ayudante: {},
  };
  const activos = servicios.filter(s => s.activo !== false);
  const tecActivos = tecnicos.filter(t => t.activo !== false && esTecnico(t));
  const asesores = tecnicos.filter(t => t.activo !== false && esAsesor(t));
  // Asesor por defecto: el de la orden, o el último que se usó en este equipo, o el primero
  const ultimoAsesor = localStorage.getItem(clave('asesor'));
  const asesorElegido = o.asesorId || (asesores.some(a => a.id === ultimoAsesor) ? ultimoAsesor : asesores[0]?.id);

  el.innerHTML = `
    <div class="cab-vista">
      <div><h1>${orden ? 'Editar orden N° ' + orden.numero : 'Nueva orden de trabajo'}</h1>
      <p>${orden ? '' : 'Llena todo de una vez y guarda al final. Lo que no tengas ahora lo puedes completar después.'}</p></div>
    </div>
    <form id="form-orden" autocomplete="off">
      <div class="grilla grilla-2">
        <section class="tarjeta">
          <h2>Vehículo</h2>
          <div class="campo"><label>Tipo de vehículo</label>
            <div class="segmentos" id="tipo-vehiculo">${TIPOS_VEHICULO.map(t => `<label><input type="radio" name="tipoVehiculo" value="${t.id}" ${(o.vehiculo.tipo || 'auto') === t.id ? 'checked' : ''}><span>${t.nombre}</span></label>`).join('')}</div>
          </div>
          <div class="fila-campos">
            <div class="campo"><label for="pat">Patente *</label>
              <input id="pat" name="patente" required list="lista-patentes" value="${esc(o.vehiculo.patente)}" style="text-transform:uppercase" placeholder="ABCD12">
              <datalist id="lista-patentes">${vehiculos.map(v => `<option value="${esc(v.id)}">${esc([v.marca, v.modelo, v.cliente?.nombre].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>
            </div>
            <div class="campo"><label for="km">Kilometraje</label><input id="km" name="km" inputmode="numeric" value="${esc(o.vehiculo.km)}"></div>
          </div>
          <div class="fila-campos">
            <div class="campo"><label for="marca">Marca</label><input id="marca" name="marca" value="${esc(o.vehiculo.marca)}" placeholder="Elige o escribe"></div>
            <div class="campo"><label for="modelo">Modelo</label><input id="modelo" name="modelo" value="${esc(o.vehiculo.modelo)}" placeholder="Elige o escribe"></div>
          </div>
          <div class="fila-campos">
            <div class="campo"><label for="anio">Año</label><input id="anio" name="anio" inputmode="numeric" value="${esc(o.vehiculo.anio)}"></div>
            <div class="campo"><label for="color">Color</label><input id="color" name="color" value="${esc(o.vehiculo.color)}"></div>
          </div>
          <div class="campo"><label for="vin">VIN / N° chasis</label><input id="vin" name="vin" value="${esc(o.vehiculo.vin)}"></div>
        </section>

        <section class="tarjeta">
          <h2>Cliente</h2>
          <div class="campo"><label for="cli">Nombre *</label><input id="cli" name="clienteNombre" required value="${esc(o.cliente.nombre)}"></div>
          <div class="fila-campos">
            <div class="campo"><label for="tel">Teléfono (WhatsApp)</label><input id="tel" name="clienteTelefono" type="tel" inputmode="tel" placeholder="9 1234 5678" value="${esc(o.cliente.telefono)}"></div>
            <div class="campo"><label for="mail">Correo</label><input id="mail" name="clienteCorreo" type="email" value="${esc(o.cliente.correo)}"></div>
          </div>
          <div class="campo"><label for="rut">RUT (para factura)</label><input id="rut" name="clienteRut" value="${esc(o.cliente.rut)}"></div>
        </section>
      </div>

      <section class="tarjeta">
        <h2>Trabajo solicitado</h2>
        <p class="muted" style="margin-top:-.4rem">Lo que pide el cliente al ingresar. El presupuesto se arma después, cuando tengas el diagnóstico.</p>
        <div class="campo"><label>Tipo de trabajo</label>
          ${activos.length ? `<div class="chequeos">${activos.map(s => `
            <label class="check"><input type="checkbox" name="servicio" value="${s.id}" ${o.servicios?.includes(s.id) ? 'checked' : ''}> ${esc(s.nombre)}</label>`).join('')}</div>`
          : '<p class="muted">No hay servicios. Agrégalos en Ajustes.</p>'}
        </div>
        <div class="campo"><label for="motivo">Lo que dice el cliente / síntomas</label><textarea id="motivo" name="motivo" placeholder="Ej: ruido al frenar, testigo de motor encendido, mantención de los 60.000 km">${esc(o.motivo)}</textarea></div>
        <div class="fila-campos">
          <div class="campo"><label for="ase">Asesor de servicio (abre la orden)</label>
            <select id="ase" name="asesorId"><option value="">— Sin asignar —</option>
              ${asesores.map(t => `<option value="${t.id}" ${asesorElegido === t.id ? 'selected' : ''}>${esc(t.nombre)}</option>`).join('')}
            </select></div>
          <div class="campo"><label for="tec">Técnico a cargo</label>
            <select id="tec" name="tecnicoId"><option value="">— Sin asignar —</option>
              ${tecActivos.map(t => `<option value="${t.id}" ${o.tecnicoId === t.id ? 'selected' : ''}>${esc(t.nombre)}</option>`).join('')}
            </select></div>
        </div>
        <div class="fila-campos c3">
          <div class="campo solo-pro"><label for="ayu">Ayudante</label><input id="ayu" name="ayudanteNombre" value="${esc(o.ayudante?.nombre)}" placeholder="Nombre (si hubo)"></div>
          <div class="campo solo-pro"><label for="ayum">Pago al ayudante ($)</label><input id="ayum" name="ayudanteMonto" inputmode="numeric" value="${esc(o.ayudante?.monto)}" placeholder="Se descuenta de la utilidad"></div>
          <div class="campo"><label for="comp">Entrega comprometida</label><input id="comp" name="fechaCompromiso" type="date" value="${esc(o.fechaCompromiso)}"></div>
        </div>
      </section>

      ${orden ? '' : `
      <section class="tarjeta">
        <h2>Fotos y daños al recibir</h2>
        <p class="muted" style="margin-top:-.4rem">Saca las fotos del vehículo y marca los daños en el dibujo. Se guardan al guardar la orden.</p>
        <div class="acciones" style="margin-bottom:.6rem">
          <label class="btn btn-negro">${ico('camara')} Tomar foto<input type="file" accept="image/*" capture="environment" multiple class="oculto" id="n-camara"></label>
          <label class="btn">${ico('imagen')} Desde galería<input type="file" accept="image/*" multiple class="oculto" id="n-galeria"></label>
        </div>
        <div class="galeria" id="n-fotos"><p class="muted">Aún no hay fotos.</p></div>
        <div id="n-danos" style="margin-top:1rem"></div>
      </section>

      <section class="tarjeta" id="n-recepcion">
        <h2>Recepción y firma</h2>
        <p class="muted" style="margin-top:-.4rem">Cómo llega el vehículo. Al final firma el cliente.</p>
        ${htmlRecepcion({ vehiculo: o.vehiculo }, {})}
      </section>`}

      <div class="acciones ${orden ? 'barra-guardar' : 'fin-formulario'}">
        <button class="btn btn-rojo" type="submit">${orden ? 'Guardar cambios' : 'Guardar orden'}</button>
        <a class="btn" href="${orden ? '#/orden/' + orden.id : '#/ordenes'}">Cancelar</a>
      </div>
      ${orden ? '' : '<p class="muted nota-fin">La orden queda completa. El presupuesto se arma después, cuando tengas el diagnóstico.</p>'}
    </form>`;

  // --- Orden nueva: fotos, daños, recepción y firma en la misma pantalla (todo se guarda con «Guardar orden») ---
  let firmaNueva = null;
  const borrador = { id: nuevoId(), etapa: 'ingreso', recepcion: { danos: [] } };
  const fotosNuevas = [];
  if (!orden) {
    const galeriaN = el.querySelector('#n-fotos');
    const pintarN = () => {
      galeriaN.innerHTML = fotosNuevas.length ? fotosNuevas.map((d, i) => `
        <figure><img src="${d}" alt="Foto ${i + 1}"><button type="button" class="borrar-foto" data-quitar-n="${i}" aria-label="Quitar foto">✕</button></figure>`).join('')
        : '<p class="muted">Aún no hay fotos.</p>';
    };
    const agregar = async input => {
      for (const a of [...input.files]) {
        try { fotosNuevas.push(await comprimirFoto(a)); } catch { aviso('No se pudo leer una foto', 'error'); }
      }
      input.value = '';
      pintarN();
    };
    el.querySelector('#n-camara').addEventListener('change', ev => agregar(ev.target));
    el.querySelector('#n-galeria').addEventListener('change', ev => agregar(ev.target));
    galeriaN.addEventListener('click', ev => {
      const b = ev.target.closest('[data-quitar-n]');
      if (b) { fotosNuevas.splice(Number(b.dataset.quitarN), 1); pintarN(); }
    });
    // El esquema guarda en memoria hasta abrir la orden; la foto de un daño se guarda al tiro con el id del borrador
    montarDanos(el.querySelector('#n-danos'), borrador, async () => {});
    // Al cambiar entre auto y moto cambia el dibujo; las marcas hechas en el otro dibujo se quitan
    el.querySelector('#tipo-vehiculo').addEventListener('change', ev => {
      borrador.vehiculo = { tipo: ev.target.value };
      if (borrador.recepcion.danos.length) aviso('Se quitaron las marcas: cambió el dibujo del vehículo');
      borrador.recepcion.danos = [];
      montarDanos(el.querySelector('#n-danos'), borrador, async () => {});
      // Lo que se revisa al recibir también cambia (casco y maleta en motos; rueda de repuesto y gata en autos)
      el.querySelector('#rec-chequeos').innerHTML = htmlChequeos(borrador, {});
    });
    // Firma del cliente en la misma pantalla
    firmaNueva = lienzoFirma(el.querySelector('#firma'));
    el.querySelector('#b-firma-limpiar').addEventListener('click', async () => {
      if (!firmaNueva.hayFirma()) { aviso('Todavía no hay firma'); return; }
      if (await confirmar('¿Borrar lo que se firmó?')) { firmaNueva.limpiar(); aviso('Listo, puede firmar de nuevo'); }
    });
  }

  // Marca y modelo: lista de los más comunes en Chile (autos o motos, según el tipo). Los modelos son solo los de la marca elegida.
  // Lo que no está en la lista se escribe a mano.
  const tipoVeh = () => (el.querySelector('[name="tipoVehiculo"]:checked')?.value === 'moto' ? 'moto' : 'auto');
  const inpMarca = el.querySelector('#marca'), inpModelo = el.querySelector('#modelo');
  montarSugerencias(inpMarca, () => marcasDe(tipoVeh(), vehiculos), {
    vacio: 'No está en la lista: escribe la marca y se guarda igual.',
    alElegir: () => { inpModelo.value = ''; inpModelo.focus(); },
  });
  montarSugerencias(inpModelo, () => modelosDe(tipoVeh(), inpMarca.value, vehiculos), {
    vacio: 'No está en la lista: escribe el modelo y se guarda igual.',
    alElegir: () => el.querySelector('#anio')?.focus(),
  });

  // Cliente que ya vino antes: al escribir su nombre aparece en una lista y, al elegirlo, se llenan sus datos
  const clientes = new Map();
  for (const v of vehiculos) { const n = (v.cliente?.nombre || '').trim(); if (n && !clientes.has(n.toLowerCase())) clientes.set(n.toLowerCase(), v.cliente); }
  montarSugerencias(el.querySelector('#cli'), () => [...clientes.values()].map(c => c.nombre.trim()), {
    minimo: 2, vacio: '',
    alElegir: nombre => {
      const c = clientes.get(nombre.toLowerCase());
      if (!c) return;
      for (const [sel, val] of [['#tel', c.telefono], ['#mail', c.correo], ['#rut', c.rut]]) if (val) el.querySelector(sel).value = val;
      aviso('Datos del cliente cargados');
    },
  });

  // Al escribir una patente conocida, rellena el resto
  const inpPat = el.querySelector('#pat');
  inpPat.addEventListener('change', () => {
    const v = vehiculos.find(x => x.id === patente(inpPat.value));
    inpPat.value = patente(inpPat.value);
    if (!v) return;
    const set = (sel, val) => { const i = el.querySelector(sel); if (i && !i.value && val) i.value = val; };
    set('#marca', v.marca); set('#modelo', v.modelo); set('#anio', v.anio); set('#color', v.color); set('#vin', v.vin);
    set('#cli', v.cliente?.nombre); set('#tel', v.cliente?.telefono); set('#mail', v.cliente?.correo); set('#rut', v.cliente?.rut);
    // Si la patente es de una moto ya conocida, se cambia el tipo (y el dibujo de daños)
    const radio = el.querySelector(`[name="tipoVehiculo"][value="${v.tipo === 'moto' ? 'moto' : 'auto'}"]`);
    if (radio && !radio.checked) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
    aviso('Datos del vehículo cargados');
  });

  el.querySelector('#form-orden').addEventListener('submit', async e => {
    e.preventDefault();
    const f = datosFormulario(e.target);
    const elegidos = [...e.target.querySelectorAll('input[name=servicio]:checked')].map(i => i.value);
    const veh = { tipo: f.tipoVehiculo === 'moto' ? 'moto' : 'auto', patente: patente(f.patente), marca: f.marca, modelo: f.modelo, anio: f.anio, km: f.km, color: f.color, vin: f.vin };
    const cli = { nombre: f.clienteNombre, telefono: f.clienteTelefono, correo: f.clienteCorreo, rut: f.clienteRut };
    const ahora = new Date().toISOString();

    let o2;
    if (orden) {
      o2 = orden;
    } else {
      const config = await ctx.recargarConfig();
      const numero = await siguienteNumeroOrden(config);
      config.proximoNumero = numero + 1;
      await db.guardar('config', config);
      o2 = {
        id: borrador.id, // mismo id del borrador: así las fotos de daños ya quedan asociadas
        recepcion: borrador.recepcion,
        numero, creada: ahora, etapa: 'ingreso',
        historial: [{ etapa: 'ingreso', fecha: ahora, nota: 'Orden abierta' }],
        presupuesto: { conIva: true, descuento: 0, items: [] }, // el presupuesto se arma después del diagnóstico
        citaId: desdeCita?.id || null,
      };
    }
    if (f.asesorId) localStorage.setItem(clave('asesor'), f.asesorId);
    Object.assign(o2, {
      vehiculo: veh, cliente: cli, motivo: f.motivo, servicios: elegidos, tecnicoId: f.tecnicoId || null, asesorId: f.asesorId || null,
      ayudante: { nombre: f.ayudanteNombre, monto: Number(String(f.ayudanteMonto).replace(/\D/g, '')) || 0 },
      fechaCompromiso: f.fechaCompromiso || null,
    });
    if (!orden) {   // recepción y firma llenadas en la misma pantalla
      o2.recepcion = o2.recepcion || { danos: [] };
      leerRecepcion(new FormData(e.target), o2, o2.recepcion);
      if (firmaNueva?.hayFirma()) { o2.recepcion.firma = firmaNueva.png(); o2.recepcion.fechaFirma = ahora; }
    }
    await db.guardar('ordenes', o2);
    if (!orden) {
      for (const [i, datos] of fotosNuevas.entries()) {
        await db.guardar('fotos', { ordenId: o2.id, datos, fecha: new Date(Date.now() + i).toISOString(), etapa: 'ingreso' });
      }
    }
    await db.guardar('vehiculos', { ...veh, id: veh.patente, cliente: cli });
    if (desdeCita?.id) {
      const cita = await db.obtener('citas', desdeCita.id);
      if (cita) { cita.ordenId = o2.id; await db.guardar('citas', cita); }
    }
    aviso(orden ? 'Cambios guardados' : `Orden N° ${o2.numero} guardada`);
    if (!orden) sessionStorage.setItem('recienAbierta', o2.id);
    ctx.navegar('#/orden/' + o2.id);
  });
}

// ---------- DETALLE ----------
export async function detalle(el, [id], ctx) {
  const o = await db.obtener('ordenes', id);
  if (!o) { el.innerHTML = '<div class="vacio">Orden no encontrada. <a href="#/ordenes">Volver</a></div>'; return; }
  const [servicios, tecnicos, bodega] = await Promise.all([db.todos('servicios'), db.todos('tecnicos'), db.todos('repuestos')]);
  // Solo la bodega de repuestos (no insumos ni herramientas); primero los que sirven para la marca de este vehículo
  const marcaVeh = String(o.vehiculo?.marca || '').trim().toLowerCase();
  const sirve = r => !!marcaVeh && String(r.marca || '').toLowerCase().includes(marcaVeh);
  const repuestos = (esPro() ? bodega : []).filter(r => (r.bodega || 'repuesto') === 'repuesto').sort((a, b) => (sirve(b) - sirve(a)) || a.nombre.localeCompare(b.nombre));
  const tecnico = tecnicos.find(t => t.id === o.tecnicoId);
  const asesor = tecnicos.find(t => t.id === o.asesorId);
  const solicitados = (o.servicios || []).map(sid => servicios.find(s => s.id === sid)).filter(Boolean);
  o.presupuesto = o.presupuesto || { items: [], conIva: true, descuento: 0 };
  const e = etapa(o.etapa);
  const idxActual = ETAPAS.findIndex(x => x.id === o.etapa);
  const v = o.vehiculo || {}, c = o.cliente || {};

  el.innerHTML = `
    <div class="cab-vista">
      <div>
        <h1>OT N° ${o.numero} · ${esc(v.patente)}</h1>
        <p>${v.tipo === 'moto' ? 'Moto · ' : ''}${esc([v.marca, v.modelo, v.anio].filter(Boolean).join(' '))} · Abierta el ${fecha(o.creada, true)}</p>
      </div>
      <span class="chip" style="background:${e.color};font-size:.9rem;padding:.35rem .8rem">${esc(e.nombre)}</span>
    </div>

    <div class="acciones" style="margin-bottom:1rem">
      <button class="btn btn-verde" id="b-enviar">Enviar al cliente</button>
      <button class="btn btn-celeste" id="b-compartir">Compartir PDF</button>
      <a class="btn" href="#/imprimir/${o.id}">Imprimir</a>
      <a class="btn" href="#/orden/${o.id}/editar">Editar datos</a>
      ${configurada() ? '<button class="btn" id="b-versiones">Versiones anteriores</button>' : ''}
      <button class="btn" id="b-borrar" style="margin-left:auto">Eliminar</button>
    </div>
    ${bannerAprobacion(o)}

    <section class="tarjeta">
      <h2>Etapa</h2>
      <div class="etapas-linea">
        ${ETAPAS.map((x, i) => `<button class="etapa-btn ${x.id === o.etapa ? 'actual' : i < idxActual ? 'pasada' : ''}"
          style="${x.id === o.etapa ? 'background:' + x.color : ''}" data-etapa="${x.id}">${esc(x.nombre)}</button>`).join('')}
      </div>
      ${o.etapa === 'cliente_rep' && o.fechaRegreso ? `<p class="muted" style="margin-top:.6rem">El cliente vuelve con el vehículo el <b>${fecha(o.fechaRegreso)}</b>.</p>` : ''}
    </section>

    <div class="pestanas" role="tablist" aria-label="Partes de la orden">
      <button type="button" role="tab" data-ir-pest="1"><span>1</span> Ingreso</button>
      <button type="button" role="tab" data-ir-pest="2"><span>2</span> Presupuesto</button>
      <button type="button" role="tab" data-ir-pest="3"><span>3</span> Trabajo y cobro</button>
    </div>

    <div data-pest="1">
    <h2 class="paso-orden"><span>1</span> Ingreso
      <label class="btn btn-negro btn-chico" style="margin-left:auto">${ico('camara')} Tomar foto<input type="file" accept="image/*" capture="environment" multiple class="oculto" id="in-camara-ingreso"></label>
    </h2>
    <div class="grilla grilla-2">
      <section class="tarjeta">
        <h2>Cliente y vehículo</h2>
        <ul class="lista">
          <li><span class="muted">Cliente</span><b>${esc(c.nombre)}</b></li>
          <li><span class="muted">Teléfono</span><span>${c.telefono ? `<a href="tel:${esc(c.telefono)}">${esc(c.telefono)}</a>` : '—'}</span></li>
          ${c.correo ? `<li><span class="muted">Correo</span><span>${esc(c.correo)}</span></li>` : ''}
          <li><span class="muted">Kilometraje</span><span>${v.km ? esc(Number(v.km).toLocaleString('es-CL')) + ' km' : '—'}</span></li>
          <li><span class="muted">Asesor de servicio</span><span>${esc(asesor?.nombre || 'Sin asignar')}</span></li>
          <li><span class="muted">Técnico</span><span>${esc(tecnico?.nombre || 'Sin asignar')}</span></li>
          ${o.ayudante?.nombre || o.ayudante?.monto ? `<li><span class="muted">Ayudante</span><span>${esc(o.ayudante.nombre || '')} ${o.ayudante.monto ? '· ' + pesos(o.ayudante.monto) : ''}</span></li>` : ''}
          ${o.fechaCompromiso ? `<li><span class="muted">Entrega comprometida</span><span>${fecha(o.fechaCompromiso + 'T12:00')}</span></li>` : ''}
        </ul>
      </section>

      <section class="tarjeta">
        <h2>Trabajo solicitado</h2>
        ${solicitados.length ? `<div class="acciones" style="margin-bottom:.6rem">${solicitados.map(s => `<span class="chip" style="background:var(--acento)">${esc(s.nombre)}</span>`).join('')}</div>` : ''}
        ${o.motivo ? `<p style="white-space:pre-wrap;margin:0">${esc(o.motivo)}</p>` : ''}
        ${!solicitados.length && !o.motivo ? '<p class="muted" style="margin:0">Sin detalle. Agrégalo con "Editar datos".</p>' : ''}
      </section>
    </div>

    <div id="lugar-recepcion"></div>

    <section class="tarjeta">
      <div class="cab-vista" style="margin-bottom:.5rem">
        <h2 style="margin:0">Fotos</h2>
        <div class="acciones">
          <label class="btn btn-negro btn-chico">${ico('camara')} Tomar foto<input type="file" accept="image/*" capture="environment" multiple class="oculto" id="in-camara"></label>
          <label class="btn btn-chico">${ico('imagen')} Desde galería<input type="file" accept="image/*" multiple class="oculto" id="in-galeria"></label>
        </div>
      </div>
      <div class="galeria" id="galeria"></div>
    </section>

    </div>

    <div data-pest="2">
    <details class="paso-plegable" ${['ingreso', 'taller'].includes(o.etapa) && !o.presupuesto.items.length && !o.diagnostico ? '' : 'open'}>
    <summary class="paso-orden"><span>2</span> Diagnóstico y presupuesto <small class="muted">${['ingreso', 'taller'].includes(o.etapa) && !o.presupuesto.items.length ? '· tócalo cuando pases a diagnóstico' : ''}</small></summary>
    <section class="tarjeta">
      <h2>Diagnóstico y notas</h2>
      <div class="campo"><label for="diag">Diagnóstico (lo ve el cliente)</label><textarea id="diag">${esc(o.diagnostico)}</textarea></div>
      <div class="campo"><label for="notas">Notas internas (no salen en el PDF)</label><textarea id="notas">${esc(o.notas)}</textarea></div>
      <button class="btn btn-chico" id="b-notas">Guardar notas</button>
    </section>

    <div id="lugar-bitacora"></div>

    <section class="tarjeta">
      <h2>Presupuesto</h2>
      <div class="tabla-wrap">
        <table class="items">
          <thead><tr><th>Tipo</th><th class="col-desc">Descripción</th><th class="col-num num">Cant.</th><th class="col-num num">Precio unit.</th><th class="col-num num" title="Lo que te costó el repuesto. No lo ve el cliente.">Costo (interno)</th><th class="num">Subtotal</th><th></th></tr></thead>
          <tbody id="items"></tbody>
        </table>
      </div>
      <div class="acciones" style="margin:.75rem 0">
        ${solicitados.length ? '<button class="btn btn-chico btn-rojo" id="b-solicitados">+ Servicios solicitados</button>' : ''}
        <button class="btn btn-chico" data-agregar="mo">+ Mano de obra</button>
        <button class="btn btn-chico" data-agregar="repuesto">+ Repuesto</button>
        <select id="sel-serv" class="btn-chico" style="width:auto;min-height:34px">
          <option value="">+ Servicio del catálogo…</option>
          ${servicios.filter(s => s.activo !== false).map(s => `<option value="${s.id}">${esc(s.nombre)} · ${pesos(s.valor)}</option>`).join('')}
        </select>
      </div>
      <div class="fila-campos" style="max-width:420px">
        <div class="campo"><label for="desc">Descuento ($)</label><input id="desc" inputmode="numeric" value="${o.presupuesto.descuento || ''}"></div>
        <div class="campo" style="justify-content:flex-end"><label class="check"><input type="checkbox" id="coniva" ${o.presupuesto.conIva !== false ? 'checked' : ''}> Sumar IVA (${ctx.config?.iva ?? 19}%)</label></div>
      </div>
      <div class="resumen" id="resumen"></div>
      <datalist id="lista-repuestos">${repuestos.map(r => `<option value="${esc(r.nombre)}">${esc([sirve(r) ? '★ para ' + o.vehiculo.marca : r.marca, r.codigo, 'stock ' + (r.stock ?? 0), pesos(r.precio)].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>
    </section>
    </details>
    </div>

    <div data-pest="3">
    <h2 class="paso-orden"><span>3</span> Trabajo, cobro y entrega</h2>
    <div id="extras"></div>

    <section class="tarjeta">
      <h2>Historial</h2>
      <ul class="historial">
        ${[...(o.historial || [])].reverse().map(h => `<li><b>${esc(etapa(h.etapa).nombre)}</b> · ${fecha(h.fecha, true)}${h.nota ? `<br><span class="muted">${esc(h.nota)}</span>` : ''}</li>`).join('')}
      </ul>
    </section>
    </div>`;

  const guardar = async () => { await db.guardar('ordenes', o); };

  // --- Pestañas: Ingreso · Presupuesto · Trabajo y cobro (se abre la que corresponde a la etapa) ---
  const pestSegunEtapa = ['ingreso', 'taller'].includes(o.etapa) ? '1' : ['diagnostico', 'espera_aut', 'espera_rep', 'cliente_rep'].includes(o.etapa) ? '2' : '3';
  const irPestana = (n, recordar = true) => {
    el.querySelectorAll('[data-pest]').forEach(d => { d.hidden = d.dataset.pest !== n; });
    el.querySelectorAll('[data-ir-pest]').forEach(b => { const act = b.dataset.irPest === n; b.classList.toggle('activa', act); b.setAttribute('aria-selected', act); });
    if (recordar) sessionStorage.setItem('pest-' + o.id, n);
  };
  el.querySelector('.pestanas').addEventListener('click', ev => { const b = ev.target.closest('[data-ir-pest]'); if (b) irPestana(b.dataset.irPest); });
  const plegable = el.querySelector('details.paso-plegable');
  plegable.open = true;
  plegable.querySelector('summary').addEventListener('click', ev => ev.preventDefault());
  irPestana(sessionStorage.getItem('recienAbierta') === o.id ? '1' : sessionStorage.getItem('pest-' + o.id) || pestSegunEtapa, false);

  // --- Etapas ---
  el.querySelector('.etapas-linea').addEventListener('click', ev => {
    const b = ev.target.closest('[data-etapa]');
    if (!b || b.dataset.etapa === o.etapa) return;
    const nueva = etapa(b.dataset.etapa);
    const pideFecha = nueva.id === 'cliente_rep';
    const m = modal(`Cambiar a "${nueva.nombre}"`, `
      <form>
        ${pideFecha ? `<div class="campo"><label for="m-reg">¿Qué día vuelve el cliente con el vehículo?</label><input id="m-reg" name="regreso" type="date" min="${hoyISO()}"></div>` : ''}
        <div class="campo"><label for="m-nota">Nota (opcional)</label><input id="m-nota" name="nota" placeholder="${pideFecha ? 'Ej: llega el compresor el jueves' : 'Ej: cliente autorizó por teléfono'}"></div>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Cambiar etapa</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev2 => {
      ev2.preventDefault();
      const f = datosFormulario(ev2.target);
      o.etapa = nueva.id;
      o.historial = o.historial || [];
      o.historial.push({ etapa: nueva.id, fecha: new Date().toISOString(), nota: f.nota || '' });
      if (pideFecha) o.fechaRegreso = f.regreso || null;
      let descontados = 0;
      if (['terminado', 'facturado'].includes(nueva.id)) descontados = await descontarStock(o);
      await guardar();
      m.cerrar();
      aviso(descontados ? `Etapa actualizada · ${descontados} repuesto(s) descontados del inventario` : 'Etapa actualizada');
      // Al terminar (después de la prueba de ruta) se abre solo el aviso "tu vehículo está listo" con la cuenta
      if (nueva.id === 'terminado' && c.telefono) sessionStorage.setItem('abrirEnvio', o.id);
      ctx.refrescar();
    });
  });

  // --- Notas ---
  el.querySelector('#b-notas').addEventListener('click', async () => {
    o.diagnostico = el.querySelector('#diag').value.trim();
    o.notas = el.querySelector('#notas').value.trim();
    await guardar();
    aviso('Notas guardadas');
  });

  // --- Fotos ---
  const galeria = el.querySelector('#galeria');
  let fotos = [];
  const pintarFotos = async () => {
    fotos = (await db.fotosDeOrden(o.id)).sort((a, b) => a.fecha.localeCompare(b.fecha));
    // Fotos sacadas en otro equipo: se bajan de la nube la primera vez
    const faltan = fotos.filter(f => !f.datos);
    if (faltan.length) {
      Promise.all(faltan.map(async f => { f.datos = await descargarFoto(f); })).then(() => {
        faltan.forEach(f => {
          const img = galeria.querySelector(`[data-foto="${f.id}"]`);
          if (img && f.datos) img.src = f.datos;
        });
      });
    }
    const vacia = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="#e5e7eb"/></svg>');
    galeria.innerHTML = fotos.length ? fotos.map(f => `
      <figure><img src="${f.datos || vacia}" alt="Foto del ${fecha(f.fecha, true)}" data-foto="${f.id}">
      <button class="borrar-foto" data-borrar="${f.id}" aria-label="Borrar foto">✕</button>
      <figcaption>${esc(etapa(f.etapa).nombre)}</figcaption></figure>`).join('')
      : '<p class="muted">Aún no hay fotos. Saca fotos al recibir el vehículo y durante el trabajo.</p>';
  };
  const subir = async input => {
    const archivos = [...input.files];
    if (!archivos.length) return;
    aviso('Guardando fotos…');
    for (const a of archivos) {
      try {
        const datos = await comprimirFoto(a);
        await db.guardar('fotos', { ordenId: o.id, datos, fecha: new Date().toISOString(), etapa: o.etapa });
      } catch (err) { aviso(err.message, 'error'); }
    }
    input.value = '';
    await pintarFotos();
    aviso(`${archivos.length} foto(s) guardada(s)`);
  };
  el.querySelector('#in-camara').addEventListener('change', ev => subir(ev.target));
  el.querySelector('#in-camara-ingreso').addEventListener('change', ev => subir(ev.target));
  el.querySelector('#in-galeria').addEventListener('change', ev => subir(ev.target));
  galeria.addEventListener('click', async ev => {
    const borrar = ev.target.closest('[data-borrar]');
    if (borrar) {
      if (await confirmar('¿Borrar esta foto?')) { await db.borrar('fotos', borrar.dataset.borrar); pintarFotos(); }
      return;
    }
    const img = ev.target.closest('[data-foto]');
    if (img) modal('Foto', `<img class="foto-grande" src="${img.src}" alt="">`);
  });
  pintarFotos();

  // --- Presupuesto ---
  const tbody = el.querySelector('#items');
  const resumen = el.querySelector('#resumen');
  const pintarResumen = () => {
    const t = totales(o, ctx.config);
    resumen.innerHTML = `
      <div><span>Mano de obra</span><span>${pesos(t.manoObra)}</span></div>
      <div><span>Repuestos</span><span>${pesos(t.repuestos)}</span></div>
      ${t.descuento ? `<div><span>Descuento</span><span>−${pesos(t.descuento)}</span></div>` : ''}
      <div><span>Neto</span><span>${pesos(t.neto)}</span></div>
      ${t.conIva ? `<div><span>IVA</span><span>${pesos(t.iva)}</span></div>` : ''}
      <div class="total"><span>Total cliente</span><span>${pesos(t.total)}</span></div>
      <div class="interno solo-pro" style="margin-top:.6rem"><span>Costo repuestos</span><span>−${pesos(t.costoRepuestos)}</span></div>
      ${t.ayudante ? `<div class="interno solo-pro"><span>Pago ayudante</span><span>−${pesos(t.ayudante)}</span></div>` : ''}
      <div class="interno solo-pro"><span><b>Utilidad del taller</b></span><span><b>${pesos(t.utilidad)}</b></span></div>`;
  };
  const pintarItems = () => {
    const items = o.presupuesto.items;
    tbody.innerHTML = items.length ? items.map(it => `
      <tr data-item="${it.id}">
        <td><select data-campo="tipo" aria-label="Tipo"><option value="mo" ${it.tipo !== 'repuesto' ? 'selected' : ''}>Mano de obra</option><option value="repuesto" ${it.tipo === 'repuesto' ? 'selected' : ''}>Repuesto</option></select></td>
        <td><input data-campo="desc" value="${esc(it.desc)}" aria-label="Descripción" ${it.tipo === 'repuesto' ? 'list="lista-repuestos" placeholder="Busca en el inventario o escribe"' : ''}>${it.repuestoId ? '<span class="etiqueta-inv">del inventario</span>' : ''}</td>
        <td><input data-campo="cant" inputmode="decimal" value="${esc(it.cant)}" class="num" aria-label="Cantidad"></td>
        <td><input data-campo="precio" inputmode="numeric" value="${esc(it.precio)}" aria-label="Precio unitario"></td>
        <td><input data-campo="costo" inputmode="numeric" value="${esc(it.costo ?? '')}" ${it.tipo === 'repuesto' ? '' : 'disabled placeholder="—"'} aria-label="Costo"></td>
        <td class="num">${pesos((Number(it.cant) || 0) * (Number(it.precio) || 0))}</td>
        <td><button class="btn-icono" data-quitar="${it.id}" aria-label="Quitar">${ico('basura')}</button></td>
      </tr>`).join('')
      : '<tr><td colspan="7" class="muted">Sin presupuesto todavía. Ármalo cuando tengas el diagnóstico: agrega los servicios solicitados, mano de obra o repuestos.</td></tr>';
    pintarResumen();
  };
  let temporizador;
  const guardarLuego = () => { clearTimeout(temporizador); temporizador = setTimeout(guardar, 500); };
  tbody.addEventListener('input', ev => {
    const campo = ev.target.dataset.campo;
    const fila = ev.target.closest('[data-item]');
    if (!campo || !fila) return;
    const it = o.presupuesto.items.find(x => x.id === fila.dataset.item);
    let val = ev.target.value;
    if (['precio', 'costo'].includes(campo)) val = Number(val.replace(/\D/g, '')) || 0;
    if (campo === 'cant') val = Number(val.replace(',', '.')) || 0;
    it[campo] = val;
    if (campo === 'tipo') { pintarItems(); } else {
      fila.querySelector('td.num').textContent = pesos((Number(it.cant) || 0) * (Number(it.precio) || 0));
      pintarResumen();
    }
    guardarLuego();
  });
  tbody.addEventListener('change', ev => {
    if (ev.target.dataset.campo === 'tipo') { pintarItems(); guardarLuego(); return; }
    // Repuesto elegido del inventario: trae precio y costo
    if (ev.target.dataset.campo === 'desc') {
      const fila = ev.target.closest('[data-item]');
      const it = o.presupuesto.items.find(x => x.id === fila.dataset.item);
      if (it.tipo !== 'repuesto') return;
      const r = repuestos.find(x => x.nombre.toLowerCase() === ev.target.value.trim().toLowerCase());
      if (r) {
        Object.assign(it, { desc: r.nombre, precio: Number(r.precio) || 0, costo: Number(r.costo) || 0, repuestoId: r.id });
        if ((Number(r.stock) || 0) < (Number(it.cant) || 1)) aviso(`Ojo: quedan ${r.stock ?? 0} de "${r.nombre}" en bodega`, 'error');
      } else {
        delete it.repuestoId;
      }
      pintarItems(); guardar();
    }
  });
  tbody.addEventListener('click', ev => {
    const b = ev.target.closest('[data-quitar]');
    if (!b) return;
    o.presupuesto.items = o.presupuesto.items.filter(x => x.id !== b.dataset.quitar);
    pintarItems(); guardar();
  });
  el.querySelectorAll('[data-agregar]').forEach(b => b.addEventListener('click', () => {
    const tipo = b.dataset.agregar;
    o.presupuesto.items.push({ id: nuevoId(), tipo, desc: '', cant: 1, precio: tipo === 'mo' ? (ctx.config?.valorHora || 0) : 0, costo: 0 });
    pintarItems(); guardar();
    const filas = tbody.querySelectorAll('[data-campo=desc]');
    filas[filas.length - 1]?.focus();
  }));
  el.querySelector('#sel-serv').addEventListener('change', ev => {
    const s = servicios.find(x => x.id === ev.target.value);
    ev.target.value = '';
    if (!s) return;
    o.presupuesto.items.push({ id: nuevoId(), tipo: 'mo', desc: s.nombre, cant: 1, precio: s.valor, servicioId: s.id });
    if (!o.servicios?.includes(s.id)) o.servicios = [...(o.servicios || []), s.id];
    pintarItems(); guardar();
  });
  el.querySelector('#desc').addEventListener('input', ev => {
    o.presupuesto.descuento = Number(ev.target.value.replace(/\D/g, '')) || 0; pintarResumen(); guardarLuego();
  });
  el.querySelector('#coniva').addEventListener('change', ev => { o.presupuesto.conIva = ev.target.checked; pintarResumen(); guardar(); });
  pintarItems();

  // --- Pasar los servicios solicitados al presupuesto ---
  el.querySelector('#b-solicitados')?.addEventListener('click', () => {
    let n = 0;
    for (const s of solicitados) {
      if (o.presupuesto.items.some(it => it.servicioId === s.id)) continue;
      o.presupuesto.items.push({ id: nuevoId(), tipo: 'mo', desc: s.nombre, cant: 1, precio: s.valor, servicioId: s.id });
      n++;
    }
    pintarItems(); guardar();
    aviso(n ? `${n} servicio(s) agregados al presupuesto` : 'Los servicios solicitados ya están en el presupuesto');
  });

  // --- Selector de documento (para enviar o compartir) ---
  const opcionesDoc = (elegido, conNinguno) => `
    <div class="segmentos" role="radiogroup" aria-label="Documento">
      ${Object.entries(TIPOS_DOC).map(([id, d]) => {
        const sinItems = id !== 'ingreso' && !o.presupuesto.items.length;
        return `<label title="${sinItems ? 'Primero arma el presupuesto' : ''}"><input type="radio" name="doc" value="${id}" ${elegido === id ? 'checked' : ''} ${sinItems ? 'disabled' : ''}><span style="${sinItems ? 'opacity:.45' : ''}">${d.titulo}</span></label>`;
      }).join('')}
      ${conNinguno ? `<label><input type="radio" name="doc" value="" ${!elegido ? 'checked' : ''}><span>Solo mensaje</span></label>` : ''}
    </div>`;
  const nombresSolicitados = solicitados.map(s => s.nombre);

  // --- Enviar al cliente: mensaje con saludo del asesor + PDF ---
  const abrirEnvio = (automatico = false) => {
    if (!c.telefono && !c.correo) { aviso('Falta el teléfono o el correo del cliente (Editar datos)', 'error'); return; }
    let tipoDoc = documentoSugerido(o);
    if (tipoDoc !== 'ingreso' && !o.presupuesto.items.length) tipoDoc = ['terminado', 'facturado'].includes(o.etapa) ? '' : 'ingreso';
    const hayNube = configurada();
    let conEnlace = hayNube;
    // El enlace de seguimiento se crea apenas se abre la ventana, así el mensaje ya lo trae
    let urlEnlace = '', estadoEnlace = '', errorEnlace = '';
    const armarTexto = () => mensajeCliente(o, ctx, { asesor: asesor?.nombre, tipoDoc, solicitados: nombresSolicitados, enlace: conEnlace ? (urlEnlace || '(enlace de seguimiento)') : '' });
    const m = modal(automatico ? 'Vehículo listo: avisa al cliente' : 'Enviar al cliente', `
      ${automatico ? '<p class="aviso-cliente ok" style="margin-top:0">La orden pasó a <b>Terminado</b>. Este es el aviso para el cliente con la cuenta; revísalo y envíalo.</p>' : ''}
      <div class="campo"><label>¿Qué documento le mandas?</label>${opcionesDoc(tipoDoc, true)}</div>
      ${hayNube ? '<label class="check"><input type="checkbox" id="m-enlace" checked> Agregar enlace de seguimiento en vivo (el cliente ve el avance y puede aprobar el presupuesto)</label><p class="muted" id="m-enlace-estado" style="margin:.2rem 0 .6rem"></p>' : ''}
      <div class="campo"><label for="m-txt">Mensaje (puedes cambiarlo)</label><textarea id="m-txt" style="min-height:230px">${esc(armarTexto())}</textarea></div>
      <p class="muted" id="m-ayuda"></p>
      <div class="acciones envio-pasos">
        <button class="btn btn-rojo" type="button" id="m-pdf">${ico('archivo')} Enviar PDF</button>
        <a class="btn btn-verde" id="m-msg" target="_blank" rel="noopener" href="#" ${c.telefono ? '' : 'hidden'}>${ico('mensaje')} Enviar mensaje</a>
        <a class="btn btn-negro" id="m-correo" href="#">${ico('sobre')} Enviar por correo</a>
        <button class="btn" type="button" id="m-copiar">Copiar mensaje</button>
      </div>`);
    const txt = m.querySelector('#m-txt');
    const btnPdf = m.querySelector('#m-pdf');
    const btnMsg = m.querySelector('#m-msg');
    const btnCorreo = m.querySelector('#m-correo');
    let editado = false;
    // Correo: abre la app de correo del equipo con el destinatario, el asunto y el mismo mensaje (con el enlace).
    // Una página no puede adjuntar archivos a un correo: el PDF se adjunta con "Enviar PDF" eligiendo la app de correo.
    const asuntoCorreo = () => [tipoDoc ? TIPOS_DOC[tipoDoc].titulo : 'Aviso de tu vehículo', patente(o.vehiculo?.patente), marcaTaller(ctx.config).nombre].filter(Boolean).join(' · ');
    const enlaceCorreo = () => 'mailto:' + encodeURIComponent((c.correo || '').trim()).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(asuntoCorreo()) + '&body=' + encodeURIComponent(mensajeFinal().replace(/\*([^*\n]+)\*/g, '$1').replace(/\r?\n/g, '\r\n'));

    const mensajeFinal = () => {
      let t = txt.value;
      if (conEnlace && urlEnlace) t = t.includes('(enlace de seguimiento)') ? t.replace('(enlace de seguimiento)', urlEnlace) : t.includes(urlEnlace) ? t : t + '\n' + urlEnlace;
      if (!conEnlace || !urlEnlace) t = t.replace(/\n?.*\n?\(enlace de seguimiento\)/, '');
      return t;
    };
    // El botón de mensaje es un enlace directo al chat del cliente (lo más confiable en iPhone y Android)
    const pintar = () => {
      const esperando = conEnlace && estadoEnlace === 'creando';
      btnMsg.href = enlaceWsp(c.telefono, mensajeFinal());
      btnMsg.classList.toggle('deshabilitado', esperando);
      btnCorreo.href = enlaceCorreo();
      btnCorreo.classList.toggle('deshabilitado', esperando);
      btnCorreo.innerHTML = `${ico('sobre')} Enviar por correo`;
      btnMsg.innerHTML = esperando ? `${ico('espera')} Creando enlace…` : `${ico('mensaje')} ${conEnlace && urlEnlace ? 'Enviar mensaje con el enlace' : 'Enviar mensaje'}`;
      btnPdf.hidden = !tipoDoc;
      const est = m.querySelector('#m-enlace-estado');
      if (est) {
        est.innerHTML = !conEnlace ? 'Sin enlace de seguimiento.'
          : estadoEnlace === 'creando' ? 'Creando el enlace de seguimiento…'
          : urlEnlace ? '<b class="txt-ok">✓</b> Enlace listo: va en el mensaje.'
          : `<b class="txt-mal">!</b> No se pudo crear el enlace${errorEnlace ? ': ' + esc(errorEnlace) : ''}. <button class="btn btn-chico" type="button" id="m-reintentar">Reintentar</button>`;
      }
      const porCorreo = c.correo ? ' “Enviar por correo” abre tu correo con el mensaje listo para ' + c.correo + '.' : ' “Enviar por correo” abre tu correo con el mensaje; este cliente no tiene correo guardado, así que escribes la dirección ahí.';
      m.querySelector('#m-ayuda').textContent = (tipoDoc
        ? 'Por WhatsApp son 2 envíos separados: “Enviar PDF” (abre Compartir: elige WhatsApp y el chat del cliente) y “Enviar mensaje” (abre directo el chat con el saludo' + (conEnlace ? ' y el enlace' : '') + ').' + porCorreo + ' Para que el correo lleve el PDF adjunto, toca “Enviar PDF” y elige tu app de correo.'
        : (c.telefono ? '“Enviar mensaje” abre WhatsApp directo en el chat del cliente.' : 'Este cliente no tiene teléfono guardado.') + porCorreo);
    };
    const crearEnlace = async () => {
      if (!navigator.onLine) { estadoEnlace = 'error'; errorEnlace = 'no hay internet'; pintar(); return; }
      estadoEnlace = 'creando'; errorEnlace = ''; pintar();
      try {
        urlEnlace = await crearSeguimiento(o);
        estadoEnlace = 'listo';
        txt.value = txt.value.replace('(enlace de seguimiento)', urlEnlace);
      } catch (err) {
        estadoEnlace = 'error'; errorEnlace = err?.message || '';
      }
      pintar();
    };
    txt.addEventListener('input', () => { editado = true; pintar(); });

    // El PDF se prepara apenas se abre la ventana, para que al tocar "Enviar PDF" esté listo
    let pdfPromesa = null, pdfListo = null;
    const prepararPDF = () => { pdfListo = null; pdfPromesa = tipoDoc ? generarPDF(tipoDoc, o, ctx).then(f => (pdfListo = f)).catch(() => null) : null; };
    prepararPDF();

    m.addEventListener('change', ev => {
      if (ev.target.name === 'doc') { tipoDoc = ev.target.value; if (!editado) txt.value = armarTexto(); prepararPDF(); pintar(); }
      if (ev.target.id === 'm-enlace') {
        conEnlace = ev.target.checked;
        if (!editado) txt.value = armarTexto();
        if (conEnlace && !urlEnlace && estadoEnlace !== 'creando') crearEnlace(); else pintar();
      }
    });
    m.addEventListener('click', ev => { if (ev.target.id === 'm-reintentar') crearEnlace(); });
    btnMsg.addEventListener('click', ev => {
      if (btnMsg.classList.contains('deshabilitado')) { ev.preventDefault(); aviso('Espera un segundo: se está creando el enlace'); return; }
      btnMsg.href = enlaceWsp(c.telefono, mensajeFinal());
      copiarTexto(mensajeFinal());
      btnMsg.textContent = '✓ Mensaje abierto en WhatsApp';
      setTimeout(pintar, 2500);
    });
    btnCorreo.addEventListener('click', ev => {
      if (btnCorreo.classList.contains('deshabilitado')) { ev.preventDefault(); aviso('Espera un segundo: se está creando el enlace'); return; }
      btnCorreo.href = enlaceCorreo();
      if (!c.correo) aviso('Este cliente no tiene correo guardado: escribe la dirección en el correo');
      btnCorreo.textContent = '✓ Correo abierto';
      setTimeout(pintar, 2500);
    });
    m.querySelector('#m-copiar').addEventListener('click', async () => {
      aviso((await copiarTexto(mensajeFinal())) ? 'Mensaje copiado' : 'No se pudo copiar', 'ok');
    });
    btnPdf.addEventListener('click', async () => {
      const texto0 = `${ico('archivo')} Enviar PDF`;
      try {
        if (!pdfListo) {
          btnPdf.disabled = true; btnPdf.textContent = 'Armando PDF…';
          pdfListo = (await pdfPromesa) || await generarPDF(tipoDoc, o, ctx);
        }
        const r = await compartir([pdfListo], { titulo: pdfListo.name });
        if (r === 'necesita-toque') { btnPdf.innerHTML = `${ico('archivo')} Toca de nuevo para enviar el PDF`; return; }
        if (r === 'no-disponible') { descargarArchivo(pdfListo); aviso('PDF descargado: adjúntalo en el chat con el clip '); }
        if (r === 'compartido' || r === 'no-disponible') {
          btnPdf.textContent = '✓ PDF enviado';
          aviso('Ahora toca “Enviar mensaje” para mandar el saludo' + (conEnlace ? ' y el enlace' : ''), 'ok');
          return;
        }
        btnPdf.innerHTML = texto0;
      } catch (err) {
        aviso(err.message || 'No se pudo armar el PDF', 'error');
        btnPdf.innerHTML = texto0;
      } finally { btnPdf.disabled = false; }
    });
    pintar();
    if (conEnlace) crearEnlace();
  };
  el.querySelector('#b-enviar').addEventListener('click', () => abrirEnvio());
  precargarPDF();
  if (sessionStorage.getItem('abrirEnvio') === o.id) {
    sessionStorage.removeItem('abrirEnvio');
    setTimeout(() => abrirEnvio(true), 300);
  }

  // --- Compartir PDF con cualquier persona (WhatsApp, correo, AirDrop…) o descargarlo ---
  el.querySelector('#b-compartir').addEventListener('click', () => {
    let tipoDoc = documentoSugerido(o);
    if (tipoDoc !== 'ingreso' && !o.presupuesto.items.length) tipoDoc = 'ingreso';
    const m = modal('Compartir', `
      <div class="campo"><label>Documento</label>${opcionesDoc(tipoDoc, false)}</div>
      <p class="muted">Se arma un PDF en una hoja con el logo, los datos${tipoDoc === 'ingreso' ? ', la recepción, las fotos y la firma' : ''}. Puedes mandarlo a quien quieras.</p>
      <div class="acciones">
        <button class="btn btn-rojo" id="c-compartir">Compartir…</button>
        <button class="btn" id="c-bajar">Descargar PDF</button>
        <button class="btn" id="c-fotos">Fotos sueltas</button>
      </div>`);
    m.addEventListener('change', ev => { if (ev.target.name === 'doc') tipoDoc = ev.target.value; });
    const preparar = async (btn, accion) => {
      const texto0 = btn.textContent;
      btn.disabled = true; btn.textContent = 'Armando PDF…';
      try {
        const pdf = await generarPDF(tipoDoc, o, ctx);
        if (accion === 'bajar') { descargarArchivo(pdf); aviso('PDF descargado'); return; }
        const r = await compartir([pdf], { titulo: pdf.name });
        if (r === 'no-disponible') { descargarArchivo(pdf); aviso('Este equipo no tiene "Compartir": se descargó el PDF'); }
        if (r === 'compartido') m.cerrar();
      } catch (err) {
        aviso(err.message || 'No se pudo armar el PDF', 'error');
      } finally { btn.disabled = false; btn.textContent = texto0; }
    };
    m.querySelector('#c-compartir').addEventListener('click', ev => preparar(ev.currentTarget, 'compartir'));
    m.querySelector('#c-bajar').addEventListener('click', ev => preparar(ev.currentTarget, 'bajar'));
    m.querySelector('#c-fotos').addEventListener('click', async () => {
      if (!fotos.length) { aviso('Esta orden no tiene fotos', 'error'); return; }
      for (const f of fotos) if (!f.datos) f.datos = await descargarFoto(f);
      const archivos = fotos.filter(f => f.datos).map((f, i) => dataUrlAArchivo(f.datos, `OT${o.numero}-${v.patente}-${i + 1}.jpg`));
      const r = await compartir(archivos, { titulo: `Fotos OT ${o.numero}` });
      if (r === 'no-disponible') { archivos.forEach(descargarArchivo); aviso('Fotos descargadas'); }
    });
  });

  // --- Versiones anteriores de la orden (respaldo automático en la nube) ---
  el.querySelector('#b-versiones')?.addEventListener('click', async () => {
    const m = modal('Versiones anteriores', '<p class="muted">Cargando…</p>');
    try {
      await sincronizar();
      const lista = await versiones('ordenes', o.id);
      m.innerHTML = lista.length ? `
        <p class="muted" style="margin-top:0">La app guarda cómo estaba esta orden antes de cada cambio (una versión cada 10 minutos como máximo, por 6 meses). Si algo se cambió o borró por error, vuelve a una versión anterior.</p>
        <ul class="lista">${lista.map(vr => {
          const d = vr.datos || {};
          const t = totales(d, ctx.config);
          return `<li><span><b>${fecha(vr.version_de || vr.guardado, true)}</b><br>
            <span class="muted">${esc(etapa(d.etapa).nombre)} · ${(d.presupuesto?.items || []).length} ítem(s) · total ${pesos(t.total)}${(d.pagos || []).length ? ` · ${d.pagos.length} pago(s)` : ''}</span></span>
            <button class="btn btn-chico" data-hid="${vr.hid}">Restaurar</button></li>`;
        }).join('')}</ul>`
        : '<p class="vacio">Todavía no hay versiones anteriores de esta orden. Se guardan solas a medida que se modifica.</p>';
      m.addEventListener('click', async ev => {
        const b = ev.target.closest('[data-hid]');
        if (!b) return;
        if (!(await confirmar('¿Volver esta orden a esa versión? La versión de ahora también queda guardada, por si quieres volver.'))) return;
        b.disabled = true; b.textContent = 'Restaurando…';
        try {
          await restaurarVersion(Number(b.dataset.hid));
          aviso('Orden restaurada'); m.cerrar(); ctx.refrescar();
        } catch (err) { aviso(err.message, 'error'); b.disabled = false; b.textContent = 'Restaurar'; }
      });
    } catch (err) { m.innerHTML = `<p class="txt-mal">${esc(err.message)}</p>`; }
  });

  // --- Secciones extra: caja, mantención, recepción, historial del vehículo ---
  // La recepción (estado del vehículo y firma) va junto al ingreso, antes de las fotos
  // Bitácora: hallazgos en el taller (pestaña 2). Un repuesto adicional se puede pasar al presupuesto.
  montarBitacora(el.querySelector('#lugar-bitacora'), o, guardar, {
    alCambiarFotos: () => pintarFotos(),
    alPasarAPresupuesto: async b => {
      o.presupuesto.items.push({ id: nuevoId(), tipo: 'repuesto', desc: b.texto, cant: 1, precio: 0, costo: 0 });
      await guardar();
      pintarItems();
      aviso('Agregado al presupuesto: falta ponerle el precio');
    },
  });

  extras(el.querySelector('#extras'), o, ctx, guardar, () => pintarFotos()).then(() => {
    const rec = el.querySelector('#f-rec')?.closest('section');
    if (rec) el.querySelector('#lugar-recepcion').appendChild(rec);
    // Orden recién guardada: ya viene completa desde el formulario; se muestra desde arriba, con el botón para enviarla al cliente
    if (sessionStorage.getItem('recienAbierta') === o.id) { sessionStorage.removeItem('recienAbierta'); window.scrollTo(0, 0); }
  });
  marcarAprobacionVista(o);

  // --- Borrar ---
  el.querySelector('#b-borrar').addEventListener('click', async () => {
    if (!(await confirmar(`¿Eliminar la orden N° ${o.numero} y sus fotos?${configurada() ? ' Podrás recuperarla durante 60 días desde Ajustes → Papelera.' : ' No se puede deshacer.'}`))) return;
    await db.borrarFotosDeOrden(o.id);
    await db.borrar('ordenes', o.id);
    aviso('Orden eliminada');
    ctx.navegar('#/ordenes');
  });
}
