/**
 * /api/admin/session
 *   GET    → { authenticated, role, user, configured }
 *   POST   { password: '<PIN>' }          → ingreso del administrador (cookie HttpOnly)
 *   POST   { email, password }            → ingreso de un socio (cuenta habilitada por el administrador)
 *   DELETE → cierra la sesión
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { clearSessionCookie, createSessionCookie, getAuth, passwordConfigured, passwordMatches } from '../../server/session.js';
import { beds24Configured } from '../../server/beds24.js';
import { supabaseConfigured } from '../../server/supabase.js';
import { burnTime, findByEmail, normEmail, publicUser, updateUser, validEmail, verifyPassword } from '../../server/users.js';
import { clientIp, limiter, sleep } from '../../server/limits.js';

// PIN del administrador: con 6 dígitos esto es lo que impide probarlos todos: 5 fallos por IP y 20 en total
// cada 15 minutos (el tope total frena también a quien rote de IP).
const WINDOW_MS = 15 * 60 * 1000;
const pinByIp = limiter({ windowMs: WINDOW_MS, max: 5 });
const pinGlobal = limiter({ windowMs: WINDOW_MS, max: 20 });
// Socios: 10 fallos por IP, 5 por cuenta y 100 en total cada 15 minutos.
const partnerByIp = limiter({ windowMs: WINDOW_MS, max: 10 });
const partnerByEmail = limiter({ windowMs: WINDOW_MS, max: 5 });
const partnerGlobal = limiter({ windowMs: WINDOW_MS, max: 100 });

export async function GET(request) {
  let auth = null;
  try { auth = await getAuth(request); } catch (e) { console.error('[session]', e); }
  return json({
    ok: true,
    authenticated: Boolean(auth),
    role: auth?.role ?? null,
    user: auth?.role === 'partner' ? publicUser(auth.user) : null,
    configured: { password: passwordConfigured(), beds24: beds24Configured(), accounts: supabaseConfigured() },
  });
}

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  if (!passwordConfigured()) return fail(503, 'El servidor no tiene configurado el PIN del panel (variable ADMIN_PIN, 6 dígitos).');
  let body;
  try { body = await readJson(request, 4096); } catch { return fail(400, 'Pedido inválido.'); }
  return body && typeof body.email === 'string' ? partnerSignIn(request, body) : pinSignIn(request, body);
}

async function pinSignIn(request, body) {
  const ip = clientIp(request);
  if (pinGlobal.blocked('all')) return fail(429, 'El ingreso está bloqueado por demasiados intentos. Probá de nuevo en 15 minutos.');
  if (pinByIp.blocked(ip)) return fail(429, 'Demasiados intentos. Probá de nuevo en 15 minutos.');
  if (!(await passwordMatches(body && body.password))) {
    pinByIp.hit(ip);
    pinGlobal.hit('all');
    await sleep(1000);
    const left = pinByIp.left(ip);
    return fail(401, left > 0 ? left === 1 ? 'PIN incorrecto. Te queda 1 intento.' : `PIN incorrecto. Te quedan ${left} intentos.` : 'PIN incorrecto. Probá de nuevo en 15 minutos.');
  }
  pinByIp.clear(ip);
  return json({ ok: true, authenticated: true, role: 'admin' }, 200, { 'set-cookie': await createSessionCookie(request, { role: 'admin' }) });
}

async function partnerSignIn(request, body) {
  if (!supabaseConfigured()) return fail(503, 'Las cuentas de socios todavía no están disponibles (falta la base de datos).');
  const ip = clientIp(request);
  const email = normEmail(body.email);
  if (partnerGlobal.blocked('all')) return fail(429, 'El ingreso está bloqueado por demasiados intentos. Probá de nuevo en 15 minutos.');
  if (partnerByIp.blocked(ip) || partnerByEmail.blocked(email)) return fail(429, 'Demasiados intentos. Probá de nuevo en 15 minutos.');
  const password = typeof body.password === 'string' ? body.password : '';
  let user = null;
  try {
    user = validEmail(email) && password ? await findByEmail(email) : null;
  } catch (e) {
    console.error('[session] socio', e);
    return fail(503, 'No se pudo verificar tu cuenta en este momento. Probá de nuevo en unos minutos.');
  }
  const ok = user ? await verifyPassword(password, user.password_hash) : (await burnTime(password), false);
  if (!ok) {
    partnerByIp.hit(ip);
    partnerByEmail.hit(email);
    partnerGlobal.hit('all');
    await sleep(800);
    return fail(401, 'Correo o contraseña incorrectos.');
  }
  partnerByEmail.clear(email);
  if (user.status === 'pending') return fail(403, 'Tu cuenta todavía no está habilitada. Avisale al administrador de RGM para que te asigne tus departamentos.');
  if (user.status !== 'active') return fail(403, 'Tu cuenta está deshabilitada. Consultá con el administrador de RGM.');
  try { await updateUser(user.id, { last_login_at: new Date().toISOString() }); } catch { /* no impide entrar */ }
  return json(
    { ok: true, authenticated: true, role: 'partner', user: publicUser(user) },
    200,
    { 'set-cookie': await createSessionCookie(request, { role: 'partner', uid: user.id, sv: user.session_version }) },
  );
}

export async function DELETE(request) {
  return json({ ok: true, authenticated: false }, 200, { 'set-cookie': clearSessionCookie(request) });
}
