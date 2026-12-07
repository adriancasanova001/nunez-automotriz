// Ajustes: datos del taller, servicios, técnicos y respaldo.
import { db } from '../db.js';
import { esc, pesos, aviso, modal, confirmar, datosFormulario } from '../util.js';
import { VISTAS, preferenciaVista, vistaActual, cambiarVista, versionInstalada, buscarActualizacion, TEMAS, ACENTOS, FONDOS, preferencia, cambiarPreferencia } from '../vista.js';

export async function ajustes(el, _p, ctx) {
  const config = await ctx.recargarConfig();
  const [servicios, tecnicos] = await Promise.all([db.todos('servicios'), db.todos('tecnicos')]);
  servicios.sort((a, b) => a.nombre.localeCompare(b.nombre));

  el.innerHTML = `
    <div class="cab-vista"><div><h1>Ajustes</h1><p>Datos del taller, servicios, técnicos y respaldo</p></div></div>
    <div class="grilla grilla-2">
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

      <div>
        <section class="tarjeta">
          <div class="cab-vista" style="margin-bottom:.25rem"><h2 style="margin:0">Servicios</h2><button class="btn btn-chico btn-rojo" id="b-serv">+ Agregar</button></div>
          <p class="muted">Cada servicio con sus horas y valor, para que el cliente sepa cuánto cuesta.</p>
          <ul class="lista">${servicios.map(s => `
            <li style="${s.activo === false ? 'opacity:.5' : ''}"><span><b>${esc(s.nombre)}</b><br><span class="muted">${String(s.horas).replace('.', ',')} h · ${pesos(s.valor)}${s.activo === false ? ' · inactivo' : ''}</span></span>
            <button class="btn btn-chico" data-serv="${s.id}">Editar</button></li>`).join('')}</ul>
        </section>

        <section class="tarjeta">
          <div class="cab-vista" style="margin-bottom:.25rem"><h2 style="margin:0">Técnicos</h2><button class="btn btn-chico btn-rojo" id="b-tec">+ Agregar</button></div>
          <ul class="lista">${tecnicos.map(t => `
            <li style="${t.activo === false ? 'opacity:.5' : ''}"><span><b>${esc(t.nombre)}</b>${t.telefono ? `<br><span class="muted">${esc(t.telefono)}</span>` : ''}</span>
            <button class="btn btn-chico" data-tec="${t.id}">Editar</button></li>`).join('')}</ul>
        </section>

        <section class="tarjeta">
          <h2>Apariencia</h2>
          <p class="muted" style="margin-top:-.3rem">Se guarda en este equipo. Los PDF siempre salen en hoja blanca.</p>
          <h3>Modo</h3>
          <div class="opciones-vista" data-pref="tema" role="radiogroup" aria-label="Modo claro u oscuro">
            ${TEMAS.map(t => `<label><input type="radio" name="tema" value="${t.id}" ${preferencia('tema') === t.id ? 'checked' : ''}><span><b>${t.nombre}</b><small>${t.detalle}</small></span></label>`).join('')}
          </div>
          <h3 style="margin-top:1rem">Color</h3>
          <div class="colores" data-pref="acento" role="radiogroup" aria-label="Color principal">
            ${ACENTOS.map(a => `<label><input type="radio" name="acento" value="${a.id}" ${preferencia('acento') === a.id ? 'checked' : ''}><i style="background:linear-gradient(135deg, ${a.color}, color-mix(in srgb, ${a.color} 60%, #000))"></i><span>${a.nombre}</span></label>`).join('')}
          </div>
          <h3 style="margin-top:1rem">Fondo</h3>
          <div class="opciones-vista" data-pref="fondo" role="radiogroup" aria-label="Fondo">
            ${FONDOS.map(f => `<label><input type="radio" name="fondo" value="${f.id}" ${preferencia('fondo') === f.id ? 'checked' : ''}><span><b>${f.nombre}</b><small>${f.detalle}</small></span></label>`).join('')}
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
            <button class="btn btn-chico" id="b-salir">Cerrar sesión</button>
          </div>
        </section>` : ''}

        <section class="tarjeta">
          <h2>Respaldo</h2>
          <p class="muted">${ctx.nube.configurada() ? 'Los datos se guardan en la nube y en este equipo. Igual puedes descargar una copia.' : 'Por ahora los datos se guardan en este dispositivo. Descarga un respaldo cada semana y guárdalo en Drive.'}</p>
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
      info.innerHTML = `Sesión: <b>${esc(s?.user?.email || '—')}</b><br>` +
        (e.error ? `<span style="color:var(--rojo)">${esc(e.error)}</span>` :
          e.ultimo ? `Sincronizado a las ${e.ultimo.toLocaleTimeString('es-CL')}` : 'Sincronizando…') +
        (e.pendientes ? `<br>${e.pendientes} cambio(s) por subir` : '');
    };
    pintarInfo();
    el.querySelector('#b-sync').addEventListener('click', async () => {
      await ctx.nube.sincronizar(); await pintarInfo(); aviso(ctx.nube.estado.error ? ctx.nube.estado.error : 'Sincronizado', ctx.nube.estado.error ? 'error' : 'ok');
    });
    el.querySelector('#b-salir').addEventListener('click', async () => {
      const pend = (await db.cola()).length;
      const msg = pend ? `Hay ${pend} cambio(s) sin subir que se perderán. ¿Cerrar sesión igual?` : '¿Cerrar sesión en este equipo?';
      if (!(await confirmar(msg))) return;
      await ctx.nube.salir();
      location.reload();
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
    const m = modal(t.id ? 'Editar técnico' : 'Nuevo técnico', `
      <form>
        <div class="campo"><label for="k-n">Nombre *</label><input id="k-n" name="nombre" required value="${esc(t.nombre || '')}"></div>
        <div class="campo"><label for="k-t">Teléfono</label><input id="k-t" name="telefono" type="tel" value="${esc(t.telefono || '')}"></div>
        <label class="check"><input type="checkbox" name="activo" ${t.activo !== false ? 'checked' : ''}> Activo</label>
        <div class="acciones"><button class="btn btn-rojo" type="submit">Guardar</button></div>
      </form>`);
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = datosFormulario(ev.target);
      Object.assign(t, { nombre: f.nombre, telefono: f.telefono, activo: !!f.activo });
      await db.guardar('tecnicos', t);
      m.cerrar(); aviso('Técnico guardado'); ctx.refrescar();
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

  el.querySelector('#b-exp').addEventListener('click', async () => {
    const datos = await db.exportar();
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `respaldo-nunez-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    aviso('Respaldo descargado');
  });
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
