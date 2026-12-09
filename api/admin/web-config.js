/**
 * /api/admin/web-config — configuración de las reservas desde la página web (sólo el administrador).
 *   GET  → { config: { enabled, depositPct, holdHours, arsRate, transferUSD, transferARS, channelMarkupPct, updatedAt }, store: true|false }
 *   POST { config } → guarda y devuelve la configuración limpia.
 * Se guarda en Supabase (pms_docs, collection 'config', id 'web'); la lee /api/public/*.
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { authenticate } from '../../server/session.js';
import { supabaseConfigured, StoreError } from '../../server/supabase.js';
import { cleanConfig, loadConfig, saveConfig, _resetCaches } from '../../server/public.js';
import { READ_ONLY } from '../../server/partner.js';

async function admin(request) {
  const { auth, response } = await authenticate(request);
  if (response) return { response };
  if (auth.role !== 'admin') return { response: fail(403, READ_ONLY) };
  return { auth };
}

export async function GET(request) {
  const { response } = await admin(request);
  if (response) return response;
  try {
    return json({ ok: true, config: await loadConfig(), store: supabaseConfigured() });
  } catch (e) {
    console.error('[web-config]', e.message);
    return fail(e instanceof StoreError ? e.status : 502, e instanceof StoreError ? e.message : 'No se pudo leer la configuración.');
  }
}

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  const { response } = await admin(request);
  if (response) return response;
  if (!supabaseConfigured()) return fail(503, 'Falta la base de datos (Supabase) para guardar esta configuración.');
  let body;
  try { body = await readJson(request, 16 * 1024); } catch { return fail(400, 'Pedido inválido.'); }
  const { config, error } = cleanConfig(body && body.config);
  if (error) return fail(400, error);
  try {
    await saveConfig(config);
    _resetCaches();
    return json({ ok: true, config: await loadConfig() });
  } catch (e) {
    console.error('[web-config]', e.message);
    return fail(e instanceof StoreError ? e.status : 502, e instanceof StoreError ? e.message : 'No se pudo guardar la configuración.');
  }
}
