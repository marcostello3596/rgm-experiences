/**
 * /api/admin/users — administración de las cuentas de socios. Sólo con sesión de administrador (PIN).
 *   POST { action: 'list' }                                        → { users }
 *   POST { action: 'update', id, status?, propertyIds?, name? }    → habilitar / deshabilitar / asignar departamentos
 *   POST { action: 'resetPassword', id }                           → { password } temporal (se muestra una sola vez)
 *   POST { action: 'delete', id }
 */
import { checkWriteRequest, fail, json, readJson } from '../../server/http.js';
import { authenticate } from '../../server/session.js';
import { supabaseConfigured } from '../../server/supabase.js';
import { deleteUser, getUser, hashPassword, listUsers, publicUser, temporaryPassword, updateUser, validId, validName, validPropertyIds } from '../../server/users.js';

const STATUSES = ['pending', 'active', 'disabled'];

export async function POST(request) {
  const bad = checkWriteRequest(request);
  if (bad) return fail(400, bad);
  const { auth, response } = await authenticate(request);
  if (response) return response;
  if (auth.role !== 'admin') return fail(403, 'Sólo el administrador puede ver y cambiar las cuentas.');
  if (!supabaseConfigured()) return fail(503, 'Las cuentas de socios necesitan la base de datos (Supabase).');
  let body;
  try { body = await readJson(request, 16 * 1024); } catch { return fail(400, 'Pedido inválido.'); }

  try {
    if (body?.action === 'list') return json({ ok: true, users: await listUsers() });

    if (!validId(body?.id)) return fail(400, 'Falta la cuenta.');
    const user = await getUser(body.id);
    if (!user) return fail(404, 'La cuenta ya no existe.');

    if (body.action === 'update') {
      const patch = {};
      if (body.name !== undefined) {
        if (!validName(String(body.name))) return fail(400, 'El nombre tiene que tener entre 2 y 80 letras.');
        patch.name = String(body.name).trim();
      }
      if (body.propertyIds !== undefined) {
        if (!validPropertyIds(body.propertyIds)) return fail(400, 'Departamentos inválidos.');
        patch.property_ids = [...new Set(body.propertyIds.map(String))];
      }
      if (body.status !== undefined) {
        if (!STATUSES.includes(body.status)) return fail(400, 'Estado inválido.');
        patch.status = body.status;
        if (body.status === 'active' && !user.approved_at) patch.approved_at = new Date().toISOString();
        // Deshabilitar cierra las sesiones abiertas aunque después se vuelva a habilitar.
        if (body.status !== 'active' && user.status === 'active') patch.session_version = user.session_version + 1;
      }
      if (!Object.keys(patch).length) return fail(400, 'No hay cambios.');
      await updateUser(user.id, patch);
      return json({ ok: true, user: publicUser({ ...user, ...patch }) });
    }

    if (body.action === 'resetPassword') {
      const password = temporaryPassword();
      await updateUser(user.id, { password_hash: await hashPassword(password), session_version: user.session_version + 1 });
      return json({ ok: true, password });
    }

    if (body.action === 'delete') {
      await deleteUser(user.id);
      return json({ ok: true });
    }

    return fail(400, 'Acción desconocida.');
  } catch (e) {
    console.error('[users]', e);
    return fail(e?.status === 503 ? 503 : 502, e?.status === 503 ? e.message : 'No se pudo conectar con la base de datos.');
  }
}
