/**
 * /api/public/beneficios — beneficios para los huéspedes de RGM (sin sesión).
 *   GET                          → { ok, partners: [...] } convenios activos (un minuto de caché en el CDN).
 *   GET ?r=<reserva>&c=<código>  → { ok, pass: { state, name, apartment, from, to, guests, today } } Pase RGM.
 *     state: active | upcoming | expired | pending | cancelled | invalid. No se guarda en caché.
 * Los intentos con un código que no coincide se limitan por IP (para que no se puedan probar códigos al azar).
 */
import { fail, json } from '../../server/http.js';
import { beds24Configured, Beds24Error } from '../../server/beds24.js';
import { clientIp, limiter } from '../../server/limits.js';
import { passStatus, publicBenefits } from '../../server/benefits.js';

const wrongByIp = limiter({ windowMs: 15 * 60_000, max: 20 });

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  if (params.has('r') || params.has('c')) {
    const ip = clientIp(request);
    if (wrongByIp.blocked(ip)) return fail(429, 'Demasiados intentos. Probá de nuevo en unos minutos.', { code: 'rate' });
    if (!beds24Configured()) return fail(503, 'No se puede validar el pase en este momento.', { code: 'unavailable' });
    try {
      const pass = await passStatus(params.get('r'), params.get('c'));
      if (pass.state === 'invalid') wrongByIp.hit(ip);
      return json({ ok: true, pass });
    } catch (e) {
      console.error('[public/beneficios] pase', e instanceof Beds24Error ? e.message : e);
      return fail(503, 'No se puede validar el pase en este momento.', { code: 'unavailable' });
    }
  }
  try {
    return json({ ok: true, partners: await publicBenefits() }, 200, { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' });
  } catch (e) {
    console.error('[public/beneficios]', e);
    return json({ ok: true, partners: [] }, 200, { 'cache-control': 'public, max-age=0, s-maxage=30' });
  }
}
