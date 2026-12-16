/**
 * Beneficios para huéspedes: convenios con comercios y el Pase RGM.
 *
 * - Convenios: colección "benefits" de la base propia (Supabase), se cargan en el panel (Convenios). La página
 *   /beneficios/ muestra los activos.
 * - Pase RGM: el panel le crea a una reserva un código al azar y lo guarda en Beds24 como info item PASE. El link
 *   /pase/?r=<número de reserva>&c=<código> muestra el pase; el comercio lo escanea y ve, en vivo, si está vigente:
 *   del día del check-in al del check-out, con la reserva confirmada. Sin el código correcto no se ve nada.
 *   Al comercio sólo se le muestra el nombre (con la inicial del apellido), el departamento, las fechas y cuántos son.
 */
import { timingSafeEqual } from 'node:crypto';
import { beds24 } from './beds24.js';
import { loadCollections, storeConfigured } from './store.js';
import { listRooms, todayIso } from './public.js';

export const PASS_CODE = 'PASE';
export const BENEFIT_CATEGORIES = ['gastro', 'wine', 'cafe', 'bar', 'tours', 'transport', 'wellness', 'shopping', 'other'];

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const httpsUrl = (v) => {
  const s = str(v, 400);
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
};

/** Convenios activos, sólo los datos públicos, en el orden elegido en el panel. */
export async function publicBenefits() {
  if (!storeConfigured()) return [];
  const { benefits = [] } = await loadCollections(['benefits']);
  return benefits
    .filter((b) => b && b.active !== false && str(b.name, 80) && str(b.benefit, 80))
    .map((b) => ({
      id: str(b.id, 60),
      name: str(b.name, 80),
      category: BENEFIT_CATEGORIES.includes(b.category) ? b.category : 'other',
      benefit: { es: str(b.benefit, 80), en: str(b.benefitEn, 80), pt: str(b.benefitPt, 80) },
      conditions: { es: str(b.conditions, 400), en: str(b.conditionsEn, 400), pt: str(b.conditionsPt, 400) },
      address: str(b.address, 140),
      mapsUrl: httpsUrl(b.mapsUrl),
      link: httpsUrl(b.link),
      logo: httpsUrl(b.logo),
      order: Number(b.order) || 0,
    }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
}

const sameCode = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Estado del Pase RGM de una reserva.
 *   state: active (vigente hoy) · upcoming (todavía no empezó la estadía) · expired (ya terminó) ·
 *          pending (reserva sin confirmar) · cancelled · invalid (no existe o el código no coincide).
 */
export async function passStatus(reservation, code) {
  const r = str(reservation, 20);
  const c = str(code, 20).toUpperCase();
  if (!/^\d{4,12}$/.test(r) || !/^[A-Z0-9]{6,12}$/.test(c)) return { state: 'invalid' };
  const { data } = await beds24('GET', '/bookings', { query: { id: [r], includeInfoItems: true } });
  const b = ((data && data.data) || [])[0];
  const item = b && (b.infoItems || []).find((i) => String(i.code || '').toUpperCase() === PASS_CODE);
  if (!b || !item || !sameCode(str(item.text, 20).toUpperCase(), c)) return { state: 'invalid' };
  if (b.status === 'cancelled' || b.status === 'black') return { state: 'cancelled' };
  const today = todayIso();
  const state = b.status === 'request' || b.status === 'inquiry' ? 'pending' : today < b.arrival ? 'upcoming' : today > b.departure ? 'expired' : 'active';
  const room = (await listRooms().catch(() => [])).find((x) => x.roomId === Number(b.roomId));
  const first = str(b.firstName, 40).split(/\s+/)[0] || '';
  const last = str(b.lastName, 40);
  return {
    state,
    name: [first, last ? `${last[0].toUpperCase()}.` : ''].filter(Boolean).join(' ') || 'Huésped',
    apartment: room ? room.name : '',
    from: b.arrival,
    to: b.departure,
    guests: Math.max(1, Number(b.numAdult) || 1) + Math.max(0, Number(b.numChild) || 0),
    today,
  };
}
