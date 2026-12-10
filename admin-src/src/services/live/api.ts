import { DomainError } from '@/domain/reservations';

/**
 * Cliente del puente del servidor (/api/admin/*). El navegador nunca habla con Beds24 directamente
 * ni conoce sus credenciales: todo pasa por funciones del servidor que exigen sesión.
 */

/** La sesión venció o no existe: la interfaz vuelve a la pantalla de ingreso. */
export class AuthError extends Error {
  constructor(message = 'Tu sesión venció. Volvé a ingresar.') {
    super(message);
    this.name = 'AuthError';
  }
}

const API = '/api/admin';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      credentials: 'same-origin',
      ...init,
      headers: { 'content-type': 'application/json', 'x-rgm-admin': '1', ...(init.headers ?? {}) },
    });
  } catch {
    throw new DomainError('No hay conexión con el servidor. Revisá tu internet y volvé a intentar.');
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (res.status === 401) throw new AuthError(body?.error);
  if (!res.ok || !body?.ok) throw new DomainError(body?.error ?? `El servidor respondió ${res.status}.`);
  return body as T;
}

/** Cuenta de socio tal como la devuelve el servidor (sin contraseña). */
export interface PartnerAccount {
  id: string;
  email: string;
  name: string;
  status: 'pending' | 'active' | 'disabled';
  /** Ids de propiedad de Beds24 que puede ver. */
  propertyIds: string[];
  createdAt: string;
  approvedAt: string | null;
  lastLoginAt: string | null;
}

export interface SessionStatus {
  authenticated: boolean;
  role: 'admin' | 'partner' | null;
  user: PartnerAccount | null;
  configured: { password: boolean; beds24: boolean; accounts?: boolean };
}

export const sessionApi = {
  status: () => request<SessionStatus & { ok: true }>('/session', { method: 'GET' }),
  signIn: (password: string) => request<{ ok: true }>('/session', { method: 'POST', body: JSON.stringify({ password }) }),
  signInWithEmail: (email: string, password: string) => request<{ ok: true; user: PartnerAccount }>('/session', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signOut: () => request<{ ok: true }>('/session', { method: 'DELETE' }),
};

/** Registro y contraseña de los socios. */
export const accountApi = {
  register: (name: string, email: string, password: string) => request<{ ok: true; message: string }>('/account', { method: 'POST', body: JSON.stringify({ action: 'register', name, email, password }) }),
  changePassword: (current: string, next: string) => request<{ ok: true }>('/account', { method: 'POST', body: JSON.stringify({ action: 'changePassword', current, next }) }),
};

/** Administración de cuentas de socios (sólo administrador). */
export const usersApi = {
  list: () => request<{ ok: true; users: PartnerAccount[] }>('/users', { method: 'POST', body: JSON.stringify({ action: 'list' }) }).then((r) => r.users),
  update: (id: string, patch: { status?: PartnerAccount['status']; propertyIds?: string[]; name?: string }) =>
    request<{ ok: true; user: PartnerAccount }>('/users', { method: 'POST', body: JSON.stringify({ action: 'update', id, ...patch }) }).then((r) => r.user),
  resetPassword: (id: string) => request<{ ok: true; password: string }>('/users', { method: 'POST', body: JSON.stringify({ action: 'resetPassword', id }) }).then((r) => r.password),
  remove: (id: string) => request<{ ok: true }>('/users', { method: 'POST', body: JSON.stringify({ action: 'delete', id }) }),
};

/** Reservas desde la página web (PMS → Configuración → Reservas web). Se guarda en el servidor (Supabase). */
export interface WebConfig {
  enabled: boolean;
  /** Porcentaje del total que se paga al reservar. */
  depositPct: number;
  /** Horas para mandar el comprobante; después la reserva se cancela sola (0 = no se cancela). */
  holdHours: number;
  /** Pesos por cada US$ 1 para quien transfiere en pesos (0 = no se ofrece pagar en pesos). */
  arsRate: number;
  transferUSD: string;
  transferARS: string;
  /** Cuánto más caros que la web están Airbnb y Booking.com, en %. Lo aplica Beds24 (multiplicador); el PMS lo muestra en Tarifas. */
  channelMarkupPct: number;
  updatedAt?: string | null;
}

export const webConfigApi = {
  get: () => request<{ ok: true; config: WebConfig; store: boolean }>('/web-config', { method: 'GET' }),
  save: (config: WebConfig) => request<{ ok: true; config: WebConfig }>('/web-config', { method: 'POST', body: JSON.stringify({ config }) }).then((r) => r.config),
};

type Query = Record<string, string | number | boolean | (string | number)[] | undefined>;

/** Resultado de una escritura en Beds24 (una entrada por elemento enviado). */
export interface WriteResult {
  success: boolean;
  new?: { id?: number; [k: string]: unknown };
  modified?: { id?: number; [k: string]: unknown };
  errors?: { action?: string; field?: string; message?: string }[];
  warnings?: { message?: string }[];
}

let lastRemaining: number | null = null;
/** Créditos restantes en la ventana de 5 minutos de Beds24 (último valor conocido). */
export const creditsRemaining = (): number | null => lastRemaining;

async function bridge<T>(method: 'GET' | 'POST' | 'DELETE', path: string, opts: { query?: Query; body?: unknown[]; all?: boolean } = {}): Promise<T> {
  const r = await request<{ ok: true; data: T; remaining: number | null }>('/beds24', { method: 'POST', body: JSON.stringify({ method, path, ...opts }) });
  if (r.remaining !== null && r.remaining !== undefined) lastRemaining = r.remaining;
  return r.data;
}

/** Lo que dice Beds24 cuando una reserva no entra porque las noches están ocupadas o cerradas. */
const NO_AVAILABILITY = /not available|no availability|unavailable/i;

/** Mensajes frecuentes de Beds24, en castellano. */
const KNOWN: [RegExp, string][] = [
  [/cannot delete active bookings/i, 'Beds24 no permite borrar una reserva activa: primero hay que cancelarla.'],
  [NO_AVAILABILITY, 'Beds24 no tiene disponibilidad en esas fechas (puede que un canal las haya ocupado o que estén cerradas en Beds24).'],
];
const translate = (m: string) => KNOWN.find(([re]) => re.test(m))?.[1] ?? m;

/**
 * Beds24 rechazó una escritura sólo porque no hay lugar en esas noches (ocupadas o cerradas). Tiene el mismo texto
 * que cualquier otro error de Beds24, pero se distingue para poder revisar el calendario y, si las noches están
 * cerradas a propósito, cargar la reserva igual (ver held.ts).
 */
export class AvailabilityError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'AvailabilityError';
  }
}

/** Convierte la respuesta de una escritura en un error legible si Beds24 rechazó algo. */
export function checkWrite(results: unknown): WriteResult[] {
  const list = (Array.isArray(results) ? results : [results]) as WriteResult[];
  const raw = list.flatMap((r) => (r && r.success === false ? r.errors?.map((e) => [e.field, e.message].filter(Boolean).join(': ')) ?? ['Error sin detalle'] : []));
  if (!raw.length) return list;
  const text = `Beds24 no aceptó el cambio: ${raw.map(translate).join(' · ')}`;
  // Sólo si la falta de lugar es el único motivo: con otro error, reintentar sin el control no serviría.
  throw raw.every((m) => NO_AVAILABILITY.test(m)) ? new AvailabilityError(text) : new DomainError(text);
}

export const beds24 = {
  list: <T>(path: string, query?: Query) => bridge<{ data: T[] }>('GET', path, { query, all: true }).then((r) => r.data ?? []),
  write: async (path: string, body: unknown[]) => checkWrite(await bridge<unknown>('POST', path, { body })),
  remove: async (path: string, ids: number[]) => checkWrite(await bridge<unknown>('DELETE', path, { query: { id: ids } })),
};
