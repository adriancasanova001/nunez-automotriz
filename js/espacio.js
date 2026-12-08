// Espacio de cada instalación en el navegador. Varios talleres comparten la misma dirección
// (taller.ordenaito.cl/<taller>/), así que cada uno guarda sus datos con su propio prefijo.
// La instalación antigua del piloto (github.io) conserva sus nombres de siempre para no perder datos locales.
// OJO: la misma regla está escrita a mano en index.html, guia.html y sw.js (corren antes que los módulos).
const partes = location.pathname.split('/');
const antigua = /github\.io$/.test(location.hostname);
export const ESPACIO = antigua ? 'nunez-' : 'tad-' + (partes.length > 2 && partes[1] ? partes[1] : 'local') + '-';
export const clave = nombre => ESPACIO + nombre;
export const NOMBRE_BD = antigua ? 'nunez-automotriz' : ESPACIO + 'datos';
