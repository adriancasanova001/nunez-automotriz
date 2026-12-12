// Documentos PDF (orden de ingreso, presupuesto, orden de trabajo), mensajes al cliente y compartir.
// El PDF se arma en el mismo equipo con jsPDF: una hoja ordenada con logo, datos, fotos y firma.
import { db } from './db.js';
import { marcaTaller, hexARgb, logoParaDocumento } from './marca.js';
import { descargarFoto } from './nube.js';
import { etapa, totales, pesos, fecha } from './util.js';
import { TODAS_LAS_VISTAS, numerarDanos, textoDano, pngVista } from './vistas/danos.js';
import { bitacoraCliente, tipoBitacora } from './vistas/bitacora.js';

export const TIPOS_DOC = {
  ingreso: { titulo: 'Orden de ingreso', archivo: 'Orden-de-ingreso' },
  presupuesto: { titulo: 'Presupuesto', archivo: 'Presupuesto' },
  trabajo: { titulo: 'Orden de trabajo', archivo: 'Orden-de-trabajo' },
};

const CHEQUEOS = { rayones: 'Rayones', abolladuras: 'Abolladuras', vidrios: 'Vidrios trizados', luces: 'Luces malas', tablero: 'Testigos encendidos', radio: 'Radio / pantalla', repuesto: 'Rueda de repuesto', gata: 'Gata y llave', documentos: 'Documentos', espejos: 'Espejos dañados o faltantes', casco: 'Deja casco', maleta: 'Maleta / top case', herramientas: 'Herramientas' };

// Documento que corresponde según la etapa de la orden
export function documentoSugerido(o) {
  if (['ingreso', 'taller', 'diagnostico'].includes(o.etapa)) return 'ingreso';
  if (['terminado', 'facturado'].includes(o.etapa)) return 'trabajo';
  return (o.presupuesto?.items || []).length ? 'presupuesto' : 'ingreso';
}

// ---------- Mensaje al cliente con el saludo del asesor ----------
export function mensajeCliente(o, ctx, { asesor, tipoDoc, enlace, solicitados = [] } = {}) {
  const taller = marcaTaller(ctx.config).nombre;
  const c = o.cliente || {}, v = o.vehiculo || {};
  const nombre = (c.nombre || '').split(' ')[0];
  const auto = [v.marca, v.modelo].filter(Boolean).join(' ') || 'vehículo';
  const frases = {
    ingreso: 'ya ingresó a nuestro taller.',
    taller: 'ya ingresó a nuestro taller.',
    diagnostico: 'está en diagnóstico. Te avisamos apenas tengamos el resultado.',
    espera_aut: 'ya tiene diagnóstico y está esperando tu autorización para comenzar.',
    espera_rep: 'está esperando la llegada de repuestos.',
    cliente_rep: 'queda pendiente hasta que lleguen los repuestos; te avisamos para coordinar.',
    trabajos: 'ya está en reparación.',
    calidad: 'está en prueba de ruta y control de calidad.',
    terminado: '¡ya está listo! ✅ Pasó la prueba de ruta y el control de calidad, así que puedes venir a buscarlo cuando quieras.',
    facturado: 'ya fue entregado. ¡Gracias por preferirnos!',
  };
  const lineas = [
    `Hola${nombre ? ' ' + nombre : ''}, te saluda ${asesor ? asesor + ' de ' : ''}${taller}${asesor ? ', soy tu asesor de servicio' : ''}. 🚗`,
    '',
    `Tu ${auto} patente *${v.patente || ''}* (orden N° ${o.numero}) ${frases[o.etapa] || 'está en nuestro taller.'}`,
  ];
  const solicitado = solicitados.join(', ');
  if (['ingreso', 'taller', 'diagnostico'].includes(o.etapa) && (solicitado || o.motivo)) {
    lineas.push(`Trabajo solicitado: ${[solicitado, o.motivo].filter(Boolean).join(' · ')}.`);
  }
  if (o.diagnostico && !['ingreso', 'taller'].includes(o.etapa)) lineas.push('', `Diagnóstico: ${o.diagnostico}`);
  if (tipoDoc === 'presupuesto') {
    const t = totales(o, ctx.config);
    lineas.push('', `Te envío el presupuesto por *${pesos(t.total)}*${t.conIva ? ' (IVA incluido)' : ''}. ¿Nos confirmas si lo autorizas?`);
  } else if (tipoDoc === 'trabajo') {
    const t = totales(o, ctx.config);
    const pagado = (o.pagos || []).reduce((s, p) => s + (Number(p.monto) || 0), 0);
    const saldo = Math.max(0, t.total - pagado);
    lineas.push('', `Te envío la orden de trabajo con la cuenta: total *${pesos(t.total)}*${pagado ? `, abonado ${pesos(pagado)}, saldo por pagar *${pesos(saldo)}*` : ''}.`);
  } else if (tipoDoc === 'ingreso') {
    lineas.push('', 'Te envío la orden de ingreso con el detalle de la recepción de tu vehículo (kilometraje, combustible, estado y fotos).');
  }
  if (enlace) lineas.push('', `Puedes seguir el estado de tu vehículo${(o.presupuesto?.items || []).length ? ' y aprobar el presupuesto' : ''} aquí:`, enlace);
  lineas.push('', 'Cualquier consulta, quedo atento.');
  return lineas.join('\n');
}

// ---------- PDF ----------
let jsPDFmod = null;
async function cargarJsPDF() {
  if (!jsPDFmod) jsPDFmod = await import('../lib/jspdf.js');
  return jsPDFmod.jsPDF || jsPDFmod.default?.jsPDF || jsPDFmod.default;
}


// Recorta la foto al formato del recuadro (4:3, centrada) y la achica para que el PDF no pese demasiado
function reducir(dataUrl, anchoFinal = 900, proporcion = 4 / 3, calidad = 0.72) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      let sw = img.width, sh = img.height;
      if (sw / sh > proporcion) sw = sh * proporcion; else sh = sw / proporcion;
      const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
      const c = document.createElement('canvas');
      c.width = Math.min(anchoFinal, Math.round(sw)); c.height = Math.round(c.width / proporcion);
      c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      resolve({ datos: c.toDataURL('image/jpeg', calidad) });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function generarPDF(tipo, o, ctx) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const cfg = ctx.config || {};
  const [personal, servicios] = await Promise.all([db.todos('tecnicos'), db.todos('servicios')]);
  const asesor = personal.find(p => p.id === o.asesorId)?.nombre;
  const tecnico = personal.find(p => p.id === o.tecnicoId)?.nombre;
  const v = o.vehiculo || {}, c = o.cliente || {}, rec = o.recepcion || {};
  const marcaT = marcaTaller(cfg);
  const ROJO = hexARgb(marcaT.color), GRIS = [90, 98, 110], NEGRO = [17, 24, 39], LINEA = [225, 228, 233];
  const W = 210, M = 14, ANCHO = W - 2 * M;
  let y = M;

  const texto = (t, x, yy, { tam = 10, negrita = false, color = NEGRO, alinear = 'left', ancho } = {}) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(tam);
    doc.setTextColor(...color);
    const lineas = ancho ? doc.splitTextToSize(String(t ?? ''), ancho) : [String(t ?? '')];
    doc.text(lineas, x, yy, { align: alinear });
    return lineas.length * tam * 0.42;
  };
  const espacio = necesario => { if (y + necesario > 282) { doc.addPage(); y = M; } };
  const tituloSeccion = t => {
    espacio(14);
    y += 3;
    texto(t.toUpperCase(), M, y, { tam: 9, negrita: true, color: ROJO });
    doc.setDrawColor(...LINEA); doc.line(M, y + 1.5, W - M, y + 1.5);
    y += 6;
  };
  const filaDato = (etiqueta, valor, x, ancho) => {
    texto(etiqueta, x, y, { tam: 7.5, color: GRIS });
    return texto(valor || '—', x, y + 4, { tam: 10, ancho });
  };

  // --- Encabezado ---
  try {
    const logo = await logoParaDocumento(marcaT.logoDoc);
    const f = Math.min(46 / logo.ancho, 30 / logo.alto);   // cabe en 46 x 30 mm sin deformarse
    doc.addImage(logo.datos, 'JPEG', M, y - 2, logo.ancho * f, logo.alto * f);
  } catch { /* sin logo */ }
  texto(marcaT.nombre, W - M, y + 4, { tam: 14, negrita: true, alinear: 'right' });
  const datosTaller = [cfg.lema, cfg.rut && 'RUT ' + cfg.rut, cfg.direccion, cfg.telefono, cfg.correo].filter(Boolean);
  datosTaller.forEach((d, i) => texto(d, W - M, y + 10 + i * 4.3, { tam: 8.5, color: GRIS, alinear: 'right' }));
  y += 31;
  doc.setDrawColor(...ROJO); doc.setLineWidth(0.8); doc.line(M, y, W - M, y); doc.setLineWidth(0.2);
  y += 8;
  texto(`${TIPOS_DOC[tipo].titulo.toUpperCase()} N° ${o.numero}`, M, y, { tam: 15, negrita: true });
  texto(`Emitido: ${fecha(new Date().toISOString(), true)}`, W - M, y - 4, { tam: 8.5, color: GRIS, alinear: 'right' });
  texto(`Ingreso: ${fecha(o.creada, true)}`, W - M, y, { tam: 8.5, color: GRIS, alinear: 'right' });
  y += 5;
  texto(`Estado: ${etapa(o.etapa).nombre}${asesor ? '   ·   Asesor de servicio: ' + asesor : ''}${tecnico && tipo !== 'ingreso' ? '   ·   Técnico: ' + tecnico : ''}`, M, y, { tam: 9, color: GRIS });
  y += 4;

  // --- Cliente y vehículo ---
  tituloSeccion('Cliente y vehículo');
  const col = ANCHO / 3;
  filaDato('Cliente', c.nombre, M, col - 4);
  filaDato('Teléfono', c.telefono, M + col, col - 4);
  filaDato('RUT', c.rut, M + 2 * col, col - 4);
  y += 11;
  texto('Patente', M, y, { tam: 7.5, color: GRIS });
  texto(v.patente || '—', M, y + 6, { tam: 16, negrita: true });
  filaDato('Vehículo', [v.marca, v.modelo, v.anio].filter(Boolean).join(' '), M + col, col - 4);
  filaDato('Kilometraje', v.km ? Number(v.km).toLocaleString('es-CL') + ' km' : '', M + 2 * col, col - 4);
  y += 11;
  if (v.color || v.vin) {
    filaDato('Color', v.color, M, col - 4);
    filaDato('VIN / chasis', v.vin, M + col, 2 * col - 4);
    y += 11;
  }

  // --- Trabajo solicitado ---
  const solicitados = (o.servicios || []).map(id => servicios.find(s => s.id === id)?.nombre).filter(Boolean);
  if (solicitados.length || o.motivo) {
    tituloSeccion('Trabajo solicitado');
    if (solicitados.length) { y += texto(solicitados.join('  ·  '), M, y, { tam: 10.5, negrita: true, ancho: ANCHO }) + 1.5; }
    if (o.motivo) { y += texto(o.motivo, M, y, { tam: 10, ancho: ANCHO }) + 1; }
  }

  // --- Estado de recepción (orden de ingreso) ---
  if (tipo === 'ingreso') {
    tituloSeccion('Estado del vehículo al recibir');
    const marcados = Object.keys(CHEQUEOS).filter(k => rec[k]).map(k => CHEQUEOS[k]);
    filaDato('Combustible', rec.combustible, M, col - 4);
    filaDato('Observado al recibir', marcados.join(', ') || 'Sin observaciones', M + col, 2 * col - 4);
    y += 11;
    if (rec.objetos || rec.observaciones) {
      filaDato('Objetos de valor', rec.objetos, M, col - 4);
      const alto = filaDato('Observaciones', rec.observaciones, M + col, 2 * col - 4);
      y += Math.max(11, alto + 6);
    }

    // Daños marcados en el esquema del vehículo
    const danos = rec.danos || [];
    if (danos.length) {
      tituloSeccion(`Daños marcados (${danos.length})`);
      const { lista, numeros } = numerarDanos(danos);
      const vistas = TODAS_LAS_VISTAS.filter(v => danos.some(d => d.vista === v.id));
      // Con pocas vistas, dibujos más grandes para que se vean bien las marcas
      const pocas = vistas.length <= 2;
      const gap = 4, caja = Math.min(pocas ? 82 : 44, (ANCHO - gap * (vistas.length - 1)) / vistas.length), altoCaja = pocas ? 40 : 30;
      espacio(altoCaja + 8);
      for (let i = 0; i < vistas.length; i++) {
        const img = await pngVista(vistas[i].id, danos, numeros);
        if (!img) continue;
        const escala = Math.min(caja / img.ancho, altoCaja / img.alto);
        const w = img.ancho * escala, h = img.alto * escala;
        const x = M + i * (caja + gap);
        doc.addImage(img.datos, 'JPEG', x + (caja - w) / 2, y + (altoCaja - h) / 2, w, h);
        texto(vistas[i].nombre, x + caja / 2, y + altoCaja + 3.5, { tam: 7.5, color: GRIS, alinear: 'center' });
      }
      y += altoCaja + 8;
      for (const d of lista) {
        espacio(6);
        y += texto(`${numeros.get(d.id)}. ${textoDano(d)}`, M, y, { tam: 9, ancho: ANCHO }) + 1;
      }
      y += 1;
    }
  }

  // --- Diagnóstico ---
  // Bitácora: lo que se encontró en el taller y se marcó para mostrar al cliente
  const hallazgos = tipo !== 'ingreso' ? bitacoraCliente(o) : [];
  if (hallazgos.length) {
    tituloSeccion('Hallazgos en el taller');
    for (const b of hallazgos) {
      espacio(10);
      y += texto(`${fecha(b.fecha)} · ${tipoBitacora(b.tipo).nombre}: ${b.texto}`, M, y, { tam: 9.5, ancho: ANCHO }) + 1.5;
    }
  }
  if (o.diagnostico && tipo !== 'ingreso') {
    tituloSeccion('Diagnóstico');
    y += texto(o.diagnostico, M, y, { tam: 10, ancho: ANCHO }) + 1;
  }

  // --- Presupuesto / trabajos realizados ---
  const items = o.presupuesto?.items || [];
  if (tipo !== 'ingreso' && items.length) {
    tituloSeccion(tipo === 'trabajo' ? 'Trabajos realizados' : 'Detalle del presupuesto');
    const xs = [M, M + 100, M + 128, M + 153];
    doc.setFillColor(245, 246, 248); doc.rect(M, y - 4, ANCHO, 6.5, 'F');
    texto('Descripción', xs[0] + 1.5, y, { tam: 8, negrita: true, color: GRIS });
    texto('Cant.', xs[1] + 18, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right' });
    texto('Precio', xs[2] + 22, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right' });
    texto('Subtotal', W - M - 1.5, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right' });
    y += 6;
    for (const it of items) {
      const desc = `${it.desc || (it.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra')}`;
      const lineas = doc.splitTextToSize(desc, 95);
      espacio(lineas.length * 4.5 + 5);
      texto(lineas, xs[0] + 1.5, y, { tam: 9.5 });
      texto(it.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra', xs[0] + 1.5, y + lineas.length * 4.1, { tam: 7, color: GRIS });
      texto(String(it.cant ?? ''), xs[1] + 18, y, { tam: 9.5, alinear: 'right' });
      texto(pesos(it.precio), xs[2] + 22, y, { tam: 9.5, alinear: 'right' });
      texto(pesos((Number(it.cant) || 0) * (Number(it.precio) || 0)), W - M - 1.5, y, { tam: 9.5, alinear: 'right' });
      y += lineas.length * 4.1 + 6;
      doc.setDrawColor(...LINEA); doc.line(M, y - 3, W - M, y - 3);
    }
    const t = totales(o, cfg);
    const pagado = (o.pagos || []).reduce((s, p) => s + (Number(p.monto) || 0), 0);
    const filas = [
      t.descuento && ['Descuento', '−' + pesos(t.descuento)],
      ['Neto', pesos(t.neto)],
      t.conIva && [`IVA ${cfg.iva ?? 19}%`, pesos(t.iva)],
    ].filter(Boolean);
    espacio(filas.length * 5 + 22);
    y += 2;
    for (const [a, b] of filas) { texto(a, W - M - 45, y, { tam: 9.5, color: GRIS }); texto(b, W - M - 1.5, y, { tam: 9.5, alinear: 'right' }); y += 5; }
    doc.setDrawColor(...NEGRO); doc.line(W - M - 60, y - 2, W - M, y - 2);
    y += 3;
    texto('TOTAL', W - M - 45, y, { tam: 11, negrita: true }); texto(pesos(t.total), W - M - 1.5, y, { tam: 12, negrita: true, alinear: 'right' });
    y += 6;
    if (pagado) {
      texto('Abonado', W - M - 45, y, { tam: 9.5, color: GRIS }); texto(pesos(pagado), W - M - 1.5, y, { tam: 9.5, alinear: 'right' }); y += 5;
      texto('Saldo', W - M - 45, y, { tam: 10, negrita: true }); texto(pesos(Math.max(0, t.total - pagado)), W - M - 1.5, y, { tam: 10, negrita: true, alinear: 'right' }); y += 5;
    }
    if (tipo === 'presupuesto') { y += 2; y += texto('Presupuesto válido por 15 días. Los valores de repuestos pueden variar según disponibilidad.', M, y, { tam: 8, color: GRIS, ancho: ANCHO }); }
  }

  // --- Fotos (en la misma hoja, en grilla) ---
  if (tipo === 'ingreso' || tipo === 'trabajo') {
    const todas = (await db.fotosDeOrden(o.id)).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const elegidas = tipo === 'ingreso' ? todas.filter(f => ['ingreso', 'taller', 'diagnostico'].includes(f.etapa)) : todas;
    const fotos = (elegidas.length ? elegidas : todas).slice(0, 12);
    if (fotos.length) {
      tituloSeccion(tipo === 'ingreso' ? 'Fotos al recibir' : 'Fotos');
      const porFila = fotos.length > 3 ? 4 : 3, gap = 3.5, fw = (ANCHO - gap * (porFila - 1)) / porFila, fh = fw * 0.75;
      for (let i = 0; i < fotos.length; i++) {
        if (i % porFila === 0) { if (i) y += fh + gap; espacio(fh + 2); }
        const f = fotos[i];
        if (!f.datos) f.datos = await descargarFoto(f);
        if (!f.datos) continue;
        const r = await reducir(f.datos);
        if (!r) continue;
        const x = M + (i % porFila) * (fw + gap);
        doc.addImage(r.datos, 'JPEG', x, y, fw, fh);
        doc.setDrawColor(...LINEA); doc.rect(x, y, fw, fh);
      }
      y += fh + 4;
    }
  }

  // --- Firma ---
  if (tipo === 'ingreso' || tipo === 'presupuesto') {
    espacio(36);
    y += 3;
    if (tipo === 'ingreso' && rec.firma) {
      const firma = await reducir(rec.firma, 600, 3, 0.9); // a JPEG (el PNG pesa mucho dentro del PDF)
      if (firma) doc.addImage(firma.datos, 'JPEG', M, y, 60, 20);
    }
    y += 22;
    doc.setDrawColor(...GRIS); doc.line(M, y, M + 70, y); doc.line(W - M - 70, y, W - M, y);
    texto(tipo === 'ingreso' ? 'Firma del cliente' : 'Firma de autorización del cliente', M, y + 4.5, { tam: 8.5, color: GRIS });
    texto(`${asesor || cfg.nombre || 'Taller'} · ${tipo === 'ingreso' ? 'Asesor de servicio' : cfg.nombre || ''}`, W - M, y + 4.5, { tam: 8.5, color: GRIS, alinear: 'right' });
    y += 9;
    if (tipo === 'ingreso') texto('El cliente declara que el vehículo se entrega en las condiciones descritas en este documento.', M, y, { tam: 7.5, color: GRIS, ancho: ANCHO });
  }

  // --- Pie de página en todas las hojas ---
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    texto(`${marcaT.nombre} · ${TIPOS_DOC[tipo].titulo} N° ${o.numero} · ${v.patente || ''}`, M, 290, { tam: 7.5, color: GRIS });
    texto(`Página ${p} de ${paginas}`, W - M, 290, { tam: 7.5, color: GRIS, alinear: 'right' });
  }

  const nombre = `${TIPOS_DOC[tipo].archivo}-${o.numero}-${v.patente || 'vehiculo'}.pdf`;
  return new File([doc.output('blob')], nombre, { type: 'application/pdf' });
}

// ---------- Compartir ----------
export function puedeCompartirArchivos(archivos) {
  try { return !!(navigator.canShare && navigator.canShare({ files: archivos })); } catch { return false; }
}

export function descargarArchivo(archivo) {
  const url = URL.createObjectURL(archivo);
  const a = Object.assign(document.createElement('a'), { href: url, download: archivo.name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// Abre el menú "Compartir" del teléfono (WhatsApp, correo, AirDrop…) con los archivos y el texto.
// Devuelve 'compartido', 'cancelado', 'necesita-toque' (Safari pide tocar de nuevo) o 'no-disponible'.
export async function compartir(archivos, { texto = '', titulo = '' } = {}) {
  if (!puedeCompartirArchivos(archivos)) return 'no-disponible';
  try {
    await navigator.share({ files: archivos, title: titulo, text: texto || undefined });
    return 'compartido';
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelado';
    if (err?.name === 'NotAllowedError') return 'necesita-toque';
    return 'no-disponible';
  }
}

// Cargar la herramienta de PDF por adelantado (así el envío es más rápido)
export function precargarPDF() { cargarJsPDF().catch(() => {}); }

export async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}
