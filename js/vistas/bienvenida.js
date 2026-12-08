// Bienvenida: la primera vez que un taller abre la app, 3 pasos para dejarla con su marca.
import { db } from '../db.js';
import { esc, aviso, datosFormulario } from '../util.js';
import { ico } from '../iconos.js';
import { PRODUCTO, marcaTaller, aplicarMarca, prepararLogo, COLORES_SUGERIDOS } from '../marca.js';

// Solo para talleres nuevos: sin órdenes y sin haber pasado antes por aquí
export async function necesitaBienvenida(config) {
  if (!config || config.bienvenidaLista) return false;
  return (await db.todos('ordenes')).length === 0;
}

export function bienvenida(el, ctx, alTerminar) {
  const config = { ...ctx.config };
  let paso = 1, persona = '';

  const pintar = () => {
    const m = marcaTaller(config);
    const puntos = `<div class="puntos">${[1, 2, 3].map(n => `<i class="${n <= paso ? 'hecho' : ''}"></i>`).join('')}</div>`;
    const pasos = {
      1: `
        <h1>Te damos la bienvenida a ${esc(PRODUCTO.nombre)}</h1>
        <p class="muted">En 3 pasos la app queda con el nombre, el logo y el color de tu taller. Todo se puede cambiar después en Ajustes.</p>
        <form class="tarjeta" id="f-b">
          <h2>1. Tu taller</h2>
          <div class="campo"><label for="b-n">Nombre del taller *</label><input id="b-n" name="nombre" required value="${esc(config.nombre === 'Mi taller' ? '' : config.nombre)}" placeholder="Ej: Taller Los Robles"></div>
          <div class="campo"><label for="b-t">WhatsApp del taller</label><input id="b-t" name="telefono" inputmode="tel" value="${esc(config.telefono || '')}" placeholder="9 1234 5678"></div>
          <div class="campo"><label for="b-d">Dirección</label><input id="b-d" name="direccion" value="${esc(config.direccion || '')}"></div>
          <div class="acciones barra-guardar"><button class="btn btn-rojo" type="submit">Seguir</button></div>
        </form>`,
      2: `
        <form class="tarjeta" id="f-b">
          <h2>2. Tu marca</h2>
          <p class="muted">Es lo que ve tu cliente en el PDF y en el seguimiento de su vehículo.</p>
          <div class="fila-logo">
            <div class="logo-previa">${m.logo ? `<img src="${m.logo}" alt="Logo">` : `<i class="marca-ini">${esc(m.iniciales)}</i>`}</div>
            <label class="btn btn-chico">${ico('imagen')} ${config.logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/*" class="oculto" id="b-logo"></label>
          </div>
          <h3>Color</h3>
          <div class="colores" id="b-colores">
            ${COLORES_SUGERIDOS.map(c => `<label><input type="radio" name="color" value="${c.color}" ${m.color.toLowerCase() === c.color ? 'checked' : ''}><i style="background:${c.color}"></i><span>${c.nombre}</span></label>`).join('')}
            <label><input type="color" id="b-color-libre" value="${m.color}" aria-label="Otro color"><span>Otro</span></label>
          </div>
          <div class="acciones barra-guardar" style="margin-top:1rem"><button class="btn" type="button" data-atras>Atrás</button><button class="btn btn-rojo" type="submit">Seguir</button></div>
        </form>`,
      3: `
        <form class="tarjeta" id="f-b">
          <h2>3. Quién atiende</h2>
          <p class="muted">La primera persona del taller. Después agregas al resto en Ajustes → Personal.</p>
          <div class="campo"><label for="b-p">Tu nombre *</label><input id="b-p" name="persona" required value="${esc(persona)}" placeholder="Ej: Carlos Soto"></div>
          <label class="check"><input type="checkbox" name="asesor" checked> Soy asesor de servicio (abro las órdenes y hablo con el cliente)</label>
          <label class="check"><input type="checkbox" name="tecnico" checked> Soy técnico (hago los trabajos)</label>
          <div class="campo" style="margin-top:.6rem"><label for="b-h">Valor de la hora de mano de obra ($)</label><input id="b-h" name="valorHora" inputmode="numeric" value="${esc(config.valorHora || 25000)}"></div>
          <div class="acciones barra-guardar"><button class="btn" type="button" data-atras>Atrás</button><button class="btn btn-rojo" type="submit">Empezar a usar la app</button></div>
        </form>`,
    };
    el.innerHTML = `<div class="bienvenida">${puntos}${pasos[paso]}</div>`;
    window.scrollTo(0, 0);
  };

  el.addEventListener('click', ev => { if (ev.target.closest('[data-atras]')) { paso -= 1; pintar(); } });
  el.addEventListener('change', async ev => {
    if (ev.target.id === 'b-logo' && ev.target.files[0]) {
      try { config.logo = await prepararLogo(ev.target.files[0]); pintar(); }
      catch (err) { aviso(err.message || 'No se pudo usar esa imagen', 'error'); }
    }
    if (ev.target.name === 'color' || ev.target.id === 'b-color-libre') { config.color = ev.target.value; aplicarMarca(config, { guardar: false }); }
  });
  el.addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = datosFormulario(ev.target);
    if (paso === 1) Object.assign(config, { nombre: f.nombre.trim(), telefono: f.telefono, direccion: f.direccion });
    if (paso === 3) {
      persona = f.persona.trim();
      Object.assign(config, { valorHora: parseInt(String(f.valorHora).replace(/\D/g, ''), 10) || 0, bienvenidaLista: true });
      await db.guardar('config', config);
      await db.guardar('tecnicos', { nombre: persona, telefono: config.telefono || '', activo: true, roles: { asesor: !!f.asesor, tecnico: !!f.tecnico } });
      await ctx.recargarConfig();
      aviso('¡Listo! Tu taller ya está configurado');
      alTerminar();
      return;
    }
    aplicarMarca(config, { guardar: false });
    paso += 1; pintar();
  });
  pintar();
}
