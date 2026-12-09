/**
 * Prueba de punta a punta de las funciones de /api con Beds24 y Supabase simulados (sin red).
 * Comprueba que un socio sólo ve sus departamentos, sin datos de contacto, y que no puede escribir nada.
 * Uso: node scripts/server-check.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
Object.assign(process.env, { ADMIN_PIN: '482913', BEDS24_REFRESH_TOKEN: 'refresh-de-prueba', SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'clave-de-servicio' });

/* ---------------- Supabase simulado (pms_users y pms_docs) ---------------- */
const db = { pms_users: [], pms_docs: [] };
let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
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
  if (method === 'POST' && table === 'pms_users') {
    for (const r of body) {
      if (rows.some((x) => x.email === r.email)) return new Response(JSON.stringify({ code: '23505', message: 'duplicate key' }), { status: 409 });
      rows.push({ id: uuid(), name: '', role: 'partner', status: 'pending', property_ids: [], session_version: 1, created_at: new Date().toISOString(), approved_at: null, last_login_at: null, ...r });
    }
    return ok(null, 201);
  }
  if (method === 'POST' && table === 'pms_docs') {
    for (const r of body) { const i = rows.findIndex((x) => x.collection === r.collection && x.id === r.id); if (i >= 0) rows[i] = r; else rows.push(r); }
    return ok(null, 201);
  }
  if (method === 'PATCH') { for (const r of rows.filter(match)) Object.assign(r, body); return ok(null, 204); }
  if (method === 'DELETE') { db[table] = rows.filter((r) => !match(r)); return ok(null, 204); }
  return ok({ message: 'no simulado' }, 500);
}

/* ---------------- Beds24 simulado: IGNORA los filtros, para probar que el servidor filtra igual ---------------- */
const writes = [];
const PROPS = [
  { id: 1001, name: 'Depto del socio', roomTypes: [{ id: 2001, name: 'Depto del socio' }] },
  { id: 1002, name: 'Depto ajeno', roomTypes: [{ id: 2002, name: 'Depto ajeno' }] },
];
const BOOKINGS = [
  { id: 1, propertyId: 1001, roomId: 2001, status: 'confirmed', arrival: '2026-12-10', departure: '2026-12-12', firstName: 'Ana', lastName: 'Pérez', email: 'ana@correo.com', phone: '+54 261 111', mobile: '+54 9 261 222', notes: 'Clave de la caja: 4321', comments: 'Llego tarde', price: 100, commission: 15, invoiceItems: [{ id: 9, type: 'charge', description: 'Alojamiento', amount: 100, qty: 1, lineTotal: 100, createTime: '2026-12-01' }], infoItems: [{ id: 3, code: 'NOTA', text: 'Nota interna' }] },
  { id: 2, propertyId: 1002, roomId: 2002, status: 'confirmed', arrival: '2026-12-10', departure: '2026-12-15', firstName: 'Beto', lastName: 'Ajeno', email: 'beto@correo.com', price: 999 },
];
function beds24(url, init) {
  const u = new URL(url);
  const p = u.pathname.replace('/api/v2', '');
  const ok = (data) => new Response(JSON.stringify({ success: true, data, pages: { nextPageExists: false } }), { status: 200 });
  if (p === '/authentication/token') return new Response(JSON.stringify({ token: 'acceso', expiresIn: 86400 }), { status: 200 });
  if ((init.method ?? 'GET') !== 'GET') { writes.push(`${init.method} ${p}`); return new Response(JSON.stringify([{ success: true }]), { status: 200 }); }
  if (p === '/properties') return ok(PROPS);
  if (p === '/bookings') return ok(BOOKINGS);
  if (p === '/bookings/messages') return ok([{ id: 5, bookingId: 2, message: 'mensaje privado', source: 'guest' }]);
  if (p === '/inventory/rooms/calendar') return ok([{ roomId: 2001, propertyId: 1001, calendar: [] }, { roomId: 2002, propertyId: 1002, calendar: [] }]);
  return new Response('{}', { status: 404 });
}
globalThis.fetch = async (url, init = {}) => (String(url).startsWith('https://sb.test') ? supabase(String(url), init) : beds24(String(url), init));

/* ---------------- Funciones ---------------- */
const api = async (name) => import(pathToFileURL(path.join(repo, 'api', 'admin', `${name}.js`)).href);
const [session, account, users, bridge, store] = await Promise.all(['session', 'account', 'users', 'beds24', 'store'].map(api));
const cookieOf = (res) => (res.headers.get('set-cookie') || '').split(';')[0];
async function call(mod, method, body, cookie = '', ip = '10.0.0.1') {
  const res = await mod[method](new Request('http://localhost/api/admin/x', {
    method, headers: { 'content-type': 'application/json', 'x-rgm-admin': '1', 'x-forwarded-for': ip, ...(cookie ? { cookie } : {}) },
    body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body ?? {}),
  }));
  return { res, status: res.status, body: await res.json() };
}
const step = (t) => console.log('✓', t);

// Administrador con PIN
const admin = cookieOf((await call(session, 'POST', { password: '482913' })).res);
assert.ok(admin.startsWith('rgm_admin='));
step('el administrador entra con el PIN');

// Registro
let r = await call(account, 'POST', { action: 'register', name: 'Socia Prueba', email: 'Socia@Correo.com ', password: 'clave-segura-1' });
assert.equal(r.status, 200);
assert.equal(db.pms_users.length, 1);
assert.equal(db.pms_users[0].email, 'socia@correo.com');
assert.ok(db.pms_users[0].password_hash.startsWith('scrypt$') && !db.pms_users[0].password_hash.includes('clave-segura-1'));
r = await call(account, 'POST', { action: 'register', name: 'Otra', email: 'socia@correo.com', password: 'otra-clave-99' });
assert.equal(r.status, 200, 'un correo repetido responde igual (no revela cuentas)');
assert.equal(db.pms_users.length, 1);
r = await call(account, 'POST', { action: 'register', name: 'X', email: 'mal', password: '123' });
assert.equal(r.status, 400);
step('registro: cuenta pendiente, contraseña con scrypt, correo repetido no se revela');

// Pendiente: no entra
r = await call(session, 'POST', { email: 'socia@correo.com', password: 'clave-segura-1' }, '', '10.0.0.2');
assert.equal(r.status, 403);
r = await call(session, 'POST', { email: 'socia@correo.com', password: 'equivocada' }, '', '10.0.0.2');
assert.equal(r.status, 401);
step('una cuenta pendiente no puede entrar');

// Un socio no puede administrar cuentas; el admin las ve y habilita
r = await call(users, 'POST', { action: 'list' }, admin);
assert.equal(r.status, 200);
assert.equal(r.body.users.length, 1);
assert.equal(r.body.users[0].password_hash, undefined, 'la lista no expone la contraseña');
const uid = r.body.users[0].id;
r = await call(users, 'POST', { action: 'update', id: uid, status: 'active', propertyIds: ['1001'] }, admin);
assert.equal(r.status, 200);
assert.deepEqual(db.pms_users[0].property_ids, ['1001']);
step('el administrador habilita la cuenta y le asigna el departamento 1001');

// El socio entra
r = await call(session, 'POST', { email: 'socia@correo.com', password: 'clave-segura-1' }, '', '10.0.0.3');
assert.equal(r.status, 200);
const partner = cookieOf(r.res);
r = await call(session, 'GET', null, partner);
assert.equal(r.body.role, 'partner');
assert.deepEqual(r.body.user.propertyIds, ['1001']);
step('el socio entra y la sesión dice rol socio');

// Beds24 filtrado
r = await call(bridge, 'POST', { method: 'GET', path: '/properties', query: { includeAllRooms: true }, all: true }, partner);
assert.deepEqual(r.body.data.data.map((p) => p.id), [1001]);
r = await call(bridge, 'POST', { method: 'GET', path: '/bookings', query: { propertyId: [1002] }, all: true }, partner);
assert.deepEqual(r.body.data.data.map((b) => b.id), [1]);
const b = r.body.data.data[0];
for (const k of ['email', 'phone', 'mobile', 'notes', 'comments', 'infoItems']) assert.equal(b[k], undefined, `la reserva no trae ${k}`);
assert.equal(b.firstName, 'Ana');
assert.equal(b.invoiceItems[0].amount, 100);
r = await call(bridge, 'POST', { method: 'GET', path: '/inventory/rooms/calendar', query: { roomId: [2001, 2002] }, all: true }, partner);
assert.deepEqual(r.body.data.data.map((x) => x.roomId), [2001]);
r = await call(bridge, 'POST', { method: 'GET', path: '/inventory/rooms/calendar', query: { roomId: [2002] }, all: true }, partner);
assert.deepEqual(r.body.data.data, []);
step('Beds24: sólo sus propiedades, reservas y calendario, aunque pida otras; reservas sin contacto ni notas');

for (const req of [
  { method: 'GET', path: '/bookings/messages' },
  { method: 'POST', path: '/bookings', body: [{ id: 2, status: 'cancelled' }] },
  { method: 'POST', path: '/inventory/rooms/calendar', body: [{ roomId: 2001 }] },
  { method: 'DELETE', path: '/bookings', query: { id: [1] } },
  { method: 'POST', path: '/properties', body: [{ id: 1001 }] },
]) {
  r = await call(bridge, 'POST', req, partner);
  assert.equal(r.status, 403, `${req.method} ${req.path} rechazado`);
}
assert.deepEqual(writes, [], 'no llegó ninguna escritura a Beds24');
step('el socio no puede leer mensajes ni escribir nada en Beds24');

// Base propia
db.pms_docs.push(
  { collection: 'expenses', id: 'g1', data: { id: 'g1', propertyId: 'prop_b24_2001', amount: 10 } },
  { collection: 'expenses', id: 'g2', data: { id: 'g2', propertyId: 'prop_b24_2002', amount: 20 } },
  { collection: 'expenses', id: 'g3', data: { id: 'g3', propertyId: null, amount: 30 } },
  { collection: 'experienceSales', id: 'v1', data: { id: 'v1', total: 70 } },
  { collection: 'channelLinks', id: 'prop_b24_2001', data: { id: 'prop_b24_2001', bookingPropertyId: '17829716' } },
  { collection: 'channelLinks', id: 'prop_b24_2002', data: { id: 'prop_b24_2002', airbnbListingId: '1791407645432203571' } },
);
r = await call(store, 'POST', { action: 'load', collections: ['experiences', 'experienceSales', 'expenses', 'tasks', 'channelLinks'] }, partner);
assert.deepEqual(r.body.data.expenses.map((e) => e.id), ['g1']);
assert.deepEqual(r.body.data.experienceSales, []);
assert.deepEqual(r.body.data.channelLinks.map((l) => l.id), ['prop_b24_2001'], 'el socio ve los canales sólo de sus departamentos');
r = await call(store, 'POST', { action: 'sync', collection: 'channelLinks', upsert: [{ id: 'prop_b24_2001', airbnbListingId: '1' }], remove: [] }, partner);
assert.equal(r.status, 403);
r = await call(store, 'POST', { action: 'sync', collection: 'expenses', upsert: [{ id: 'g9', amount: 1 }], remove: [] }, partner);
assert.equal(r.status, 403);
r = await call(store, 'POST', { action: 'load', collections: ['expenses', 'channelLinks'] }, admin);
assert.equal(r.body.data.expenses.length, 3, 'el administrador ve todo');
assert.equal(r.body.data.channelLinks.length, 2);
step('base propia: el socio sólo ve gastos y canales de su departamento y no puede guardar');

r = await call(users, 'POST', { action: 'list' }, partner);
assert.equal(r.status, 403);
step('el socio no puede administrar cuentas');

// Quitarle el departamento vale al instante
await call(users, 'POST', { action: 'update', id: uid, propertyIds: [] }, admin);
r = await call(bridge, 'POST', { method: 'GET', path: '/bookings', all: true }, partner);
assert.deepEqual(r.body.data.data, []);
await call(users, 'POST', { action: 'update', id: uid, propertyIds: ['1001'] }, admin);
step('quitarle departamentos se aplica al instante');

// Cambio de contraseña: la cookie vieja deja de valer
r = await call(account, 'POST', { action: 'changePassword', current: 'mal', next: 'nueva-clave-22' }, partner);
assert.equal(r.status, 400);
r = await call(account, 'POST', { action: 'changePassword', current: 'clave-segura-1', next: 'nueva-clave-22' }, partner);
assert.equal(r.status, 200);
const partner2 = cookieOf(r.res);
assert.equal((await call(bridge, 'POST', { method: 'GET', path: '/properties' }, partner)).status, 401);
assert.equal((await call(bridge, 'POST', { method: 'GET', path: '/properties' }, partner2)).status, 200);
step('cambiar la contraseña cierra las otras sesiones');

// Contraseña temporal y deshabilitar
r = await call(users, 'POST', { action: 'resetPassword', id: uid }, admin);
assert.match(r.body.password, /^[A-Za-z2-9]{12}$/);
assert.equal((await call(bridge, 'POST', { method: 'GET', path: '/properties' }, partner2)).status, 401, 'la contraseña temporal cierra sesiones');
r = await call(session, 'POST', { email: 'socia@correo.com', password: r.body.password }, '', '10.0.0.4');
assert.equal(r.status, 200);
const partner3 = cookieOf(r.res);
await call(users, 'POST', { action: 'update', id: uid, status: 'disabled' }, admin);
assert.equal((await call(bridge, 'POST', { method: 'GET', path: '/properties' }, partner3)).status, 401);
assert.equal((await call(session, 'POST', { email: 'socia@correo.com', password: 'nueva-clave-22' }, '', '10.0.0.5')).status, 401);
step('contraseña temporal y deshabilitar la cuenta cortan el acceso');

// Cookie falsificada
const forged = 'rgm_admin=' + Buffer.from(JSON.stringify({ exp: 9e9, v: 2, role: 'admin' })).toString('base64url') + '.firma';
assert.equal((await call(bridge, 'POST', { method: 'GET', path: '/properties' }, forged)).status, 401);
step('una cookie falsificada no sirve');

// Freno de intentos
for (let i = 0; i < 5; i++) await call(session, 'POST', { email: 'socia@correo.com', password: 'mal' + i }, '', '10.0.0.9');
assert.equal((await call(session, 'POST', { email: 'socia@correo.com', password: 'mal' }, '', '10.0.0.10')).status, 429);
step('5 intentos fallidos bloquean la cuenta por 15 minutos');

await call(users, 'POST', { action: 'delete', id: uid }, admin);
assert.equal(db.pms_users.length, 0);
step('el administrador puede eliminar la cuenta');
console.log('\nTodo bien.');
