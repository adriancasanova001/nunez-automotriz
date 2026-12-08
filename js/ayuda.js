// Contenido de ayuda de la app. Lo usan el botón "?" (ayuda de la pantalla actual) y guia.html (guía completa).
// Si se agrega o cambia una función, actualizar aquí.

export const TEMAS_AYUDA = [
  {
    id: 'inicio',
    titulo: 'Primeros pasos',
    resumen: 'Instalar la app, entrar y dejar listos los datos del taller.',
    pasos: [
      '<b>iPhone o iPad:</b> abre la dirección de la app en <b>Safari</b>, toca <b>Compartir</b> (el cuadrado con la flecha) y elige <b>"Agregar a pantalla de inicio"</b>. Queda un ícono con el logo JN.',
      '<b>Computador:</b> ábrela en Chrome o Edge y toca el ícono de <b>instalar</b> que aparece al lado de la dirección.',
      'Entra con tu <b>correo y contraseña</b>. La sesión queda abierta; no tienes que escribirla cada vez.',
      'Ve a <b>Ajustes → Datos del taller</b> y completa RUT, dirección y teléfono: salen en los PDF y en el enlace que ve el cliente.',
      'Revisa en <b>Ajustes → Servicios</b> los valores de cada servicio y ajústalos a tus precios.',
    ],
    consejos: [
      'Todo lo que haces en el celular aparece en la tablet y el computador en segundos (punto verde arriba = "Al día").',
      'Si no hay internet puedes seguir trabajando: los cambios se suben solos cuando vuelve la señal.',
    ],
  },
  {
    id: 'torre',
    titulo: 'Torre de control',
    ruta: 'torre',
    resumen: 'La pantalla principal: todos los autos del taller y en qué etapa va cada uno.',
    pasos: [
      'Arriba ves los números del día: autos en taller, ingresos agendados, autos esperando autorización y lo que falta por cobrar.',
      'El recuadro <b>Atención</b> te avisa lo urgente: clientes que aprobaron o rechazaron un presupuesto, autos atrasados, autos que vuelven por repuestos, mantenciones por avisar y repuestos con poco stock.',
      'Abajo están los autos ordenados por etapa. Toca uno para abrir su orden.',
    ],
    consejos: ['En el celular solo se muestran las etapas que tienen autos; en la tablet y el computador se ven todas las columnas.'],
  },
  {
    id: 'nueva-orden',
    titulo: 'Abrir una orden de trabajo',
    ruta: 'orden-nueva',
    resumen: 'Cada auto que entra al taller tiene su orden con un número correlativo.',
    pasos: [
      'Toca <b>+ Orden</b> (arriba a la derecha).',
      'Escribe la <b>patente</b>. Si el auto ya vino antes, la app rellena sola la marca, el modelo y los datos del cliente.',
      'Completa el nombre y el <b>teléfono del cliente</b> (con el teléfono funcionan los botones de WhatsApp).',
      'En <b>Trabajo solicitado</b> marca el tipo de trabajo (mantención, diagnóstico, etc.) y escribe lo que dice el cliente.',
      'Elige el <b>asesor de servicio</b> (quien abre la orden y habla con el cliente) y el <b>técnico</b>.',
      'En <b>Fotos y daños al recibir</b> (en el mismo formulario) toca <b>📷 Tomar foto</b> y, en el dibujo del auto, <b>toca el punto exacto de cada daño</b>.',
      'Toca <b>Abrir orden</b>. Después completa en la orden el combustible, el estado y la firma del cliente.',
      'Con <b>Enviar al cliente</b> le mandas la <b>orden de ingreso</b> en PDF: patente, kilometraje, combustible, estado, fotos y firma. Solo eso, sin presupuesto.',
    ],
    consejos: ['El presupuesto NO se arma al ingresar: se hace después, en el paso 2, cuando tengas el diagnóstico.', 'La app recuerda el último asesor que usaste en ese equipo.'],
  },
  {
    id: 'orden',
    titulo: 'La orden por dentro',
    ruta: 'orden',
    resumen: 'La orden va en 3 pasos: 1 Ingreso · 2 Diagnóstico y presupuesto · 3 Trabajo, cobro y entrega.',
    pasos: [
      '<b>Paso 1, Ingreso:</b> datos del cliente y vehículo, trabajo solicitado, recepción con firma y fotos.',
      '<b>Paso 2, Diagnóstico y presupuesto:</b> aparece plegado mientras el auto está en ingreso; tócalo cuando tengas el diagnóstico.',
      '<b>Paso 3, Trabajo, cobro y entrega:</b> caja, próxima mantención e historial del vehículo.',
      '<b>Etapa:</b> toca la etapa nueva cuando el auto avance (por ejemplo de "En diagnóstico" a "Espera de autorización"). Puedes agregar una nota; todo queda en el Historial con fecha y hora.',
      'Si el cliente se lleva el auto mientras llegan los repuestos, elige <b>"Con el cliente, espera repuestos"</b> y anota qué día vuelve: la Torre te avisará ese día.',
      '<b>Diagnóstico:</b> lo que escribas aquí lo ve el cliente. Las <b>notas internas</b> son solo para el taller.',
      '<b>Fotos:</b> "Tomar foto" abre la cámara; "Desde galería" sube fotos que ya tienes. Toca una foto para verla grande.',
      'Al pasar la orden a <b>Terminado</b>, los repuestos del inventario se descuentan solos de la bodega.',
    ],
    consejos: ['Saca fotos al recibir el auto (rayones, tablero, kilometraje): te protegen ante reclamos.'],
  },
  {
    id: 'presupuesto',
    titulo: 'Presupuesto (cotización)',
    ruta: 'orden',
    resumen: 'El presupuesto de la orden es la cotización que se le envía al cliente.',
    pasos: [
      'Abre el paso 2 cuando tengas el diagnóstico. <b>+ Servicios solicitados</b> agrega con su valor lo que pidió el cliente al ingresar.',
      'Usa <b>+ Mano de obra</b>, <b>+ Repuesto</b> o <b>+ Servicio del catálogo</b> para agregar más líneas.',
      'En un repuesto, empieza a escribir el nombre y elige uno del <b>inventario</b>: trae solo el precio y el costo.',
      'La columna <b>Costo (interno)</b> es lo que te costó el repuesto. El cliente nunca la ve; sirve para calcular tu utilidad.',
      'Puedes poner un <b>descuento</b> y elegir si se suma el IVA.',
      'Todo se guarda solo mientras escribes.',
    ],
    consejos: ['Abajo ves el total para el cliente y, en gris, tu utilidad real (descontando repuestos y ayudante).'],
  },
  {
    id: 'enviar',
    titulo: 'Enviar al cliente, compartir y saber si aprobó',
    ruta: 'orden',
    resumen: 'Mándale al cliente el documento que corresponde a cada momento, con tu saludo de asesor.',
    pasos: [
      '<b>Enviar al cliente</b> (botón verde): elige el documento y la app arma el mensaje con tu saludo ("Hola Francisco, te saluda Joel de JN Núñez Taller, soy tu asesor de servicio…") y el estado del auto. Puedes cambiar el texto.',
      'Documentos: <b>Orden de ingreso</b> (al recibir el auto: patente, km, combustible, estado, fotos y firma), <b>Presupuesto</b> (cuando ya lo armaste) y <b>Orden de trabajo</b> (al terminar, con la cuenta). También puedes mandar <b>solo el mensaje</b>.',
      'Son <b>2 botones independientes</b>: <b>📄 Enviar PDF</b> abre el menú Compartir (elige WhatsApp y el chat del cliente) y <b>💬 Enviar mensaje con el enlace</b> abre directo el chat del cliente con el saludo y el enlace de seguimiento. Puedes usarlos en cualquier orden; solo falta tocar enviar en WhatsApp.',
      'El <b>enlace de seguimiento en vivo</b> viene marcado: con él el cliente ve en qué etapa va su auto y puede aprobar el presupuesto con un botón. Necesita internet. Arriba del mensaje dice si el enlace quedó listo; si sale ⚠️, toca Reintentar.',
      'Cuando el cliente aprueba o rechaza desde el enlace, te aparece en la <b>Torre (Atención)</b> y en la orden.',
      '<b>Compartir PDF</b> (botón celeste): manda el documento a quien quieras (otro mecánico, un proveedor, por correo) o descárgalo. Ahí también están las fotos sueltas.',
      '<b>Al pasar la orden a Terminado</b> (después de la prueba de ruta) se abre solo el aviso "tu vehículo está listo, puedes venir a buscarlo" con la orden de trabajo y la cuenta: revísalo y envíalo.',
    ],
    consejos: ['Si el cliente aprueba por teléfono, cambia tú la etapa a "Autorizado, en trabajos" y anota "autorizó por teléfono".', 'Si el iPhone muestra "Toca de nuevo para enviar el PDF", toca de nuevo: es una protección del iPhone.'],
  },
  {
    id: 'recepcion',
    titulo: 'Recepción del vehículo y firma',
    ruta: 'orden',
    resumen: 'Deja constancia de cómo llegó el auto, con la firma del cliente.',
    pasos: [
      'Al abrir una orden, la app te lleva directo a la <b>Recepción del vehículo</b>. El botón <b>📷 Tomar foto</b> del paso 1 abre la cámara al tiro.',
      '<b>Daños:</b> elige la vista del auto (Frente, Lado izquierdo, Lado derecho, Atrás, Techo) y <b>toca la pieza dañada</b> (parabrisas, capó, parachoque, puertas, focos, llantas…). Elige el tipo (rayón, abolladura, quebrado, pintura, faltante) y, si quieres, saca una foto de ese daño.',
      'Cada daño queda con un número en el dibujo y en la lista. Toca un número para cambiarlo o quitarlo.',
      'Marca el nivel de combustible y lo que corresponda (testigos encendidos, rueda de repuesto, documentos, etc.).',
      'Anota objetos de valor y observaciones.',
      'Pide al cliente que <b>firme con el dedo</b> en el recuadro blanco y toca <b>Guardar recepción</b>.',
    ],
    consejos: ['Los dibujos con los daños marcados, la lista, las fotos y la firma salen en el PDF de la orden de ingreso.'],
  },
  {
    id: 'caja',
    titulo: 'Caja: pagos y saldo',
    ruta: 'orden',
    resumen: 'Registra abonos y pagos de cada orden y ve cuánto falta por cobrar.',
    pasos: [
      'En la orden, sección <b>Caja</b>, toca <b>+ Registrar pago</b>.',
      'Escribe el monto (viene propuesto el saldo), la fecha y la forma de pago: efectivo, transferencia, débito o crédito.',
      'Arriba ves el total, lo pagado y el saldo.',
    ],
    consejos: ['La Torre muestra cuánto falta por cobrar de los autos terminados.', 'Informes usa estos pagos para el gráfico de ingresos.'],
  },
  {
    id: 'mantencion',
    titulo: 'Próxima mantención',
    ruta: 'orden',
    resumen: 'Para que el cliente vuelva: la app te recuerda avisarle.',
    pasos: [
      'En la orden, sección <b>Próxima mantención</b>, pon la fecha y/o el kilometraje (o toca "En 6 meses" / "En 1 año").',
      'Escribe qué toca, por ejemplo "cambio de aceite y filtros", y toca Guardar.',
      'Una semana antes aparece en la <b>Agenda</b> con un botón para avisarle por WhatsApp.',
    ],
    consejos: [],
  },
  {
    id: 'historial',
    titulo: 'Historial del vehículo',
    ruta: 'orden',
    resumen: 'Todos los trabajos anteriores de esa patente.',
    pasos: ['Al final de cada orden aparecen las visitas anteriores del mismo auto, con fecha, kilometraje, trabajo y total. Toca una para abrirla.'],
    consejos: [],
  },
  {
    id: 'ordenes',
    titulo: 'Lista de órdenes',
    ruta: 'ordenes',
    resumen: 'Buscar cualquier orden, actual o antigua.',
    pasos: [
      'Escribe una patente, nombre de cliente o número de orden en el buscador.',
      'Por defecto se ven las que siguen en el taller; cambia el filtro para ver las facturadas o una etapa específica.',
    ],
    consejos: [],
  },
  {
    id: 'agenda',
    titulo: 'Agenda de ingresos',
    ruta: 'agenda',
    resumen: 'Los autos que van a llegar y las mantenciones por avisar.',
    pasos: [
      'Toca <b>+ Agendar ingreso</b> y completa fecha, hora, patente, cliente y servicio.',
      '<b>Recordar</b> le manda al cliente un WhatsApp con su hora.',
      'Cuando el auto llega, toca <b>"Llegó: abrir orden"</b>: se crea la orden con los datos de la cita.',
      'Arriba aparecen las <b>mantenciones por avisar</b>: toca "Avisar" para mandar el WhatsApp o "Ya avisé" si lo hiciste por otro medio.',
    ],
    consejos: [],
  },
  {
    id: 'repuestos',
    titulo: 'Repuestos (inventario)',
    ruta: 'repuestos',
    resumen: 'La bodega del taller: stock, costos, precios y alertas.',
    pasos: [
      'Toca <b>+ Agregar repuesto</b>: nombre, código, stock, cuándo avisar (mínimo), costo y precio de venta.',
      'Cuando llega mercadería, toca <b>+ Entrada</b> en ese repuesto y escribe la cantidad.',
      'Al usar un repuesto del inventario en un presupuesto, se descuenta solo cuando la orden pasa a Terminado.',
      'Si un repuesto queda en su mínimo o menos, aparece en la Torre y en "Con stock bajo".',
    ],
    consejos: ['En "Editar" ves los últimos movimientos de cada repuesto (entradas y órdenes donde se usó).'],
  },
  {
    id: 'informes',
    titulo: 'Informes',
    ruta: 'informes',
    resumen: 'Cómo le fue al taller en el mes.',
    pasos: [
      'Elige el mes arriba.',
      'Ves cuántos autos terminaste, la demora promedio por auto, lo facturado y la utilidad.',
      'El gráfico muestra lo <b>cobrado</b> en los últimos 6 meses; al lado, lo cobrado en el mes por forma de pago.',
      '<b>Trabajos más rentables</b> ordena los servicios por la utilidad que dejaron.',
      '<b>Descargar Excel</b> baja el detalle para abrirlo en Excel.',
    ],
    consejos: ['Utilidad = venta sin IVA − costo de repuestos − pago a ayudantes.'],
  },
  {
    id: 'ajustes',
    titulo: 'Ajustes',
    ruta: 'ajustes',
    resumen: 'Datos del taller, apariencia, pantalla, servicios, técnicos y respaldo.',
    pasos: [
      '<b>Datos del taller:</b> nombre, RUT, dirección, teléfono, valor hora e IVA.',
      '<b>Apariencia:</b> modo claro, oscuro o automático; color principal; fondo con o sin degradado. Se guarda en cada equipo.',
      '<b>Pantalla:</b> la app se ajusta sola a celular, tablet o computador; aquí puedes forzar una.',
      '<b>Servicios:</b> el catálogo con horas y valor. Desmarca "Activo" para ocultar uno sin borrarlo.',
      '<b>Personal:</b> agrega a quienes trabajan en el taller y marca si son <b>asesor de servicio</b>, <b>técnico</b> o ambos.',
      '<b>Respaldos y recuperación:</b> estado de tus datos, papelera, respaldos diarios y descarga de una copia.',
    ],
    consejos: [],
  },
  {
    id: 'respaldos',
    titulo: 'Tus datos están protegidos (respaldos)',
    ruta: 'ajustes',
    resumen: 'La información no se pierde aunque se apague el celular, haya una actualización o algo se borre por error.',
    pasos: [
      '<b>Todo se guarda dos veces:</b> en el equipo (al tiro, aunque no haya internet) y en la nube (cuando hay señal). Si se apaga el celular, lo guardado sigue ahí y se sube al volver a abrir la app.',
      '<b>Las actualizaciones no tocan tus datos:</b> solo cambian el diseño y las funciones.',
      '<b>Versiones anteriores:</b> dentro de cada orden, el botón "Versiones anteriores" muestra cómo estaba antes de cada cambio. Toca "Restaurar" para volver a una.',
      '<b>Papelera:</b> si borras una orden, la puedes recuperar con sus fotos durante 60 días en <b>Ajustes → Respaldos → Papelera</b>.',
      '<b>Respaldo diario:</b> cada noche se guarda una copia completa de todo (últimos 30 días y el primer día de cada mes por 2 años). En <b>Ajustes → Respaldos diarios</b> puedes descargar uno o volver a cómo estaba todo ese día.',
      '<b>Copia propia:</b> "Descargar respaldo" baja un archivo con todo, para guardarlo en Drive o en el correo.',
    ],
    consejos: ['Si cambias de celular, instala la app y entra con tu correo: aparece todo.', 'Cerrar sesión solo funciona cuando todo está subido a la nube, para que nunca se pierda nada.'],
  },
  {
    id: 'actualizaciones',
    titulo: 'Actualizaciones y sin internet',
    resumen: 'La app mejora sola, sin desinstalar nada.',
    pasos: [
      'Cuando haya una versión nueva, abajo aparece <b>"Hay una actualización"</b>: toca <b>Actualizar</b> y listo.',
      'Sin internet puedes seguir usando la app. El punto de arriba se pone gris; cuando vuelve la señal, se sincroniza solo.',
      'Tus datos están guardados en la nube: si cambias de teléfono o reinstalas la app, al entrar con tu correo aparece todo.',
    ],
    consejos: ['Punto verde = al día · amarillo = subiendo cambios · gris = sin internet · rojo = problema al sincronizar (toca Ajustes → Sincronizar ahora).'],
  },
];

// Qué temas mostrar primero según la pantalla donde está el usuario
export function temasDePantalla(hash) {
  const h = hash || '#/torre';
  let ruta = 'torre';
  if (/^#\/orden\/nueva/.test(h) || /\/editar$/.test(h)) ruta = 'orden-nueva';
  else if (/^#\/orden\//.test(h) || /^#\/imprimir\//.test(h)) ruta = 'orden';
  else if (/^#\/(\w+)/.test(h)) ruta = h.match(/^#\/(\w+)/)[1];
  const propios = TEMAS_AYUDA.filter(t => t.ruta === ruta);
  return propios.length ? propios : [TEMAS_AYUDA.find(t => t.id === 'torre')];
}

export function htmlTema(t) {
  return `
    <p class="muted" style="margin-top:0">${t.resumen}</p>
    <ol class="ayuda-pasos">${t.pasos.map(p => `<li>${p}</li>`).join('')}</ol>
    ${t.consejos.length ? `<div class="ayuda-consejo">💡 ${t.consejos.join('<br>💡 ')}</div>` : ''}`;
}
