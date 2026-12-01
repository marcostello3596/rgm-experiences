/**
 * /api/admin/session
 *   GET    → { authenticated, configured }
 *   POST   { password: '<PIN>' } → inicia sesión (cookie HttpOnly)
 *   DELETE → cierra la sesión
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { clearSessionCookie, createSessionCookie, hasValidSession, passwordConfigured, passwordMatches } from '../../server/session.js';
import { beds24Configured } from '../../server/beds24.js';

// Freno contra intentos repetidos (por instancia del servidor; se reinicia con cada despliegue).
// Con un PIN de 6 dígitos esto es lo que impide probarlos todos: 5 fallos por IP y 20 fallos en total
// cada 15 minutos (el tope total frena también a quien rote de IP).
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_GLOBAL = 20;
let global = { first: 0, count: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clientIp = (request) => (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';

export async function GET(request) {
  return json({ ok: true, authenticated: await hasValidSession(request), configured: { password: passwordConfigured(), beds24: beds24Configured() } });
}

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  if (!passwordConfigured()) return fail(503, 'El servidor no tiene configurado el PIN del panel (variable ADMIN_PIN, 6 dígitos).');
  const ip = clientIp(request);
  const now = Date.now();
  if (now - global.first >= WINDOW_MS) global = { first: now, count: 0 };
  if (global.count >= MAX_GLOBAL) return fail(429, 'El ingreso está bloqueado por demasiados intentos. Probá de nuevo en 15 minutos.');
  const entry = attempts.get(ip);
  const recent = entry && now - entry.first < WINDOW_MS ? entry : { first: now, count: 0 };
  if (recent.count >= MAX_ATTEMPTS) return fail(429, 'Demasiados intentos. Probá de nuevo en 15 minutos.');
  let body;
  try { body = await readJson(request, 4096); } catch { return fail(400, 'Pedido inválido.'); }
  if (!(await passwordMatches(body && body.password))) {
    attempts.set(ip, { first: recent.first, count: recent.count + 1 });
    global.count += 1;
    await sleep(1000);
    const left = MAX_ATTEMPTS - recent.count - 1;
    return fail(401, left > 0 ? left === 1 ? "PIN incorrecto. Te queda 1 intento." : `PIN incorrecto. Te quedan ${left} intentos.` : 'PIN incorrecto. Probá de nuevo en 15 minutos.');
  }
  attempts.delete(ip);
  return json({ ok: true, authenticated: true }, 200, { 'set-cookie': await createSessionCookie(request) });
}

export async function DELETE(request) {
  return json({ ok: true, authenticated: false }, 200, { 'set-cookie': clearSessionCookie(request) });
}
