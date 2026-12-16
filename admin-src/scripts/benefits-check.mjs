/**
 * Prueba de /api/public/beneficios (convenios y Pase RGM) con Beds24 y Supabase simulados (sin red).
 * Uso: node scripts/benefits-check.mjs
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
const doc = (data) => ({ collection: 'benefits', id: data.id, data });
const db = {
  pms_docs: [
    doc({ id: 'b2', name: 'Café Central', category: 'cafe', benefit: '10 % OFF', conditions: 'De lunes a viernes', address: 'Peatonal 1', link: 'https://instagram.com/cafe', logo: 'javascript:alert(1)', active: true, order: 2 }),
    doc({ id: 'b1', name: 'Bodega Uno', category: 'wine', benefit: 'Copa de bienvenida', benefitEn: 'Welcome glass', conditions: '', address: '', mapsUrl: 'http://maps.example', active: true, order: 1 }),
    doc({ id: 'b3', name: 'Inactivo', category: 'bar', benefit: '2x1', active: false }),
    doc({ id: 'b4', name: 'Sin beneficio', category: 'raro', benefit: '', active: true }),
  ],
};
function supabase(url, init) {
  const u = new URL(url);
  const rows = db[u.pathname.replace('/rest/v1/', '')] || [];
  const col = (u.searchParams.get('collection') || '').replace(/^in\.\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, ''));
  if ((init.method ?? 'GET') === 'GET') return new Response(JSON.stringify(rows.filter((r) => col.includes(r.collection))), { status: 200 });
  return new Response('{}', { status: 500 });
}

/* ---------------- Beds24 simulado ---------------- */
const PROPS = [{ id: 368016, name: 'Mitre I', currency: 'USD', roomTypes: [{ id: 757554, name: 'Mitre I', maxPeople: 4 }] }];
const pase = (text) => [{ id: 1, code: 'PASE', text }, { id: 2, code: 'MONEDA', text: 'ARS' }];
const bookings = [
  { id: 91001, roomId: 757554, status: 'confirmed', arrival: d(-1), departure: d(2), firstName: 'Ana María', lastName: 'pérez', numAdult: 2, numChild: 1, infoItems: pase('K3F9XQ7M') },
  { id: 91002, roomId: 757554, status: 'new', arrival: d(5), departure: d(8), firstName: 'Luis', lastName: 'Gómez', numAdult: 1, infoItems: pase('AAAA2222') },
  { id: 91003, roomId: 757554, status: 'confirmed', arrival: d(-6), departure: d(-2), firstName: 'Eva', numAdult: 2, infoItems: pase('BBBB3333') },
  { id: 91004, roomId: 757554, status: 'cancelled', arrival: d(0), departure: d(3), firstName: 'Teo', numAdult: 2, infoItems: pase('CCCC4444') },
  { id: 91005, roomId: 757554, status: 'request', arrival: d(0), departure: d(3), firstName: 'Web', numAdult: 2, infoItems: pase('DDDD5555') },
  { id: 91006, roomId: 757554, status: 'confirmed', arrival: d(0), departure: d(3), firstName: 'Sin', numAdult: 2, infoItems: [] },
  { id: 91007, roomId: 757554, status: 'confirmed', arrival: d(0), departure: d(0), firstName: 'Hoy', numAdult: 2, infoItems: pase('EEEE6666') },
];
let bookingCalls = 0;
function beds24(url, init) {
  const u = new URL(url);
  const p = u.pathname.replace('/api/v2', '');
  const ok = (data) => new Response(JSON.stringify({ success: true, data, pages: { nextPageExists: false } }), { status: 200 });
  if (p === '/authentication/token') return new Response(JSON.stringify({ token: 'acceso', expiresIn: 86400 }), { status: 200 });
  if (p === '/properties') return ok(PROPS);
  if ((init.method ?? 'GET') === 'GET' && p === '/bookings') {
    bookingCalls++;
    const ids = u.searchParams.getAll('id').map(Number);
    return ok(bookings.filter((b) => ids.includes(b.id)).map((b) => (u.searchParams.get('includeInfoItems') === 'true' ? b : { ...b, infoItems: undefined })));
  }
  return new Response('{}', { status: 404 });
}
globalThis.fetch = async (url, init = {}) => (String(url).startsWith('https://sb.test') ? supabase(String(url), init) : beds24(String(url), init));

/* ---------------- Pruebas ---------------- */
const api = await mod('api/public/beneficios.js');
const get = async (query = '', ip = '10.9.0.1') => {
  const res = await api.GET(new Request(`http://localhost/api/public/beneficios${query}`, { headers: { 'x-forwarded-for': ip } }));
  return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json() };
};
const step = (t) => console.log('✓', t);

{
  const r = await get();
  assert.equal(r.status, 200);
  assert.match(r.cache, /s-maxage=60/);
  assert.deepEqual(r.body.partners.map((x) => x.name), ['Bodega Uno', 'Café Central']);
  const [uno, cafe] = r.body.partners;
  assert.deepEqual(uno.benefit, { es: 'Copa de bienvenida', en: 'Welcome glass', pt: '' });
  assert.equal(uno.mapsUrl, '', 'sólo links https');
  assert.equal(cafe.logo, '', 'nada de javascript:');
  assert.equal(cafe.link, 'https://instagram.com/cafe');
  assert.ok(!('active' in cafe) && !('updatedAt' in cafe));
  step('convenios: sólo activos con beneficio, ordenados, links https y sin campos internos');
}
{
  const r = await get('?r=91001&c=k3f9xq7m');
  assert.equal(r.status, 200);
  assert.equal(r.cache, 'no-store');
  assert.deepEqual(r.body.pass, { state: 'active', name: 'Ana P.', apartment: 'Mitre I', from: d(-1), to: d(2), guests: 3, today });
  step('pase vigente: nombre con inicial, departamento, fechas y huéspedes (el código no distingue mayúsculas)');
}
const state = async (q) => (await get(q, '10.9.0.2')).body.pass.state;
assert.equal(await state('?r=91002&c=AAAA2222'), 'upcoming');
assert.equal(await state('?r=91003&c=BBBB3333'), 'expired');
assert.equal(await state('?r=91004&c=CCCC4444'), 'cancelled');
assert.equal(await state('?r=91005&c=DDDD5555'), 'pending');
assert.equal(await state('?r=91007&c=EEEE6666'), 'active');
step('estados: todavía no empieza, vencido, cancelada, sin confirmar y vigente el día del check-out');
{
  for (const q of ['?r=91001&c=ZZZZ9999', '?r=91006&c=AAAA2222', '?r=99999&c=K3F9XQ7M', '?r=91001', '?c=K3F9XQ7M', '?r=abc&c=K3F9XQ7M', '?r=91001&c=K3F9-XQ7']) {
    const r = await get(q, '10.9.0.3');
    assert.deepEqual(r.body.pass, { state: 'invalid' }, q);
  }
  step('código equivocado, reserva sin pase o inexistente, o datos mal formados: no válido y sin datos del huésped');
}
{
  const before = bookingCalls;
  for (let i = 0; i < 20; i++) await get('?r=91001&c=ZZZZ' + String(1000 + i).slice(-4), '10.9.0.4');
  const r = await get('?r=91001&c=K3F9XQ7M', '10.9.0.4');
  assert.equal(r.status, 429);
  assert.ok(bookingCalls - before <= 20);
  const other = await get('?r=91001&c=K3F9XQ7M', '10.9.0.5');
  assert.equal(other.body.pass.state, 'active');
  step('20 códigos equivocados seguidos desde una IP la frenan 15 minutos; los pases válidos no cuentan');
}
console.log('\nTodo bien.');
