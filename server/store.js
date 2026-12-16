/**
 * Almacén propio del panel (lo que Beds24 no guarda): experiencias, ventas de experiencias, gastos, tareas, a qué
 * canales (Booking.com, Airbnb) está conectado cada departamento (channelLinks: un documento por departamento) y los
 * convenios con comercios (benefits: los beneficios para huéspedes que muestra /beneficios/).
 *
 * Una sola tabla de Postgres en Supabase (supabase/pms_docs.sql): pms_docs(collection, id, data jsonb).
 * Se habla con la API REST de Supabase usando la clave de servicio, sólo desde el servidor (server/supabase.js).
 */
import { rest, StoreError, supabaseConfigured } from './supabase.js';

export { StoreError };
export const COLLECTIONS = ['experiences', 'experienceSales', 'expenses', 'tasks', 'channelLinks', 'benefits'];
export const storeConfigured = supabaseConfigured;

const inList = (ids) => `(${ids.map((x) => `"${String(x).replace(/["\\]/g, '')}"`).join(',')})`;

/** Todos los documentos de las colecciones pedidas: { coleccion: [data, ...] }. */
export async function loadCollections(names) {
  const rows = await rest('pms_docs', 'GET', `?select=collection,id,data&collection=in.${inList(names)}&order=id.asc&limit=20000`);
  const out = Object.fromEntries(names.map((n) => [n, []]));
  for (const r of rows || []) if (out[r.collection]) out[r.collection].push({ ...r.data, id: r.id });
  return out;
}

/** Guarda (crea o reemplaza) y borra documentos de una colección. */
export async function syncCollection(name, upsert = [], remove = []) {
  const now = new Date().toISOString();
  if (upsert.length) {
    await rest('pms_docs', 'POST', '?on_conflict=collection,id', upsert.map((d) => ({ collection: name, id: String(d.id), data: d, updated_at: now })), 'resolution=merge-duplicates,return=minimal');
  }
  if (remove.length) await rest('pms_docs', 'DELETE', `?collection=eq.${encodeURIComponent(name)}&id=in.${inList(remove)}`, undefined, 'return=minimal');
}
