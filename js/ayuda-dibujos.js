// Dibujos simples para la ayuda (botón "?" y guía). Son vectoriales y van dentro de la app: pesan muy poco,
// funcionan sin internet, se adaptan al tema claro u oscuro y al color del taller, y no muestran datos de ningún taller real.
// Los colores salen de las clases .ad-* de css/estilos.css.
const svg = (alto, cuerpo, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 ${alto}" role="img" aria-label="${titulo}" class="ayuda-dibujo">${cuerpo}</svg>`;
const celular = (x, y, an, al, dentro) => `<rect class="ad-borde" x="${x}" y="${y}" width="${an}" height="${al}" rx="12"/><rect class="ad-pantalla" x="${x + 5}" y="${y + 9}" width="${an - 10}" height="${al - 18}" rx="6"/>${dentro}`;
const flecha = (x1, y, x2) => `<path class="ad-flecha" d="M${x1} ${y} H${x2 - 6}"/><path class="ad-punta" d="M${x2} ${y} l-8 -5 v10 z"/>`;
const boton = (x, y, an, texto, clase = 'ad-boton') => `<rect class="${clase}" x="${x}" y="${y}" width="${an}" height="20" rx="10"/><text class="${clase}-t" x="${x + an / 2}" y="${y + 14}" text-anchor="middle">${texto}</text>`;

export const DIBUJOS = {
  // Entrar con el link de activación que llega por WhatsApp
  link: svg(150, `
    <rect class="ad-globo" x="10" y="26" width="128" height="62" rx="12"/>
    <text class="ad-t ad-chico" x="22" y="46">Tu link de activación:</text>
    <text class="ad-link" x="22" y="64">taller.ordenaito.cl/…</text>
    <text class="ad-t ad-chico ad-suave" x="22" y="80">WhatsApp</text>
    <circle class="ad-dedo" cx="96" cy="72" r="9"/>
    ${flecha(146, 58, 178)}
    ${celular(186, 8, 124, 134, `
      <text class="ad-t ad-fuerte" x="248" y="44" text-anchor="middle">Activa este equipo</text>
      <rect class="ad-campo" x="200" y="56" width="96" height="18" rx="6"/>
      ${boton(200, 84, 96, 'Activar')}
      <circle class="ad-ok" cx="248" cy="122" r="9"/><path class="ad-visto" d="M243 122 l4 4 l7 -8"/>`)}
    `, 'El link de activación llega por WhatsApp y al abrirlo el equipo queda activado'),

  // Agregar otro equipo desde Ajustes
  equipo: svg(150, `
    ${celular(12, 8, 110, 134, `
      <text class="ad-t ad-fuerte" x="67" y="40" text-anchor="middle">Ajustes</text>
      <text class="ad-t ad-chico ad-suave" x="67" y="56" text-anchor="middle">Cuenta y nube</text>
      ${boton(24, 66, 86, 'Agregar equipo')}
      <text class="ad-link" x="67" y="108" text-anchor="middle">link · 24 horas</text>`)}
    ${flecha(130, 74, 176)}
    <rect class="ad-borde" x="184" y="34" width="124" height="74" rx="8"/><rect class="ad-pantalla" x="190" y="40" width="112" height="62" rx="4"/>
    <path class="ad-borde" d="M172 114 h148 l-8 12 h-132 z"/>
    <circle class="ad-ok" cx="246" cy="71" r="11"/><path class="ad-visto" d="M240 71 l5 5 l8 -10"/>
    <text class="ad-t ad-chico" x="246" y="142" text-anchor="middle">Otro celular o computador</text>
    `, 'Desde Ajustes se crea un link para activar otro celular o computador'),

  // Listas de marca y modelo
  marca: svg(158, `
    <text class="ad-t ad-chico ad-fuerte" x="14" y="18">Marca</text>
    <rect class="ad-campo ad-activo" x="12" y="24" width="140" height="24" rx="8"/><text class="ad-t" x="22" y="41">to|</text>
    <rect class="ad-lista" x="12" y="52" width="140" height="96" rx="8"/>
    <rect class="ad-elegido" x="14" y="54" width="136" height="30" rx="6"/>
    <text class="ad-t ad-fuerte" x="22" y="74">Toyota</text><circle class="ad-dedo" cx="126" cy="70" r="9"/>
    <text class="ad-t" x="22" y="104">Foton</text><text class="ad-t ad-suave" x="22" y="134">…</text>
    <text class="ad-t ad-chico ad-fuerte" x="170" y="18">Modelo</text>
    <rect class="ad-campo" x="168" y="24" width="140" height="24" rx="8"/><text class="ad-t ad-suave" x="178" y="41">Elige o escribe</text>
    <rect class="ad-lista" x="168" y="52" width="140" height="96" rx="8"/>
    <text class="ad-t" x="178" y="74">Yaris</text><text class="ad-t" x="178" y="104">Corolla</text><text class="ad-t" x="178" y="134">Hilux</text>
    <path class="ad-raya" d="M170 84 h136 M170 114 h136 M14 114 h136"/>
    `, 'Al escribir la marca se despliega la lista; en modelo salen solo los de esa marca'),

  // Marcar daños dibujando con el dedo
  danos: svg(170, `
    <path class="ad-auto" d="M70 118 v-34 q0 -10 10 -14 l18 -8 l16 -32 q4 -8 14 -8 h64 q10 0 14 8 l16 32 l18 8 q10 4 10 14 v34 q0 6 -6 6 h-18 q-6 0 -6 -6 v-6 h-120 v6 q0 6 -6 6 h-18 q-6 0 -6 -6 z"/>
    <path class="ad-auto-l" d="M112 62 l12 -26 q2 -4 8 -4 h56 q6 0 8 4 l12 26 z M88 92 h34 M198 92 h34 M132 100 h56"/>
    <path class="ad-trazo" d="M140 84 l40 -16"/>
    <path class="ad-trazo" d="M222 96 l20 16 M242 96 l-20 16"/>
    <path class="ad-guia" d="M160 87 v40 M232 114 v20"/>
    <text class="ad-t ad-fuerte" x="160" y="142" text-anchor="middle">Una raya</text><text class="ad-t ad-chico" x="160" y="158" text-anchor="middle">= rayón</text>
    <text class="ad-t ad-fuerte" x="250" y="146" text-anchor="middle">Una X</text><text class="ad-t ad-chico" x="250" y="162" text-anchor="middle">= abolladura</text>
    <text class="ad-t ad-chico ad-suave" x="50" y="146" text-anchor="middle">Un toque:</text><text class="ad-t ad-chico ad-suave" x="50" y="160" text-anchor="middle">otros daños</text>
    <circle class="ad-dedo" cx="92" cy="106" r="9"/>
    `, 'Sobre el dibujo del vehículo: una raya marca rayón y una X marca abolladura'),

  // Firma del cliente y botón para borrarla
  firma: svg(140, `
    <text class="ad-t ad-chico ad-fuerte" x="14" y="18">Firma del cliente</text>
    <rect class="ad-papel" x="12" y="24" width="296" height="70" rx="8"/>
    <path class="ad-firma" d="M40 70 c10 -34 22 -34 20 -8 c-2 22 12 -30 26 -14 c8 10 -10 24 4 18 c16 -8 14 -30 30 -24 c12 6 -6 26 10 22 c14 -4 20 -22 34 -18 c8 4 2 14 14 12 l40 -8"/>
    <rect class="ad-borrar" x="12" y="104" width="120" height="26" rx="13"/><text class="ad-borrar-t" x="72" y="121" text-anchor="middle">✕ Borrar firma</text>
    <circle class="ad-dedo" cx="118" cy="122" r="9"/>
    <text class="ad-t ad-chico ad-suave" x="146" y="114">Si queda mal, se borra</text><text class="ad-t ad-chico ad-suave" x="146" y="128">y el cliente firma de nuevo</text>
    `, 'El cliente firma con el dedo; el botón Borrar firma permite repetirla'),

  // Lo que ve el cliente con el enlace de seguimiento
  seguimiento: svg(176, `
    ${celular(96, 6, 128, 164, `
      <text class="ad-t ad-chico ad-suave" x="110" y="32">Hola Ana</text>
      <text class="ad-t ad-fuerte" x="110" y="48">Su vehículo</text>
      <path class="ad-raya" d="M116 66 h88"/>
      <circle class="ad-ok" cx="116" cy="66" r="7"/><path class="ad-visto" d="M112.5 66 l2.5 3 l4.5 -6"/>
      <circle class="ad-paso-actual" cx="145" cy="66" r="7"/><circle class="ad-paso" cx="174" cy="66" r="7"/><circle class="ad-paso" cx="204" cy="66" r="7"/>
      <text class="ad-t ad-chico" x="110" y="92">Total</text><text class="ad-t ad-fuerte" x="210" y="92" text-anchor="end">$ 120.000</text>
      <path class="ad-raya" d="M110 100 h100"/>
      ${boton(110, 110, 100, 'Aprobar')}
      <text class="ad-t ad-chico ad-suave" x="160" y="150" text-anchor="middle">No por ahora</text>`)}
    <text class="ad-t ad-chico" x="46" y="60" text-anchor="middle">En qué etapa</text><text class="ad-t ad-chico" x="46" y="74" text-anchor="middle">va su vehículo</text>
    <path class="ad-guia" d="M82 66 h20"/>
    <text class="ad-t ad-chico" x="274" y="114" text-anchor="middle">Aprueba con</text><text class="ad-t ad-chico" x="274" y="128" text-anchor="middle">un botón</text>
    <path class="ad-guia" d="M214 120 h24"/>
    `, 'El cliente abre el enlace y ve la etapa, el presupuesto y un botón para aprobar'),
};
