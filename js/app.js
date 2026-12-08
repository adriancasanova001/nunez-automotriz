// Punto de entrada: inicio de sesión, base de datos, sincronización y pantallas (#/...).
import { db, sembrar } from './db.js';
import { aviso, esc, modal } from './util.js';
import * as nube from './nube.js';
import { iniciarVista, iniciarActualizaciones } from './vista.js';
import { PRODUCTO, marcaInicial, aplicarMarca, marcaTaller } from './marca.js';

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
  { patron: /^#\/informes$/, menu: 'informes', cargar: () => import('./vistas/informes.js'), fn: 'informes', refrescable: true },
  { patron: /^#\/repuestos$/, menu: 'repuestos', cargar: () => import('./vistas/repuestos.js'), fn: 'repuestos', refrescable: true },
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

async function mostrar() {
  if (enBienvenida) return;
  const hash = location.hash || '#/torre';
  const ruta = rutaActual();
  if (!ruta) { location.hash = '#/torre'; return; }
  const params = hash.match(ruta.patron).slice(1);

  document.querySelectorAll('.menu a').forEach(a => a.classList.toggle('activa', a.dataset.ruta === ruta.menu));
  document.getElementById('b-mas')?.classList.toggle('activa', ['repuestos', 'informes', 'ajustes'].includes(ruta.menu));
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
  else if (e.error) { clase = 'error'; texto = 'Sin sincronizar'; }
  else if (e.pendientes) { clase = 'pend'; texto = 'Subiendo…'; }
  el.className = 'estado-nube ' + clase;
  el.title = e.error || (e.ultimo ? 'Última sincronización: ' + e.ultimo.toLocaleTimeString('es-CL') : '');
  el.querySelector('span').textContent = texto;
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
  // Celular: Repuestos, Informes y Ajustes van dentro de "Más"
  document.getElementById('b-mas')?.addEventListener('click', () => {
    const extras = [...document.querySelectorAll('.menu .menu-extra')];
    const detalle = { repuestos: 'Inventario y stock', informes: 'Ventas y tiempos del mes', ajustes: 'Marca, datos del taller, personal y respaldos' };
    const m = modal('Más', `<div class="lista-mas">${extras.map(e => `<a href="${e.getAttribute('href')}">${e.querySelector('svg').outerHTML}<span>${e.textContent}<small>${detalle[e.dataset.ruta] || ''}</small></span></a>`).join('')}</div>`);
    m.addEventListener('click', ev => { if (ev.target.closest('a')) m.cerrar(); });
  });
  window.addEventListener('hashchange', mostrar);
  window.addEventListener('online', () => pintarEstado(nube.estado));
  window.addEventListener('offline', () => pintarEstado(nube.estado));
  nube.escuchar(async (tipo, detalle) => {
    if (tipo === 'estado') pintarEstado(detalle);
    if (tipo === 'datos-remotos') {
      await ctx.recargarConfig();
      // Solo se redibujan pantallas sin formularios a medio llenar
      if (rutaActual()?.refrescable && !document.querySelector('.modal-fondo')) mostrar();
    }
  });

  iniciarActualizaciones();
  if (navigator.storage?.persist) navigator.storage.persist();

  try {
    if (nube.configurada() && !(await nube.sesion())) { pantallaLogin(); return; }
    await arrancar();
  } catch (err) {
    console.error(err);
    aviso('No se pudo abrir la base de datos del dispositivo', 'error');
  }
}

iniciar();
