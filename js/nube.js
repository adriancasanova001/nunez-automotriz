// Conexión a la nube. Hay dos formas y cada instalación usa una sola (config-nube.js):
//   NUBE = 'ordenaito'  → servidor propio de Ordenaíto en Cloudflare (nube-ordenaito.js): se entra con un link de activación.
//   (sin NUBE)          → Supabase del taller (nube-supabase.js): correo y contraseña.
// El resto de la app importa siempre este archivo y no sabe cuál hay debajo.
import * as instalacion from './config-nube.js';

export const MODO = instalacion.NUBE === 'ordenaito' ? 'ordenaito' : 'supabase';
const impl = await (MODO === 'ordenaito' ? import('./nube-ordenaito.js') : import('./nube-supabase.js'));

export const {
  estado, configurada, escuchar, sesion, salir, papelera, versiones, listaRespaldos, obtenerRespaldo, restaurarVersion,
  descargarFoto, sincronizar, primeraCarga, iniciarAuto, crearSeguimiento, siguienteNumeroOrden, fijarNumeroOrden,
} = impl;
// Solo Supabase:
export const entrar = impl.entrar || (async () => { throw new Error('Este taller se activa con un link, no con contraseña.'); });
// Solo Ordenaíto:
export const activar = impl.activar || null;          // (token) → deja este equipo dentro del taller
export const tokenDeLink = impl.tokenDeLink || null;  // (texto pegado o hash) → token o ''
export const vincular = impl.vincular || null;        // () → {link, vence} para otro equipo
export const cerrarTodas = impl.cerrarTodas || null;
export const plan = impl.plan || (() => null);        // {estado, hasta, diasRestantes, pago} o null
