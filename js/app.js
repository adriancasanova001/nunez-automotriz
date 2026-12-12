// Punto de entrada: inicio de sesión, base de datos, sincronización y pantallas (#/...).
import { db, sembrar } from './db.js';
import { aviso, esc, modal } from './util.js';
import * as nube from './nube.js';
import { iniciarVista, iniciarActualizaciones } from './vista.js';
import { PRODUCTO, marcaInicial, aplicarMarca, marcaTaller } from './marca.js';
import { aplicarNivel, esPro } from './nivel.js';

// Antes de dibujar nada: elegir el diseño según el tamaño de pantalla
iniciarVista();
marcaInicial();

const vista = document.getElementById('vista');

const RUTAS = [
  { patron: /^#\/torre$/, menu: 'torre', cargar: () => import('./vistas/torre.js'), fn: 'torre', refrescable: true },
  { patron: /^#\/ordenes$/, menu: 'ordenes', cargar: () => import('./vistas/ordenes.js'), fn: 'lista', refrescable: true },
  { patron: /^#\/orden\/nueva$/, menu: 'ordenes', cargar: () => import('./vistas/ordenes.js'), fn: 'formulario' },
  { patron: /^#\/orden\/([\w-]+)\/editar$/, menu: 'ordenes', cargar: () => import('./vistas/ordenes.js'), fn: 'formulario' },
  { patron: /^#\/orden\/([\w-]+)$/, menu: 'ordenes', cargar: () => import('./vistas/ordenes.js'), fn: 'detalle' },
  { patron: /^#\/agenda$/, menu: 'agenda', cargar: () => import('./vistas/agenda.js'), fn: 'agenda', refrescable: true },
  { patron: /^#\/informes$/, menu: 'informes', cargar: () => import('./vistas/informes.js'), fn: 'informes', refrescable: true, pro: true },
  { patron: /^#\/repuestos$/, menu: 'repuestos', cargar: () => import('./vistas/repuestos.js'), fn: 'repuestos', refrescable: true, pro: true },
  { patron: /^#\/insumos$/, menu: 'insumos', cargar: () => import('./vistas/repuestos.js'), fn: 'insumos', refrescable: true, pro: true },
  { patron: /^#\/herramientas$/, menu: 'herramientas', cargar: () => import('./vistas/repuestos.js'), fn: 'herramientas', refrescable: true, pro: true },
  { patron: /^#\/ajustes$/, menu: 'ajustes', cargar: () => import('./vistas/ajustes.js'), fn: 'ajustes' },
  { patron: /^#\/imprimir\/([\w-]+)$/, menu: 'ordenes', cargar: () => import('./vistas/imprimir.js'), fn: 'imprimir' },
];

export const ctx = {
  config: null,
  nube,
  navegar(ruta) { location.hash = ruta; },
  async recargarConfig() { ctx.config = await db.obtener('config', 'taller'); if (ctx.config) aplicarMarca(ctx.config); return ctx.config; },
  refrescar() { mostrar(); },
};

function rutaActual() {
  const hash = location.hash || '#/torre';
  return RUTAS.find(r => r.patron.test(hash));
}

let enBienvenida = false;

// Plan Básica: las pantallas de Pro muestran qué traen y cómo pedir el cambio
function pantallaSoloPro() {
  const w = String(nube.plan()?.pago?.whatsapp || '').replace(/\D/g, '');
  const txt = encodeURIComponent('Hola, quiero pasar mi taller al plan Pro de Taller al Día.');
  return `<div class="tarjeta" style="max-width:560px;margin:1.5rem auto">
    <h2 style="margin-top:0">Esto es parte del plan Pro</h2>
    <p>Tu taller tiene el plan <b>Básica</b>. Con el plan <b>Pro</b> además tienes:</p>
    <ul class="lista-pro"><li><b>Bodegas</b>: repuestos, insumos y herramientas, con stock y avisos.</li><li><b>Informes</b>: ventas, tiempos y utilidad del mes.</li><li><b>Caja</b>: pagos, abonos y saldo de cada orden.</li><li><b>Utilidad</b> de cada orden: costo de repuestos y pago a ayudantes.</li></ul>
    <p class="muted">Al cambiarte no pierdes nada: sigues con las mismas órdenes, clientes y fotos.</p>
    <div class="acciones">${w ? `<a class="btn btn-verde" target="_blank" rel="noopener" href="https://wa.me/${w}?text=${txt}">Pedir el plan Pro por WhatsApp</a>` : ''}<a class="btn" href="#/torre">Volver al inicio</a></div>
  </div>`;
}

async function mostrar() {
  if (enBienvenida || /activar=/.test(location.hash)) return;
  const hash = location.hash || '#/torre';
  const ruta = rutaActual();
  if (!ruta) { location.hash = '#/torre'; return; }
  const params = hash.match(ruta.patron).slice(1);

  aplicarNivel();
  document.querySelectorAll('.menu a').forEach(a => a.classList.toggle('activa', a.dataset.ruta === ruta.menu));
  document.getElementById('b-mas')?.classList.toggle('activa', ['repuestos', 'insumos', 'herramientas', 'informes', 'ajustes'].includes(ruta.menu));
  if (ruta.pro && !esPro()) { vista.innerHTML = pantallaSoloPro(); return; }
  try {
    const modulo = await ruta.cargar();
    // Contenedor nuevo en cada pantalla para no acumular eventos de pantallas anteriores
    const cont = document.createElement('div');
    vista.replaceChildren(cont);
    await modulo[ruta.fn](cont, params, ctx);
  } catch (err) {
    console.error(err);
    vista.innerHTML = `<div class="tarjeta"><h2>Algo falló</h2><p class="muted">${esc(err.message || err)}</p></div>`;
  }
}

// ---------- Indicador de sincronización ----------
function pintarEstado(e) {
  const el = document.getElementById('estado-nube');
  if (!el) return;
  if (!nube.configurada()) { el.hidden = true; return; }
  el.hidden = false;
  let clase = 'ok', texto = 'Al día';
  if (!navigator.onLine) { clase = 'off'; texto = 'Sin internet'; }
  else if (e.soloLectura) { clase = 'error'; texto = 'Solo lectura'; }
  else if (e.error) { clase = 'error'; texto = 'Sin sincronizar'; }
  else if (e.pendientes) { clase = 'pend'; texto = 'Subiendo…'; }
  el.className = 'estado-nube ' + clase;
  el.title = e.error || (e.ultimo ? 'Última sincronización: ' + e.ultimo.toLocaleTimeString('es-CL') : '');
  el.querySelector('span').textContent = texto;
}

// ---------- Activación del equipo (nube de Ordenaíto) ----------
// Se entra con un link de un solo uso que manda Ordenaíto por WhatsApp. No hay correo ni contraseña.
function pantallaActivar(mensaje) {
  document.body.classList.add('sin-sesion');
  vista.innerHTML = `
    <div class="login">
      <img src="${PRODUCTO.icono}" alt="" class="login-logo" style="width:96px">
      <form id="f-activar" class="tarjeta">
        <h1>Activa este equipo</h1>
        <p class="muted" style="margin-top:0">Abre el link de activación que te mandamos por WhatsApp. Si lo copiaste, pégalo aquí.</p>
        <div class="campo"><label for="a-link">Link de activación</label><input id="a-link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" required></div>
        <p class="muted" id="a-error" role="alert">${esc(mensaje || '')}</p>
        <button class="btn btn-rojo" type="submit" style="width:100%">Activar</button>
      </form>
      <p class="muted">El link sirve una sola vez. Para otro celular o computador, pide uno nuevo desde Ajustes en un equipo ya activado.</p>
      <p><a href="guia.html" target="_blank" rel="noopener">¿Cómo se usa la app? Ver guía</a></p>
      <p class="login-producto"><img src="${PRODUCTO.icono}" alt=""> ${PRODUCTO.nombre} · ${PRODUCTO.firma}</p>
    </div>`;
  vista.querySelector('#f-activar').addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = ev.target.querySelector('button');
    const err = vista.querySelector('#a-error');
    btn.disabled = true; btn.textContent = 'Activando…'; err.textContent = '';
    try {
      await nube.activar(vista.querySelector('#a-link').value);
      document.body.classList.remove('sin-sesion');
      await arrancar();
    } catch (e) {
      err.textContent = e.message;
      btn.disabled = false; btn.textContent = 'Activar';
    }
  });
}

/** Si la dirección trae #activar=<token>, lo usa y lo saca de la barra (para que no quede en el historial). */
async function activarDesdeLink() {
  if (nube.MODO !== 'ordenaito') return null;
  const token = nube.tokenDeLink(/activar=/.test(location.hash) ? location.hash : '');
  if (!token) return null;
  history.replaceState(null, '', location.pathname + location.search);
  if (await nube.sesion()) return 'Este equipo ya estaba activado. El link sigue sin usar: sirve para otro equipo.';
  try { await nube.activar(token); return null; } catch (e) { return e.message; }
}

// ---------- Inicio de sesión ----------
function pantallaLogin() {
  document.body.classList.add('sin-sesion');
  const m = marcaTaller(null);
  vista.innerHTML = `
    <div class="login">
      ${m.logoGrande ? `<img src="${m.logoGrande}" alt="${esc(m.nombre)}" class="login-logo">` : `<img src="${PRODUCTO.icono}" alt="" class="login-logo" style="width:96px">`}
      <form id="f-login" class="tarjeta">
        <h1>Ingresar</h1>
        <div class="campo"><label for="l-correo">Correo</label><input id="l-correo" type="email" autocomplete="username" required></div>
        <div class="campo"><label for="l-clave">Contraseña</label><input id="l-clave" type="password" autocomplete="current-password" required></div>
        <p class="muted" id="l-error" role="alert"></p>
        <button class="btn btn-rojo" type="submit" style="width:100%">Entrar</button>
      </form>
      <p><a href="guia.html" target="_blank" rel="noopener">¿Cómo se usa la app? Ver guía</a></p>
      <p class="login-producto"><img src="${PRODUCTO.icono}" alt=""> ${PRODUCTO.nombre} · ${PRODUCTO.firma}</p>
    </div>`;
  vista.querySelector('#f-login').addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = ev.target.querySelector('button');
    const err = vista.querySelector('#l-error');
    btn.disabled = true; btn.textContent = 'Entrando…'; err.textContent = '';
    try {
      await nube.entrar(vista.querySelector('#l-correo').value.trim(), vista.querySelector('#l-clave').value);
      document.body.classList.remove('sin-sesion');
      await arrancar();
    } catch (e) {
      err.textContent = e.message;
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  });
}

async function arrancar() {
  vista.innerHTML = '<div class="vacio">Cargando datos del taller…</div>';
  if (nube.configurada()) await nube.primeraCarga();
  await sembrar();
  await ctx.recargarConfig();
  if (nube.configurada()) nube.iniciarAuto();
  // Taller nuevo: primero la bienvenida (nombre, marca y quién atiende)
  const { necesitaBienvenida, bienvenida } = await import('./vistas/bienvenida.js');
  if (await necesitaBienvenida(ctx.config)) {
    enBienvenida = true;
    document.body.classList.add('sin-sesion');
    const cont = document.createElement('div');
    vista.replaceChildren(cont);
    bienvenida(cont, ctx, () => { enBienvenida = false; document.body.classList.remove('sin-sesion'); location.hash = '#/torre'; mostrar(); });
    return;
  }
  mostrar();
}

// ---------- Ayuda ----------
async function abrirAyuda() {
  const { TEMAS_AYUDA, temasDePantalla, htmlTema } = await import('./ayuda.js');
  const propios = temasDePantalla(location.hash);
  const otros = TEMAS_AYUDA.filter(t => !propios.includes(t));
  modal('Ayuda', `
    ${propios.map((t, i) => `<details class="ayuda-tema" ${i === 0 ? 'open' : ''}><summary>${esc(t.titulo)}</summary>${htmlTema(t)}</details>`).join('')}
    <h3 style="margin:1.1rem 0 .5rem">Otros temas</h3>
    ${otros.map(t => `<details class="ayuda-tema"><summary>${esc(t.titulo)}</summary>${htmlTema(t)}</details>`).join('')}
    <div class="acciones" style="margin-top:1rem">
      <a class="btn btn-rojo" href="guia.html" target="_blank" rel="noopener">Abrir guía completa</a>
    </div>`);
}

async function iniciar() {
  document.getElementById('b-ayuda')?.addEventListener('click', abrirAyuda);
  // Celular: Repuestos, Insumos, Herramientas, Informes y Ajustes van dentro de "Más"
  document.getElementById('b-mas')?.addEventListener('click', () => {
    const extras = [...document.querySelectorAll('.menu .menu-extra')].filter(e => esPro() || !e.classList.contains('solo-pro'));
    const detalle = { repuestos: 'Bodega de repuestos: stock, costo y utilidad', insumos: 'Bodega de insumos: lo que se gasta en el taller', herramientas: 'Inventario y préstamos', informes: 'Ventas y tiempos del mes', ajustes: 'Marca, datos del taller, personal y respaldos' };
    const m = modal('Más', `<div class="lista-mas">${extras.map(e => `<a href="${e.getAttribute('href')}">${e.querySelector('svg').outerHTML}<span>${e.textContent}<small>${detalle[e.dataset.ruta] || ''}</small></span></a>`).join('')}</div>`);
    m.addEventListener('click', ev => { if (ev.target.closest('a')) m.cerrar(); });
  });
  // Si el link de activación se abre con la app ya abierta (solo cambia lo que va después de #), se vuelve a cargar para usarlo.
  window.addEventListener('hashchange', () => { if (/activar=/.test(location.hash)) location.reload(); });
  window.addEventListener('hashchange', mostrar);
  window.addEventListener('online', () => pintarEstado(nube.estado));
  window.addEventListener('offline', () => pintarEstado(nube.estado));
  nube.escuchar(async (tipo, detalle) => {
    if (tipo === 'estado') { pintarEstado(detalle); if (aplicarNivel()) mostrar(); }   // llegó el plan del taller: se ajustan las pantallas
    if (tipo === 'sesion-vencida' && !document.body.classList.contains('sin-sesion')) aviso('Este equipo ya no está activado. Tus datos siguen guardados aquí; pide un link nuevo para volver a sincronizar.', 'error');
    if (tipo === 'datos-remotos') {
      await ctx.recargarConfig();
      // Solo se redibujan pantallas sin formularios a medio llenar
      if (rutaActual()?.refrescable && !document.querySelector('.modal-fondo')) mostrar();
    }
  });

  iniciarActualizaciones();
  if (navigator.storage?.persist) navigator.storage.persist();

  try {
    const avisoLink = await activarDesdeLink();
    if (nube.configurada() && !(await nube.sesion())) { nube.MODO === 'ordenaito' ? pantallaActivar(avisoLink) : pantallaLogin(); return; }
    if (avisoLink) aviso(avisoLink, 'error');
    await arrancar();
  } catch (err) {
    console.error(err);
    aviso('No se pudo abrir la base de datos del dispositivo', 'error');
  }
}

iniciar();
