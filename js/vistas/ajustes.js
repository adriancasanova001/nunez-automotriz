// Ajustes: datos del taller, servicios, técnicos y respaldo.
import { db } from '../db.js';
import { ico } from '../iconos.js';
import { esc, pesos, aviso, modal, confirmar, datosFormulario, esAsesor, esTecnico } from '../util.js';
import { VISTAS, preferenciaVista, vistaActual, cambiarVista, versionInstalada, buscarActualizacion, TEMAS, preferencia, cambiarPreferencia } from '../vista.js';
import { marcaTaller, aplicarMarca, prepararLogo, COLORES_SUGERIDOS } from '../marca.js';

export async function ajustes(el, _p, ctx) {
  const config = await ctx.recargarConfig();
  const [servicios, tecnicos] = await Promise.all([db.todos('servicios'), db.todos('tecnicos')]);
  servicios.sort((a, b) => a.nombre.localeCompare(b.nombre));

  el.innerHTML = `
    <div class="cab-vista"><div><h1>Ajustes</h1><p>Datos del taller, servicios, técnicos y respaldo</p></div></div>
    <div class="grilla grilla-2">
      <div>
      <section class="tarjeta" id="marca-taller">
        <h2>Marca del taller</h2>
        <p class="muted">Tu logo y tu color. Es lo que ve tu cliente en el PDF, en la página de seguimiento y en toda la app. Se guarda para todos los equipos del taller.</p>
        <div class="fila-logo">
          <div class="logo-previa" id="logo-previa"></div>
          <div class="acciones">
            <label class="btn btn-chico">${ico('imagen')} Subir logo<input type="file" accept="image/*" class="oculto" id="logo-archivo"></label>
            <button class="btn btn-chico" type="button" id="logo-quitar">Quitar</button>
          </div>
        </div>
        <h3>Color</h3>
        <div class="colores" id="colores-taller" role="radiogroup" aria-label="Color del taller">
          ${COLORES_SUGERIDOS.map(c => `<label><input type="radio" name="color-taller" value="${c.color}"><i style="background:${c.color}"></i><span>${c.nombre}</span></label>`).join('')}
          <label><input type="color" id="color-libre" aria-label="Otro color"><span>Otro</span></label>
        </div>
      </section>

      <section class="tarjeta">
        <h2>Datos del taller</h2>
        <p class="muted">Salen en el PDF y en los mensajes al cliente.</p>
        <form id="f-taller">
          <div class="campo"><label for="t-n">Nombre</label><input id="t-n" name="nombre" value="${esc(config.nombre)}"></div>
          <div class="campo"><label for="t-l">Lema</label><input id="t-l" name="lema" value="${esc(config.lema)}"></div>
          <div class="fila-campos">
            <div class="campo"><label for="t-r">RUT</label><input id="t-r" name="rut" value="${esc(config.rut)}"></div>
            <div class="campo"><label for="t-t">Teléfono</label><input id="t-t" name="telefono" value="${esc(config.telefono)}"></div>
          </div>
          <div class="campo"><label for="t-d">Dirección</label><input id="t-d" name="direccion" value="${esc(config.direccion)}"></div>
          <div class="campo"><label for="t-c">Correo</label><input id="t-c" name="correo" type="email" value="${esc(config.correo)}"></div>
          <div class="fila-campos">
            <div class="campo"><label for="t-h">Valor hora mano de obra ($)</label><input id="t-h" name="valorHora" inputmode="numeric" value="${esc(config.valorHora)}"></div>
            <div class="campo"><label for="t-i">IVA (%)</label><input id="t-i" name="iva" inputmode="numeric" value="${esc(config.iva)}"></div>
          </div>
          <div class="campo"><label for="t-x">Próximo N° de orden</label><input id="t-x" name="proximoNumero" inputmode="numeric" value="${esc(config.proximoNumero)}"></div>
          <button class="btn btn-rojo" type="submit">Guardar datos</button>
        </form>
      </section>
      </div>

      <div>
        <section class="tarjeta">
          <div class="cab-vista" style="margin-bottom:.25rem"><h2 style="margin:0">Servicios</h2><button class="btn btn-chico btn-rojo" id="b-serv">+ Agregar</button></div>
          <p class="muted">Cada servicio con sus horas y valor, para que el cliente sepa cuánto cuesta.</p>
          <ul class="lista">${servicios.map(s => `
            <li style="${s.activo === false ? 'opacity:.5' : ''}"><span><b>${esc(s.nombre)}</b><br><span class="muted">${String(s.horas).replace('.', ',')} h · ${pesos(s.valor)}${s.activo === false ? ' · inactivo' : ''}</span></span>
            <button class="btn btn-chico" data-serv="${s.id}">Editar</button></li>`).join('')}</ul>
        </section>

        <section class="tarjeta">
          <div class="cab-vista" style="margin-bottom:.25rem"><h2 style="margin:0">Personal</h2><button class="btn btn-chico btn-rojo" id="b-tec">+ Agregar</button></div>
          <p class="muted">Asesores de servicio (abren las órdenes y hablan con el cliente) y técnicos (hacen el trabajo).</p>
          <ul class="lista">${tecnicos.map(t => `
            <li style="${t.activo === false ? 'opacity:.5' : ''}"><span><b>${esc(t.nombre)}</b><br><span class="muted">${[esAsesor(t) && 'Asesor de servicio', esTecnico(t) && 'Técnico'].filter(Boolean).join(' · ') || 'Sin rol'}${t.telefono ? ' · ' + esc(t.telefono) : ''}</span></span>
            <button class="btn btn-chico" data-tec="${t.id}">Editar</button></li>`).join('')}</ul>
        </section>

        <section class="tarjeta">
          <h2>Apariencia</h2>
          <p class="muted" style="margin-top:-.3rem">Se guarda en este equipo. Los PDF siempre salen en hoja blanca.</p>
          <h3>Modo</h3>
          <div class="opciones-vista" data-pref="tema" role="radiogroup" aria-label="Modo claro u oscuro">
            ${TEMAS.map(t => `<label><input type="radio" name="tema" value="${t.id}" ${preferencia('tema') === t.id ? 'checked' : ''}><span><b>${t.nombre}</b><small>${t.detalle}</small></span></label>`).join('')}
          </div>
        </section>

        <section class="tarjeta">
          <h2>Pantalla</h2>
          <p class="muted" style="margin-top:-.3rem">Cómo se ordena la app en este equipo. Ahora se ve como: <b id="vista-actual"></b>.</p>
          <div class="opciones-vista" role="radiogroup" aria-label="Tipo de pantalla">
            ${VISTAS.map(v => `<label><input type="radio" name="vista" value="${v.id}" ${preferenciaVista() === v.id ? 'checked' : ''}><span><b>${v.nombre}</b><small>${v.detalle}</small></span></label>`).join('')}
          </div>
          <div class="acciones" style="margin-top:.8rem;align-items:center">
            <button class="btn btn-chico" id="b-actualizar">Buscar actualización</button>
            <span class="muted" id="version-app"></span>
          </div>
        </section>

        ${ctx.nube.configurada() ? `
        <section class="tarjeta">
          <h2>Cuenta y nube</h2>
          <p class="muted" id="info-nube">Revisando…</p>
          <div class="acciones">
            <button class="btn btn-chico" id="b-sync">Sincronizar ahora</button>
            ${ctx.nube.MODO === 'ordenaito' ? '<button class="btn btn-chico" id="b-vincular">Agregar otro equipo</button>' : ''}
            <button class="btn btn-chico" id="b-salir">Cerrar sesión</button>
          </div>
        </section>` : ''}

        <section class="tarjeta" id="respaldos">
          <h2>Respaldos y recuperación</h2>
          ${ctx.nube.configurada() ? `
          <ul class="lista proteccion" id="proteccion"><li><span class="muted">Revisando…</span></li></ul>
          <div class="acciones" style="margin-top:.6rem">
            <button class="btn btn-chico" id="b-papelera">${ico('basura')} Papelera</button>
            <button class="btn btn-chico" id="b-respaldos">${ico('calendario')} Respaldos diarios</button>
          </div>` : '<p class="muted">Por ahora los datos se guardan en este dispositivo. Descarga un respaldo cada semana y guárdalo en Drive.</p>'}
          <h3 style="margin-top:1rem">Copia en este equipo</h3>
          <p class="muted" style="margin-top:-.3rem">Descarga un archivo con todo, para guardarlo donde quieras (Drive, correo, pendrive).</p>
          <div class="acciones">
            <button class="btn btn-negro" id="b-exp">Descargar respaldo</button>
            <label class="btn">Cargar respaldo<input type="file" accept=".json,application/json" class="oculto" id="in-imp"></label>
          </div>
        </section>
      </div>
    </div>`;

  el.querySelector('#f-taller').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = datosFormulario(ev.target);
    Object.assign(config, f, {
      valorHora: Number(String(f.valorHora).replace(/\D/g, '')) || 0,
      iva: Number(String(f.iva).replace(',', '.')) || 0,
      proximoNumero: Math.max(1, parseInt(f.proximoNumero, 10) || 1),
    });
    await db.guardar('config', config);
    await ctx.recargarConfig();
    await ctx.nube.fijarNumeroOrden(config.proximoNumero);
    aviso('Datos del taller guardados');
  });

  // --- Pantalla ---
  const NOMBRES_VISTA = { celular: 'Celular', tablet: 'Tablet', pc: 'Computador' };
  const pintarVista = () => { el.querySelector('#vista-actual').textContent = NOMBRES_VISTA[vistaActual()]; };
  pintarVista();
  // --- Apariencia ---
  // --- Marca del taller: logo y color (se guardan en los datos del taller, para todos los equipos) ---
  const pintarMarca = () => {
    const m = marcaTaller(config);
    el.querySelector('#logo-previa').innerHTML = m.logo ? `<img src="${m.logo}" alt="Logo del taller">` : `<i class="marca-ini">${esc(m.iniciales)}</i>`;
    el.querySelector('#logo-quitar').hidden = !config.logo;
    const actual = m.color.toLowerCase();
    let coincide = false;
    el.querySelectorAll('[name="color-taller"]').forEach(r => { r.checked = r.value.toLowerCase() === actual; coincide = coincide || r.checked; });
    el.querySelector('#color-libre').value = actual;
  };
  const guardarMarca = async (cambios, mensaje) => {
    Object.assign(config, cambios);
    await db.guardar('config', config);
    await ctx.recargarConfig();
    pintarMarca();
    aviso(mensaje);
  };
  pintarMarca();
  el.querySelector('#logo-archivo').addEventListener('change', async ev => {
    const archivo = ev.target.files[0];
    ev.target.value = '';
    if (!archivo) return;
    try { await guardarMarca({ logo: await prepararLogo(archivo) }, 'Logo guardado'); }
    catch (err) { aviso(err.message || 'No se pudo usar esa imagen', 'error'); }
  });
  el.querySelector('#logo-quitar').addEventListener('click', () => guardarMarca({ logo: '' }, 'Logo quitado'));
  el.querySelector('#colores-taller').addEventListener('change', ev => {
    if (ev.target.name === 'color-taller' || ev.target.id === 'color-libre') guardarMarca({ color: ev.target.value }, 'Color del taller guardado');
  });
  el.querySelector('#color-libre').addEventListener('input', ev => aplicarMarca({ ...config, color: ev.target.value }, { guardar: false }));

  el.querySelectorAll('[data-pref]').forEach(grupo => grupo.addEventListener('change', ev => {
    cambiarPreferencia(grupo.dataset.pref, ev.target.value);
  }));

  el.querySelector('.opciones-vista[aria-label="Tipo de pantalla"]').addEventListener('change', ev => {
    cambiarVista(ev.target.value);
    pintarVista();
    aviso('Pantalla: ' + VISTAS.find(v => v.id === ev.target.value).nombre);
  });
  versionInstalada().then(v => { el.querySelector('#version-app').textContent = v ? 'Versión ' + v : ''; });
  el.querySelector('#b-actualizar').addEventListener('click', async ev => {
    ev.target.disabled = true;
    try {
      const hay = await buscarActualizacion();
      aviso(hay ? 'Descargando la actualización…' : 'Tienes la última versión');
    } catch { aviso('No se pudo revisar (¿hay internet?)', 'error'); }
    ev.target.disabled = false;
  });

  if (ctx.nube.configurada()) {
    const info = el.querySelector('#info-nube');
    const pintarInfo = async () => {
      const s = await ctx.nube.sesion();
      const e = ctx.nube.estado;
      const pl = ctx.nube.plan();
      const TXT_PLAN = { activo: 'Plan activo', gracia: 'Plan vencido: quedan pocos días para regularizar', vencido: 'Plan vencido: solo lectura', suspendido: 'Plan suspendido: solo lectura', cancelado: 'Plan cancelado: solo lectura' };
      const lineaPlan = pl?.estado ? `<span${pl.estado === 'activo' ? '' : ' style="color:var(--rojo)"'}>${pl.nivel ? 'Plan ' + (pl.nivel === 'basico' ? 'Básica' : 'Pro') + ' · ' : ''}${TXT_PLAN[pl.estado] || ''}${pl.hasta ? ' · pagado hasta el ' + new Date(pl.hasta + 'T12:00').toLocaleDateString('es-CL') : ''}</span><br>` : '';
      info.innerHTML = `${ctx.nube.MODO === 'ordenaito' ? 'Taller' : 'Sesión'}: <b>${esc(s?.user?.email || '—')}</b><br>` + lineaPlan +
        (e.error ? `<span style="color:var(--rojo)">${esc(e.error)}</span>` :
          e.ultimo ? `Sincronizado a las ${e.ultimo.toLocaleTimeString('es-CL')}` : 'Sincronizando…') +
        (e.pendientes ? `<br>${e.pendientes} cambio(s) por subir` : '');
    };
    pintarInfo();
    el.querySelector('#b-sync').addEventListener('click', async () => {
      await ctx.nube.sincronizar(); await pintarInfo(); aviso(ctx.nube.estado.error ? ctx.nube.estado.error : 'Sincronizado', ctx.nube.estado.error ? 'error' : 'ok');
    });
    el.querySelector('#b-vincular')?.addEventListener('click', async ev => {
      ev.target.disabled = true;
      try {
        const r = await ctx.nube.vincular();
        const m = modal('Agregar otro equipo', `
          <p style="margin-top:0">Abre este link en el otro celular o computador. Sirve <b>una sola vez</b> y vence en 24 horas.</p>
          <div class="campo"><input id="v-link" type="text" readonly value="${esc(r.link)}"></div>
          <div class="acciones">
            <button class="btn btn-rojo" id="v-copiar">Copiar link</button>
            <a class="btn" id="v-wsp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Link para activar Taller al Día en tu equipo (sirve una vez, vence en 24 horas): ' + r.link)}">Enviar por WhatsApp</a>
          </div>
          <p class="muted">Quien tenga este link entra al taller: mándalo solo a tu equipo. Máximo 10 equipos.</p>`);
        m.querySelector('#v-copiar').addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(r.link); aviso('Link copiado', 'ok'); } catch { m.querySelector('#v-link').select(); aviso('Mantén presionado el link para copiarlo'); }
        });
      } catch (err) { aviso(err.message, 'error'); }
      ev.target.disabled = false;
    });
    el.querySelector('#b-salir').addEventListener('click', async () => {
      if (!(await confirmar('¿Cerrar sesión en este equipo? Tus datos quedan guardados en la nube.'))) return;
      try {
        await ctx.nube.salir();
        location.reload();
      } catch (err) {
        aviso(err.message, 'error'); // hay cambios sin subir: no se cierra para no perderlos
      }
    });
  }

  const editarServicio = (s = { activo: true }) => {
    const m = modal(s.id ? 'Editar servicio' : 'Nuevo servicio', `
      <form>
        <div class="campo"><label for="s-n">Nombre *</label><input id="s-n" name="nombre" required value="${esc(s.nombre || '')}"></div>
        <div class="fila-campos">
          <div class="campo"><label for="s-h">Horas</label><input id="s-h" name="horas" inputmode="decimal" value="${esc(s.horas ?? '')}"></div>
          <div class="campo"><label for="s-v">Valor ($)</label><input id="s-v" name="valor" inputmode="numeric" value="${esc(s.valor ?? '')}"></div>
        </div>
        <label class="check"><input type="checkbox" name="activo" ${s.activo !== false ? 'checked' : ''}> Activo (aparece al abrir órdenes)</label>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Guardar</button>
        ${s.id ? '<button class="btn" type="button" id="s-borrar">Eliminar</button>' : ''}</div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      Object.assign(s, {
        nombre: f.nombre, horas: Number(String(f.horas).replace(',', '.')) || 0,
        valor: Number(String(f.valor).replace(/\D/g, '')) || 0, activo: !!f.activo,
      });
      await db.guardar('servicios', s);
      m.cerrar(); aviso('Servicio guardado'); ctx.refrescar();
    });
    m.querySelector('#s-borrar')?.addEventListener('click', async () => {
      if (!(await confirmar('¿Eliminar este servicio? Las órdenes antiguas no se borran. Si solo quieres ocultarlo, desmarca "Activo".'))) return;
      await db.borrar('servicios', s.id); m.cerrar(); ctx.refrescar();
    });
  };

  const editarTecnico = (t = { activo: true }) => {
    const m = modal(t.id ? 'Editar persona' : 'Agregar persona', `
      <form>
        <div class="campo"><label for="k-n">Nombre *</label><input id="k-n" name="nombre" required value="${esc(t.nombre || '')}"></div>
        <div class="campo"><label for="k-t">Teléfono</label><input id="k-t" name="telefono" type="tel" value="${esc(t.telefono || '')}"></div>
        <div class="campo"><label>Rol en el taller</label>
          <label class="check"><input type="checkbox" name="asesor" ${t.id ? (esAsesor(t) ? 'checked' : '') : ''}> Asesor de servicio <span class="muted">(abre órdenes y saluda al cliente)</span></label>
          <label class="check"><input type="checkbox" name="tecnico" ${t.id ? (esTecnico(t) ? 'checked' : '') : 'checked'}> Técnico <span class="muted">(hace los trabajos)</span></label>
        </div>
        <label class="check"><input type="checkbox" name="activo" ${t.activo !== false ? 'checked' : ''}> Activo</label>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Guardar</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      Object.assign(t, { nombre: f.nombre, telefono: f.telefono, activo: !!f.activo, roles: { asesor: !!f.asesor, tecnico: !!f.tecnico } });
      await db.guardar('tecnicos', t);
      m.cerrar(); aviso('Persona guardada'); ctx.refrescar();
    });
  };

  el.querySelector('#b-serv').addEventListener('click', () => editarServicio());
  el.querySelector('#b-tec').addEventListener('click', () => editarTecnico());
  el.addEventListener('click', ev => {
    const s = ev.target.closest('[data-serv]');
    if (s) editarServicio(servicios.find(x => x.id === s.dataset.serv));
    const t = ev.target.closest('[data-tec]');
    if (t) editarTecnico(tecnicos.find(x => x.id === t.dataset.tec));
  });

  const descargarJSON = (datos, nombre) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  el.querySelector('#b-exp').addEventListener('click', async () => {
    descargarJSON(await db.exportar(), `respaldo-nunez-${new Date().toISOString().slice(0, 10)}.json`);
    aviso('Respaldo descargado');
  });

  // --- Estado de protección de los datos, papelera y respaldos diarios ---
  if (ctx.nube.configurada()) {
    const nube = ctx.nube;
    const pintarProteccion = async () => {
      const lista = el.querySelector('#proteccion');
      const pend = (await db.cola()).length;
      const persistente = await navigator.storage?.persisted?.().catch(() => false);
      let ultimo = null;
      try { ultimo = (await nube.listaRespaldos())?.[0] || null; } catch { /* sin internet */ }
      const e = nube.estado;
      lista.innerHTML = `
        <li><span>${ico('nube')} Copia en la nube</span><b class="${e.error ? 'txt-mal' : 'txt-ok'}">${e.error ? 'Sin conexión' : e.ultimo ? 'Al día · ' + e.ultimo.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) : 'Revisando…'}</b></li>
        <li><span>${ico('espera')} Cambios por subir</span><b class="${pend ? 'txt-mal' : 'txt-ok'}">${pend ? pend + ' (se suben al volver internet)' : 'Ninguno'}</b></li>
        <li><span>${ico('calendario')} Último respaldo diario</span><b class="${ultimo ? 'txt-ok' : 'txt-mal'}">${ultimo ? new Date(ultimo.fecha + 'T12:00').toLocaleDateString('es-CL') + ' · ' + ultimo.registros + ' datos' : 'Sin datos'}</b></li>
        <li><span>${ico('equipo')} Datos guardados también en este equipo</span><b class="txt-ok">${persistente ? 'Sí, protegidos' : 'Sí'}</b></li>
        <li><span>${ico('historial')} Versiones anteriores</span><b>Se guardan 6 meses</b></li>`;
    };
    pintarProteccion();

    el.querySelector('#b-papelera').addEventListener('click', async () => {
      const m = modal('Papelera', '<p class="muted">Cargando…</p>');
      try {
        const filas = await nube.papelera();
        m.innerHTML = filas.length ? `
          <p class="muted" style="margin-top:0">Órdenes borradas en los últimos 60 días. Al restaurarlas vuelven con sus fotos.</p>
          <ul class="lista">${filas.map(f => `<li><span><b>OT N° ${esc(f.datos?.numero)} · ${esc(f.datos?.vehiculo?.patente || '')}</b><br>
            <span class="muted">${esc(f.datos?.cliente?.nombre || '')} · borrada el ${new Date(f.borrado_en).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}</span></span>
            <button class="btn btn-chico btn-rojo" data-restaurar="${f.hid}">Restaurar</button></li>`).join('')}</ul>`
          : '<p class="vacio">La papelera está vacía.</p>';
        m.addEventListener('click', async ev => {
          const b = ev.target.closest('[data-restaurar]');
          if (!b) return;
          b.disabled = true; b.textContent = 'Restaurando…';
          try {
            const r = await nube.restaurarVersion(Number(b.dataset.restaurar));
            aviso(`Orden restaurada${r.fotos ? ` con ${r.fotos} foto(s)` : ''}`);
            m.cerrar(); ctx.navegar('#/orden/' + r.id);
          } catch (err) { aviso(err.message, 'error'); b.disabled = false; b.textContent = 'Restaurar'; }
        });
      } catch (err) { m.innerHTML = `<p class="txt-mal">${esc(err.message)}</p>`; }
    });

    el.querySelector('#b-respaldos').addEventListener('click', async () => {
      const m = modal('Respaldos diarios', '<p class="muted">Cargando…</p>');
      // Convierte un respaldo de la nube al formato de "Cargar respaldo"
      const aFormatoApp = (filas, fecha) => {
        const datos = { app: 'nunez-automotriz', version: 1, fecha, origen: 'respaldo-diario' };
        for (const f of filas) (datos[f.tabla] = datos[f.tabla] || []).push({ ...f.datos, id: f.id });
        return datos;
      };
      try {
        const lista = await nube.listaRespaldos();
        m.innerHTML = `
          <p class="muted" style="margin-top:0">Cada noche se guarda una copia completa de todo. Se guardan los últimos 30 días y el primer día de cada mes por 2 años.</p>
          ${lista.length ? `<ul class="lista">${lista.map(r => `<li><span><b>${new Date(r.fecha + 'T12:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b><br><span class="muted">${r.registros} datos</span></span>
            <span class="acciones"><button class="btn btn-chico" data-bajar="${r.fecha}">Descargar</button><button class="btn btn-chico" data-volver="${r.fecha}">Restaurar</button></span></li>`).join('')}</ul>`
          : '<p class="vacio">Aún no hay respaldos. El primero se crea esta noche.</p>'}`;
        m.addEventListener('click', async ev => {
          const bajar = ev.target.closest('[data-bajar]');
          const volver = ev.target.closest('[data-volver]');
          const fecha = (bajar || volver)?.dataset.bajar || (bajar || volver)?.dataset.volver;
          if (!fecha) return;
          try {
            const filas = await nube.obtenerRespaldo(fecha);
            const datos = aFormatoApp(filas || [], fecha);
            if (bajar) { descargarJSON(datos, `respaldo-nunez-${fecha}.json`); aviso('Respaldo descargado'); return; }
            if (!(await confirmar(`¿Volver los datos a como estaban el ${new Date(fecha + 'T12:00').toLocaleDateString('es-CL')}?\n\nLas órdenes y datos de ese día vuelven a su estado de entonces. Lo creado después se mantiene. Antes de restaurar se descargará una copia de cómo está todo ahora, por si acaso.`))) return;
            descargarJSON(await db.exportar(), `respaldo-antes-de-restaurar-${new Date().toISOString().slice(0, 10)}.json`);
            await db.importar(datos);
            await nube.sincronizar();
            await ctx.recargarConfig();
            aviso('Datos restaurados'); m.cerrar(); ctx.refrescar();
          } catch (err) { aviso(err.message || 'No se pudo', 'error'); }
        });
      } catch (err) { m.innerHTML = `<p class="txt-mal">${esc(err.message)}</p>`; }
    });
  }
  el.querySelector('#in-imp').addEventListener('change', async ev => {
    const archivo = ev.target.files[0];
    if (!archivo) return;
    if (!(await confirmar('Cargar el respaldo reemplaza TODOS los datos de este dispositivo. ¿Seguir?'))) { ev.target.value = ''; return; }
    try {
      await db.importar(JSON.parse(await archivo.text()));
      await ctx.recargarConfig();
      aviso('Respaldo cargado');
      ctx.refrescar();
    } catch (err) {
      aviso(err.message || 'Archivo inválido', 'error');
    }
  });
}
