/**
 * /api/admin/store — base de datos propia del panel (experiencias, ventas, gastos, tareas, canales de cada
 * departamento). Requiere sesión.
 *   POST { action: 'load', collections: [...] }               → { data: { coleccion: [...] } }
 *   POST { action: 'sync', collection, upsert: [...], remove: [ids] }
 * Sin Supabase configurado responde 503 y el panel sigue guardando esos datos en el navegador.
 * Socios: sólo 'load', y sólo los gastos y los canales de sus departamentos (el resto vuelve vacío).
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { authenticate } from '../../server/session.js';
import { COLLECTIONS, loadCollections, storeConfigured, StoreError, syncCollection } from '../../server/store.js';
import { partnerPropertyKeys, READ_ONLY } from '../../server/partner.js';
import { Beds24Error } from '../../server/beds24.js';

const MAX_DOCS = 500;

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  const { auth, response } = await authenticate(request);
  if (response) return response;
  if (!storeConfigured()) return fail(503, 'El servidor no tiene base de datos configurada (Supabase).', { code: 'no_store' });

  let req;
  try { req = await readJson(request, 2 * 1024 * 1024); } catch { return fail(400, 'Pedido inválido.'); }
  try {
    if (auth.role === 'partner') {
      if (!req || req.action !== 'load') return fail(403, READ_ONLY);
      const names = (Array.isArray(req.collections) ? req.collections : []).filter((c) => COLLECTIONS.includes(c));
      const data = Object.fromEntries(names.map((n) => [n, []]));
      const own = names.filter((n) => n === 'expenses' || n === 'channelLinks');
      if (own.length) {
        const keys = await partnerPropertyKeys(auth.user);
        if (keys.size) {
          const all = await loadCollections(own);
          if (all.expenses) data.expenses = all.expenses.filter((e) => e && keys.has(e.propertyId));
          if (all.channelLinks) data.channelLinks = all.channelLinks.filter((l) => l && keys.has(l.id));
        }
      }
      return json({ ok: true, data });
    }

    if (req && req.action === 'load') {
      const names = (Array.isArray(req.collections) ? req.collections : []).filter((c) => COLLECTIONS.includes(c));
      if (!names.length) return fail(400, 'Faltan las colecciones.');
      return json({ ok: true, data: await loadCollections(names) });
    }
    if (req && req.action === 'sync') {
      if (!COLLECTIONS.includes(req.collection)) return fail(403, 'Colección no permitida.');
      const upsert = Array.isArray(req.upsert) ? req.upsert : [];
      const remove = Array.isArray(req.remove) ? req.remove.map(String) : [];
      if (upsert.length + remove.length > MAX_DOCS) return fail(400, 'Demasiados cambios juntos.');
      if (upsert.some((d) => !d || typeof d !== 'object' || !d.id)) return fail(400, 'Cada documento necesita un id.');
      await syncCollection(req.collection, upsert, remove);
      return json({ ok: true });
    }
    return fail(400, 'Acción desconocida.');
  } catch (e) {
    if (e instanceof StoreError) return fail(e.status, e.message, e.status === 503 ? { code: 'no_store' } : {});
    if (e instanceof Beds24Error) return fail(e.status || 502, e.message);
    console.error('[store]', e);
    return fail(502, 'No se pudo conectar con la base de datos.');
  }
}
