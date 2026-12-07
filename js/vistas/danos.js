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

// Piezas de cada vista: sedán moderno (perfil bajo, parabrisas inclinado, techo tipo fastback, llantas grandes).
// Coordenadas en el sistema de cada dibujo (viewBox).
const LADO = [
  { id: 'techo-lado', nombre: 'Techo (costado)', d: 'M118,118 C140,98 158,82 176,72 C190,66 206,64 228,64 L256,64 C276,65 290,72 304,86 L344,114 L300,110 C290,94 278,80 258,78 L196,78 C184,79 172,84 160,94 L130,116Z' },
  { id: 'vidrio-del', nombre: 'Vidrio puerta delantera', d: 'M134,114 L162,94 C172,86 184,81 196,80 L206,80 L206,112Z', vidrio: true },
  { id: 'vidrio-tras', nombre: 'Vidrio puerta trasera', d: 'M212,80 L256,80 C274,82 286,94 296,110 L212,112Z', vidrio: true },
  { id: 'parachoque-del', nombre: 'Parachoque delantero (lado)', d: 'M12,156 C12,142 20,134 34,130 L62,125 L66,174 L24,174 C16,174 12,168 12,162Z' },
  { id: 'guardabarro-del', nombre: 'Guardabarro delantero', d: 'M62,125 C84,121 104,118 122,116 L126,174 L66,174Z' },
  { id: 'puerta-del', nombre: 'Puerta delantera', d: 'M122,116 L208,113 L208,174 L126,174Z' },
  { id: 'puerta-tras', nombre: 'Puerta trasera', d: 'M208,113 L298,111 L292,174 L208,174Z' },
  { id: 'guardabarro-tras', nombre: 'Guardabarro trasero', d: 'M298,111 L344,114 L346,174 L292,174Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero (lado)', d: 'M344,114 L376,118 C386,120 390,128 390,138 L390,162 C390,170 384,174 376,174 L346,174Z' },
  { id: 'espejo', nombre: 'Espejo lateral', d: 'M130,108 C134,100 144,98 152,100 L154,108 C148,112 138,113 130,112Z' },
  { id: 'rueda-del', nombre: 'Rueda / llanta delantera', circulo: [92, 172, 28], llanta: true },
  { id: 'rueda-tras', nombre: 'Rueda / llanta trasera', circulo: [316, 172, 28], llanta: true },
];
// Detalles de diseño (no se tocan): focos LED, manillas, línea de cintura y faldón
const LADO_DETALLES = c => `
  <path d="M16,140 C28,134 44,131 60,130" fill="none" stroke="${c.borde}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <path d="M372,122 L389,126" fill="none" stroke="#e10600" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>
  <path d="M66,136 L344,128" fill="none" stroke="${c.borde}" stroke-width="1" opacity=".35"/>
  <path d="M126,170 L292,170" fill="none" stroke="${c.borde}" stroke-width="1" opacity=".3"/>
  <rect x="180" y="128" width="16" height="3.5" rx="1.75" fill="${c.borde}" opacity=".55"/>
  <rect x="268" y="127" width="16" height="3.5" rx="1.75" fill="${c.borde}" opacity=".55"/>`;

const FRENTE = [
  { id: 'techo', nombre: 'Techo', d: 'M104,42 C130,38 170,38 196,42 L208,58 L92,58Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M92,58 L208,58 L240,102 L60,102Z', vidrio: true },
  { id: 'capo', nombre: 'Capó', d: 'M60,102 L240,102 C252,110 258,118 262,126 L38,126 C42,118 48,110 60,102Z' },
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M34,126 L266,126 C272,140 274,160 272,182 C271,192 264,198 254,198 L46,198 C36,198 29,192 28,182 C26,160 28,140 34,126Z' },
  { id: 'parrilla', nombre: 'Parrilla', d: 'M102,140 L198,140 C204,152 206,164 202,176 L98,176 C94,164 96,152 102,140Z' },
  { id: 'foco-del-izq', nombre: 'Foco delantero izquierdo', d: 'M38,130 L106,136 L102,146 C80,146 58,143 42,138Z', vidrio: true },
  { id: 'foco-del-der', nombre: 'Foco delantero derecho', d: 'M262,130 L194,136 L198,146 C220,146 242,143 258,138Z', vidrio: true },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M28,92 C34,88 50,88 60,94 L58,108 C48,110 36,108 30,104Z' },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M272,92 C266,88 250,88 240,94 L242,108 C252,110 264,108 270,104Z' },
  { id: 'rueda-del-izq', nombre: 'Rueda delantera izquierda', rect: [46, 196, 34, 28] },
  { id: 'rueda-del-der', nombre: 'Rueda delantera derecha', rect: [220, 196, 34, 28] },
];
const FRENTE_DETALLES = c => `
  <path d="M106,150 L194,150 M104,160 L196,160 M104,169 L196,169" stroke="${c.borde}" stroke-width="1" opacity=".45"/>
  <rect x="124" y="182" width="52" height="11" rx="2" fill="#fff" stroke="${c.borde}" stroke-width="1" opacity=".9"/>
  <path d="M44,135 L100,140 M256,135 L200,140" stroke="#29b6f6" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;

const ATRAS = [
  { id: 'techo', nombre: 'Techo', d: 'M104,42 C130,38 170,38 196,42 L208,58 L92,58Z' },
  { id: 'luneta', nombre: 'Luneta (vidrio trasero)', d: 'M92,58 L208,58 L234,96 L66,96Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero', d: 'M66,96 L234,96 C246,104 254,114 258,126 L42,126 C46,114 54,104 66,96Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M34,126 L266,126 C272,140 274,160 272,182 C271,192 264,198 254,198 L46,198 C36,198 29,192 28,182 C26,160 28,140 34,126Z' },
  { id: 'foco-tras-izq', nombre: 'Foco trasero izquierdo', d: 'M38,118 L112,124 L110,136 C86,136 60,133 40,128Z', vidrio: true },
  { id: 'foco-tras-der', nombre: 'Foco trasero derecho', d: 'M262,118 L188,124 L190,136 C214,136 240,133 260,128Z', vidrio: true },
  { id: 'rueda-tras-izq', nombre: 'Rueda trasera izquierda', rect: [46, 196, 34, 28] },
  { id: 'rueda-tras-der', nombre: 'Rueda trasera derecha', rect: [220, 196, 34, 28] },
];
const ATRAS_DETALLES = c => `
  <path d="M112,130 L188,130" stroke="#e10600" stroke-width="3" stroke-linecap="round" opacity=".75"/>
  <path d="M44,124 L106,129 M256,124 L194,129" stroke="#e10600" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
  <rect x="124" y="150" width="52" height="13" rx="2" fill="#fff" stroke="${c.borde}" stroke-width="1" opacity=".9"/>
  <path d="M70,186 L104,186 M196,186 L230,186" stroke="${c.borde}" stroke-width="1.2" opacity=".45"/>`;

const TECHO = [
  { id: 'parachoque-del', nombre: 'Parachoque delantero', d: 'M58,40 C80,22 160,22 182,40 L192,58 L48,58Z' },
  { id: 'capo', nombre: 'Capó', d: 'M48,58 L192,58 C196,90 198,112 196,134 L44,134 C42,112 44,90 48,58Z' },
  { id: 'parabrisas', nombre: 'Parabrisas', d: 'M46,134 L194,134 L178,190 L62,190Z', vidrio: true },
  { id: 'techo', nombre: 'Techo', d: 'M62,190 L178,190 C182,226 182,256 176,280 L64,280 C58,256 58,226 62,190Z' },
  { id: 'luneta', nombre: 'Luneta', d: 'M64,280 L176,280 L188,330 L52,330Z', vidrio: true },
  { id: 'maletero', nombre: 'Maletero', d: 'M52,330 L188,330 C190,352 190,374 188,392 L52,392 C50,374 50,352 52,330Z' },
  { id: 'parachoque-tras', nombre: 'Parachoque trasero', d: 'M52,392 L188,392 L184,410 C164,424 76,424 56,410Z' },
  { id: 'lado-izq', nombre: 'Costado izquierdo', d: 'M36,66 L46,58 C40,120 40,330 50,398 L38,392 C30,320 30,130 36,66Z' },
  { id: 'lado-der', nombre: 'Costado derecho', d: 'M204,66 L194,58 C200,120 200,330 190,398 L202,392 C210,320 210,130 204,66Z' },
  { id: 'espejo-izq', nombre: 'Espejo izquierdo', d: 'M36,148 C26,144 16,146 12,152 L16,162 C24,162 32,160 36,158Z' },
  { id: 'espejo-der', nombre: 'Espejo derecho', d: 'M204,148 C214,144 224,146 228,152 L224,162 C216,162 208,160 204,158Z' },
];
const TECHO_DETALLES = c => `
  <path d="M60,46 L92,40 M180,46 L148,40" stroke="#29b6f6" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
  <path d="M60,404 L180,404" stroke="#e10600" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;

export const VISTAS_AUTO = [
  { id: 'frente', nombre: 'Frente', ancho: 300, alto: 236, piezas: FRENTE, detalles: FRENTE_DETALLES },
  { id: 'izquierda', nombre: 'Lado izquierdo', ancho: 400, alto: 210, piezas: LADO, detalles: LADO_DETALLES },
  { id: 'derecha', nombre: 'Lado derecho', ancho: 400, alto: 210, piezas: LADO, detalles: LADO_DETALLES, espejo: true },
  { id: 'atras', nombre: 'Atrás', ancho: 300, alto: 236, piezas: ATRAS, detalles: ATRAS_DETALLES },
  { id: 'techo', nombre: 'Techo', ancho: 240, alto: 440, piezas: TECHO, detalles: TECHO_DETALLES },
];

const COLORES_PANTALLA = { cuerpo: 'rgb(var(--tinta-rgb) / .06)', vidrio: 'rgb(41 182 246 / .22)', borde: 'var(--gris-600)', rueda: '#2b2d33', llanta: '#c9ced6', marca: '#e10600', texto: '#fff', etiqueta: 'var(--gris-600)' };
const COLORES_PDF = { cuerpo: '#f1f3f6', vidrio: '#d6ecfa', borde: '#4b5563', rueda: '#2b2d33', llanta: '#c9ced6', marca: '#e10600', texto: '#ffffff', etiqueta: '#6b7280' };

function forma(p, c, conZona) {
  const relleno = p.circulo || p.rect ? c.rueda : p.vidrio ? c.vidrio : c.cuerpo;
  const attrs = `fill="${relleno}" stroke="${c.borde}" stroke-width="1.6" stroke-linejoin="round"${conZona ? ` data-zona="${p.id}" class="zona"` : ''}`;
  if (p.circulo) {
    const [cx, cy, r] = p.circulo;
    // Llanta de aleación: aro claro y 5 rayos
    const rayos = Array.from({ length: 5 }, (_, i) => {
      const a = (i * 72 - 90) * Math.PI / 180;
      return `M${cx + Math.cos(a) * r * 0.2},${cy + Math.sin(a) * r * 0.2} L${cx + Math.cos(a) * r * 0.58},${cy + Math.sin(a) * r * 0.58}`;
    }).join(' ');
    return `<circle cx="${cx}" cy="${cy}" r="${r}" ${attrs}/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.64}" fill="${c.llanta}" stroke="${c.borde}" stroke-width="1.2" pointer-events="none"/>
      <path d="${rayos}" stroke="${c.borde}" stroke-width="3.2" stroke-linecap="round" pointer-events="none" opacity=".75"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.14}" fill="${c.borde}" pointer-events="none"/>`;
  }
  if (p.rect) return `<rect x="${p.rect[0]}" y="${p.rect[1]}" width="${p.rect[2]}" height="${p.rect[3]}" rx="6" ${attrs}/>`;
  return `<path d="${p.d}" ${attrs}/>`;
}

// SVG de una vista con sus marcas. numeros: mapa id de marca → número que se muestra
export function svgVista(vista, danos, { pdf = false, numeros = null } = {}) {
  const v = VISTAS_AUTO.find(x => x.id === vista);
  const c = pdf ? COLORES_PDF : COLORES_PANTALLA;
  const piezas = v.piezas.map(p => forma(p, c, !pdf)).join('') + `<g pointer-events="none">${v.detalles ? v.detalles(c) : ''}</g>`;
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
