/**
 * Almacén propio del panel (lo que Beds24 no guarda): experiencias, ventas de experiencias, gastos y tareas.
 *
 * Una sola tabla de Postgres en Supabase (supabase/pms_docs.sql): pms_docs(collection, id, data jsonb).
 * Se habla con la API REST de Supabase usando la clave de servicio, sólo desde el servidor.
 * Variables (las carga la integración de Supabase en Vercel): SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
 * (también se aceptan SUPABASE_SECRET_KEY o NEXT_PUBLIC_SUPABASE_URL).
 */
export const COLLECTIONS = ['experiences', 'experienceSales', 'expenses', 'tasks'];

// La integración de Vercel puede anteponer un prefijo a los nombres (ej. STORAGE_SUPABASE_URL): se aceptan todos.
const env = (...suffixes) => {
  for (const sfx of suffixes) if (process.env[sfx]) return process.env[sfx];
  for (const sfx of suffixes) {
    const k = Object.keys(process.env).find((name) => name.endsWith('_' + sfx) && process.env[name]);
    if (k) return process.env[k];
  }
  return '';
};
const url = () => env('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL').replace(/\/$/, '');
const key = () => env('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY');

export const storeConfigured = () => Boolean(url() && key());

export class StoreError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; }
}

async function rest(method, query, body, prefer) {
  const res = await fetch(`${url()}/rest/v1/pms_docs${query}`, {
    method,
    headers: {
      apikey: key(), authorization: `Bearer ${key()}`, accept: 'application/json',
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(prefer ? { prefer } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (/pms_docs/.test(text) && /does not exist|relation|schema cache/i.test(text)) throw new StoreError('La base de datos no tiene la tabla pms_docs todavía (supabase/pms_docs.sql).', 503);
    throw new StoreError(`La base de datos respondió ${res.status}.`);
  }
  return res.status === 204 ? null : res.json().catch(() => null);
}

const inList = (ids) => `(${ids.map((x) => `"${String(x).replace(/["\\]/g, '')}"`).join(',')})`;

/** Todos los documentos de las colecciones pedidas: { coleccion: [data, ...] }. */
export async function loadCollections(names) {
  const rows = await rest('GET', `?select=collection,id,data&collection=in.${inList(names)}&order=id.asc&limit=20000`);
  const out = Object.fromEntries(names.map((n) => [n, []]));
  for (const r of rows || []) if (out[r.collection]) out[r.collection].push({ ...r.data, id: r.id });
  return out;
}

/** Guarda (crea o reemplaza) y borra documentos de una colección. */
export async function syncCollection(name, upsert = [], remove = []) {
  const now = new Date().toISOString();
  if (upsert.length) {
    await rest('POST', '?on_conflict=collection,id', upsert.map((d) => ({ collection: name, id: String(d.id), data: d, updated_at: now })), 'resolution=merge-duplicates,return=minimal');
  }
  if (remove.length) await rest('DELETE', `?collection=eq.${encodeURIComponent(name)}&id=in.${inList(remove)}`, undefined, 'return=minimal');
}
