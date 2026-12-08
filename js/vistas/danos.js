// Esquema del vehículo (Hyundai Accent) en 5 vistas para marcar daños al recibirlo.
// Cada vista es una ilustración (img/auto/*.jpg) con zonas invisibles por pieza encima.
// Se toca con el dedo el punto exacto del daño: la pieza se resalta y queda una marca numerada ahí. Sale en el PDF.
import { db } from '../db.js';
import { ico } from '../iconos.js';
import { esc, aviso, modal, confirmar, comprimirFoto } from '../util.js';

export const TIPOS_DANO = [
  { id: 'rayon', nombre: 'Rayón', letra: 'R' },
  { id: 'abolladura', nombre: 'Abolladura', letra: 'A' },
  { id: 'quebrado', nombre: 'Quebrado / trizado', letra: 'Q' },
  { id: 'pintura', nombre: 'Pintura dañada', letra: 'P' },
  { id: 'falta', nombre: 'Pieza faltante', letra: 'F' },
  { id: 'otro', nombre: 'Otro', letra: 'O' },
];

// Zonas en coordenadas de cada imagen (píxeles). Las de abajo de la lista quedan "encima" al tocar.
const LADO = [
  { id: 'techo-lado', nombre: 'Techo (costado)', pts: '300,145 470,65 650,42 800,45 900,70 1000,110 930,120 820,70 665,58 645,58 470,88 360,160' },
  { id: 'capo', nombre: 'Capó', pts: '65,195 300,145 345,150 210,190' },
  { id: 'parachoque-del', nombre: 'Parachoque delantero', pts: '40,215 90,200 150,205 152,350 40,345' },
  { id: 'guardabarro-del', nombre: 'Guardabarro delantero', pts: '150,205 350,160 358,340 330,330 312,270 252,243 190,255 156,300 152,350' },
  { id: 'puerta-del', nombre: 'Puerta delantera', pts: '350,165 645,150 635,335 365,335' },
  { id: 'puerta-tras', nombre: 'Puerta trasera', pts: '645,150 905,135 880,190 832,250 822,332 635,335' },
  { id: 'guardabarro-tras', nombre: 'Guardabarro trasero', pts: '895,138 1015,120 1012,200 1100,215 1150,240 1020,250 985,275 975,330 830,330 840,250 880,190' },
  { id: 'maletero', nombre: 'Maletero', pts: '1000,110 1140,135 1145,165 1012,160' },
  { id: 'foco-tras', nombre: 'Foco trasero', pts: '1010,160 1145,165 1140,200 1090,205 1020,185' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', pts: '1015,250 1150,240 1162,300 1150,345 1075,352 1010,345 1000,300' },
  { id: 'vidrio-del', nombre: 'Vidrio puerta delantera', pts: '362,160 470,90 645,62 640,150' },
  { id: 'vidrio-tras', nombre: 'Vidrio puerta trasera', pts: '665,62 820,70 930,120 900,135 660,147' },
  { id: 'foco-del', nombre: 'Foco delantero', pts: '58,205 205,188 140,232 62,248' },
  { id: 'espejo', nombre: 'Espejo lateral', pts: '368,125 432,125 432,170 368,170' },
  { id: 'rueda-del', nombre: 'Rueda / llanta delantera', circulo: [240, 330, 92] },
  { id: 'rueda-tras', nombre: 'Rueda / llanta trasera', circulo: [915, 330, 92] },
];

const FRENTE = [
  { id: 'parachoque-del', nombre: 'Parachoque delantero', pts: '45,290 755,290 758,520 42,520' },
  { id: 'techo', nombre: 'Techo', pts: '200,28 600,28 606,55 194,55' },
  { id: 'parabrisas', nombre: 'Parabrisas', pts: '194,55 606,55 666,190 134,190' },
  { id: 'capo', nombre: 'Capó', pts: '100,192 700,192 735,282 600,300 200,300 65,282' },
  { id: 'foco-del-der', nombre: 'Foco delantero derecho', pts: '62,250 130,270 212,302 196,334 120,338 68,322' },
  { id: 'foco-del-izq', nombre: 'Foco delantero izquierdo', pts: '738,250 670,270 588,302 604,334 680,338 732,322' },
  { id: 'parrilla', nombre: 'Parrilla', pts: '228,312 572,312 602,355 532,458 268,458 198,355' },
  { id: 'espejo-der', nombre: 'Espejo derecho', pts: '24,142 102,142 102,198 28,198' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', pts: '698,142 776,142 772,198 698,198' },
  { id: 'rueda-del-der', nombre: 'Rueda delantera derecha', pts: '42,520 142,520 142,598 42,598' },
  { id: 'rueda-del-izq', nombre: 'Rueda delantera izquierda', pts: '658,520 758,520 758,598 658,598' },
];

const ATRAS = [
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', pts: '30,355 770,355 772,548 28,548' },
  { id: 'guardabarro-tras-izq', nombre: 'Guardabarro trasero izquierdo', pts: '32,215 132,190 140,300 200,355 30,355' },
  { id: 'guardabarro-tras-der', nombre: 'Guardabarro trasero derecho', pts: '768,215 668,190 660,300 600,355 770,355' },
  { id: 'techo', nombre: 'Techo', pts: '200,32 600,32 612,55 188,55' },
  { id: 'luneta', nombre: 'Luneta (vidrio trasero)', pts: '188,55 612,55 668,172 132,172' },
  { id: 'maletero', nombre: 'Maletero', pts: '130,175 670,175 666,292 600,358 200,358 138,292' },
  { id: 'foco-tras-izq', nombre: 'Foco trasero izquierdo', pts: '58,224 132,230 258,250 202,282 130,292 58,302' },
  { id: 'foco-tras-der', nombre: 'Foco trasero derecho', pts: '742,224 668,230 542,250 598,282 670,292 742,302' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', pts: '34,170 108,170 102,218 38,218' },
  { id: 'espejo-der', nombre: 'Espejo derecho', pts: '766,170 692,170 698,218 762,218' },
  { id: 'rueda-tras-izq', nombre: 'Rueda trasera izquierda', pts: '28,548 132,548 132,648 28,648' },
  { id: 'rueda-tras-der', nombre: 'Rueda trasera derecha', pts: '668,548 772,548 772,648 668,648' },
];

const TECHO = [
  { id: 'lado-izq', nombre: 'Costado izquierdo', pts: '62,140 112,140 142,400 156,760 122,1000 68,1000 62,560' },
  { id: 'lado-der', nombre: 'Costado derecho', pts: '498,140 448,140 418,400 404,760 438,1000 492,1000 498,560' },
  { id: 'parachoque-del', nombre: 'Parachoque delantero', pts: '108,92 190,42 370,42 452,92 452,120 108,120' },
  { id: 'capo', nombre: 'Capó', pts: '100,120 460,120 450,226 110,226' },
  { id: 'parabrisas', nombre: 'Parabrisas', pts: '116,224 444,224 422,392 144,402' },
  { id: 'techo', nombre: 'Techo', pts: '150,398 410,398 406,758 152,758' },
  { id: 'luneta', nombre: 'Luneta', pts: '134,756 426,756 432,916 128,916' },
  { id: 'maletero', nombre: 'Maletero', pts: '124,916 436,916 452,1040 108,1040' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', pts: '96,1002 464,1002 446,1088 114,1088' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', pts: '32,318 102,312 102,378 38,372' },
  { id: 'espejo-der', nombre: 'Espejo derecho', pts: '528,318 458,312 458,378 522,372' },
];

const espejarPts = (pts, W) => pts.split(' ').map(par => { const [x, y] = par.split(',').map(Number); return `${W - x},${y}`; }).join(' ');
const LADO_DER = LADO.map(p => p.circulo ? { ...p, circulo: [1200 - p.circulo[0], p.circulo[1], p.circulo[2]] } : { ...p, pts: espejarPts(p.pts, 1200) });

export const VISTAS_AUTO = [
  { id: 'frente', nombre: 'Frente', img: 'img/auto/frente.jpg', ancho: 800, alto: 632, piezas: FRENTE, etiquetas: ['Der.', 'Izq.'] },
  { id: 'izquierda', nombre: 'Lado izquierdo', img: 'img/auto/lado.jpg', ancho: 1200, alto: 451, piezas: LADO },
  { id: 'derecha', nombre: 'Lado derecho', img: 'img/auto/lado-der.jpg', ancho: 1200, alto: 451, piezas: LADO_DER },
  { id: 'atras', nombre: 'Atrás', img: 'img/auto/atras.jpg', ancho: 800, alto: 687, piezas: ATRAS, etiquetas: ['Izq.', 'Der.'] },
  { id: 'techo', nombre: 'Techo', img: 'img/auto/techo.jpg', ancho: 560, alto: 1139, piezas: TECHO },
];

const radioMarca = v => Math.round(Math.max(v.ancho, v.alto) * 0.02);

// SVG interactivo de una vista: ilustración de fondo + zonas tocables + marcas numeradas
export function svgVista(vista, danos, { numeros = null, resaltar = null } = {}) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  const r = radioMarca(v);
  const zonas = v.piezas.map(p => {
    const attrs = `data-zona="${p.id}" class="zona${p.id === resaltar ? ' zona-activa' : ''}"`;
    return p.circulo
      ? `<circle cx="${p.circulo[0]}" cy="${p.circulo[1]}" r="${p.circulo[2]}" ${attrs}/>`
      : `<polygon points="${p.pts}" ${attrs}/>`;
  }).join('');
  const marcas = danos.filter(d => d.vista === vista).map(d => `
    <g class="marca" data-marca="${d.id}" transform="translate(${d.x},${d.y})">
      <circle r="${r * 1.45}" fill="#e10600" opacity=".22"/>
      <circle r="${r}" fill="#e10600" stroke="#fff" stroke-width="${r * 0.22}"/>
      <text text-anchor="middle" dy="${r * 0.38}" font-size="${r * 1.1}" font-weight="700" font-family="Arial, sans-serif" fill="#fff">${numeros ? numeros.get(d.id) : ''}</text></g>`).join('');
  const etq = v.etiquetas ? `<text x="${v.ancho * 0.02}" y="${v.alto * 0.97}" font-size="${v.ancho * 0.03}" font-family="Arial, sans-serif" fill="#6b7280">${v.etiquetas[0]}</text><text x="${v.ancho * 0.98}" y="${v.alto * 0.97}" text-anchor="end" font-size="${v.ancho * 0.03}" font-family="Arial, sans-serif" fill="#6b7280">${v.etiquetas[1]}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v.ancho} ${v.alto}" class="esquema-auto" role="img" aria-label="Vehículo: ${esc(v.nombre)}">
    <image href="${v.img}" x="0" y="0" width="${v.ancho}" height="${v.alto}" pointer-events="none"/>${zonas}${etq}${marcas}</svg>`;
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

// Imagen JPEG de una vista con sus marcas (para el PDF): se dibuja la ilustración y encima los círculos numerados
const imagenesCache = new Map();
function cargarImagen(src) {
  if (!imagenesCache.has(src)) {
    imagenesCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  }
  return imagenesCache.get(src);
}

export async function pngVista(vista, danos, numeros) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  let img;
  try { img = await cargarImagen(v.img); } catch { return null; }
  const escala = Math.min(1, 900 / Math.max(v.ancho, v.alto));
  const cv = document.createElement('canvas');
  cv.width = Math.round(v.ancho * escala); cv.height = Math.round(v.alto * escala);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(img, 0, 0, cv.width, cv.height);
  const r = radioMarca(v) * escala * 1.15;
  for (const d of danos.filter(x => x.vista === vista)) {
    const x = d.x * escala, y = d.y * escala;
    g.beginPath(); g.arc(x, y, r * 1.45, 0, Math.PI * 2); g.fillStyle = 'rgba(225,6,0,.22)'; g.fill();
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = '#e10600'; g.fill();
    g.lineWidth = r * 0.22; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.15)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(numeros?.get(d.id) ?? ''), x, y + r * 0.05);
  }
  return { datos: cv.toDataURL('image/jpeg', 0.86), ancho: v.ancho, alto: v.alto };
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

  // provisional: marca nueva mientras se elige el tipo de daño (se ve en el punto tocado, con la pieza resaltada)
  const pintar = (provisional = null) => {
    const { lista: ordenados, numeros } = numerarDanos(o.recepcion.danos);
    const marcas = provisional ? [...o.recepcion.danos, provisional] : o.recepcion.danos;
    if (provisional) numeros.set(provisional.id, ordenados.length + 1);
    caja.innerHTML = svgVista(vista, marcas, { numeros, resaltar: provisional?.zona });
    lista.innerHTML = ordenados.length ? ordenados.map(d => `<li data-editar="${d.id}"><b>${numeros.get(d.id)}.</b> ${esc(textoDano(d))}${d.fotoId ? ' ' + ico('camara') : ''}</li>`).join('')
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
          <label class="btn btn-negro btn-chico">${ico('camara')} ${d.fotoId ? 'Cambiar foto' : 'Foto de este daño'}<input type="file" accept="image/*" capture="environment" class="oculto" id="d-foto"></label>
          <span class="muted" id="d-foto-estado">${d.fotoId ? 'Tiene foto' : ''}</span>
        </div>
        <div class="acciones">
          <button class="btn btn-rojo" type="submit">${nuevo ? 'Marcar daño' : 'Guardar'}</button>
          ${nuevo ? '' : '<button class="btn" type="button" id="d-borrar">Quitar marca</button>'}
        </div>
      </form>`, { onCerrar: () => pintar() });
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
    // Punto exacto donde tocó el dedo, en las coordenadas del dibujo
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const nueva = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      vista, zona: zona.dataset.zona, pieza: nombrePieza(vista, zona.dataset.zona),
      x: Math.round(p.x), y: Math.round(p.y), creado: new Date().toISOString(),
    };
    pintar(nueva);
    editar(nueva, true);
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
