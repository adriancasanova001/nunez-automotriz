// Esquema del vehículo en 5 vistas (frente, lados, atrás, techo) para marcar daños al recibirlo.
// Se toca una pieza, se elige el tipo de daño y queda una marca numerada. Sale también en el PDF.
import { db } from '../db.js';
import { esc, aviso, modal, confirmar, comprimirFoto } from '../util.js';

export const TIPOS_DANO = [
  { id: 'rayon', nombre: 'Rayón', letra: 'R' },
  { id: 'abolladura', nombre: 'Abolladura', letra: 'A' },
  { id: 'quebrado', nombre: 'Quebrado / trizado', letra: 'Q' },
  { id: 'pintura', nombre: 'Pintura dañada', letra: 'P' },
  { id: 'falta', nombre: 'Pieza faltante', letra: 'F' },
  { id: 'otro', nombre: 'Otro', letra: 'O' },
];

// Piezas de cada vista. Coordenadas en el sistema de cada dibujo (viewBox).
const LADO = [
  { id: 'parachoque-del', nombre: 'Parachoque delantero (lado)', d: 'M22,150 Q22,128 40,124 L62,122 L66,176 L28,176 Q22,176 22,168Z' },
  { id: 'guardabarro-del', nombre: 'Guardabarro delantero', d: 'M62,122 L112,114 L118,176 L66,176Z' },
  { id: 'puerta-del', nombre: 'Puerta delantera', d: 'M112,114 L198,110 L200,176 L118,176Z' },
  { id: 'puerta-tras', nombre: 'Puerta trasera', d: 'M198,110 L288,108 L286,176 L200,176Z' },
  { id: 'guardabarro-tras', nombre: 'Guardabarro trasero', d: 'M288,108 L340,110 L344,176 L286,176Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero (lado)', d: 'M340,110 L362,114 Q378,118 378,140 L378,166 Q378,176 368,176 L344,176Z' },
  { id: 'vidrio-del', nombre: 'Vidrio puerta delantera', d: 'M122,110 Q146,76 172,68 L196,66 L196,108Z', vidrio: true },
  { id: 'vidrio-tras', nombre: 'Vidrio puerta trasera', d: 'M202,66 L256,64 Q290,68 308,106 L202,108Z', vidrio: true },
  { id: 'techo-lado', nombre: 'Techo (costado)', d: 'M118,110 Q142,64 172,58 L258,56 Q300,58 318,106 L308,106 Q290,68 256,64 L172,68 Q146,76 122,110Z' },
  { id: 'espejo', nombre: 'Espejo lateral', d: 'M120,100 l16,-8 l6,10 l-16,6Z' },
  { id: 'rueda-del', nombre: 'Rueda / llanta delantera', circulo: [90, 176, 25] },
  { id: 'rueda-tras', nombre: 'Rueda / llanta trasera', circulo: [312, 176, 25] },
];

const FRENTE = [
  { id: 'techo', nombre: 'Techo', d: 'M92,46 L208,46 L218,66 L82,66Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M82,66 L218,66 L240,112 L60,112Z', vidrio: true },
  { id: 'capo', nombre: 'Capó', d: 'M60,112 L240,112 L256,140 L44,140Z' },
  { id: 'foco-del-izq', nombre: 'Foco delantero izquierdo', d: 'M40,140 L96,140 L94,162 L38,162Z', vidrio: true },
  { id: 'foco-del-der', nombre: 'Foco delantero derecho', d: 'M204,140 L260,140 L262,162 L206,162Z', vidrio: true },
  { id: 'parrilla', nombre: 'Parrilla', d: 'M98,142 L202,142 L200,162 L100,162Z' },
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M34,162 L266,162 L262,198 L38,198Z' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M26,96 L58,98 L56,118 L30,116Z' },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M274,96 L242,98 L244,118 L270,116Z' },
  { id: 'rueda-del-izq', nombre: 'Rueda delantera izquierda', rect: [44, 198, 34, 30] },
  { id: 'rueda-del-der', nombre: 'Rueda delantera derecha', rect: [222, 198, 34, 30] },
];

const ATRAS = [
  { id: 'techo', nombre: 'Techo', d: 'M92,46 L208,46 L218,66 L82,66Z' },
  { id: 'luneta', nombre: 'Luneta (vidrio trasero)', d: 'M82,66 L218,66 L236,108 L64,108Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero / portalón', d: 'M64,108 L236,108 L254,150 L46,150Z' },
  { id: 'foco-tras-izq', nombre: 'Foco trasero izquierdo', d: 'M40,118 L66,112 L60,150 L42,150Z', vidrio: true },
  { id: 'foco-tras-der', nombre: 'Foco trasero derecho', d: 'M260,118 L234,112 L240,150 L258,150Z', vidrio: true },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M36,150 L264,150 L262,198 L38,198Z' },
  { id: 'rueda-tras-izq', nombre: 'Rueda trasera izquierda', rect: [44, 198, 34, 30] },
  { id: 'rueda-tras-der', nombre: 'Rueda trasera derecha', rect: [222, 198, 34, 30] },
];

const TECHO = [
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M54,30 Q120,10 186,30 L192,56 L48,56Z' },
  { id: 'capo', nombre: 'Capó', d: 'M48,56 L192,56 L196,140 L44,140Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M50,140 L190,140 L180,178 L60,178Z', vidrio: true },
  { id: 'techo', nombre: 'Techo', d: 'M60,178 L180,178 L182,288 L58,288Z' },
  { id: 'luneta', nombre: 'Luneta', d: 'M58,288 L182,288 L188,318 L52,318Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero', d: 'M52,318 L188,318 L192,392 L48,392Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M48,392 L192,392 L186,414 Q120,430 54,414Z' },
  { id: 'lado-izq', nombre: 'Costado izquierdo', d: 'M30,60 L44,56 L44,396 L30,392Z' },
  { id: 'lado-der', nombre: 'Costado derecho', d: 'M210,60 L196,56 L196,396 L210,392Z' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M30,150 L8,146 L10,162 L30,164Z' },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M210,150 L232,146 L230,162 L210,164Z' },
];

export const VISTAS_AUTO = [
  { id: 'frente', nombre: 'Frente', ancho: 300, alto: 236, piezas: FRENTE },
  { id: 'izquierda', nombre: 'Lado izquierdo', ancho: 400, alto: 210, piezas: LADO },
  { id: 'derecha', nombre: 'Lado derecho', ancho: 400, alto: 210, piezas: LADO, espejo: true },
  { id: 'atras', nombre: 'Atrás', ancho: 300, alto: 236, piezas: ATRAS },
  { id: 'techo', nombre: 'Techo', ancho: 240, alto: 440, piezas: TECHO },
];

const COLORES_PANTALLA = { cuerpo: 'var(--gris-100)', vidrio: 'rgb(41 182 246 / .18)', borde: 'var(--gris-600)', rueda: 'var(--gris-400)', marca: '#e10600', texto: '#fff', etiqueta: 'var(--gris-600)' };
const COLORES_PDF = { cuerpo: '#f3f4f6', vidrio: '#dbeefa', borde: '#4b5563', rueda: '#9ca3af', marca: '#e10600', texto: '#ffffff', etiqueta: '#6b7280' };

function forma(p, c, conZona) {
  const relleno = p.circulo || p.rect ? c.rueda : p.vidrio ? c.vidrio : c.cuerpo;
  const attrs = `fill="${relleno}" stroke="${c.borde}" stroke-width="1.6" stroke-linejoin="round"${conZona ? ` data-zona="${p.id}" class="zona"` : ''}`;
  if (p.circulo) return `<circle cx="${p.circulo[0]}" cy="${p.circulo[1]}" r="${p.circulo[2]}" ${attrs}/><circle cx="${p.circulo[0]}" cy="${p.circulo[1]}" r="${p.circulo[2] * 0.45}" fill="none" stroke="${c.borde}" stroke-width="1.2" pointer-events="none"/>`;
  if (p.rect) return `<rect x="${p.rect[0]}" y="${p.rect[1]}" width="${p.rect[2]}" height="${p.rect[3]}" rx="6" ${attrs}/>`;
  return `<path d="${p.d}" ${attrs}/>`;
}

// SVG de una vista con sus marcas. numeros: mapa id de marca → número que se muestra
export function svgVista(vista, danos, { pdf = false, numeros = null } = {}) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  const c = pdf ? COLORES_PDF : COLORES_PANTALLA;
  const piezas = v.piezas.map(p => forma(p, c, !pdf)).join('');
  const dibujo = v.espejo ? `<g transform="translate(${v.ancho},0) scale(-1,1)">${piezas}</g>` : piezas;
  const marcas = danos.filter(d => d.vista === vista).map(d => {
    const n = numeros ? numeros.get(d.id) : '';
    return `<g class="marca" data-marca="${d.id}" transform="translate(${d.x},${d.y})">
      <circle r="11" fill="${c.marca}" stroke="#fff" stroke-width="2.5"/>
      <text text-anchor="middle" dy="4.2" font-size="12" font-weight="700" font-family="Arial, sans-serif" fill="${c.texto}">${n}</text></g>`;
  }).join('');
  const lados = vista === 'frente' || vista === 'atras'
    ? `<text x="14" y="${v.alto - 4}" font-size="11" font-family="Arial, sans-serif" fill="${c.etiqueta}">${vista === 'frente' ? 'Der.' : 'Izq.'}</text><text x="${v.ancho - 14}" y="${v.alto - 4}" text-anchor="end" font-size="11" font-family="Arial, sans-serif" fill="${c.etiqueta}">${vista === 'frente' ? 'Izq.' : 'Der.'}</text>`
    : vista === 'techo' ? `<text x="${v.ancho / 2}" y="12" text-anchor="middle" font-size="11" font-family="Arial, sans-serif" fill="${c.etiqueta}">Adelante</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v.ancho} ${v.alto}" width="${v.ancho}" height="${v.alto}" class="esquema-auto" role="img" aria-label="Vehículo: ${esc(v.nombre)}">${dibujo}${lados}${marcas}</svg>`;
}

function nombrePieza(vista, zona) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  return v?.piezas.find(p => p.id === zona)?.nombre || 'Carrocería';
}

export function numerarDanos(danos) {
  const orden = VISTAS_AUTO.map(v => v.id);
  const lista = [...danos].sort((a, b) => orden.indexOf(a.vista) - orden.indexOf(b.vista) || (a.creado || '').localeCompare(b.creado || ''));
  return { lista, numeros: new Map(lista.map((d, i) => [d.id, i + 1])) };
}

export function textoDano(d) {
  const t = TIPOS_DANO.find(x => x.id === d.tipo);
  return `${d.pieza} (${VISTAS_AUTO.find(v => v.id === d.vista)?.nombre.toLowerCase()}): ${t?.nombre || 'Daño'}${d.nota ? ' · ' + d.nota : ''}`;
}

// Imagen PNG de una vista con marcas (para el PDF)
export function pngVista(vista, danos, numeros) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  const svg = svgVista(vista, danos, { pdf: true, numeros });
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => {
      const escala = 2.5;
      const cv = document.createElement('canvas');
      cv.width = v.ancho * escala; cv.height = v.alto * escala;
      const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      // JPEG: el PNG quedaría sin comprimir dentro del PDF y pesaría varios MB
      resolve({ datos: cv.toDataURL('image/jpeg', 0.9), ancho: v.ancho, alto: v.alto });
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

// ---------- Sección interactiva en la orden ----------
export function montarDanos(cont, o, guardar, alCambiarFotos) {
  o.recepcion = o.recepcion || {};
  o.recepcion.danos = o.recepcion.danos || [];
  let vista = 'frente';

  cont.innerHTML = `
    <div class="campo"><label>Daños del vehículo <span class="muted">· toca la pieza dañada en el dibujo</span></label>
      <div class="segmentos" id="vistas-auto" role="tablist" aria-label="Vista del vehículo">
        ${VISTAS_AUTO.map(v => `<label><input type="radio" name="vista-auto" value="${v.id}" ${v.id === vista ? 'checked' : ''}><span>${v.nombre} <b class="cuenta-vista" data-cuenta="${v.id}"></b></span></label>`).join('')}
      </div>
      <div class="esquema-caja" id="esquema"></div>
      <ol class="lista-danos" id="lista-danos"></ol>
    </div>`;

  const caja = cont.querySelector('#esquema');
  const lista = cont.querySelector('#lista-danos');

  const pintar = () => {
    const { lista: ordenados, numeros } = numerarDanos(o.recepcion.danos);
    caja.innerHTML = svgVista(vista, o.recepcion.danos, { numeros });
    lista.innerHTML = ordenados.length ? ordenados.map(d => `<li data-editar="${d.id}"><b>${numeros.get(d.id)}.</b> ${esc(textoDano(d))}${d.fotoId ? ' 📷' : ''}</li>`).join('')
      : '<li class="muted" style="list-style:none;margin-left:-1.2rem">Sin daños marcados.</li>';
    for (const v of VISTAS_AUTO) {
      const n = o.recepcion.danos.filter(d => d.vista === v.id).length;
      cont.querySelector(`[data-cuenta="${v.id}"]`).textContent = n ? `(${n})` : '';
    }
  };

  const editar = (d, nuevo = false) => {
    const m = modal(nuevo ? `Marcar daño: ${d.pieza}` : `Daño: ${d.pieza}`, `
      <form>
        <div class="campo"><label>Tipo de daño</label>
          <div class="segmentos">${TIPOS_DANO.map((t, i) => `<label><input type="radio" name="tipo" value="${t.id}" ${(d.tipo || (i === 0 ? 'rayon' : '')) === t.id ? 'checked' : ''}><span>${t.nombre}</span></label>`).join('')}</div></div>
        <div class="campo"><label for="d-nota">Detalle (opcional)</label><input id="d-nota" name="nota" value="${esc(d.nota || '')}" placeholder="Ej: rayón de 10 cm, abolladura leve"></div>
        <div class="acciones" style="margin-bottom:.6rem">
          <label class="btn btn-negro btn-chico">📷 ${d.fotoId ? 'Cambiar foto' : 'Foto de este daño'}<input type="file" accept="image/*" capture="environment" class="oculto" id="d-foto"></label>
          <span class="muted" id="d-foto-estado">${d.fotoId ? 'Tiene foto' : ''}</span>
        </div>
        <div class="acciones">
          <button class="btn btn-rojo" type="submit">${nuevo ? 'Marcar daño' : 'Guardar'}</button>
          ${nuevo ? '' : '<button class="btn" type="button" id="d-borrar">Quitar marca</button>'}
        </div>
      </form>`);
    let fotoNueva = null;
    m.querySelector('#d-foto').addEventListener('change', async ev => {
      const archivo = ev.target.files[0];
      if (!archivo) return;
      m.querySelector('#d-foto-estado').textContent = 'Procesando…';
      try { fotoNueva = await comprimirFoto(archivo); m.querySelector('#d-foto-estado').textContent = '✓ Foto lista'; }
      catch { m.querySelector('#d-foto-estado').textContent = 'No se pudo leer la foto'; }
    });
    m.querySelector('form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      d.tipo = fd.get('tipo') || 'otro';
      d.nota = String(fd.get('nota') || '').trim();
      if (fotoNueva) {
        const tipoNombre = TIPOS_DANO.find(t => t.id === d.tipo)?.nombre || 'Daño';
        const f = await db.guardar('fotos', { ordenId: o.id, datos: fotoNueva, fecha: new Date().toISOString(), etapa: o.etapa, nota: `${d.pieza}: ${tipoNombre}` });
        d.fotoId = f.id;
        alCambiarFotos?.();
      }
      if (nuevo) o.recepcion.danos.push(d);
      await guardar();
      m.cerrar(); pintar();
      aviso(nuevo ? 'Daño marcado' : 'Daño actualizado');
    });
    m.querySelector('#d-borrar')?.addEventListener('click', async () => {
      if (!(await confirmar('¿Quitar esta marca de daño?'))) return;
      o.recepcion.danos = o.recepcion.danos.filter(x => x.id !== d.id);
      await guardar(); m.cerrar(); pintar();
    });
  };

  // Tocar el dibujo: sobre una marca la edita; sobre una pieza crea una marca nueva en ese punto
  caja.addEventListener('click', ev => {
    const svg = caja.querySelector('svg');
    const marca = ev.target.closest('[data-marca]');
    if (marca) { editar(o.recepcion.danos.find(d => d.id === marca.dataset.marca)); return; }
    const zona = ev.target.closest('[data-zona]');
    if (!zona) return;
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    editar({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      vista, zona: zona.dataset.zona, pieza: nombrePieza(vista, zona.dataset.zona),
      x: Math.round(p.x), y: Math.round(p.y), creado: new Date().toISOString(),
    }, true);
  });
  lista.addEventListener('click', ev => {
    const li = ev.target.closest('[data-editar]');
    if (!li) return;
    const d = o.recepcion.danos.find(x => x.id === li.dataset.editar);
    vista = d.vista;
    cont.querySelector(`input[name="vista-auto"][value="${vista}"]`).checked = true;
    pintar(); editar(d);
  });
  cont.querySelector('#vistas-auto').addEventListener('change', ev => { vista = ev.target.value; pintar(); });
  pintar();
}
