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

// ---------- Moto (ilustraciones en img/moto/*.jpg; mismas reglas que el auto) ----------
const MOTO_LADO = [
  { id: 'rueda-del', nombre: 'Rueda delantera', circulo: [188, 548, 170] },
  { id: 'rueda-tras', nombre: 'Rueda trasera', circulo: [945, 560, 165] },
  { id: 'freno-del', nombre: 'Freno delantero (disco)', circulo: [165, 555, 60] },
  { id: 'cadena', nombre: 'Cadena y transmisión', pts: '700,495 900,545 1000,555 1000,610 880,612 700,540' },
  { id: 'guardabarros-del', nombre: 'Guardabarros delantero', pts: '100,385 180,360 290,375 360,440 365,510 330,500 280,410 170,395 110,410' },
  { id: 'horquilla', nombre: 'Horquilla / suspensión delantera', pts: '300,215 348,225 225,560 180,552' },
  { id: 'motor', nombre: 'Motor', pts: '430,345 590,345 600,410 662,470 652,560 470,560 420,470' },
  { id: 'escape', nombre: 'Tubo de escape', pts: '400,440 440,440 452,588 640,598 900,498 945,510 940,545 720,612 620,622 420,612' },
  { id: 'posapies', nombre: 'Posapiés y pedales', pts: '585,545 662,560 652,618 585,602' },
  { id: 'tapa-lateral', nombre: 'Tapa lateral', pts: '590,345 760,355 800,370 700,440 600,410' },
  { id: 'amortiguador', nombre: 'Amortiguador trasero', pts: '828,355 872,360 922,470 885,486' },
  { id: 'estanque', nombre: 'Estanque', pts: '385,225 480,205 640,215 670,300 660,340 540,335 400,330 380,280' },
  { id: 'asiento', nombre: 'Asiento', pts: '660,290 760,255 1020,225 1040,245 880,330 740,350 690,345' },
  { id: 'colin', nombre: 'Colín / tapa trasera', pts: '880,330 1040,245 1085,242 1090,300 900,346' },
  { id: 'luz-tras', nombre: 'Luz trasera', pts: '1085,240 1128,242 1128,292 1090,292' },
  { id: 'intermitente-tras', nombre: 'Intermitente trasero', circulo: [1085, 325, 26] },
  { id: 'portapatente', nombre: 'Guardabarros trasero / portapatente', pts: '1105,345 1125,338 1168,462 1142,472' },
  { id: 'tablero', nombre: 'Tablero / instrumentos', pts: '278,148 350,140 362,200 292,208' },
  { id: 'foco', nombre: 'Foco delantero', circulo: [258, 245, 55] },
  { id: 'intermitente-del', nombre: 'Intermitente delantero', circulo: [305, 253, 24] },
  { id: 'manillar', nombre: 'Manillar y mandos', pts: '360,132 500,142 500,186 360,182' },
  { id: 'espejo', nombre: 'Espejo', pts: '372,62 482,30 482,120 382,130' },
];
const MOTO_FRENTE = [
  { id: 'motor-frente', nombre: 'Motor / radiador', pts: '205,440 495,440 495,640 205,640' },
  { id: 'estanque-der', nombre: 'Estanque (lado derecho)', pts: '200,262 275,250 275,440 205,420' },
  { id: 'estanque-izq', nombre: 'Estanque (lado izquierdo)', pts: '425,250 500,262 495,420 425,440' },
  { id: 'rueda-del', nombre: 'Rueda delantera', pts: '295,560 405,560 410,960 350,1028 290,960' },
  { id: 'horquilla-der', nombre: 'Horquilla derecha', pts: '248,250 292,250 292,800 245,800' },
  { id: 'horquilla-izq', nombre: 'Horquilla izquierda', pts: '408,250 452,250 455,800 408,800' },
  { id: 'guardabarros-del', nombre: 'Guardabarros delantero', pts: '262,520 350,495 440,520 440,640 400,600 300,600 262,640' },
  { id: 'posapies-der', nombre: 'Posapiés derecho', pts: '138,680 215,685 215,742 138,732' },
  { id: 'posapies-izq', nombre: 'Posapiés izquierdo', pts: '485,685 562,680 562,732 485,742' },
  { id: 'tablero', nombre: 'Tablero / cúpula', pts: '285,165 415,165 420,235 280,235' },
  { id: 'manillar-der', nombre: 'Manillar y mandos derechos', pts: '50,175 252,165 257,232 50,237' },
  { id: 'manillar-izq', nombre: 'Manillar y mandos izquierdos', pts: '448,165 650,175 650,237 443,232' },
  { id: 'espejo-der', nombre: 'Espejo derecho', pts: '42,42 152,42 218,150 190,162 58,118' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', pts: '548,42 658,42 642,118 510,162 482,150' },
  { id: 'foco', nombre: 'Foco delantero', circulo: [350, 315, 78] },
  { id: 'intermitente-der', nombre: 'Intermitente delantero derecho', circulo: [197, 322, 36] },
  { id: 'intermitente-izq', nombre: 'Intermitente delantero izquierdo', circulo: [503, 322, 36] },
];
const MOTO_ATRAS = [
  { id: 'rueda-tras', nombre: 'Rueda trasera', pts: '285,740 415,740 425,1080 350,1150 280,1080' },
  { id: 'cadena', nombre: 'Cadena y transmisión', pts: '243,760 282,760 282,942 243,942' },
  { id: 'escape', nombre: 'Tubo de escape', pts: '488,730 596,724 602,850 520,892 474,860' },
  { id: 'amortiguador-izq', nombre: 'Amortiguador izquierdo', pts: '212,580 262,580 262,722 212,722' },
  { id: 'amortiguador-der', nombre: 'Amortiguador derecho', pts: '438,580 488,580 488,722 438,722' },
  { id: 'posapies-izq', nombre: 'Posapiés izquierdo', pts: '110,698 192,698 192,742 110,742' },
  { id: 'posapies-der', nombre: 'Posapiés derecho', pts: '508,690 592,694 592,738 508,738' },
  { id: 'guardabarros-tras', nombre: 'Guardabarros trasero', pts: '280,630 420,630 396,730 350,762 304,730' },
  { id: 'colin-izq', nombre: 'Colín izquierdo', pts: '188,410 275,400 275,560 214,576' },
  { id: 'colin-der', nombre: 'Colín derecho', pts: '425,400 512,410 486,576 425,560' },
  { id: 'patente', nombre: 'Patente / portapatente', pts: '260,525 440,525 440,632 260,632' },
  { id: 'estanque', nombre: 'Estanque', pts: '225,240 475,240 480,318 220,318' },
  { id: 'asiento', nombre: 'Asiento', pts: '203,318 497,318 502,400 198,400' },
  { id: 'luz-tras', nombre: 'Luz trasera', pts: '273,383 422,383 422,452 273,452' },
  { id: 'intermitente-izq', nombre: 'Intermitente trasero izquierdo', circulo: [172, 465, 42] },
  { id: 'intermitente-der', nombre: 'Intermitente trasero derecho', circulo: [522, 463, 42] },
  { id: 'tablero', nombre: 'Tablero / instrumentos', pts: '275,150 425,150 430,215 270,215' },
  { id: 'manillar-izq', nombre: 'Manillar y mandos izquierdos', pts: '52,180 218,175 222,237 58,242' },
  { id: 'manillar-der', nombre: 'Manillar y mandos derechos', pts: '482,175 648,180 642,242 478,237' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', pts: '52,48 162,58 222,150 196,166 58,118' },
  { id: 'espejo-der', nombre: 'Espejo derecho', pts: '538,58 648,48 642,118 504,166 478,150' },
];
const MOTO_LADO_DER = MOTO_LADO.map(p => p.circulo ? { ...p, circulo: [1200 - p.circulo[0], p.circulo[1], p.circulo[2]] } : { ...p, pts: espejarPts(p.pts, 1200) });

export const VISTAS_MOTO = [
  { id: 'moto-frente', nombre: 'Frente', img: 'img/moto/frente.jpg', ancho: 700, alto: 1078, piezas: MOTO_FRENTE, etiquetas: ['Der.', 'Izq.'] },
  { id: 'moto-izquierda', nombre: 'Lado izquierdo', img: 'img/moto/lado.jpg', ancho: 1200, alto: 790, piezas: MOTO_LADO },
  { id: 'moto-derecha', nombre: 'Lado derecho', img: 'img/moto/lado-der.jpg', ancho: 1200, alto: 790, piezas: MOTO_LADO_DER },
  { id: 'moto-atras', nombre: 'Atrás', img: 'img/moto/atras.jpg', ancho: 700, alto: 1214, piezas: MOTO_ATRAS, etiquetas: ['Izq.', 'Der.'] },
];

// Tipos de vehículo que atiende el taller. La orden guarda el suyo en o.vehiculo.tipo ('auto' si no dice nada).
export const TIPOS_VEHICULO = [{ id: 'auto', nombre: 'Auto' }, { id: 'moto', nombre: 'Moto' }];
export const TODAS_LAS_VISTAS = [...VISTAS_AUTO, ...VISTAS_MOTO];
export const vistasDe = tipo => (tipo === 'moto' ? VISTAS_MOTO : VISTAS_AUTO);
const vistaPorId = id => TODAS_LAS_VISTAS.find(x => x.id === id);

const radioMarca = v => Math.round(Math.max(v.ancho, v.alto) * 0.02);

// SVG interactivo de una vista: ilustración de fondo + zonas tocables + marcas numeradas
export function svgVista(vista, danos, { numeros = null, resaltar = null } = {}) {
  const v = vistaPorId(vista);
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v.ancho} ${v.alto}" class="esquema-auto" data-vista="${v.id}" role="img" aria-label="Vehículo: ${esc(v.nombre)}">
    <image href="${v.img}" x="0" y="0" width="${v.ancho}" height="${v.alto}" pointer-events="none"/>${zonas}${etq}${marcas}</svg>`;
}

function nombrePieza(vista, zona) {
  const v = vistaPorId(vista);
  return v?.piezas.find(p => p.id === zona)?.nombre || 'Carrocería';
}

export function numerarDanos(danos) {
  const orden = TODAS_LAS_VISTAS.map(v => v.id);
  const lista = [...danos].sort((a, b) => orden.indexOf(a.vista) - orden.indexOf(b.vista) || (a.creado || '').localeCompare(b.creado || ''));
  return { lista, numeros: new Map(lista.map((d, i) => [d.id, i + 1])) };
}

export function textoDano(d) {
  const t = TIPOS_DANO.find(x => x.id === d.tipo);
  return `${d.pieza} (${vistaPorId(d.vista)?.nombre.toLowerCase()}): ${t?.nombre || 'Daño'}${d.nota ? ' · ' + d.nota : ''}`;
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
  const v = vistaPorId(vista);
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
  const vistas = vistasDe(o.vehiculo?.tipo);
  let vista = vistas[0].id;

  cont.innerHTML = `
    <div class="campo"><label>Daños del vehículo</label>
      <p class="muted ayuda-gestos">Dibuja con el dedo sobre la pieza: una <b>raya</b> = rayón · una <b>X</b> = abolladura. O <b>toca</b> la pieza para elegir otro tipo de daño.</p>
      <div class="segmentos" id="vistas-auto" role="tablist" aria-label="Vista del vehículo">
        ${vistas.map(v => `<label><input type="radio" name="vista-auto" value="${v.id}" ${v.id === vista ? 'checked' : ''}><span>${v.nombre} <b class="cuenta-vista" data-cuenta="${v.id}"></b></span></label>`).join('')}
      </div>
      <div class="esquema-caja" id="esquema"></div>
      <div class="dano-rapido" id="dano-rapido" hidden></div>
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
    for (const v of vistas) {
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
          <label class="btn btn-chico">${ico('imagen')} Desde galería<input type="file" accept="image/*" class="oculto" id="d-galeria"></label>
          <span class="muted" id="d-foto-estado">${d.fotoId ? 'Tiene foto' : ''}</span>
        </div>
        <div class="acciones">
          <button class="btn btn-rojo" type="submit">${nuevo ? 'Marcar daño' : 'Guardar'}</button>
          ${nuevo ? '' : '<button class="btn" type="button" id="d-borrar">Quitar marca</button>'}
        </div>
      </form>`, { onCerrar: () => pintar() });
    let fotoNueva = null;
    for (const inp of m.querySelectorAll('#d-foto, #d-galeria')) inp.addEventListener('change', async ev => {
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
      if (fotoNueva) await guardarFotoDano(d, fotoNueva);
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

  // ---------- Marcar dibujando con el dedo: una raya = rayón; una X (dos rayas que se cruzan) = abolladura ----------
  // Un círculo también se toma como abolladura. Cualquier otro dibujo abre la ventana para elegir a mano.
  const rapido = cont.querySelector('#dano-rapido');
  const aSvg = (x, y) => { const svg = caja.querySelector('svg'); const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const guardarFotoDano = async (d, datos) => {
    const tipoNombre = TIPOS_DANO.find(t => t.id === d.tipo)?.nombre || 'Daño';
    const f = await db.guardar('fotos', { ordenId: o.id, datos, fecha: new Date().toISOString(), etapa: o.etapa, nota: `${d.pieza}: ${tipoNombre}` });
    d.fotoId = f.id;
    alCambiarFotos?.();
  };
  // Barra bajo el dibujo con lo recién marcado: foto del daño al tiro, o cambiarlo si no era eso
  const mostrarRapido = d => {
    const tipoNombre = TIPOS_DANO.find(t => t.id === d.tipo)?.nombre || 'Daño';
    rapido.hidden = false;
    rapido.innerHTML = `<span>✓ <b>${esc(tipoNombre)}</b> en ${esc(d.pieza)}${d.fotoId ? ' · con foto' : ''}</span>
      <span class="acciones">
        <label class="btn btn-negro btn-chico">${ico('camara')} ${d.fotoId ? 'Cambiar foto' : 'Foto del daño'}<input type="file" accept="image/*" capture="environment" class="oculto"></label>
        <label class="btn btn-chico">${ico('imagen')} Desde galería<input type="file" accept="image/*" class="oculto"></label>
        <button class="btn btn-chico" type="button" data-cambiar>Cambiar o quitar</button>
      </span>`;
    for (const inp of rapido.querySelectorAll('input')) inp.addEventListener('change', async ev => {
      const archivo = ev.target.files[0];
      if (!archivo) return;
      try { await guardarFotoDano(d, await comprimirFoto(archivo)); await guardar(); pintar(); mostrarRapido(d); aviso('Foto del daño guardada'); }
      catch { aviso('No se pudo leer la foto', 'error'); }
    });
    rapido.querySelector('[data-cambiar]').addEventListener('click', () => { rapido.hidden = true; editar(d); });
  };

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const largo = t => t.reduce((s, p, i) => s + (i ? dist(p, t[i - 1]) : 0), 0);
  const marco = t => { const xs = t.map(p => p.x), ys = t.map(p => p.y); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x0, x1, y0, y1, an: x1 - x0, al: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  const esCirculo = t => { const m = marco(t), d = Math.max(m.an, m.al); return d >= 24 && Math.min(m.an, m.al) > 0.4 * d && dist(t[0], t.at(-1)) < 0.5 * d && largo(t) > 2.2 * d; };
  const seTocan = (a, b) => { const m = marco(a), n = marco(b), g = 12; return m.x0 - g <= n.x1 && n.x0 - g <= m.x1 && m.y0 - g <= n.y1 && n.y0 - g <= m.y1; };
  const esRaya = t => dist(t[0], t.at(-1)) >= 18 && largo(t) < 1.4 * dist(t[0], t.at(-1));

  let trazos = [], trazo = null, modo = null, espera = null, saltarClick = false;
  const borrarTrazos = () => { caja.querySelectorAll('.trazo').forEach(n => n.remove()); };
  const dibujarTrazo = t => {
    const svg = caja.querySelector('svg');
    let linea = svg.querySelector('.trazo[data-vivo]');
    if (!linea) {
      linea = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      linea.setAttribute('class', 'trazo'); linea.setAttribute('data-vivo', '');
      linea.setAttribute('stroke-width', radioMarca(vistaPorId(vista)) * 0.3);
      svg.appendChild(linea);
    }
    linea.setAttribute('points', t.map(p => { const q = aSvg(p.x, p.y); return `${Math.round(q.x)},${Math.round(q.y)}`; }).join(' '));
  };
  const resolver = async () => {
    clearTimeout(espera);
    const ts = trazos; trazos = [];
    if (!ts.length) return;
    let tipo = null;
    if (ts.length === 1 && esCirculo(ts[0])) tipo = 'abolladura';
    else if (ts.length === 1 && esRaya(ts[0])) tipo = 'rayon';
    else if (ts.length === 2 && ts.every(esRaya)) tipo = 'abolladura';
    const m = marco(ts.flat());
    // La pieza que quedó al centro de lo dibujado
    const zona = document.elementsFromPoint(m.cx, m.cy).find(n => n.matches?.('[data-zona]') && caja.contains(n));
    if (!zona) { pintar(); aviso('Dibuja sobre una pieza del vehículo'); return; }
    const p = aSvg(m.cx, m.cy);
    const nueva = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      vista, zona: zona.dataset.zona, pieza: nombrePieza(vista, zona.dataset.zona),
      x: Math.round(p.x), y: Math.round(p.y), creado: new Date().toISOString(),
    };
    if (!tipo) { pintar(nueva); editar(nueva, true); return; }   // no se entendió el dibujo: se elige a mano
    nueva.tipo = tipo; nueva.nota = '';
    o.recepcion.danos.push(nueva);
    await guardar();
    pintar(); mostrarRapido(nueva);
  };
  caja.addEventListener('pointerdown', ev => {
    if (!ev.target.closest('svg') || ev.target.closest('[data-marca]') || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    clearTimeout(espera);
    trazo = [{ x: ev.clientX, y: ev.clientY }];
    modo = 'indeciso'; saltarClick = false;
    caja.querySelector('.trazo[data-vivo]')?.removeAttribute('data-vivo');
  });
  caja.addEventListener('pointermove', ev => {
    if (!trazo) return;
    const antes = trazo.at(-1), p = { x: ev.clientX, y: ev.clientY };
    if (modo === 'bajar') { window.scrollBy(0, antes.y - p.y); trazo = [p]; return; }
    trazo.push(p);
    if (modo === 'indeciso' && largo(trazo) > 40) {
      // Con el dedo, un movimiento recto hacia arriba o abajo es para moverse por la pantalla, no un daño
      const recto = Math.max(...trazo.map(q => Math.abs(q.x - trazo[0].x))) < 12;
      if (ev.pointerType !== 'mouse' && recto && !trazos.length) { modo = 'bajar'; borrarTrazos(); window.scrollBy(0, trazo[0].y - p.y); trazo = [p]; return; }
      modo = 'dibujo';
    }
    if (largo(trazo) > 10) dibujarTrazo(trazo);
  });
  const soltar = ev => {
    if (!trazo) return;
    const t = trazo, m = modo; trazo = null; modo = null;
    if (m === 'bajar' || ev.type === 'pointercancel') { borrarTrazos(); trazos = []; return; }
    if (largo(t) <= 10) { if (trazos.length) espera = setTimeout(resolver, 650); return; }   // fue un toque: lo maneja el "click"
    saltarClick = true;
    setTimeout(() => { saltarClick = false; }, 400);
    // Una segunda raya lejos de la primera no es una X: son dos rayones seguidos. Se guarda el primero y se sigue con este.
    if (trazos.length === 1 && !seTocan(trazos[0], t)) {
      clearTimeout(espera);
      resolver().then(() => { trazos.push(t); espera = setTimeout(resolver, 650); });
      return;
    }
    trazos.push(t);
    // Un círculo o la segunda raya de la X se resuelven al tiro; con una sola raya se espera un momento por la segunda
    if (trazos.length >= 2 || esCirculo(t)) resolver(); else espera = setTimeout(resolver, 650);
  };
  caja.addEventListener('pointerup', soltar);
  caja.addEventListener('pointercancel', soltar);

  // Tocar el dibujo: sobre una marca la edita; sobre una pieza crea una marca nueva en ese punto
  caja.addEventListener('click', ev => {
    if (saltarClick) { saltarClick = false; return; }
    rapido.hidden = true;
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
  cont.querySelector('#vistas-auto').addEventListener('change', ev => { vista = ev.target.value; rapido.hidden = true; pintar(); });
  pintar();
}
