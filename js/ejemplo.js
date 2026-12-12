// Datos de ejemplo de la DEMOSTRACIÓN (instalaciones/demo). Son inventados: no corresponden a ningún taller ni cliente real.
// Solo se cargan la primera vez, cuando la instalación trae DEMO = true en su config-nube.js.
export async function sembrarEjemplo(db) {
  const hoy = new Date();
  const hace = horas => new Date(hoy.getTime() - horas * 36e5).toISOString();
  const dia = d => { const f = new Date(hoy); f.setDate(f.getDate() + d); return f.toISOString().slice(0, 10); };

  const config = await db.obtener('config', 'taller');
  Object.assign(config, {
    nombre: 'Taller Los Robles', lema: 'Mecánica general y mantenciones', telefono: '912345678',
    direccion: 'Av. Los Robles 1234, Santiago', correo: 'contacto@tallerlosrobles.example', proximoNumero: 9, bienvenidaLista: true,
  });
  await db.guardar('config', config);

  const carlos = await db.guardar('tecnicos', { nombre: 'Carlos Soto', telefono: '912345678', activo: true, roles: { asesor: true, tecnico: false } });
  const diego = await db.guardar('tecnicos', { nombre: 'Diego Fuentes', telefono: '', activo: true, roles: { asesor: false, tecnico: true } });
  const idDe = r => (r && r.id) || null;

  const item = (tipo, desc, cant, precio, costo = 0) => ({ id: 'ej' + Math.random().toString(36).slice(2, 9), tipo, desc, cant, precio, costo });
  const mantencion = [item('mo', 'Mantención 20.000 km', 1, 60000), item('repuesto', 'Filtro de aceite', 1, 8900, 5200), item('repuesto', 'Aceite 5W-30 (4 L)', 1, 32000, 21000)];
  const frenos = [item('mo', 'Cambio de pastillas delanteras', 1, 35000), item('repuesto', 'Juego de pastillas de freno', 1, 42000, 27000)];
  const diagnostico = [item('mo', 'Diagnóstico eléctrico', 1, 30000)];

  const ordenes = [
    { n: 1, etapa: 'facturado', h: 190, veh: ['BBCL21', 'Toyota', 'Yaris', 2019, 64200], cli: ['Marcela Rojas', '987650001'], motivo: 'Mantención de los 60.000 km', items: mantencion, pagado: true },
    { n: 2, etapa: 'facturado', h: 150, veh: ['JKRT88', 'Kia', 'Rio', 2021, 41800], cli: ['Tomás Vera', '987650002'], motivo: 'Ruido al frenar', items: frenos, pagado: true },
    { n: 3, etapa: 'terminado', h: 52, veh: ['GHTP45', 'Chevrolet', 'Sail', 2018, 88900], cli: ['Luis Araya', '987650003'], motivo: 'Mantención y revisión de frenos', items: [...mantencion, ...frenos], abono: 80000, diag: 'Pastillas delanteras al 10 %. Se cambiaron junto con la mantención.' },
    { n: 4, etapa: 'trabajos', h: 30, veh: ['KLPR72', 'Nissan', 'Versa', 2020, 55300], cli: ['Pedro Soto', '987650004'], motivo: 'Mantención de los 50.000 km', items: mantencion, aprobado: true, diag: 'Sin observaciones. Se realiza la mantención completa.' },
    { n: 5, etapa: 'espera_aut', h: 22, veh: ['HHPL22', 'Hyundai', 'Accent', 2019, 102400], cli: ['Ana Díaz', '987650005'], motivo: 'Luz de batería encendida', items: [...diagnostico, item('mo', 'Mano de obra cambio de alternador', 1, 35000), item('repuesto', 'Alternador reacondicionado', 1, 145000, 98000)], diag: 'El alternador no carga: 11,8 V con el motor en marcha.' },
    { n: 6, etapa: 'diagnostico', h: 6, veh: ['PRDX63', 'Suzuki', 'Swift', 2022, 28700], cli: ['Francisca Pérez', '987650006'], motivo: 'Vibración en el volante sobre 90 km/h', items: [] },
    { n: 7, etapa: 'ingreso', h: 1, veh: ['LMNB90', 'Mazda', '3', 2019, 71500], cli: ['Jorge Muñoz', '987650007'], motivo: 'Revisión antes de un viaje', items: [] },
    { n: 8, etapa: 'diagnostico', h: 3, moto: true, veh: ['XK4821', 'Honda', 'CB 250', 2021, 18400], cli: ['Valentina Castro', '987650010'], motivo: 'Mantención y ruido en la cadena', items: [],
      bitacora: [['hallazgo', 'Cadena estirada y sin lubricación; el piñón de arrastre tiene desgaste.', 2.5], ['repuesto', 'Kit de arrastre (cadena, piñón y corona)', 2]] },
  ];
  const camino = ['ingreso', 'diagnostico', 'espera_aut', 'trabajos', 'calidad', 'terminado', 'facturado'];
  for (const o of ordenes) {
    const hasta = camino.indexOf(o.etapa);
    const historial = camino.slice(0, hasta + 1).map((e, i) => ({ etapa: e, fecha: hace(o.h - (o.h / (hasta + 1)) * i), nota: i === 0 ? 'Orden abierta' : '' }));
    const neto = o.items.reduce((s, it) => s + it.cant * it.precio, 0);
    const total = Math.round(neto * 1.19);
    const pagos = o.pagado ? [{ id: 'p' + o.n, monto: total, medio: 'Transferencia', fecha: hace(o.h - o.h * 0.9) }]
      : o.abono ? [{ id: 'p' + o.n, monto: o.abono, medio: 'Efectivo', fecha: hace(o.h - 2) }] : [];
    const vehiculo = { tipo: o.moto ? 'moto' : 'auto', patente: o.veh[0], marca: o.veh[1], modelo: o.veh[2], anio: String(o.veh[3]), km: String(o.veh[4]) };
    const cliente = { nombre: o.cli[0], telefono: o.cli[1] };
    await db.guardar('ordenes', {
      numero: o.n, creada: hace(o.h), etapa: o.etapa, historial, vehiculo, cliente, motivo: o.motivo, servicios: [],
      asesorId: idDe(carlos), tecnicoId: hasta >= 1 ? idDe(diego) : null, diagnostico: o.diag || '',
      presupuesto: { conIva: true, descuento: 0, items: o.items }, pagos,
      aprobacion: o.aprobado ? { estado: 'aprobado', fecha: hace(o.h - 8), comentario: 'Proceda, gracias.', visto: true } : undefined,
      recepcion: { combustible: '1/2', danos: o.n === 7 ? [{ id: 'd1', vista: 'frente', zona: 'capo', pieza: 'Capó', x: 400, y: 300, tipo: 'rayon', nota: 'Rayón leve al centro', creado: hace(1) }] : [] },
      fechaCompromiso: o.etapa === 'trabajos' ? dia(1) : null,
      bitacora: (o.bitacora || (o.n === 5 ? [['fuga', 'Fuga leve de aceite por la tapa de válvulas. Se recomienda cambiar la empaquetadura en la próxima visita.', 20]] : [])).map(([tipo, texto, h], i) => ({ id: 'b' + o.n + i, fecha: hace(h), tipo, texto, autor: 'Diego Fuentes', alCliente: true })),
    });
    await db.guardar('vehiculos', { ...vehiculo, id: vehiculo.patente, cliente });
  }

  for (const [nombre, stock, minimo, costo, precio] of [
    ['Filtro de aceite', 1, 3, 5200, 8900], ['Aceite 5W-30 (4 L)', 6, 2, 21000, 32000], ['Juego de pastillas de freno', 4, 2, 27000, 42000],
    ['Filtro de aire', 5, 2, 6500, 11900], ['Bujía iridium', 12, 4, 4800, 8500], ['Batería 60 Ah', 2, 1, 58000, 84900],
  ]) await db.guardar('repuestos', { nombre, stock, minimo, costo, precio });
  for (const [nombre, unidad, stock, minimo, costo] of [
    ['Limpia contactos', 'tarros', 3, 2, 4500], ['Limpia inyectores', 'tarros', 1, 2, 6900], ['Líquido de frenos DOT 4', 'litros', 2.5, 1, 7800],
    ['Abrazaderas 16-27 mm', 'unidades', 18, 10, 350], ['Grasa multiuso', 'kilos', 2, 1, 5200],
  ]) await db.guardar('repuestos', { bodega: 'insumo', nombre, unidad, stock, minimo, costo });
  for (const [nombre, marca, ubicacion] of [
    ['Calador de sincronización', 'Nissan', 'Carro rojo, cajón 2'], ['Calador de sincronización', 'Renault', 'Carro rojo, cajón 2'], ['Pistola de impacto 1/2"', 'Uso general', 'Muro de herramientas'], ['Gata hidráulica 3 toneladas', 'Uso general', 'Bahía 1'],
  ]) await db.guardar('repuestos', { bodega: 'herramienta', nombre, marca, ubicacion, stock: 1 });

  await db.guardar('citas', { fecha: dia(0), hora: '15:30', patente: 'RTWS14', cliente: 'Camila Fuentes', telefono: '987650008', motivo: 'Cambio de aceite' });
  await db.guardar('citas', { fecha: dia(1), hora: '09:00', patente: 'DFGH56', cliente: 'Rodrigo Pino', telefono: '987650009', motivo: 'Revisión de frenos' });
}
