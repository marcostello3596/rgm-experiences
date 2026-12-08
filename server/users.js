/**
 * Cuentas de socios (tabla pms_users, supabase/pms_users.sql).
 *
 * - Contraseñas con scrypt y sal aleatoria; nunca se guardan ni se devuelven en texto.
 * - Una cuenta nueva queda "pendiente" hasta que el administrador la habilita y le asigna departamentos.
 * - `session_version` sube al cambiar la contraseña o deshabilitar la cuenta: las sesiones abiertas dejan de valer.
 */
import { randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { rest } from './supabase.js';

const T = 'pms_users';
const PARAMS = { N: 16384, r: 8, p: 1 };
const KEYLEN = 64;
const MAXMEM = 64 * 1024 * 1024;

const scrypt = (password, salt, keylen, opts) => new Promise((resolve, reject) => {
  scryptCb(password, salt, keylen, { ...opts, maxmem: MAXMEM }, (err, key) => (err ? reject(err) : resolve(key)));
});

export const normEmail = (e) => String(e ?? '').trim().toLowerCase();
export const validEmail = (e) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const PASSWORD_MIN = 8;
export const validPassword = (p) => typeof p === 'string' && p.length >= PASSWORD_MIN && p.length <= 200;
export const validName = (n) => typeof n === 'string' && n.trim().length >= 2 && n.trim().length <= 80;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validId = (id) => typeof id === 'string' && UUID.test(id);
/** Ids de propiedad de Beds24: números, como texto. */
export const validPropertyIds = (ids) => Array.isArray(ids) && ids.length <= 200 && ids.every((x) => /^\d{1,12}$/.test(String(x)));

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(String(password).normalize('NFKC'), salt, KEYLEN, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [alg, n, r, p, salt, hash] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hash, 'base64url');
    const key = await scrypt(String(password ?? '').normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length, { N: Number(n), r: Number(r), p: Number(p) });
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

let dummy = null;
/** Para que un correo que no existe tarde lo mismo que una contraseña equivocada. */
export async function burnTime(password) {
  dummy ??= await hashPassword('rgm-dummy-password');
  await verifyPassword(password, dummy);
}

/** Contraseña temporal fácil de dictar (sin letras ni números que se confundan). */
export function temporaryPassword(length = 12) {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) out += abc[randomInt(abc.length)];
  return out;
}

/** Lo que se puede mostrar de una cuenta (sin la contraseña). */
export const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, status: u.status, propertyIds: (u.property_ids ?? []).map(String),
  createdAt: u.created_at, approvedAt: u.approved_at ?? null, lastLoginAt: u.last_login_at ?? null,
});

export async function findByEmail(email) {
  const rows = await rest(T, 'GET', `?select=*&email=eq.${encodeURIComponent(email)}&limit=1`);
  return rows?.[0] ?? null;
}

export async function getUser(id) {
  if (!validId(id)) return null;
  const rows = await rest(T, 'GET', `?select=*&id=eq.${id}&limit=1`);
  return rows?.[0] ?? null;
}

export async function countPending(limit = 500) {
  const rows = await rest(T, 'GET', `?select=id&status=eq.pending&limit=${limit + 1}`);
  return (rows ?? []).length;
}

export async function createUser({ email, name, passwordHash }) {
  await rest(T, 'POST', '', [{ email, name, password_hash: passwordHash }], 'return=minimal');
}

export async function listUsers() {
  const rows = await rest(T, 'GET', '?select=*&order=created_at.desc&limit=500');
  return (rows ?? []).map(publicUser);
}

export async function updateUser(id, patch) {
  if (!validId(id)) return;
  await rest(T, 'PATCH', `?id=eq.${id}`, patch, 'return=minimal');
}

export async function deleteUser(id) {
  if (!validId(id)) return;
  await rest(T, 'DELETE', `?id=eq.${id}`, undefined, 'return=minimal');
}
