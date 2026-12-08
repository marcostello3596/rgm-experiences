/**
 * /api/admin/account — cuentas de socios.
 *   POST { action: 'register', name, email, password }   → crea la cuenta PENDIENTE (no puede entrar hasta que el
 *                                                          administrador la habilita y le asigna departamentos)
 *   POST { action: 'changePassword', current, next }     → sólo con sesión de socio; cierra sus otras sesiones
 *
 * El registro responde lo mismo aunque el correo ya exista, para no revelar qué cuentas hay.
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { authenticate, createSessionCookie } from '../../server/session.js';
import { supabaseConfigured } from '../../server/supabase.js';
import {
  countPending, createUser, findByEmail, hashPassword, normEmail, PASSWORD_MIN, updateUser, validEmail, validName, validPassword, verifyPassword,
} from '../../server/users.js';
import { clientIp, limiter, sleep } from '../../server/limits.js';

const HOUR = 60 * 60 * 1000;
const registerByIp = limiter({ windowMs: HOUR, max: 5 });
const registerGlobal = limiter({ windowMs: HOUR, max: 40 });
const changeByUser = limiter({ windowMs: 15 * 60 * 1000, max: 5 });
const MAX_PENDING = 200;
const REGISTERED = 'Listo. Tu cuenta quedó creada y pendiente: cuando el administrador de RGM la habilite y te asigne tus departamentos, vas a poder entrar con tu correo y contraseña.';

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  if (!supabaseConfigured()) return fail(503, 'Las cuentas de socios todavía no están disponibles (falta la base de datos).');
  let body;
  try { body = await readJson(request, 4096); } catch { return fail(400, 'Pedido inválido.'); }
  if (body?.action === 'register') return register(request, body);
  if (body?.action === 'changePassword') return changePassword(request, body);
  return fail(400, 'Acción desconocida.');
}

async function register(request, body) {
  const ip = clientIp(request);
  if (registerGlobal.blocked('all') || registerByIp.blocked(ip)) return fail(429, 'Se crearon demasiadas cuentas seguidas. Probá de nuevo en una hora.');
  const name = String(body.name ?? '').trim();
  const email = normEmail(body.email);
  if (!validName(name)) return fail(400, 'Escribí tu nombre (entre 2 y 80 letras).');
  if (!validEmail(email)) return fail(400, 'El correo no parece válido.');
  if (!validPassword(body.password)) return fail(400, `La contraseña tiene que tener al menos ${PASSWORD_MIN} caracteres.`);
  registerByIp.hit(ip);
  registerGlobal.hit('all');
  try {
    if (await findByEmail(email)) { await sleep(300); return json({ ok: true, message: REGISTERED }); }
    if ((await countPending(MAX_PENDING)) > MAX_PENDING) return fail(429, 'Hay demasiadas cuentas esperando habilitación. Avisale al administrador de RGM.');
    await createUser({ email, name, passwordHash: await hashPassword(body.password) });
    return json({ ok: true, message: REGISTERED });
  } catch (e) {
    if (e && e.code === '23505') return json({ ok: true, message: REGISTERED }); // se registró en paralelo
    console.error('[account] registro', e);
    return fail(503, 'No se pudo crear la cuenta en este momento. Probá de nuevo en unos minutos.');
  }
}

async function changePassword(request, body) {
  const { auth, response } = await authenticate(request);
  if (response) return response;
  if (auth.role !== 'partner') return fail(403, 'La contraseña del administrador es el PIN (variable ADMIN_PIN en Vercel).');
  const user = auth.user;
  if (changeByUser.blocked(user.id)) return fail(429, 'Demasiados intentos. Probá de nuevo en 15 minutos.');
  if (!(await verifyPassword(body.current, user.password_hash))) {
    changeByUser.hit(user.id);
    await sleep(800);
    return fail(400, 'La contraseña actual no es correcta.');
  }
  if (!validPassword(body.next)) return fail(400, `La contraseña nueva tiene que tener al menos ${PASSWORD_MIN} caracteres.`);
  const sv = user.session_version + 1;
  try {
    await updateUser(user.id, { password_hash: await hashPassword(body.next), session_version: sv });
  } catch (e) {
    console.error('[account] contraseña', e);
    return fail(503, 'No se pudo cambiar la contraseña en este momento.');
  }
  changeByUser.clear(user.id);
  // Las demás sesiones de la cuenta quedan cerradas; ésta sigue con una cookie nueva.
  return json({ ok: true }, 200, { 'set-cookie': await createSessionCookie(request, { role: 'partner', uid: user.id, sv }) });
}
