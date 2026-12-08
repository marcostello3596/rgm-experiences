/**
 * Acceso a la base de datos propia (Supabase) por su API REST, con la clave de servicio y sólo desde el servidor.
 * Variables (las carga la integración de Supabase en Vercel): SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
 * (también se aceptan SUPABASE_SECRET_KEY o NEXT_PUBLIC_SUPABASE_URL, con o sin prefijo).
 */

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

export const supabaseConfigured = () => Boolean(url() && key());

export class StoreError extends Error {
  /** `code` es el código de Postgres cuando lo hay (ej. 23505 = valor repetido). */
  constructor(message, status = 502, code) { super(message); this.status = status; this.code = code; }
}

/** Pedido a /rest/v1/<tabla><query>. Devuelve el JSON de la respuesta (o null si no hay cuerpo). */
export async function rest(table, method, query = '', body, prefer) {
  const res = await fetch(`${url()}/rest/v1/${table}${query}`, {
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
    let code;
    try { code = JSON.parse(text).code; } catch { /* sin detalle */ }
    if (new RegExp(table).test(text) && /does not exist|relation|schema cache/i.test(text)) {
      throw new StoreError(`La base de datos no tiene la tabla ${table} todavía (supabase/${table}.sql).`, 503, code);
    }
    throw new StoreError(`La base de datos respondió ${res.status}.`, 502, code);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
