/**
 * Sesiones del panel.
 *
 * - Administrador: PIN compartido de 6 dígitos (variable ADMIN_PIN, sólo en el servidor).
 * - Socios: correo y contraseña (tabla pms_users). Sólo ven los departamentos que el administrador les asignó,
 *   y en modo lectura: ese filtro se aplica en el servidor (server/partner.js), no en el navegador.
 * - Al entrar se entrega una cookie HttpOnly firmada con HMAC-SHA256 con el rol; el navegador no puede leerla
 *   ni falsificarla. La clave de firma sale de ADMIN_PIN + BEDS24_REFRESH_TOKEN (+ SESSION_SECRET si existe):
 *   cambiar el PIN cierra todas las sesiones abiertas.
 * - En cada pedido de un socio se vuelve a leer su cuenta: si se deshabilita, cambia la contraseña o le quitan
 *   departamentos, vale al instante.
 */
import { fail, getCookie, isLocalHttp } from './http.js';
import { getUser } from './users.js';
import { supabaseConfigured } from './supabase.js';

export const COOKIE = 'rgm_admin';
const TTL_SECONDS = 12 * 60 * 60;
const enc = new TextEncoder();

const b64url = (buf) => Buffer.from(buf).toString('base64url');

async function key() {
  const material = [pin(), process.env.BEDS24_REFRESH_TOKEN || '', process.env.SESSION_SECRET || ''].join('\u0000');
  const digest = await crypto.subtle.digest('SHA-256', enc.encode('rgm-admin-session|' + material));
  return crypto.subtle.importKey('raw', digest, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const pin = () => String(process.env.ADMIN_PIN || '').trim();

export function passwordConfigured() {
  return /^\d{6}$/.test(pin());
}

/** Comparación en tiempo constante (se comparan los hashes para no filtrar el largo). */
export async function passwordMatches(candidate) {
  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(candidate ?? '').trim())));
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(pin())));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0 && passwordConfigured();
}

/** claims: { role: 'admin' } o { role: 'partner', uid, sv } (sv = versión de sesión de la cuenta). */
export async function createSessionCookie(request, claims = { role: 'admin' }) {
  const body = { exp: Math.floor(Date.now() / 1000) + TTL_SECONDS, v: 2, role: claims.role === 'partner' ? 'partner' : 'admin' };
  if (body.role === 'partner') Object.assign(body, { uid: String(claims.uid), sv: Number(claims.sv) });
  const payload = b64url(JSON.stringify(body));
  const sig = b64url(await crypto.subtle.sign('HMAC', await key(), enc.encode(payload)));
  return cookieHeader(request, `${payload}.${sig}`, TTL_SECONDS);
}

export const clearSessionCookie = (request) => cookieHeader(request, '', 0);

function cookieHeader(request, value, maxAge) {
  const secure = isLocalHttp(request) ? '' : '; Secure';
  return `${COOKIE}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

/** Lo firmado en la cookie si es válida y no venció; si no, null. Las cookies anteriores (sin rol) son del administrador. */
export async function readSession(request) {
  if (!passwordConfigured()) return null;
  const raw = getCookie(request, COOKIE);
  if (!raw || !raw.includes('.')) return null;
  const [payload, sig] = raw.split('.');
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(), Buffer.from(sig, 'base64url'), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!(typeof data.exp === 'number' && data.exp > Date.now() / 1000)) return null;
    if (!data.role || data.role === 'admin') return { role: 'admin' };
    if (data.role === 'partner' && typeof data.uid === 'string' && Number.isInteger(data.sv)) return { role: 'partner', uid: data.uid, sv: data.sv };
    return null;
  } catch {
    return null;
  }
}

/** true sólo con sesión de ADMINISTRADOR (PIN). */
export async function hasValidSession(request) {
  return (await readSession(request))?.role === 'admin';
}

/**
 * Quién hace el pedido: { role: 'admin' } o { role: 'partner', user } con la cuenta leída de la base.
 * null = sin sesión válida (o cuenta deshabilitada, pendiente o con la contraseña cambiada).
 */
export async function getAuth(request) {
  const s = await readSession(request);
  if (!s) return null;
  if (s.role === 'admin') return { role: 'admin' };
  if (!supabaseConfigured()) return null;
  const user = await getUser(s.uid);
  if (!user || user.status !== 'active' || user.session_version !== s.sv) return null;
  return { role: 'partner', user };
}

/** Para las funciones: { auth } o { response } listo para devolver (401 sin sesión, 503 si no se pudo verificar). */
export async function authenticate(request) {
  try {
    const auth = await getAuth(request);
    return auth ? { auth } : { response: fail(401, 'Tu sesión venció. Volvé a ingresar.') };
  } catch (e) {
    console.error('[session]', e);
    return { response: fail(503, 'No se pudo verificar tu cuenta en este momento. Probá de nuevo en unos minutos.') };
  }
}
