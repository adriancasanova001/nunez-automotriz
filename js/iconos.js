// Íconos de línea propios (un solo estilo en toda la app). Uso: ico('camara')
const T = {
  camara: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  imagen: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  basura: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9L17.500 7M10 11v5M14 11v5"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  nube: '<path d="M7 18.500a4.500 4.500 0 0 1-.6-8.960 6 6 0 0 1 11.500 1.300A3.800 3.800 0 0 1 17.500 18.500z"/>',
  espera: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  equipo: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>',
  historial: '<path d="M3.500 12a8.500 8.500 0 1 0 2.600-6.100L3.500 8.500"/><path d="M3.500 4v4.500H8M12 8v4.500l3 1.800"/>',
  campana: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15z"/><path d="M10 21h4"/>',
  caja: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  alerta: '<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.300v.2"/>',
  auto: '<path d="M5 12l1.600-4.300A2.500 2.500 0 0 1 9 6h6a2.500 2.500 0 0 1 2.400 1.700L19 12"/><rect x="3" y="12" width="18" height="6" rx="2"/><path d="M6.500 18v1.500M17.500 18v1.500M7 15h.2M16.800 15h.2"/>',
  llave: '<path d="M14.500 6.500a4 4 0 0 0-5.300 5.100L3.500 17.300V20.500h3.200l5.700-5.700a4 4 0 0 0 5.100-5.300l-2.600 2.600-2.400-.6-.6-2.400z"/>',
  cronometro: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.500M9.500 3h5"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  checkCirculo: '<circle cx="12" cy="12" r="9"/><path d="m8 12.300 2.800 2.800L16 9.800"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  xCirculo: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  archivo: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  sobre: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m3.500 7.500 8.500 6 8.500-6"/>',
  mensaje: '<path d="M4 5.500h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-8l-5 3.500V17H4a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1z"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  flecha: '<path d="m9 6 6 6-6 6"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',
};

export function ico(nombre, clase = '') {
  return `<svg class="ico${clase ? ' ' + clase : ''}" viewBox="0 0 24 24" aria-hidden="true">${T[nombre] || ''}</svg>`;
}
