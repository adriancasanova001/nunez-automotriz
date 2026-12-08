// Datos públicos del proyecto Supabase "nunez-automotriz" (cuenta de Adrián).
// La clave "publishable" es pública por diseño: la seguridad la dan el inicio de sesión
// y las reglas de la base de datos (supabase/schema.sql). NUNCA poner aquí la clave secreta.
// Si se dejan vacíos, la app funciona solo en el dispositivo.
export const SUPABASE_URL = 'https://mjexwkkqhyoibwjnhmhg.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_2gEFsICwIte_ho2dRuHOXw_jou5pB9o';

// Marca de ESTA instalación (taller piloto). Se usa mientras el taller no suba su logo ni elija su color en Ajustes.
// En el producto general este bloque no existe: cada taller configura su marca.
export const TALLER_PILOTO = {
  nombre: 'JN Núñez Taller',
  logo: 'img/icono-192.png',
  logoGrande: 'img/marca-negro.jpg',
  logoDoc: 'img/logo-blanco.jpg',
  color: '#e10600',
};
