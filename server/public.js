/**
 * Datos y reservas de la página web pública.
 *
 * - Disponibilidad, precio por noche y estadía mínima salen de Beds24 (los mismos que edita el PMS en Tarifas).
 * - Los precios de las experiencias salen del catálogo del PMS (Supabase, colección experiences).
 * - La configuración de las reservas web (seña, horas para pagar, dólar y datos para transferir) la carga el
 *   administrador en PMS → Configuración → Reservas web; se guarda en pms_docs (collection 'config', id 'web').
 * - Una reserva de la web entra a Beds24 como "request" (bloquea las fechas) con apiReference WEB-XXXXXX.
 *   Si no llega la seña en el plazo configurado, se cancela sola (barrido en sweepExpired).
 *
 * Nada de lo que devuelve publicStays() identifica a un huésped: sólo noches libres u ocupadas, precios y reglas.
 */
import { randomBytes } from 'node:crypto';
import { beds24 } from './beds24.js';
import { rest, supabaseConfigured } from './supabase.js';
import { loadCollections, syncCollection } from './store.js';

export const TZ = 'America/Argentina/Mendoza';
/** Cuántos días hacia adelante se publican (algo más de un año). */
export const WINDOW_DAYS = 400;
/** Estadías más largas se consultan por WhatsApp. */
export const MAX_NIGHTS = 30;
export const WEB_PREFIX = 'WEB-';
export const WEB_REFERER = 'rgmexperiences.com';
/** Estados de Beds24 que ocupan la habitación (Inquiry no la ocupa). */
const BLOCKING = ['confirmed', 'new', 'request', 'black'];

/* ---------------- Fechas (siempre YYYY-MM-DD, hora de Mendoza) ---------------- */

export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const nightsBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
export function isIsoDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
/** "09/12 14:30" en hora de Mendoza. */
export function fmtLocal(iso) {
  const f = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  return f.format(new Date(iso)).replace(',', '');
}

/* ---------------- Configuración de las reservas web ---------------- */

/**
 * channelMarkupPct: cuánto más caros que la web están Airbnb y Booking.com (decisión de RGM: 20 %). Lo aplica Beds24
 * con el multiplicador de cada canal; el PMS lo usa para mostrar esos precios en Tarifas. No se publica.
 */
export const DEFAULT_CONFIG = Object.freeze({ enabled: false, depositPct: 30, holdHours: 24, arsRate: 0, transferUSD: '', transferARS: '', channelMarkupPct: 20 });

export async function loadConfig() {
  if (!supabaseConfigured()) return { ...DEFAULT_CONFIG, updatedAt: null };
  const rows = await rest('pms_docs', 'GET', '?select=data,updated_at&collection=eq.config&id=eq.web&limit=1');
  const row = rows && rows[0];
  return { ...DEFAULT_CONFIG, ...((row && row.data) || {}), updatedAt: row ? row.updated_at : null };
}

/** Valida lo que manda el PMS. Devuelve { config } o { error }. */
export function cleanConfig(input) {
  const c = input && typeof input === 'object' ? input : {};
  const num = (v) => (typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.')));
  const depositPct = num(c.depositPct), holdHours = num(c.holdHours), arsRate = num(c.arsRate);
  if (!Number.isInteger(depositPct) || depositPct < 0 || depositPct > 100) return { error: 'La seña tiene que ser un porcentaje entero entre 0 y 100.' };
  if (!Number.isInteger(holdHours) || holdHours < 0 || holdHours > 168) return { error: 'Las horas para pagar van de 0 (no se cancela sola) a 168.' };
  if (!Number.isFinite(arsRate) || arsRate < 0 || arsRate > 1e7) return { error: 'El dólar tiene que ser un número (pesos por cada US$ 1).' };
  const markup = c.channelMarkupPct === undefined || c.channelMarkupPct === '' ? DEFAULT_CONFIG.channelMarkupPct : num(c.channelMarkupPct);
  if (!Number.isFinite(markup) || markup < 0 || markup > 100) return { error: 'El recargo de Airbnb y Booking.com tiene que ser un porcentaje entre 0 y 100.' };
  const text = (v) => String(v ?? '').replace(/\r\n/g, '\n').trim();
  const transferUSD = text(c.transferUSD), transferARS = text(c.transferARS);
  if (transferUSD.length > 600 || transferARS.length > 600) return { error: 'Los datos para transferir pueden tener hasta 600 caracteres.' };
  const config = { enabled: Boolean(c.enabled), depositPct, holdHours, arsRate: Math.round(arsRate * 100) / 100, transferUSD, transferARS, channelMarkupPct: Math.round(markup * 100) / 100 };
  if (config.enabled && !payCurrencies(config).length) return { error: 'Para activar las reservas cargá los datos para transferir (en dólares, o en pesos junto con el dólar).' };
  return { config };
}

export async function saveConfig(config) {
  await rest('pms_docs', 'POST', '?on_conflict=collection,id',
    [{ collection: 'config', id: 'web', data: config, updated_at: new Date().toISOString() }], 'resolution=merge-duplicates,return=minimal');
}

/** Monedas en las que se puede pagar la seña: dólares si hay cuenta en dólares; pesos si hay cuenta en pesos y dólar cargado. */
export function payCurrencies(cfg) {
  const out = [];
  if (String(cfg.transferUSD || '').trim()) out.push('USD');
  if (String(cfg.transferARS || '').trim() && Number(cfg.arsRate) > 0) out.push('ARS');
  return out;
}
export const bookingOpen = (cfg) => Boolean(cfg.enabled) && payCurrencies(cfg).length > 0;

/* ---------------- Habitaciones de Beds24 ---------------- */

let roomsCache = null;
export async function listRooms(force = false) {
  if (!force && roomsCache && Date.now() - roomsCache.at < 10 * 60_000) return roomsCache.list;
  const { data } = await beds24('GET', '/properties', { query: { includeAllRooms: true }, all: true });
  const list = [];
  for (const p of (data && data.data) || []) {
    for (const r of p.roomTypes || []) {
      list.push({
        roomId: Number(r.id), propertyId: Number(p.id), name: String(r.name || p.name || ''), property: String(p.name || ''),
        currency: String(p.currency || 'USD').toUpperCase(), maxGuests: Number(r.maxPeople) || null,
        minStay: Number(r.minStay) || 1, maxStay: Number(r.maxStay) || 365, cleaning: Number(r.cleaningFee) || 0,
      });
    }
  }
  roomsCache = { at: Date.now(), list };
  return list;
}
export const _resetCaches = () => { roomsCache = null; staysCache = null; lastSweep = 0; };

/**
 * Noches de cada habitación entre `from` (incluido) y `to` (excluido):
 * { date, price, minStay, open, noIn, noOut }. Una noche está libre si Beds24 no la cerró (numAvail 0 u
 * override "blackout") y ninguna reserva activa la ocupa. Se cruzan las dos fuentes a propósito.
 */
export async function nightsFor(rooms, from, to) {
  const ids = rooms.map((r) => r.roomId);
  const out = new Map();
  if (!ids.length) return out;
  const [cal, bks] = await Promise.all([
    beds24('GET', '/inventory/rooms/calendar', {
      query: { roomId: ids, startDate: from, endDate: addDays(to, -1), includePrices: true, includeMinStay: true, includeNumAvail: true, includeOverride: true },
      all: true,
    }),
    beds24('GET', '/bookings', { query: { roomId: ids, departureFrom: addDays(from, 1), arrivalTo: addDays(to, -1), status: BLOCKING }, all: true }),
  ]);
  const days = nightsBetween(from, to);
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const index = new Map(dates.map((d, i) => [d, i]));
  for (const r of rooms) {
    out.set(r.roomId, dates.map((date) => ({ date, price: null, minStay: r.minStay || 1, open: true, noIn: false, noOut: false })));
  }
  for (const row of (cal.data && cal.data.data) || []) {
    const nights = out.get(Number(row.roomId));
    if (!nights) continue;
    for (const range of row.calendar || []) {
      if (!isIsoDate(range.from)) continue;
      const end = isIsoDate(range.to) && range.to < dates[dates.length - 1] ? range.to : dates[dates.length - 1];
      for (let d = range.from < from ? from : range.from; d <= end; d = addDays(d, 1)) {
        const i = index.get(d);
        if (i === undefined) continue;
        const n = nights[i];
        if (Number(range.price1) > 0) n.price = Number(range.price1);
        if (Number(range.minStay) > 0) n.minStay = Number(range.minStay);
        if (range.numAvail !== undefined && range.numAvail !== null && Number(range.numAvail) <= 0) n.open = false;
        const o = range.override;
        if (o === 'blackout') n.open = false;
        if (o === 'noCheckIn' || o === 'noCheckInOrCheckOut') n.noIn = true;
        if (o === 'noCheckOut' || o === 'noCheckInOrCheckOut') n.noOut = true;
      }
    }
  }
  for (const b of (bks.data && bks.data.data) || []) {
    if (!BLOCKING.includes(b.status)) continue;
    const nights = out.get(Number(b.roomId));
    if (!nights || !isIsoDate(b.arrival) || !isIsoDate(b.departure)) continue;
    for (let d = b.arrival; d < b.departure; d = addDays(d, 1)) {
      const i = index.get(d);
      if (i !== undefined) nights[i].open = false;
    }
  }
  return out;
}

/** [[valor, cantidad], ...] para mandar listas largas con pocos cambios. */
export function rle(values) {
  const out = [];
  for (const v of values) {
    const last = out[out.length - 1];
    if (last && last[0] === v) last[1] += 1;
    else out.push([v, 1]);
  }
  return out;
}

/* ---------------- Experiencias (catálogo del PMS) ---------------- */

export async function listExperiences() {
  if (!supabaseConfigured()) return [];
  const { experiences } = await loadCollections(['experiences']);
  return experiences.filter((e) => e && e.id && e.active !== false).map((e) => ({
    id: String(e.id), name: String(e.name || ''), unit: e.unit || 'person', currency: String(e.currency || 'USD'),
    price: Number(e.price) > 0 ? Number(e.price) : 0,
    options: (Array.isArray(e.options) ? e.options : []).filter((o) => o && o.id).map((o) => ({ id: String(o.id), name: String(o.name || ''), price: Number(o.price) > 0 ? Number(o.price) : 0 })),
  }));
}

/* ---------------- Lo que ve la web ---------------- */

let staysCache = null;
export async function publicStays({ maxAgeMs = 60_000 } = {}) {
  // Sin Beds24 no hay nada que publicar: la web sigue con las consultas por WhatsApp.
  if (staysCache && Date.now() - staysCache.at < maxAgeMs) return staysCache.payload;
  const cfg = await loadConfig().catch((e) => { console.error('[public] config', e.message); return { ...DEFAULT_CONFIG }; });
  await sweepExpired(cfg).catch((e) => console.error('[public] vencidas', e.message));
  const rooms = await listRooms();
  const from = todayIso(), to = addDays(from, WINDOW_DAYS);
  const nights = await nightsFor(rooms, from, to);
  const experiences = await listExperiences().catch((e) => { console.error('[public] experiencias', e.message); return []; });
  const payload = {
    ok: true,
    start: from,
    days: WINDOW_DAYS,
    booking: { enabled: bookingOpen(cfg), depositPct: cfg.depositPct, holdHours: cfg.holdHours, currencies: payCurrencies(cfg), arsRate: Number(cfg.arsRate) > 0 ? Number(cfg.arsRate) : null, maxNights: MAX_NIGHTS },
    stays: rooms.map((r) => {
      const n = nights.get(r.roomId) || [];
      return {
        roomId: r.roomId, name: r.name, property: r.property, currency: r.currency, maxGuests: r.maxGuests, cleaning: r.cleaning,
        open: n.map((x) => (x.open ? '1' : '0')).join(''),
        price: rle(n.map((x) => x.price)),
        minStay: rle(n.map((x) => x.minStay)),
        noIn: n.filter((x) => x.noIn).map((x) => x.date),
        noOut: n.filter((x) => x.noOut).map((x) => x.date),
      };
    }),
    experiences,
    updatedAt: new Date().toISOString(),
  };
  staysCache = { at: Date.now(), payload };
  return payload;
}

/* ---------------- Reservas sin seña: se cancelan solas ---------------- */

export const isWebBooking = (b) => String((b && b.apiReference) || '').startsWith(WEB_PREFIX) || (b && b.referer) === WEB_REFERER;
const hasPayment = (b) => (b.invoiceItems || []).some((i) => i.type === 'payment');

let lastSweep = 0;
/** Cancela las reservas de la web que siguen pendientes y sin ningún pago después de `holdHours`. */
export async function sweepExpired(cfg, { force = false } = {}) {
  if (!cfg || !(Number(cfg.holdHours) > 0)) return 0;
  if (!force && Date.now() - lastSweep < 10 * 60_000) return 0;
  lastSweep = Date.now();
  const { data } = await beds24('GET', '/bookings', { query: { status: ['request'], departureFrom: todayIso(), includeInvoiceItems: true }, all: true });
  const limit = Date.now() - Number(cfg.holdHours) * 3600_000;
  const expired = ((data && data.data) || []).filter((b) => b.status === 'request' && isWebBooking(b) && Date.parse(b.bookingTime || '') < limit && !hasPayment(b));
  if (!expired.length) return 0;
  await beds24('POST', '/bookings', {
    body: expired.map((b) => ({ id: b.id, status: 'cancelled', infoItems: [{ code: 'NOTA', text: `[Web] Se canceló sola: no se registró la seña dentro de las ${cfg.holdHours} h.` }] })),
  });
  staysCache = null;
  console.log(`[public] ${expired.length} reserva(s) de la web canceladas por falta de seña`);
  return expired.length;
}

/** Reservas de la web pendientes de seña (para frenar a quien quiera bloquear el calendario en masa). */
export async function pendingWebHolds() {
  const { data } = await beds24('GET', '/bookings', { query: { status: ['request'], departureFrom: todayIso() }, all: true });
  return ((data && data.data) || []).filter((b) => b.status === 'request' && isWebBooking(b)).length;
}

/* ---------------- Cotización y reserva de una estadía ---------------- */

export class PublicError extends Error {
  /** `code` lo traduce la web a cada idioma. */
  constructor(code, message, status = 400, extra = {}) { super(message); this.code = code; this.status = status; this.extra = extra; }
}

/** Precio y validación de una estadía contra Beds24 (en vivo, sin caché). */
export async function quoteStay({ roomId, arrival, departure, guests }) {
  const today = todayIso();
  if (!isIsoDate(arrival) || !isIsoDate(departure) || departure <= arrival) throw new PublicError('dates', 'Elegí la fecha de llegada y la de salida.');
  if (arrival < today) throw new PublicError('dates', 'La llegada no puede ser antes de hoy.');
  if (departure > addDays(today, WINDOW_DAYS)) throw new PublicError('too_far', 'Para fechas tan lejanas escribinos por WhatsApp.');
  const nights = nightsBetween(arrival, departure);
  if (nights > MAX_NIGHTS) throw new PublicError('too_long', `Para más de ${MAX_NIGHTS} noches escribinos por WhatsApp.`, 400, { max: MAX_NIGHTS });
  const room = (await listRooms()).find((r) => r.roomId === Number(roomId));
  if (!room) throw new PublicError('room', 'Ese departamento no se puede reservar online.', 404);
  const g = Number(guests);
  if (!Number.isInteger(g) || g < 1 || (room.maxGuests && g > room.maxGuests)) throw new PublicError('guests', `Ese departamento es para hasta ${room.maxGuests} huéspedes.`, 400, { max: room.maxGuests });
  // Se pide también la noche de salida para ver si permite salir ese día.
  const list = (await nightsFor([room], arrival, addDays(departure, 1))).get(room.roomId) || [];
  const stay = list.slice(0, nights), out = list[nights];
  if (stay.length !== nights) throw new PublicError('unavailable', 'Esas fechas no están disponibles.', 409);
  if (stay.some((n) => !n.open)) throw new PublicError('unavailable', 'Esas fechas no están disponibles.', 409);
  if (stay.some((n) => !(n.price > 0))) throw new PublicError('no_price', 'Esas fechas todavía no tienen precio: escribinos por WhatsApp.', 409);
  if (stay[0].noIn) throw new PublicError('no_checkin', 'Ese día no se puede llegar. Probá con otra fecha.', 409);
  if (out && out.noOut) throw new PublicError('no_checkout', 'Ese día no se puede salir. Probá con otra fecha.', 409);
  const minStay = stay[0].minStay || room.minStay || 1;
  if (nights < minStay) throw new PublicError('min_stay', `Desde esa fecha la estadía mínima es de ${minStay} noches.`, 409, { min: minStay });
  if (room.maxStay && nights > room.maxStay) throw new PublicError('too_long', `La estadía máxima es de ${room.maxStay} noches.`, 409, { max: room.maxStay });
  const accommodation = Math.round(stay.reduce((s, n) => s + n.price, 0) * 100) / 100;
  const cleaning = room.cleaning || 0;
  return { room, arrival, departure, nights, guests: g, accommodation, cleaning, total: Math.round((accommodation + cleaning) * 100) / 100, currency: room.currency };
}

/** Seña en la moneda de la reserva (dólares enteros hacia arriba) y, si paga en pesos, su equivalente redondeado a $100. */
export function depositFor(total, cfg, payCurrency) {
  const pct = Number(cfg.depositPct);
  const deposit = pct >= 100 ? total : Math.ceil((total * pct) / 100);
  const pay = payCurrency === 'ARS'
    ? { currency: 'ARS', amount: Math.ceil((deposit * Number(cfg.arsRate)) / 100) * 100, rate: Number(cfg.arsRate) }
    : { currency: 'USD', amount: deposit };
  return { deposit, pay };
}

/** Código para el huésped: WEB- y 6 caracteres sin los que se confunden (0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => WEB_PREFIX + Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');

function splitName(full) {
  const parts = full.trim().split(/\s+/);
  return { firstName: parts.slice(0, Math.max(1, parts.length - 1)).join(' '), lastName: parts.length > 1 ? parts[parts.length - 1] : '' };
}

const money = (n, c) => (c === 'ARS' ? `$ ${Math.round(n).toLocaleString('es-AR')}` : `US$ ${Number.isInteger(n) ? n : n.toFixed(2)}`);
const LANG = { es: 'Español', en: 'Inglés', pt: 'Portugués' };

/**
 * Crea la reserva pendiente en Beds24. `guest` = { name, email, phone, comments, lang, extras }.
 * Devuelve lo que la web muestra en el último paso.
 */
export async function reserveStay(q, guest, cfg, payCurrency, code = newCode()) {
  const { deposit, pay } = depositFor(q.total, cfg, payCurrency);
  const holdUntil = Number(cfg.holdHours) > 0 ? new Date(Date.now() + Number(cfg.holdHours) * 3600_000).toISOString() : null;
  const lines = [
    `Reserva desde la página web (${code}).`,
    `Seña ${cfg.depositPct} %: ${money(deposit, q.currency)}${pay.currency === 'ARS' ? ` — paga en pesos: ${money(pay.amount, 'ARS')} (dólar a ${money(pay.rate, 'ARS')})` : ' — paga en dólares'}.`,
    holdUntil ? `Si no llega el comprobante antes del ${fmtLocal(holdUntil)} (hora de Mendoza), la reserva se cancela sola.` : 'No se cancela sola si no llega la seña.',
    guest.extras && guest.extras.length ? `Extras pedidos: ${guest.extras.join(', ')}.` : '',
    guest.comments ? `Comentarios del huésped: ${guest.comments}` : '',
    `Idioma: ${LANG[guest.lang] || 'Español'}.`,
  ].filter(Boolean);
  const { firstName, lastName } = splitName(guest.name);
  const charges = [{ type: 'charge', qty: 1, amount: q.accommodation, description: 'Alojamiento' }];
  if (q.cleaning > 0) charges.push({ type: 'charge', qty: 1, amount: q.cleaning, description: 'Limpieza' });
  const { data } = await beds24('POST', '/bookings', {
    body: [{
      roomId: q.room.roomId, status: 'request', arrival: q.arrival, departure: q.departure, numAdult: q.guests, numChild: 0,
      firstName, lastName, email: guest.email || '', phone: guest.phone, mobile: guest.phone,
      notes: lines.join('\n'), price: q.total, invoiceItems: charges, referer: WEB_REFERER, apiReference: code,
      infoItems: [{ code: 'NOTA', text: `[Web] Pendiente de la seña de ${money(deposit, q.currency)}${holdUntil ? ` hasta el ${fmtLocal(holdUntil)}` : ''}.` }],
      actions: { checkAvailability: true },
    }],
  });
  const r = Array.isArray(data) ? data[0] : null;
  const id = r && r.new && Number(r.new.id);
  if (!r || r.success === false || !id) {
    const msg = ((r && r.errors) || []).map((e) => [e.field, e.message].filter(Boolean).join(': ')).join(' · ');
    console.error('[public] Beds24 rechazó la reserva', msg || JSON.stringify(data).slice(0, 300));
    if (/avail|disponib|overbook|full/i.test(msg)) throw new PublicError('unavailable', 'Esas fechas se acaban de ocupar.', 409);
    throw new PublicError('beds24', 'No pudimos registrar la reserva. Escribinos por WhatsApp.', 502);
  }
  staysCache = null;
  return {
    code, bookingId: id, roomId: q.room.roomId, name: q.room.name, arrival: q.arrival, departure: q.departure, nights: q.nights, guests: q.guests,
    accommodation: q.accommodation, cleaning: q.cleaning, total: q.total, currency: q.currency,
    depositPct: cfg.depositPct, deposit, pay, holdUntil, holdHours: cfg.holdHours,
    transfer: pay.currency === 'ARS' ? cfg.transferARS : cfg.transferUSD,
  };
}

/* ---------------- Pedidos de experiencias (quedan pendientes en el PMS) ---------------- */

/**
 * `items` = [{ id, optionId, date, people }]. Precio desde el catálogo del PMS; precio 0 = a convenir.
 * Se guardan como ventas Pendientes (no suman ingresos hasta que se confirman en el PMS).
 */
export async function requestExperiences(items, guest, code, bookingId = null) {
  if (!items.length) return [];
  if (!supabaseConfigured()) throw new PublicError('store', 'No pudimos registrar el pedido. Escribinos por WhatsApp.', 503);
  const catalog = await listExperiences();
  const today = todayIso();
  const now = new Date().toISOString();
  const docs = items.map((it, k) => {
    const exp = catalog.find((e) => e.id === it.id);
    if (!exp) throw new PublicError('experience', 'Una de las experiencias ya no está disponible.', 409);
    const opt = it.optionId ? exp.options.find((o) => o.id === it.optionId) : null;
    if (it.optionId && !opt) throw new PublicError('experience', 'Esa opción ya no está disponible.', 409);
    if (!isIsoDate(it.date) || it.date < today || it.date > addDays(today, WINDOW_DAYS)) throw new PublicError('exp_date', 'Elegí la fecha de la experiencia.');
    const people = Number(it.people);
    if (!Number.isInteger(people) || people < 1 || people > 40) throw new PublicError('people', 'Elegí para cuántas personas.');
    const unitPrice = opt ? opt.price : exp.price;
    const quantity = exp.unit === 'person' ? people : 1;
    return {
      id: `sale_web${Date.now().toString(36)}${k}${randomBytes(3).toString('hex')}`,
      experienceId: exp.id, optionId: opt ? opt.id : null, label: opt ? `${exp.name} · ${opt.name}` : exp.name,
      date: it.date, quantity, unitPrice, total: unitPrice * quantity, currency: exp.currency || 'USD', cost: 0, status: 'pending',
      reservationId: bookingId ? `res_b24_${bookingId}` : null,
      customerName: guest.name, customerPhone: guest.phone, paid: 0, paymentMethod: 'transfer',
      notes: [`Pedido desde la página web (${code}) para ${people} ${people === 1 ? 'persona' : 'personas'}.`, guest.email ? `Correo: ${guest.email}.` : '', guest.comments ? `Comentarios: ${guest.comments}` : ''].filter(Boolean).join(' '),
      createdAt: now,
      _people: people,
    };
  });
  await syncCollection('experienceSales', docs.map(({ _people, ...d }) => d));
  return docs.map((d) => ({ id: d.experienceId, optionId: d.optionId, label: d.label, date: d.date, people: d._people, unitPrice: d.unitPrice, total: d.total, currency: d.currency }));
}
