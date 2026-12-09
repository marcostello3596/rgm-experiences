/**
 * Prueba de punta a punta de las reservas de la página web (/api/public/* y /api/admin/web-config)
 * con Beds24 y Supabase simulados (sin red). Uso: node scripts/public-check.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
Object.assign(process.env, { ADMIN_PIN: '482913', BEDS24_REFRESH_TOKEN: 'refresh-de-prueba', SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'clave-de-servicio' });

const mod = async (p) => import(pathToFileURL(path.join(repo, p)).href);
const P = await mod('server/public.js');
const today = P.todayIso();
const d = (n) => P.addDays(today, n);

/* ---------------- Supabase simulado ---------------- */
const db = {
  pms_users: [],
  pms_docs: [
    { collection: 'experiences', id: 'exp_alta_montana', data: { id: 'exp_alta_montana', name: 'Alta Montaña', unit: 'person', currency: 'USD', price: 60, active: true, options: [] } },
    { collection: 'experiences', id: 'exp_termas_de_cacheuta', data: { id: 'exp_termas_de_cacheuta', name: 'Termas de Cacheuta', unit: 'person', currency: 'USD', price: 45, active: true, options: [{ id: 'opt_cacheuta_buffet', name: 'Traslado + entrada + almuerzo buffet', price: 70 }] } },
    { collection: 'experiences', id: 'exp_traslado', data: { id: 'exp_traslado', name: 'Traslado', unit: 'group', currency: 'USD', price: 0, active: true, options: [] } },
    { collection: 'experiences', id: 'exp_vieja', data: { id: 'exp_vieja', name: 'Vieja', unit: 'person', currency: 'USD', price: 10, active: false, options: [] } },
  ],
};
function filters(query) {
  const out = [];
  for (const [k, v] of new URLSearchParams(query)) {
    if (['select', 'order', 'limit', 'on_conflict'].includes(k)) continue;
    const [op, ...rest] = v.split('.');
    const val = rest.join('.');
    if (op === 'eq') out.push((r) => String(r[k]) === val);
    if (op === 'in') { const set = new Set(val.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, ''))); out.push((r) => set.has(String(r[k]))); }
  }
  return (r) => out.every((f) => f(r));
}
function supabase(url, init) {
  const u = new URL(url);
  const table = u.pathname.replace('/rest/v1/', '');
  const rows = db[table];
  const method = init.method ?? 'GET';
  const body = init.body ? JSON.parse(init.body) : null;
  const match = filters(u.search);
  const ok = (data, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status });
  if (method === 'GET') return ok(rows.filter(match).slice(0, Number(u.searchParams.get('limit') ?? 1e9)));
  if (method === 'POST' && table === 'pms_docs') {
    for (const r of body) { const i = rows.findIndex((x) => x.collection === r.collection && x.id === r.id); if (i >= 0) rows[i] = r; else rows.push(r); }
    return ok(null, 201);
  }
  if (method === 'PATCH') { for (const r of rows.filter(match)) Object.assign(r, body); return ok(null, 204); }
  return ok({ message: 'no simulado' }, 500);
}

/* ---------------- Beds24 simulado ---------------- */
const PROPS = [
  { id: 368016, name: 'Mitre I', currency: 'USD', roomTypes: [{ id: 757554, name: 'Mitre I', maxPeople: 4, minStay: 1, maxStay: 365, cleaningFee: 0 }] },
  { id: 368017, name: 'Amigorena', currency: 'USD', roomTypes: [{ id: 757555, name: 'Amigorena', maxPeople: 6, minStay: 1, maxStay: 365, cleaningFee: 20 }] },
  { id: 371005, name: 'Arístides', currency: 'USD', roomTypes: [{ id: 763922, name: 'Arístides', maxPeople: 4, minStay: 1, maxStay: 365 }] },
];
const CAL = {
  757554: [{ from: today, to: d(400), price1: 70, minStay: 2, numAvail: 1 }, { from: d(20), to: d(22), override: 'blackout' }, { from: d(30), to: d(30), override: 'noCheckIn' }],
  757555: [{ from: today, to: d(400), price1: 100, minStay: 1, numAvail: 0 }], // cerrado en Beds24
  763922: [{ from: today, to: d(400), numAvail: 1 }], // sin precio
};
let nextId = 5000;
const bookings = [
  { id: 1, roomId: 757554, propertyId: 368016, status: 'confirmed', arrival: d(5), departure: d(8), firstName: 'Ana', email: 'ana@correo.com' },
  { id: 2, roomId: 757554, propertyId: 368016, status: 'inquiry', arrival: d(10), departure: d(12) },
  { id: 3, roomId: 757554, propertyId: 368016, status: 'cancelled', arrival: d(12), departure: d(14) },
];
const writes = [];
let rejectNext = false;
function beds24(url, init) {
  const u = new URL(url);
  const p = u.pathname.replace('/api/v2', '');
  const method = init.method ?? 'GET';
  const ok = (data) => new Response(JSON.stringify({ success: true, data, pages: { nextPageExists: false } }), { status: 200 });
  if (p === '/authentication/token') return new Response(JSON.stringify({ token: 'acceso', expiresIn: 86400 }), { status: 200 });
  if (method === 'GET' && p === '/properties') return ok(PROPS);
  if (method === 'GET' && p === '/inventory/rooms/calendar') {
    const ids = u.searchParams.getAll('roomId').map(Number);
    return ok(ids.map((id) => ({ roomId: id, calendar: CAL[id] || [] })));
  }
  if (method === 'GET' && p === '/bookings') {
    const ids = u.searchParams.getAll('roomId').map(Number), st = u.searchParams.getAll('status');
    return ok(bookings.filter((b) => (!ids.length || ids.includes(b.roomId)) && (!st.length || st.includes(b.status))));
  }
  if (method === 'POST' && p === '/bookings') {
    const body = JSON.parse(init.body);
    writes.push(body);
    return new Response(JSON.stringify(body.map((b) => {
      if (b.id) { const x = bookings.find((y) => y.id === b.id); Object.assign(x, { status: b.status ?? x.status }); return { success: true, modified: { id: b.id } }; }
      if (rejectNext) { rejectNext = false; return { success: false, errors: [{ action: 'new booking', message: 'Room not available' }] }; }
      const nb = { ...b, id: ++nextId, propertyId: 368016, bookingTime: new Date().toISOString() };
      delete nb.actions;
      bookings.push(nb);
      return { success: true, new: { id: nb.id } };
    })), { status: 200 });
  }
  return new Response('{}', { status: 404 });
}
globalThis.fetch = async (url, init = {}) => (String(url).startsWith('https://sb.test') ? supabase(String(url), init) : beds24(String(url), init));

/* ---------------- Funciones ---------------- */
const stays = await mod('api/public/stays.js');
const reserve = await mod('api/public/reserve.js');
const webConfig = await mod('api/admin/web-config.js');
const session = await mod('api/admin/session.js');
let ipN = 0;
async function call(m, method, body, { cookie = '', ip, headers = {} } = {}) {
  const res = await m[method](new Request('http://localhost/api/x', {
    method,
    headers: { 'content-type': 'application/json', 'x-rgm-admin': '1', 'x-rgm-web': '1', 'x-forwarded-for': ip ?? `10.1.0.${++ipN}`, ...(cookie ? { cookie } : {}), ...headers },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  }));
  return { res, status: res.status, body: await res.json() };
}
const step = (t) => console.log('✓', t);
const decode = (rle) => rle.flatMap(([v, n]) => Array(n).fill(v));
const fresh = () => P._resetCaches();

// 1. Lo público: noches libres, precios y estadía mínima
let r = await call(stays, 'GET');
assert.equal(r.status, 200);
assert.match(r.res.headers.get('cache-control'), /s-maxage=60/);
const mitre = r.body.stays.find((s) => s.roomId === 757554);
assert.equal(mitre.open.length, 400);
assert.equal(mitre.open[0], '1');
assert.equal(mitre.open.slice(5, 8), '000', 'la reserva confirmada ocupa sus noches');
assert.equal(mitre.open[8], '1', 'el día de salida queda libre');
assert.equal(mitre.open.slice(10, 14), '1111', 'consultas (inquiry) y canceladas no ocupan');
assert.equal(mitre.open.slice(20, 23), '000', 'cerrado a mano (blackout)');
assert.deepEqual(mitre.noIn, [d(30)]);
assert.equal(decode(mitre.price)[0], 70);
assert.equal(decode(mitre.minStay)[0], 2);
assert.ok(!r.body.stays.find((s) => s.roomId === 757555).open.includes('1'), 'numAvail 0 = cerrado');
assert.ok(decode(r.body.stays.find((s) => s.roomId === 763922).price).every((v) => v === null), 'sin precio');
assert.equal(r.body.booking.enabled, false, 'sin configurar, las reservas online están apagadas');
assert.deepEqual(r.body.experiences.map((e) => e.id).sort(), ['exp_alta_montana', 'exp_termas_de_cacheuta', 'exp_traslado'], 'las inactivas no se publican');
assert.ok(!JSON.stringify(r.body).includes('Ana') && !JSON.stringify(r.body).includes('@'), 'no sale ningún dato de huéspedes');
step('la web recibe noches libres, precios, estadía mínima y precios de experiencias, sin datos de huéspedes');

// 2. Reservar con las reservas apagadas
const guest = { name: 'Laura Gómez', phone: '+54 9 261 555-1234', email: 'laura@correo.com', comments: 'Llegamos 18 h', lang: 'es' };
const stayBody = (over = {}) => ({ stay: { roomId: 757554, arrival: d(40), departure: d(43), guests: 2, extras: ['Cochera'] }, guest, payCurrency: 'USD', ...over });
r = await call(reserve, 'POST', stayBody());
assert.equal(r.status, 409);
assert.equal(r.body.code, 'closed');
step('con las reservas online apagadas, la web no puede reservar');

// 3. Configuración desde el PMS (sólo administrador)
const admin = ((await call(session, 'POST', { password: '482913' })).res.headers.get('set-cookie') || '').split(';')[0];
r = await call(webConfig, 'POST', { config: { enabled: true, depositPct: 30, holdHours: 24, arsRate: 1430, transferUSD: '', transferARS: '' } }, { cookie: admin });
assert.equal(r.status, 400, 'no se activa sin datos para transferir');
r = await call(webConfig, 'POST', { config: { enabled: true, depositPct: 130 } }, { cookie: admin });
assert.equal(r.status, 400);
r = await call(webConfig, 'POST', { config: { enabled: true, depositPct: 30, holdHours: 24, arsRate: '1430,5', transferUSD: 'Cuenta en dólares\nAlias: rgm.dolares', transferARS: 'Alias: rgm.pesos' } }, { cookie: admin });
assert.equal(r.status, 200);
assert.equal(r.body.config.arsRate, 1430.5);
assert.equal(r.body.config.channelMarkupPct, 20, 'sin recargo de canales queda el 20 % de RGM');
r = await call(webConfig, 'POST', { config: { ...r.body.config, channelMarkupPct: 150 } }, { cookie: admin });
assert.equal(r.status, 400, 'el recargo de los canales va de 0 a 100');
r = await call(webConfig, 'POST', { config: { enabled: true, depositPct: 30, holdHours: 24, arsRate: '1430,5', transferUSD: 'Cuenta en dólares\nAlias: rgm.dolares', transferARS: 'Alias: rgm.pesos', channelMarkupPct: '17,5' } }, { cookie: admin });
assert.equal(r.body.config.channelMarkupPct, 17.5);
r = await call(webConfig, 'POST', { config: { enabled: true } });
assert.equal(r.status, 401, 'sin sesión no se cambia');
r = await call(webConfig, 'GET', null, { cookie: admin });
assert.equal(r.body.config.depositPct, 30);
fresh();
r = await call(stays, 'GET');
assert.equal(r.body.booking.enabled, true);
assert.ok(!('channelMarkupPct' in r.body.booking), 'el recargo de los canales no se publica');
assert.deepEqual(r.body.booking.currencies, ['USD', 'ARS']);
assert.ok(!JSON.stringify(r.body).includes('rgm.dolares'), 'los datos de la cuenta no se publican en el listado');
step('el administrador configura seña, plazo, dólar y cuentas; sin sesión no se puede');

// 4. Reserva válida en dólares
r = await call(reserve, 'POST', stayBody());
assert.equal(r.status, 200, JSON.stringify(r.body));
assert.match(r.body.code, /^WEB-[A-Z2-9]{6}$/);
assert.equal(r.body.stay.total, 210);
assert.equal(r.body.stay.deposit, 63);
assert.deepEqual(r.body.stay.pay, { currency: 'USD', amount: 63 });
assert.match(r.body.stay.transfer, /rgm\.dolares/);
assert.ok(r.body.stay.holdUntil);
const created = writes.at(-1)[0];
assert.equal(created.status, 'request', 'entra pendiente y bloquea las fechas');
assert.equal(created.apiReference, r.body.code);
assert.deepEqual(created.actions, { checkAvailability: true });
assert.equal(created.price, 210);
assert.deepEqual(created.invoiceItems, [{ type: 'charge', qty: 1, amount: 210, description: 'Alojamiento' }]);
assert.equal(created.firstName, 'Laura');
assert.equal(created.lastName, 'Gómez');
assert.match(created.notes, /Seña 30 %: US\$ 63/);
assert.match(created.notes, /Extras pedidos: Cochera/);
step('reserva en dólares: total 3 noches × US$ 70, seña 30 % redondeada, pendiente en Beds24 con checkAvailability');

// 5. En pesos al dólar del PMS, con limpieza
r = await call(reserve, 'POST', { ...stayBody(), stay: { roomId: 757554, arrival: d(60), departure: d(62), guests: 4 }, payCurrency: 'ARS' });
assert.equal(r.status, 200, JSON.stringify(r.body));
assert.equal(r.body.stay.deposit, 42);
assert.deepEqual(r.body.stay.pay, { currency: 'ARS', amount: 60100, rate: 1430.5 });
assert.equal(r.body.stay.transfer, 'Alias: rgm.pesos');
step('seña en pesos: US$ 42 × $ 1.430,50 redondeado a $ 100');

// 6. Lo que no se puede
const expectCode = async (body, code, status) => { const x = await call(reserve, 'POST', body); assert.equal(x.body.code, code, JSON.stringify(x.body)); if (status) assert.equal(x.status, status); };
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(4), departure: d(7), guests: 2 } }), 'unavailable', 409);
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(40), departure: d(42), guests: 2 } }), 'unavailable', 409); // la que se reservó en el paso 4
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(70), departure: d(71), guests: 2 } }), 'min_stay', 409);
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(70), departure: d(73), guests: 5 } }), 'guests', 400);
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(-1), departure: d(2), guests: 2 } }), 'dates', 400);
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(30), departure: d(33), guests: 2 } }), 'no_checkin', 409);
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(70), departure: d(120), guests: 2 } }), 'too_long', 400);
await expectCode(stayBody({ stay: { roomId: 763922, arrival: d(70), departure: d(73), guests: 2 } }), 'no_price', 409);
await expectCode(stayBody({ stay: { roomId: 757555, arrival: d(70), departure: d(73), guests: 2 } }), 'unavailable', 409);
await expectCode(stayBody({ stay: { roomId: 999, arrival: d(70), departure: d(73), guests: 2 } }), 'room', 404);
await expectCode(stayBody({ payCurrency: 'EUR' }), 'currency', 400);
await expectCode(stayBody({ guest: { ...guest, phone: '12' } }), 'phone', 400);
await expectCode(stayBody({ guest: { ...guest, name: 'L' } }), 'name', 400);
rejectNext = true;
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(80), departure: d(83), guests: 2 } }), 'unavailable', 409);
r = await call(reserve, 'POST', stayBody({ website: 'http://spam' }));
assert.equal(r.status, 400);
r = await reserve.POST(new Request('http://localhost/api/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
assert.equal(r.status, 400, 'sin el encabezado propio de la web se rechaza');
step('ocupado, estadía mínima, huéspedes, fechas, sin precio, cerrado, moneda, datos, carrera con un canal y robots: todo rechazado');

// 7. Experiencias: quedan pendientes en el PMS con el precio del catálogo
r = await call(reserve, 'POST', { experiences: [{ id: 'exp_alta_montana', date: d(41), people: 3 }, { id: 'exp_termas_de_cacheuta', optionId: 'opt_cacheuta_buffet', date: d(42), people: 2 }, { id: 'exp_traslado', date: d(40), people: 4 }], guest });
assert.equal(r.status, 200, JSON.stringify(r.body));
assert.equal(r.body.stay, null);
const sales = db.pms_docs.filter((x) => x.collection === 'experienceSales').map((x) => x.data);
assert.equal(sales.length, 3);
const am = sales.find((s) => s.experienceId === 'exp_alta_montana');
assert.equal(am.total, 180); assert.equal(am.status, 'pending'); assert.equal(am.reservationId, null); assert.equal(am.customerPhone, guest.phone);
assert.equal(sales.find((s) => s.experienceId === 'exp_termas_de_cacheuta').total, 140);
assert.equal(sales.find((s) => s.experienceId === 'exp_traslado').total, 0, 'a convenir');
assert.equal(sales.find((s) => s.experienceId === 'exp_traslado').quantity, 1, 'por grupo');
await expectCode({ experiences: [{ id: 'exp_vieja', date: d(41), people: 2 }], guest }, 'experience', 409);
await expectCode({ experiences: [{ id: 'exp_alta_montana', date: d(-2), people: 2 }], guest }, 'exp_date', 400);
r = await call(reserve, 'POST', { ...stayBody({ stay: { roomId: 757554, arrival: d(90), departure: d(93), guests: 2 } }), experiences: [{ id: 'exp_alta_montana', date: d(91), people: 2 }] });
assert.equal(r.status, 200);
assert.ok(db.pms_docs.some((x) => x.collection === 'experienceSales' && x.data.reservationId === `res_b24_${nextId}`), 'la experiencia queda vinculada a la reserva');
step('pedidos de experiencias: pendientes en el PMS, con precio del catálogo y vinculados a la reserva');

// 8. Las reservas sin seña se cancelan solas; con un pago, no
const old = new Date(Date.now() - 30 * 3600_000).toISOString();
bookings.push({ id: 901, roomId: 757554, status: 'request', arrival: d(150), departure: d(152), apiReference: 'WEB-VIEJA1', referer: 'rgmexperiences.com', bookingTime: old });
bookings.push({ id: 902, roomId: 757554, status: 'request', arrival: d(160), departure: d(162), apiReference: 'WEB-PAGADA', bookingTime: old, invoiceItems: [{ type: 'payment', amount: 30 }] });
bookings.push({ id: 903, roomId: 757554, status: 'request', arrival: d(170), departure: d(172), apiReference: 'AIRBNB-1', bookingTime: old });
const n = await P.sweepExpired(await P.loadConfig(), { force: true });
assert.equal(n, 1);
assert.equal(bookings.find((b) => b.id === 901).status, 'cancelled');
assert.equal(bookings.find((b) => b.id === 902).status, 'request');
assert.equal(bookings.find((b) => b.id === 903).status, 'request');
step('a las 24 h sin seña se cancela sola; con un pago registrado o de otro canal, no');

// 9. Límite de reservas pendientes y de pedidos por IP
for (let i = 0; i < 15; i++) bookings.push({ id: 950 + i, roomId: 757554, status: 'request', arrival: d(200 + i * 3), departure: d(201 + i * 3), apiReference: `WEB-X${i}`, bookingTime: new Date().toISOString() });
await expectCode(stayBody({ stay: { roomId: 757554, arrival: d(300), departure: d(303), guests: 2 } }), 'busy', 429);
bookings.splice(bookings.findIndex((b) => b.id === 950), 15);
for (let i = 0; i < 6; i++) await call(reserve, 'POST', { experiences: [{ id: 'exp_alta_montana', date: d(41), people: 1 }], guest }, { ip: '10.9.9.9' });
r = await call(reserve, 'POST', { experiences: [{ id: 'exp_alta_montana', date: d(41), people: 1 }], guest }, { ip: '10.9.9.9' });
assert.equal(r.status, 429);
step('tope de reservas esperando seña y de pedidos por IP');

console.log('\nTodo bien.');
