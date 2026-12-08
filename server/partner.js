/**
 * Lo que ve un socio (dueño de departamentos), aplicado en el servidor.
 *
 * - Sólo lectura: ningún pedido de escritura a Beds24 ni a la base de datos.
 * - Sólo sus propiedades (ids de Beds24 asignados por el administrador): se fuerza el filtro en el pedido a Beds24
 *   y además se filtra la respuesta, por si Beds24 ignorara el parámetro.
 * - De los huéspedes, sólo el nombre: sin correo, teléfono, notas, comentarios ni datos internos.
 * - Sin mensajes, experiencias ni tareas. Gastos: sólo los cargados a sus departamentos.
 */
import { beds24 } from './beds24.js';

export const PARTNER_PATHS = ['/properties', '/bookings', '/inventory/rooms/calendar', '/inventory/rooms/availability'];
export const READ_ONLY = 'Tu cuenta es de solo lectura.';

const BOOKING_FIELDS = [
  'id', 'propertyId', 'roomId', 'unitId', 'status', 'subStatus', 'arrival', 'departure', 'numAdult', 'numChild', 'firstName', 'lastName', 'country', 'country2',
  'price', 'commission', 'channel', 'apiReference', 'referer', 'bookingTime', 'modifiedTime', 'cancelTime', 'custom10',
];
const INVOICE_FIELDS = ['id', 'type', 'description', 'qty', 'amount', 'lineTotal', 'createTime'];

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]]));
const asList = (v) => (v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v]).map(Number).filter(Number.isFinite);

/** Ids de propiedad de Beds24 asignados a la cuenta. */
export const allowedProperties = (user) => new Set((user?.property_ids ?? []).map(Number).filter((n) => Number.isFinite(n) && n > 0));

/** Una reserva sin datos de contacto ni notas internas. */
export function sanitizeBooking(b) {
  const out = pick(b, BOOKING_FIELDS);
  if (Array.isArray(b?.invoiceItems)) out.invoiceItems = b.invoiceItems.map((i) => pick(i, INVOICE_FIELDS));
  return out;
}

// Habitaciones de cada propiedad (para limitar el calendario y los gastos). Se guarda unos minutos por instancia.
const ROOMS_MS = 5 * 60 * 1000;
const roomsCache = new Map();
export async function roomsOf(propertyIds, call = beds24) {
  const ids = [...propertyIds].sort((a, b) => a - b);
  if (!ids.length) return new Map();
  const key = ids.join(',');
  const hit = roomsCache.get(key);
  if (hit && Date.now() - hit.at < ROOMS_MS) return hit.rooms;
  const { data } = await call('GET', '/properties', { query: { id: ids, includeAllRooms: true }, all: true });
  const rooms = new Map();
  for (const p of (data && data.data) || []) if (propertyIds.has(p.id)) rooms.set(p.id, (p.roomTypes ?? []).map((r) => r.id));
  roomsCache.set(key, { at: Date.now(), rooms });
  return rooms;
}
export const clearRoomsCache = () => roomsCache.clear();

/** Ids de departamento del panel (uno por habitación de Beds24) que puede ver la cuenta. */
export async function partnerPropertyKeys(user, call = beds24) {
  const rooms = await roomsOf(allowedProperties(user), call);
  return new Set([...rooms.values()].flat().map((roomId) => `prop_b24_${roomId}`));
}

const EMPTY = () => ({ success: true, data: [], count: 0, pages: { nextPageExists: false, nextPageLink: null } });

/**
 * Pedido de un socio al puente de Beds24. Devuelve { status, error } para rechazarlo o { data, remaining }.
 */
export async function partnerBeds24(req, user, call = beds24) {
  const method = String(req?.method || '').toUpperCase();
  const path = String(req?.path || '');
  if (method !== 'GET' || !PARTNER_PATHS.includes(path)) return { status: 403, error: READ_ONLY };
  const allowed = allowedProperties(user);
  if (!allowed.size) return { data: EMPTY(), remaining: null };

  const query = { ...(req.query && typeof req.query === 'object' ? req.query : {}) };
  let rooms = null;
  if (path === '/properties') {
    const asked = asList(query.id).filter((id) => allowed.has(id));
    query.id = asked.length ? asked : [...allowed];
  } else if (path === '/bookings') {
    const asked = asList(query.propertyId).filter((id) => allowed.has(id));
    query.propertyId = asked.length ? asked : [...allowed];
  } else {
    rooms = new Set([...(await roomsOf(allowed, call)).values()].flat());
    const asked = asList(query.roomId).filter((id) => rooms.has(id));
    if (!asked.length) return { data: EMPTY(), remaining: null };
    query.roomId = asked;
    delete query.propertyId;
  }

  const { data, remaining } = await call('GET', path, { query, all: Boolean(req.all) });
  let list = Array.isArray(data?.data) ? data.data : [];
  if (path === '/properties') list = list.filter((p) => allowed.has(Number(p?.id)));
  else if (path === '/bookings') list = list.filter((b) => allowed.has(Number(b?.propertyId))).map(sanitizeBooking);
  else list = list.filter((r) => rooms.has(Number(r?.roomId)));
  return { data: { ...(data && typeof data === 'object' ? data : {}), data: list, count: list.length, pages: { nextPageExists: false, nextPageLink: null } }, remaining };
}
