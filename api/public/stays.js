/**
 * /api/public/stays — lo que necesita la página web para mostrar precios y reservar (sin sesión).
 *   GET → { start, days, booking: { enabled, depositPct, holdHours, currencies, arsRate, maxNights },
 *           stays: [{ roomId, name, property, currency, maxGuests, cleaning, open, price, minStay, noIn, noOut }],
 *           experiences: [{ id, unit, currency, price, options }] }
 *   `open` tiene un carácter por noche desde `start` (1 = libre). `price` y `minStay` van como [[valor, noches], ...].
 * La respuesta se guarda un minuto en el CDN de Vercel, así Beds24 recibe pocos pedidos aunque haya muchas visitas.
 */
import { fail, json } from '../../server/http.js';
import { beds24Configured, Beds24Error } from '../../server/beds24.js';
import { publicStays } from '../../server/public.js';

export async function GET() {
  if (!beds24Configured()) return fail(503, 'Reservas online no disponibles.', { code: 'not_configured' });
  try {
    const payload = await publicStays();
    return json(payload, 200, { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' });
  } catch (e) {
    console.error('[public/stays]', e instanceof Beds24Error ? e.message : e);
    return fail(503, 'Reservas online no disponibles en este momento.', { code: 'unavailable' });
  }
}
