// Plan del taller: Básica o Pro. La Básica trae lo esencial (ingreso, presupuesto, envío al cliente, seguimiento y agenda);
// la Pro suma bodegas, informes, caja y la utilidad de cada orden. Es la misma app: solo se ocultan pantallas.
// El nivel lo manda el servidor de Ordenaíto con el plan. Las instalaciones con Supabase (piloto) son siempre Pro.
// Los datos nunca se borran al cambiar de plan: lo de Pro queda guardado y vuelve a verse al subir.
import * as instalacion from './config-nube.js';
import { clave } from './espacio.js';
import { plan } from './nube.js';

const K = clave('nivel');
const leer = () => { try { return localStorage.getItem(K); } catch { return null; } };
const guardar = v => { try { localStorage.setItem(K, v); } catch { /* sin almacenamiento: se usa lo que diga el servidor */ } };

// Demostración: ?plan=basico o ?plan=pro en la dirección deja ver cada versión (queda elegida hasta cambiarla).
if (instalacion.DEMO) {
  const p = new URLSearchParams(location.search).get('plan');
  if (p === 'basico' || p === 'pro') guardar(p);
}

export function nivel() {
  if (instalacion.DEMO) return leer() === 'basico' ? 'basico' : 'pro';
  if (instalacion.NUBE !== 'ordenaito') return 'pro';
  const n = plan()?.nivel;
  if (n === 'basico' || n === 'pro') { if (leer() !== n) guardar(n); return n; }
  return leer() === 'basico' ? 'basico' : 'pro';   // sin internet todavía: el último que se supo
}
export const esPro = () => nivel() === 'pro';
export const NOMBRE_NIVEL = { basico: 'Básica', pro: 'Pro' };

/** Marca el plan en la página (el CSS oculta lo de Pro) y devuelve true si cambió. */
export function aplicarNivel() {
  const n = nivel(), raiz = document.documentElement;
  if (raiz.dataset.plan === n) return false;
  raiz.dataset.plan = n;
  return true;
}
