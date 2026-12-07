// Esquema del vehículo en 5 vistas (frente, lados, atrás, techo) para marcar daños al recibirlo.
// Se toca con el dedo el punto exacto del daño: queda una marca numerada ahí y se elige el tipo. Sale en el PDF.
// Ilustración: sedán moderno plateado (capó largo, parabrisas inclinado, techo fastback, llantas de 10 rayos).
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

// Colores de la ilustración (iguales en pantalla y PDF: es un dibujo, no parte del tema)
const C = {
  borde: '#4a5361', linea: '#6b7584',
  cuerpo1: '#fbfcfd', cuerpo2: '#dfe4ea', cuerpo3: '#b9c2cd',
  vidrio1: '#a9cbe6', vidrio2: '#4c6b8a', vidrio3: '#2c3e52',
  neumatico: '#1c1f24', llanta1: '#eef1f5', llanta2: '#9aa3ae', buje: '#3a414b',
  led: '#e8f6ff', ledBorde: '#7fb8dc', rojo: '#d90f0f', sombra: '#000',
  marca: '#e10600',
};

// Degradados de cada dibujo (ids con prefijo de la vista para no chocar)
function defs(p) {
  return `<defs>
    <linearGradient id="${p}-pintura" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.cuerpo1}"/><stop offset=".55" stop-color="${C.cuerpo2}"/><stop offset="1" stop-color="${C.cuerpo3}"/>
    </linearGradient>
    <linearGradient id="${p}-vidrio" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.vidrio1}"/><stop offset=".55" stop-color="${C.vidrio2}"/><stop offset="1" stop-color="${C.vidrio3}"/>
    </linearGradient>
    <radialGradient id="${p}-llanta" cx=".4" cy=".35" r=".75">
      <stop offset="0" stop-color="${C.llanta1}"/><stop offset="1" stop-color="${C.llanta2}"/>
    </radialGradient>
    <radialGradient id="${p}-sombra" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${C.sombra}" stop-opacity=".28"/><stop offset="1" stop-color="${C.sombra}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

// Rueda de perfil con llanta de aleación de 10 rayos
function rueda(cx, cy, r, p) {
  const rayos = Array.from({ length: 10 }, (_, i) => {
    const a = (i * 36 - 90) * Math.PI / 180, b = a + 0.16;
    const r1 = r * 0.24, r2 = r * 0.62;
    return `M${(cx + Math.cos(a) * r1).toFixed(1)},${(cy + Math.sin(a) * r1).toFixed(1)} L${(cx + Math.cos(a) * r2).toFixed(1)},${(cy + Math.sin(a) * r2).toFixed(1)} L${(cx + Math.cos(b) * r2).toFixed(1)},${(cy + Math.sin(b) * r2).toFixed(1)}Z`;
  }).join(' ');
  return `<g pointer-events="none">
    <circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="url(#${p}-llanta)" stroke="${C.buje}" stroke-width="1"/>
    <path d="${rayos}" fill="${C.buje}" opacity=".55"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="url(#${p}-llanta)" stroke="${C.buje}" stroke-width="1"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.08}" fill="${C.buje}"/>
  </g>`;
}

// ---------- LADO (auto mirando a la izquierda) · viewBox 480 x 200 ----------
const LADO = [
  { id: 'techo-lado', nombre: 'Techo (costado)', d: 'M172,101 C196,86 222,70 248,62 C270,56 318,56 346,62 C372,70 398,86 414,98 L388,97 C376,86 358,73 340,68 C326,65 308,64 288,64 L288,99 L282,99 L280,64 C268,64 258,65 250,67 C226,73 204,86 184,100Z' },
  { id: 'vidrio-del', nombre: 'Vidrio puerta delantera', d: 'M186,100 C205,87 227,74 250,68 C259,66 268,65 278,65 L280,100Z', vidrio: true },
  { id: 'vidrio-tras', nombre: 'Vidrio puerta trasera', d: 'M290,65 C309,65 326,66 339,69 C357,74 374,86 386,97 L290,99Z', vidrio: true },
  { id: 'parachoque-del', nombre: 'Parachoque delantero (lado)', d: 'M30,150 C22,148 19,139 23,130 L28,123 C36,117 52,114 70,112 L74,153 L40,153 C34,153 30,152 30,150Z' },
  { id: 'guardabarro-del', nombre: 'Guardabarro delantero', d: 'M70,112 L172,101 L180,101 L180,153 L146,153 A34,34 0 0 0 78,153 L74,153Z' },
  { id: 'puerta-del', nombre: 'Puerta delantera', d: 'M180,101 L282,100 L280,153 L180,153Z' },
  { id: 'puerta-tras', nombre: 'Puerta trasera', d: 'M282,100 L374,98 L368,120 C352,124 336,136 330,153 L280,153Z' },
  { id: 'guardabarro-tras', nombre: 'Guardabarro trasero', d: 'M374,98 L414,98 L440,102 C452,104 458,110 458,118 L456,132 L420,134 C410,134 404,141 398,153 L396,153 A34,34 0 0 0 330,153 C336,136 352,124 368,120Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero (lado)', d: 'M456,132 L456,140 C455,148 450,152 440,153 L398,153 C404,141 410,134 420,134Z' },
  { id: 'espejo', nombre: 'Espejo lateral', d: 'M188,97 C191,89 202,86 211,88 L213,97 C205,101 195,102 188,101Z' },
  { id: 'rueda-del', nombre: 'Rueda / llanta delantera', circulo: [112, 158, 29] },
  { id: 'rueda-tras', nombre: 'Rueda / llanta trasera', circulo: [362, 158, 29] },
];
const LADO_FONDO = p => `<ellipse cx="240" cy="186" rx="232" ry="9" fill="url(#${p}-sombra)"/>`;
const LADO_DETALLES = p => `
  <path d="M28,128 C40,121 58,117 78,116 L77,122 C60,123 43,127 31,133Z" fill="${C.led}" stroke="${C.ledBorde}" stroke-width="1"/>
  <path d="M440,105 C450,107 456,112 457,119 L438,117Z" fill="${C.rojo}" opacity=".9"/>
  <path d="M78,121 C170,110 300,105 452,110" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/>
  <path d="M80,124 C170,113 300,108 452,113" fill="none" stroke="${C.linea}" stroke-width=".8" opacity=".55"/>
  <path d="M186,101 L388,98" fill="none" stroke="${C.borde}" stroke-width="1.6"/>
  <path d="M150,147 L326,147" fill="none" stroke="${C.linea}" stroke-width="1" opacity=".5"/>
  <rect x="246" y="110" width="20" height="4" rx="2" fill="${C.linea}"/>
  <rect x="344" y="109" width="18" height="4" rx="2" fill="${C.linea}"/>
  <path d="M262,61 C290,57 320,58 342,64" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/>
  <path d="M200,95 C222,80 240,72 258,69" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>
  ${rueda(112, 158, 29, p)}${rueda(362, 158, 29, p)}`;

// ---------- FRENTE · viewBox 300 x 220 (izquierda del dibujo = lado derecho del auto) ----------
const FRENTE = [
  { id: 'techo', nombre: 'Techo', d: 'M108,40 C130,35 170,35 192,40 L201,53 L99,53Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M99,53 L201,53 C212,66 222,80 230,94 L70,94 C78,80 88,66 99,53Z', vidrio: true },
  { id: 'capo', nombre: 'Capó', d: 'M70,94 L230,94 C246,100 258,108 266,118 L34,118 C42,108 54,100 70,94Z' },
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M34,118 L266,118 C272,128 274,150 272,172 C271,184 264,190 252,190 L48,190 C36,190 29,184 28,172 C26,150 28,128 34,118Z' },
  { id: 'parrilla', nombre: 'Parrilla', d: 'M98,148 L202,148 C209,158 211,170 207,181 L93,181 C89,170 91,158 98,148Z' },
  { id: 'foco-del-der', nombre: 'Foco delantero derecho', d: 'M36,122 L112,131 C110,138 105,142 96,142 C74,140 52,134 38,128Z', vidrio: true },
  { id: 'foco-del-izq', nombre: 'Foco delantero izquierdo', d: 'M264,122 L188,131 C190,138 195,142 204,142 C226,140 248,134 262,128Z', vidrio: true },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M22,84 C28,77 47,77 58,86 L58,99 C45,103 31,101 24,96Z' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M278,84 C272,77 253,77 242,86 L242,99 C255,103 269,101 276,96Z' },
  { id: 'rueda-del-der', nombre: 'Rueda delantera derecha', rect: [42, 186, 40, 24] },
  { id: 'rueda-del-izq', nombre: 'Rueda delantera izquierda', rect: [218, 186, 40, 24] },
];
const FRENTE_FONDO = p => `<ellipse cx="150" cy="210" rx="142" ry="8" fill="url(#${p}-sombra)"/>`;
const FRENTE_DETALLES = p => `
  <path d="M104,156 L196,156 M102,164 L198,164 M102,172 L198,172" stroke="${C.borde}" stroke-width="1.2" opacity=".5"/>
  <circle cx="150" cy="139" r="6" fill="none" stroke="${C.borde}" stroke-width="1.4"/>
  <path d="M42,127 L104,135 M258,127 L196,135" stroke="${C.ledBorde}" stroke-width="2.4" stroke-linecap="round"/>
  <rect x="124" y="184" width="52" height="0.1" fill="none"/>
  <path d="M46,176 L80,176 M220,176 L254,176" stroke="${C.borde}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
  <path d="M110,104 C130,100 170,100 190,104" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>
  <path d="M112,60 L150,90" stroke="#fff" stroke-width="3" opacity=".25"/>
  <rect x="122" y="160" width="56" height="0.1"/>`;

// ---------- ATRÁS · viewBox 300 x 220 (izquierda del dibujo = lado izquierdo del auto) ----------
const ATRAS = [
  { id: 'techo', nombre: 'Techo', d: 'M108,40 C130,35 170,35 192,40 L201,53 L99,53Z' },
  { id: 'luneta', nombre: 'Luneta (vidrio trasero)', d: 'M99,53 L201,53 C211,66 220,78 226,90 L74,90 C80,78 89,66 99,53Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero', d: 'M74,90 L226,90 C244,96 256,106 264,120 L36,120 C44,106 56,96 74,90Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M36,120 L264,120 C272,130 274,150 272,172 C271,184 264,190 252,190 L48,190 C36,190 29,184 28,172 C26,150 28,130 36,120Z' },
  { id: 'foco-tras-izq', nombre: 'Foco trasero izquierdo', d: 'M38,116 L116,121 L114,134 C90,134 62,131 40,126Z', vidrio: true },
  { id: 'foco-tras-der', nombre: 'Foco trasero derecho', d: 'M262,116 L184,121 L186,134 C210,134 238,131 260,126Z', vidrio: true },
  { id: 'rueda-tras-izq', nombre: 'Rueda trasera izquierda', rect: [42, 186, 40, 24] },
  { id: 'rueda-tras-der', nombre: 'Rueda trasera derecha', rect: [218, 186, 40, 24] },
];
const ATRAS_FONDO = FRENTE_FONDO;
const ATRAS_DETALLES = p => `
  <path d="M116,127 L184,127" stroke="${C.rojo}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M44,122 L110,127 M256,122 L190,127" stroke="${C.rojo}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M70,92 C120,86 180,86 230,92" fill="none" stroke="${C.borde}" stroke-width="1.6"/>
  <rect x="122" y="146" width="56" height="14" rx="2.5" fill="#fff" stroke="${C.borde}" stroke-width="1"/>
  <path d="M66,176 C74,174 86,174 94,176 M206,176 C214,174 226,174 234,176" stroke="${C.borde}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
  <path d="M112,62 L150,86" stroke="#fff" stroke-width="3" opacity=".25"/>`;

// ---------- TECHO (vista desde arriba, frente arriba) · viewBox 220 x 440 ----------
const TECHO = [
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M62,36 C78,20 142,20 158,36 L170,58 L50,58Z' },
  { id: 'capo', nombre: 'Capó', d: 'M50,58 L170,58 C176,90 178,114 176,136 L44,136 C42,114 44,90 50,58Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M46,136 L174,136 C170,156 166,172 160,188 L60,188 C54,172 50,156 46,136Z', vidrio: true },
  { id: 'techo', nombre: 'Techo', d: 'M60,188 L160,188 C164,222 164,256 160,286 L60,286 C56,256 56,222 60,188Z' },
  { id: 'luneta', nombre: 'Luneta', d: 'M60,286 L160,286 C166,304 170,322 172,340 L48,340 C50,322 54,304 60,286Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero', d: 'M48,340 L172,340 C174,360 174,380 170,396 L50,396 C46,380 46,360 48,340Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M50,396 L170,396 C166,410 156,420 140,424 L80,424 C64,420 54,410 50,396Z' },
  { id: 'lado-izq', nombre: 'Costado izquierdo', d: 'M34,72 C37,62 43,57 50,58 C42,110 40,330 50,396 C44,398 38,392 36,384 C28,300 28,150 34,72Z' },
  { id: 'lado-der', nombre: 'Costado derecho', d: 'M186,72 C183,62 177,57 170,58 C178,110 180,330 170,396 C176,398 182,392 184,384 C192,300 192,150 186,72Z' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M36,146 C26,142 14,144 10,152 L14,162 C22,162 30,160 36,158Z' },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M184,146 C194,142 206,144 210,152 L206,162 C198,162 190,160 184,158Z' },
];
const TECHO_FONDO = p => `
  <ellipse cx="110" cy="226" rx="104" ry="214" fill="url(#${p}-sombra)"/>
  <rect x="24" y="86" width="12" height="44" rx="5" fill="${C.neumatico}"/><rect x="184" y="86" width="12" height="44" rx="5" fill="${C.neumatico}"/>
  <rect x="24" y="318" width="12" height="44" rx="5" fill="${C.neumatico}"/><rect x="184" y="318" width="12" height="44" rx="5" fill="${C.neumatico}"/>`;
const TECHO_DETALLES = () => `
  <path d="M62,40 L92,34 M158,40 L128,34" stroke="${C.ledBorde}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M68,416 L152,416" stroke="${C.rojo}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M110,62 L110,132 M86,70 C84,96 84,118 86,132 M134,70 C136,96 136,118 134,132" stroke="${C.linea}" stroke-width="1" opacity=".5" fill="none"/>
  <path d="M76,200 C74,230 74,250 76,276" stroke="#fff" stroke-width="3" opacity=".55" fill="none"/>
  <path d="M70,146 L96,182" stroke="#fff" stroke-width="3" opacity=".25"/>`;

export const VISTAS_AUTO = [
  { id: 'frente', nombre: 'Frente', ancho: 300, alto: 220, piezas: FRENTE, fondo: FRENTE_FONDO, detalles: FRENTE_DETALLES },
  { id: 'izquierda', nombre: 'Lado izquierdo', ancho: 480, alto: 200, piezas: LADO, fondo: LADO_FONDO, detalles: LADO_DETALLES },
  { id: 'derecha', nombre: 'Lado derecho', ancho: 480, alto: 200, piezas: LADO, fondo: LADO_FONDO, detalles: LADO_DETALLES, espejo: true },
  { id: 'atras', nombre: 'Atrás', ancho: 300, alto: 220, piezas: ATRAS, fondo: ATRAS_FONDO, detalles: ATRAS_DETALLES },
  { id: 'techo', nombre: 'Techo', ancho: 220, alto: 440, piezas: TECHO, fondo: TECHO_FONDO, detalles: TECHO_DETALLES },
];

function forma(p, pref, conZona, resaltada) {
  const relleno = p.circulo || p.rect ? C.neumatico : p.vidrio ? `url(#${pref}-vidrio)` : `url(#${pref}-pintura)`;
  const attrs = `fill="${relleno}" stroke="${C.borde}" stroke-width="1.3" stroke-linejoin="round"${conZona ? ` data-zona="${p.id}" class="zona${resaltada ? ' zona-activa' : ''}"` : ''}`;
  if (p.circulo) return `<circle cx="${p.circulo[0]}" cy="${p.circulo[1]}" r="${p.circulo[2]}" ${attrs}/>`;
  if (p.rect) return `<rect x="${p.rect[0]}" y="${p.rect[1]}" width="${p.rect[2]}" height="${p.rect[3]}" rx="7" ${attrs}/>`;
  return `<path d="${p.d}" ${attrs}/>`;
}

// SVG de una vista con sus marcas. numeros: mapa id de marca → número; resaltar: id de pieza a destacar
export function svgVista(vista, danos, { pdf = false, numeros = null, resaltar = null } = {}) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  const pref = 'auto-' + vista + (pdf ? '-pdf' : '');
  const cuerpo = (v.fondo ? v.fondo(pref) : '') + v.piezas.map(p => forma(p, pref, !pdf, p.id === resaltar)).join('') +
    `<g pointer-events="none">${v.detalles ? v.detalles(pref) : ''}</g>`;
  const dibujo = v.espejo ? `<g transform="translate(${v.ancho},0) scale(-1,1)">${cuerpo}</g>` : cuerpo;
  const marcas = danos.filter(d => d.vista === vista).map(d => {
    const n = numeros ? numeros.get(d.id) : '';
    return `<g class="marca" data-marca="${d.id}" transform="translate(${d.x},${d.y})">
      <circle r="12" fill="${C.marca}" opacity=".25"/>
      <circle r="9" fill="${C.marca}" stroke="#fff" stroke-width="2.2"/>
      <text text-anchor="middle" dy="3.8" font-size="11" font-weight="700" font-family="Arial, sans-serif" fill="#fff">${n}</text></g>`;
  }).join('');
  const etq = pdf ? '#6b7280' : 'var(--gris-600)';
  const lados = vista === 'frente' || vista === 'atras'
    ? `<text x="10" y="${v.alto - 4}" font-size="11" font-family="Arial, sans-serif" fill="${etq}">${vista === 'frente' ? 'Der.' : 'Izq.'}</text><text x="${v.ancho - 10}" y="${v.alto - 4}" text-anchor="end" font-size="11" font-family="Arial, sans-serif" fill="${etq}">${vista === 'frente' ? 'Izq.' : 'Der.'}</text>`
    : vista === 'techo' ? `<text x="${v.ancho / 2}" y="12" text-anchor="middle" font-size="11" font-family="Arial, sans-serif" fill="${etq}">Adelante ▲</text>`
      : `<text x="${vista === 'izquierda' ? 10 : v.ancho - 10}" y="14" text-anchor="${vista === 'izquierda' ? 'start' : 'end'}" font-size="11" font-family="Arial, sans-serif" fill="${etq}">◀ Adelante</text>`.replace('◀ Adelante', vista === 'izquierda' ? '◀ Adelante' : 'Adelante ▶');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${v.ancho} ${v.alto}" width="${v.ancho}" height="${v.alto}" class="esquema-auto" role="img" aria-label="Vehículo: ${esc(v.nombre)}">${defs(pref)}${dibujo}${lados}${marcas}</svg>`;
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

  // provisional: marca nueva mientras se elige el tipo de daño (se ve en el punto tocado, con la pieza resaltada)
  const pintar = (provisional = null) => {
    const { lista: ordenados, numeros } = numerarDanos(o.recepcion.danos);
    const marcas = provisional ? [...o.recepcion.danos, provisional] : o.recepcion.danos;
    if (provisional) numeros.set(provisional.id, ordenados.length + 1);
    caja.innerHTML = svgVista(vista, marcas, { numeros, resaltar: provisional?.zona });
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
