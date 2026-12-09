/**
 * /api/public/reserve — reservas desde la página web (sin sesión).
 *   POST {
 *     stay?: { roomId, arrival, departure, guests, extras?: [texto] },
 *     experiences?: [{ id, optionId?, date, people }],
 *     guest: { name, phone, email?, comments?, lang? },
 *     payCurrency?: 'USD' | 'ARS',          // moneda en que transfiere la seña (sólo con estadía)
 *     website?: ''                          // campo trampa: las personas no lo ven ni lo completan
 *   }
 *   → { ok, code, stay: {...} | null, experiences: [...] }
 *
 * La estadía entra a Beds24 como pendiente ("request": bloquea las fechas) y se confirma cuando el administrador
 * registra la seña en el PMS. Las experiencias quedan como ventas pendientes en el PMS: se confirma el cupo por WhatsApp.
 * El precio siempre lo calcula el servidor; lo que mande el navegador se ignora.
 */
import { fail, json, readJson } from '../../server/http.js';
import { beds24Configured, Beds24Error } from '../../server/beds24.js';
import { StoreError } from '../../server/supabase.js';
import { clientIp, limiter } from '../../server/limits.js';
import {
  bookingOpen, loadConfig, newCode, payCurrencies, pendingWebHolds, PublicError, quoteStay, requestExperiences, reserveStay, sweepExpired,
} from '../../server/public.js';

const HOUR = 60 * 60 * 1000;
const byIp = limiter({ windowMs: HOUR, max: 6 });
const global = limiter({ windowMs: HOUR, max: 80 });
/** Reservas de la web esperando la seña al mismo tiempo. Más que esto huele a alguien bloqueando el calendario. */
const MAX_PENDING = 15;
const MAX_EXPERIENCES = 8;

const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function cleanGuest(g) {
  const name = str(g && g.name, 80);
  const phone = str(g && g.phone, 30);
  const email = str(g && g.email, 254).toLowerCase();
  const comments = String((g && g.comments) ?? '').replace(/\r\n/g, '\n').trim().slice(0, 500);
  const lang = ['es', 'en', 'pt'].includes(g && g.lang) ? g.lang : 'es';
  if (name.length < 2) throw new PublicError('name', 'Escribí tu nombre y apellido.');
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 20 || /[^\d\s+()-]/.test(phone)) throw new PublicError('phone', 'Escribí un teléfono con WhatsApp.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new PublicError('email', 'El correo no parece válido.');
  return { name, phone, email, comments, lang };
}

export async function POST(request) {
  if (request.headers.get('x-rgm-web') !== '1' || !(request.headers.get('content-type') || '').includes('application/json')) return fail(400, 'Pedido rechazado.');
  const ip = clientIp(request);
  if (global.blocked('all') || byIp.blocked(ip)) return fail(429, 'Hiciste varias reservas seguidas. Probá más tarde o escribinos por WhatsApp.', { code: 'rate' });
  if (!beds24Configured()) return fail(503, 'Las reservas online no están disponibles. Escribinos por WhatsApp.', { code: 'closed' });

  let body;
  try { body = await readJson(request, 16 * 1024); } catch { return fail(400, 'Pedido inválido.'); }
  if (!body || typeof body !== 'object') return fail(400, 'Pedido inválido.');
  // Los robots completan todos los campos: si viene el campo trampa, se rechaza sin reservar nada.
  if (body.website) { byIp.hit(ip); return fail(400, 'Pedido inválido.'); }

  try {
    const guest = cleanGuest(body.guest);
    const s = body.stay && typeof body.stay === 'object' ? body.stay : null;
    const exps = (Array.isArray(body.experiences) ? body.experiences : []).slice(0, MAX_EXPERIENCES).map((x) => ({
      id: str(x && x.id, 80), optionId: x && x.optionId ? str(x.optionId, 80) : null, date: str(x && x.date, 10), people: Number(x && x.people),
    }));
    if (!s && !exps.length) throw new PublicError('nothing', 'Elegí un departamento o una experiencia.');

    const cfg = await loadConfig();
    if (!bookingOpen(cfg)) throw new PublicError('closed', 'Las reservas online no están activas. Escribinos por WhatsApp.', 409);
    byIp.hit(ip); global.hit('all');

    const code = newCode();
    let stay = null;
    if (s) {
      const payCurrency = String(body.payCurrency || '');
      if (!payCurrencies(cfg).includes(payCurrency)) throw new PublicError('currency', 'Elegí en qué moneda vas a transferir la seña.');
      await sweepExpired(cfg).catch((e) => console.error('[public/reserve] vencidas', e.message));
      if ((await pendingWebHolds()) >= MAX_PENDING) throw new PublicError('busy', 'Ahora no podemos tomar más reservas online. Escribinos por WhatsApp.', 429);
      const q = await quoteStay({ roomId: s.roomId, arrival: str(s.arrival, 10), departure: str(s.departure, 10), guests: Number(s.guests) });
      const extras = (Array.isArray(s.extras) ? s.extras : []).slice(0, 10).map((x) => str(x, 60)).filter(Boolean);
      stay = await reserveStay(q, { ...guest, extras }, cfg, payCurrency, code);
    }

    let experiences = [];
    let experiencesError = null;
    if (exps.length) {
      try {
        experiences = await requestExperiences(exps, guest, code, stay ? stay.bookingId : null);
      } catch (e) {
        // Si la estadía ya quedó reservada, no se pierde por un problema con las experiencias.
        if (!stay) throw e;
        experiencesError = e instanceof PublicError ? e.code : 'store';
        console.error('[public/reserve] experiencias', e.message);
      }
    }
    return json({ ok: true, code, stay, experiences, experiencesError });
  } catch (e) {
    if (e instanceof PublicError) return fail(e.status, e.message, { code: e.code, ...e.extra });
    if (e instanceof Beds24Error || e instanceof StoreError) {
      console.error('[public/reserve]', e.message);
      return fail(502, 'No pudimos registrar la reserva. Escribinos por WhatsApp.', { code: 'server' });
    }
    console.error('[public/reserve]', e);
    return fail(500, 'No pudimos registrar la reserva. Escribinos por WhatsApp.', { code: 'server' });
  }
}
