// Contenido de ayuda de la app. Lo usan el botón "?" (ayuda de la pantalla actual) y guia.html (guía completa).
// Si se agrega o cambia una función, actualizar aquí.
// Hay dos formas de entrar según la instalación (config-nube.js): con link de activación (nube de Ordenaíto) o con
// correo y contraseña (instalación antigua). Los textos que dependen de eso usan ORD.
import * as instalacion from './config-nube.js';
import { DIBUJOS } from './ayuda-dibujos.js';
const ORD = instalacion.NUBE === 'ordenaito';

export const TEMAS_AYUDA = [
  {
    id: 'inicio',
    titulo: 'Primeros pasos',
    resumen: 'Instalar la app, entrar y dejar listos los datos del taller.',
    dibujos: ORD ? [['link', 'Abre el link que te llega por WhatsApp y el equipo queda activado.']] : [],
    pasos: [
      ORD
        ? '<b>Activa el equipo:</b> abre el <b>link de activación</b> que te mandamos por WhatsApp. No hay correo ni contraseña. El link sirve una sola vez; si lo copiaste, pégalo en la pantalla "Activa este equipo".'
        : 'Entra con tu <b>correo y contraseña</b>. La sesión queda abierta; no tienes que escribirla cada vez.',
      ORD ? 'La primera vez, la app te pide en 3 pasos el <b>nombre del taller</b>, el <b>logo</b> y el <b>color</b>. Todo se puede cambiar después en Ajustes.' : '',
      '<b>Instalar en Android:</b> ábrela en <b>Chrome</b>, toca los <b>tres puntos</b> de arriba y elige <b>"Instalar app"</b> o <b>"Agregar a pantalla principal"</b>.',
      '<b>Instalar en iPhone o iPad:</b> ábrela en <b>Safari</b>, toca <b>Compartir</b> (el cuadrado con la flecha) y elige <b>"Agregar a pantalla de inicio"</b>. Queda el ícono de la app.',
      '<b>Computador:</b> ábrela en Chrome o Edge y toca el ícono de <b>instalar</b> que aparece al lado de la dirección.',
      'Ve a <b>Ajustes → Datos del taller</b> y completa RUT, dirección y teléfono: salen en los PDF y en el enlace que ve el cliente.',
      'Revisa en <b>Ajustes → Servicios</b> los valores de cada servicio y ajústalos a tus precios.',
    ],
    consejos: [
      'Todo lo que haces en el celular aparece en la tablet y el computador en segundos (punto verde arriba = "Al día").',
      'Si no hay internet puedes seguir trabajando: los cambios se suben solos cuando vuelve la señal.',
      ...(ORD ? ['Para usar la app en otro celular o en el computador, ve a <b>Ajustes → Agregar otro equipo</b>.'] : []),
    ],
  },
  ORD && {
    id: 'equipos',
    titulo: 'Más equipos y estado del plan',
    ruta: 'ajustes',
    resumen: 'Usa la app en varios celulares, tablets y computadores, todos con los mismos datos.',
    dibujos: [['equipo', 'En Ajustes creas un link y lo abres en el otro equipo.']],
    pasos: [
      'En un equipo que ya esté activado, ve a <b>Ajustes → Cuenta y nube</b> y toca <b>Agregar otro equipo</b>.',
      'Aparece un link: <b>cópialo</b> o mándalo por <b>WhatsApp</b> y ábrelo en el otro celular o computador. Sirve <b>una sola vez</b> y vence en <b>24 horas</b>.',
      'Puedes tener hasta <b>10 equipos</b>. Lo que anotas en uno aparece en los demás en segundos.',
      'En el mismo lugar ves el <b>nombre del taller</b> y el <b>estado del plan</b> (activo y hasta qué fecha está pagado).',
      'Si el plan vence o queda suspendido, la app pasa a <b>solo lectura</b>: puedes ver y descargar todo, pero no guardar cambios en la nube. Si queda suspendido, además se pausa el seguimiento que ven tus clientes. Al regularizar, sigue donde quedó y se sube lo pendiente.',
    ],
    consejos: ['Quien tenga el link entra al taller: mándalo solo a tu equipo.', 'Si perdiste todos tus equipos, pídenos un link nuevo por WhatsApp: tus datos siguen en la nube.'],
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
    titulo: 'Crear una orden de trabajo',
    ruta: 'orden-nueva',
    resumen: 'Cada vehículo que entra al taller tiene su orden con un número correlativo. Se llena completa en una sola pantalla y se guarda al final.',
    dibujos: [['marca', 'Toca Marca y elige; en Modelo salen solo los de esa marca.'], ['danos', 'Dibuja con el dedo sobre la pieza dañada.']],
    pasos: [
      'Toca <b>+ Orden</b> (arriba a la derecha).',
      'Escribe la <b>patente</b>. Si el auto ya vino antes, la app rellena sola la marca, el modelo y los datos del cliente. Si el cliente ya vino con otro vehículo, escribe su <b>nombre</b> y elígelo en la lista: se llenan su teléfono, correo y RUT.',
      '<b>Marca y modelo:</b> al tocar <b>Marca</b> se despliega la lista de las más comunes (de autos o de motos, según el tipo); al escribir se va filtrando. En <b>Modelo</b> salen solo los de esa marca. Si no está en la lista, escríbelo a mano: se guarda igual y la próxima vez ya aparece.',
      'Completa el nombre y el <b>teléfono del cliente</b> (con el teléfono funcionan los botones de WhatsApp).',
      'En <b>Trabajo solicitado</b> marca el tipo de trabajo (mantención, diagnóstico, etc.) y escribe lo que dice el cliente.',
      'Elige el <b>asesor de servicio</b> (quien abre la orden y habla con el cliente) y el <b>técnico</b>.',
      'En <b>Fotos y daños al recibir</b> toca <b>📷 Tomar foto</b> y marca los daños en el dibujo: con el dedo dibuja una <b>raya</b> para un rayón o una <b>X</b> para una abolladura. Abajo aparece el botón <b>Foto del daño</b>. Para otro tipo de daño, <b>toca</b> la pieza y elige.',
      'En <b>Recepción y firma</b> marca el combustible y el estado, y pide al cliente que <b>firme con el dedo</b>.',
      'Al final toca <b>Guardar orden</b>: queda completa, con fotos, daños y firma. No hay que volver a abrirla; el presupuesto se arma después, cuando tengas el diagnóstico.',
      'Con <b>Enviar al cliente</b> le mandas la <b>orden de ingreso</b> en PDF: patente, kilometraje, combustible, estado, fotos y firma. Solo eso, sin presupuesto.',
    ],
    consejos: ['El presupuesto NO se arma al ingresar: se hace después, en la pestaña Presupuesto de la orden, cuando tengas el diagnóstico.', 'La app recuerda el último asesor que usaste en ese equipo.', 'El botón Guardar orden está al final del formulario a propósito, para que no se toque antes de terminar. Si falta un dato, guarda igual: la orden se puede editar después.', 'Lo escrito se guarda recién al tocar Guardar orden: no cierres la app a medio llenar.'],
  },
  {
    id: 'orden',
    titulo: 'La orden por dentro',
    ruta: 'orden',
    resumen: 'La orden va en 3 pasos: 1 Ingreso · 2 Diagnóstico y presupuesto · 3 Trabajo, cobro y entrega.',
    pasos: [
      '<b>Paso 1, Ingreso:</b> lo que llenaste al crear la orden: cliente y vehículo, trabajo solicitado, fotos, daños y recepción con firma. Aquí puedes corregirlo o completarlo.',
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
    dibujos: [['seguimiento', 'Esto ve tu cliente al abrir el enlace de seguimiento.']],
    pasos: [
      '<b>Enviar al cliente</b> (botón verde): elige el documento y la app arma el mensaje con tu saludo ("Hola Francisco, te saluda Carlos de Taller Los Robles, soy tu asesor de servicio…") y el estado del auto. Puedes cambiar el texto.',
      'Documentos: <b>Orden de ingreso</b> (al recibir el auto: patente, km, combustible, estado, fotos y firma), <b>Presupuesto</b> (cuando ya lo armaste) y <b>Orden de trabajo</b> (al terminar, con la cuenta). También puedes mandar <b>solo el mensaje</b>.',
      'Son <b>2 botones independientes</b>: <b>📄 Enviar PDF</b> abre el menú Compartir (elige WhatsApp y el chat del cliente) y <b>💬 Enviar mensaje con el enlace</b> abre directo el chat del cliente con el saludo y el enlace de seguimiento. Puedes usarlos en cualquier orden; solo falta tocar enviar en WhatsApp.',
      '<b>Por correo:</b> toca <b>✉ Enviar por correo</b> y se abre tu app de correo con la dirección del cliente, el asunto y el mismo mensaje con el enlace; solo falta tocar enviar. Para que el correo lleve el <b>PDF adjunto</b>, toca <b>📄 Enviar PDF</b> y elige tu app de correo en vez de WhatsApp. El correo del cliente se anota en los datos de la orden.',
      'El <b>enlace de seguimiento en vivo</b> viene marcado: con él el cliente ve en qué etapa va su auto' + (ORD ? ', las fotos, lo que encontraste en el taller (los hallazgos de la bitácora que marcaste para mostrarle)' : '') + ' y puede aprobar el presupuesto con un botón. Necesita internet. Arriba del mensaje dice si el enlace quedó listo; si sale ⚠️, toca Reintentar.',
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
    dibujos: [['danos', 'Raya = rayón. X = abolladura. Un toque = otros daños.'], ['firma', 'El cliente firma con el dedo en el recuadro blanco.']],
    pasos: [
      'La recepción se llena al crear la orden, en la misma pantalla. Después la encuentras en la orden, pestaña <b>Ingreso</b>, por si falta algo o hay que corregir.',
      '<b>Daños:</b> elige la vista del auto (Frente, Lado izquierdo, Lado derecho, Atrás, Techo) y <b>dibuja con el dedo sobre la pieza</b>: una <b>raya</b> marca un rayón y una <b>X</b> marca una abolladura, al tiro, con el botón para sacarle foto. Si <b>tocas</b> la pieza (parabrisas, capó, parachoque, puertas, focos, llantas…) eliges cualquier tipo: rayón, abolladura, quebrado, pintura, faltante.',
      'Sobre el dibujo, para subir o bajar la pantalla desliza el dedo recto hacia arriba o abajo, o desliza por fuera del dibujo.',
      'Cada daño queda con un número en el dibujo y en la lista. Toca un número para cambiarlo o quitarlo.',
      'Marca el nivel de combustible y lo que corresponda (testigos encendidos, rueda de repuesto, documentos, etc.).',
      'Anota objetos de valor y observaciones.',
      'Pide al cliente que <b>firme con el dedo</b> en el recuadro blanco. Si lo haces después, dentro de la orden, toca <b>Guardar recepción</b>.',
      'Si la firma quedó mal, toca <b>Borrar firma</b>: la app pregunta, la borra al tiro y el cliente firma de nuevo.',
    ],
    consejos: ['Los dibujos con los daños marcados, la lista, las fotos y la firma salen en el PDF de la orden de ingreso.'],
  },
  {
    id: 'caja',
    titulo: 'Caja: pagos y saldo (plan Pro)',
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
    id: 'bitacora',
    titulo: 'Bitácora del vehículo',
    ruta: 'orden',
    resumen: 'Anota lo que vas encontrando en el vehículo mientras está en el taller.',
    pasos: [
      'Está en la pestaña <b>Presupuesto</b> de la orden, bajo el diagnóstico.',
      'Elige qué es (<b>Hallazgo</b>, <b>Fuga</b>, <b>Pieza en mal estado</b>, <b>Repuesto adicional</b> o <b>Nota</b>), escribe el detalle y toca <b>Agregar a la bitácora</b>. Queda con fecha, hora y quién lo anotó. Puedes sumarle una foto.',
      'Si dejas marcado <b>"Mostrar al cliente en el PDF"</b>, sale en el presupuesto y en la orden de trabajo, bajo "Hallazgos en el taller"' + (ORD ? ', y también en el <b>enlace de seguimiento</b> que ve el cliente, con su foto' : '') + '. Si lo desmarcas, queda solo para el taller.',
      'Un <b>repuesto adicional</b> se puede pasar al presupuesto con un toque: queda como una línea nueva y solo falta ponerle el precio.',
    ],
    consejos: ['Anota apenas lo veas: después es fácil olvidar un detalle, y al cliente le da confianza ver cuándo se encontró cada cosa.'],
  },
  {
    id: 'historial',
    titulo: 'Hoja de vida del vehículo',
    ruta: 'orden',
    resumen: 'Todos los trabajos y hallazgos anteriores de esa patente.',
    pasos: ['En la pestaña <b>Ingreso</b> de cada orden aparecen las visitas anteriores del mismo vehículo, con fecha, kilometraje, trabajo y total. Toca una para abrirla.', 'Debajo salen los <b>hallazgos anotados en la bitácora</b> de esas visitas: sirve para saber qué se había advertido antes.'],
    consejos: [],
  },
  {
    id: 'motos',
    titulo: 'Motos',
    ruta: 'orden-nueva',
    resumen: 'La app atiende autos y motos con las mismas funciones.',
    pasos: [
      'Al crear una orden, en <b>Tipo de vehículo</b> elige <b>Moto</b>. Si la patente ya es conocida, se elige sola.',
      'Las listas de <b>marca y modelo</b> cambian a las de motos (Honda, Yamaha, Bajaj, Suzuki, KTM y más).',
      'El dibujo para marcar daños cambia a una moto, con 4 vistas: frente, lado izquierdo, lado derecho y atrás. Se usa igual: dibujas una raya (rayón) o una X (abolladura) sobre la pieza, o la tocas para elegir otro tipo de daño.',
      'La lista de "Estado al recibir" también cambia: espejos, casco, maleta, herramientas y documentos.',
    ],
    consejos: ['Si cambias de auto a moto después de marcar daños en una orden nueva, las marcas se quitan porque el dibujo es otro.'],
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
    titulo: 'Bodega de repuestos (plan Pro)',
    ruta: 'repuestos',
    resumen: 'Lo que compras para vender en las órdenes: stock, costo, precio de venta y cuánto ganas.',
    pasos: [
      'Entra por <b>Más → Repuestos</b>. Arriba cambias entre las tres bodegas: <b>Repuestos</b>, <b>Insumos</b> y <b>Herramientas</b>.',
      'Toca <b>+ Agregar repuesto</b>: nombre (ej: bomba de agua), <b>marca del vehículo</b> para la que sirve (ej: Chery), stock, cuándo avisar, <b>costo</b> y <b>precio de venta</b>. Ahí mismo ves la <b>utilidad</b> por unidad.',
      'Cuando llega mercadería, toca <b>+ Entrada</b>: cantidad, costo y el <b>número de factura</b> o el proveedor.',
      'En la orden, al agregar un repuesto al presupuesto, la lista muestra <b>primero los que sirven para la marca de ese vehículo</b> (con una ★). Al elegirlo trae su precio y su costo.',
      'El stock se descuenta solo cuando la orden pasa a <b>Terminado</b>, y la orden te muestra el costo de los repuestos y la utilidad.',
      'Si un repuesto queda en su mínimo o menos, aparece en la Torre y en "Con stock bajo".',
    ],
    consejos: ['En "Editar" ves los últimos movimientos de cada repuesto (entradas, facturas y órdenes donde se usó).'],
  },
  {
    id: 'insumos',
    titulo: 'Bodega de insumos (plan Pro)',
    ruta: 'insumos',
    resumen: 'Lo que se gasta en el taller y no se cobra aparte: aceites, líquidos, limpiadores, grasa, abrazaderas.',
    pasos: [
      'Entra por <b>Más → Insumos</b> y toca <b>+ Agregar insumo</b>: nombre, en qué se mide (unidades, litros, kilos, tarros), cuánto tienes, cuándo avisar y el costo de cada uno.',
      'Cada vez que ocupes algo, toca <b>− Usar</b> y escribe cuánto. Puedes anotar el <b>número de la orden</b> para saber en qué auto se gastó. Acepta decimales: 0,5 litros.',
      'Cuando compras más, toca <b>+ Entrada</b> con la cantidad, el costo y la factura.',
      'Arriba ves cuánto llevas <b>gastado este mes</b> y cuánto gastaste <b>el mes pasado</b>; en cada insumo, cuánto usaste en el mes.',
      'Cuando un insumo llega a su mínimo aparece en <b>Por acabarse</b> y en la Torre.',
    ],
    consejos: ['Anota el pedido completo cuando llega: así ves qué se usa de verdad y qué lleva meses sin tocarse.'],
  },
  {
    id: 'herramientas',
    titulo: 'Herramientas (plan Pro)',
    ruta: 'herramientas',
    resumen: 'El inventario de herramientas del taller y a quién se le prestó cada una. Es opcional.',
    pasos: [
      'Entra por <b>Más → Herramientas</b> y toca <b>+ Agregar herramienta</b>: nombre, para qué marca o uso sirve (ej: calador de sincronización Nissan), cantidad y dónde se guarda.',
      'Si alguien se lleva una, toca <b>Prestar</b> y escribe quién. Queda con la fecha y la hora.',
      'Cuando la devuelve, toca <b>Devolvió</b>. Con <b>Solo prestadas</b> ves al tiro quién tiene qué.',
    ],
    consejos: ['Busca por marca (ej: "Renault") para ver todas las herramientas especiales de esa marca.'],
  },
  {
    id: 'informes',
    titulo: 'Informes (plan Pro)',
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
      '<b>Marca del taller:</b> sube tu logo y elige tu color. Es lo que ve tu cliente en el PDF y en el seguimiento, y se aplica en todos los equipos del taller.',
      '<b>Apariencia:</b> modo claro, oscuro o automático. Se guarda en cada equipo.',
      '<b>Pantalla:</b> la app se ajusta sola a celular, tablet o computador; aquí puedes forzar una.',
      '<b>Servicios:</b> el catálogo con horas y valor. Desmarca "Activo" para ocultar uno sin borrarlo.',
      '<b>Personal:</b> agrega a quienes trabajan en el taller y marca si son <b>asesor de servicio</b>, <b>técnico</b> o ambos.',
      ORD ? '<b>Cuenta y nube:</b> el nombre del taller, el estado del plan, <b>Agregar otro equipo</b>, Sincronizar ahora y Cerrar sesión.' : '<b>Cuenta y nube:</b> la sesión, Sincronizar ahora y Cerrar sesión.',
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
    consejos: [ORD ? 'Si cambias de celular, actívalo con un link de <b>Ajustes → Agregar otro equipo</b> desde un equipo que ya tengas: aparece todo.' : 'Si cambias de celular, instala la app y entra con tu correo: aparece todo.', 'Cerrar sesión solo funciona cuando todo está subido a la nube, para que nunca se pierda nada.'],
  },
  {
    id: 'actualizaciones',
    titulo: 'Actualizaciones y sin internet',
    resumen: 'La app mejora sola, sin desinstalar nada.',
    pasos: [
      'Con internet, cada vez que abres la app ya trae lo último. No hay que desinstalar ni volver a instalar nada.',
      'Cuando haya una versión nueva aparece el aviso <b>"Hay una actualización"</b>: toca <b>Actualizar</b> para que también quede guardada para usarla sin internet. Tus datos no se tocan.',
      'Sin internet puedes seguir usando la app. El punto de arriba se pone gris; cuando vuelve la señal, se sincroniza solo.',
      ORD ? 'Tus datos están guardados en la nube: si cambias de teléfono, actívalo con un link nuevo y aparece todo.' : 'Tus datos están guardados en la nube: si cambias de teléfono o reinstalas la app, al entrar con tu correo aparece todo.',
    ],
    consejos: ['Punto verde = al día · amarillo = subiendo cambios · gris = sin internet · rojo = problema al sincronizar (toca Ajustes → Sincronizar ahora)' + (ORD ? ' o plan en solo lectura.' : '.'), 'Las listas de marcas y modelos y el dibujo de daños van dentro de la app: funcionan sin internet.'],
  },
].filter(Boolean).map(t => ({ ...t, pasos: t.pasos.filter(Boolean) }));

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
    ${(t.dibujos || []).filter(([k]) => DIBUJOS[k]).map(([k, pie]) => `<figure class="ayuda-figura">${DIBUJOS[k]}<figcaption>${pie}</figcaption></figure>`).join('')}
    <ol class="ayuda-pasos">${t.pasos.map(p => `<li>${p}</li>`).join('')}</ol>
    ${t.consejos.length ? `<div class="ayuda-consejo">💡 ${t.consejos.join('<br>💡 ')}</div>` : ''}`;
}
