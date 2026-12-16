import type { Benefit, ChannelLink, Expense, Experience, ExperienceSale, ID, Task } from '@/types';
import { DomainError } from '@/domain/reservations';
import { seedCatalog } from '@/domain/experiences';
import { AuthError } from './api';
import { local, saveLocal } from './local';

/**
 * BASE DE DATOS PROPIA (Supabase, a través de /api/admin/store).
 *
 * Guarda lo que Beds24 no guarda y tiene que verse igual desde cualquier dispositivo: experiencias, ventas de
 * experiencias, gastos, tareas, los canales de cada departamento y los convenios (beneficios para huéspedes). Si el servidor no tiene base de datos configurada, todo sigue funcionando
 * con el navegador (localStorage), como antes.
 *
 * Cada colección se mantiene completa en memoria; al guardar se envía sólo lo que cambió respecto de lo que
 * el servidor ya tiene (altas/cambios y bajas), en orden, una colección a la vez.
 */

export interface StoreDocs { experiences: Experience[]; experienceSales: ExperienceSale[]; expenses: Expense[]; tasks: Task[]; channelLinks: ChannelLink[]; benefits: Benefit[] }
export type Collection = keyof StoreDocs;
const NAMES: Collection[] = ['experiences', 'experienceSales', 'expenses', 'tasks', 'channelLinks', 'benefits'];

const empty = (): StoreDocs => ({ experiences: [], experienceSales: [], expenses: [], tasks: [], channelLinks: [], benefits: [] });

export const store = {
  /** 'readonly': sesión de socio (sólo los gastos de sus departamentos; nunca se guarda nada). */
  mode: 'unknown' as 'unknown' | 'remote' | 'local' | 'readonly',
  data: empty(),
  error: null as string | null,
};
let readOnly = false;
/** Socios: sólo lectura, sin copia en el navegador. */
export function setStoreReadOnly(v: boolean): void { readOnly = v; }
/** Lo que el servidor tiene, por colección: id → JSON. */
const known: Record<Collection, Map<ID, string>> = { experiences: new Map(), experienceSales: new Map(), expenses: new Map(), tasks: new Map(), channelLinks: new Map(), benefits: new Map() };
const queue: Record<Collection, Promise<void>> = { experiences: Promise.resolve(), experienceSales: Promise.resolve(), expenses: Promise.resolve(), tasks: Promise.resolve(), channelLinks: Promise.resolve(), benefits: Promise.resolve() };
let loading: Promise<void> | null = null;

class NoStore extends Error {}

async function call<T>(body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch('/api/admin/store', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-rgm-admin': '1' }, body: JSON.stringify(body) });
  } catch {
    throw new DomainError('No hay conexión con el servidor. Revisá tu internet y volvé a intentar.');
  }
  const out = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; code?: string } | null;
  if (res.status === 401) throw new AuthError(out?.error);
  if (res.status === 404 || out?.code === 'no_store') throw new NoStore(out?.error ?? 'Sin base de datos');
  if (!res.ok || !out?.ok) throw new DomainError(out?.error ?? `La base de datos respondió ${res.status}.`);
  return out as T;
}

function fromLocal(): StoreDocs {
  const L = local();
  return {
    experiences: L.experiences?.length ? L.experiences : seedCatalog(),
    experienceSales: L.experienceSales ?? [],
    expenses: L.expenses,
    tasks: L.tasks,
    channelLinks: L.channelLinks ?? [],
    benefits: L.benefits ?? [],
  };
}

function mirrorLocal(): void {
  const L = local();
  L.experiences = store.data.experiences;
  L.experienceSales = store.data.experienceSales;
  L.expenses = store.data.expenses;
  L.tasks = store.data.tasks;
  L.channelLinks = store.data.channelLinks;
  L.benefits = store.data.benefits;
  saveLocal();
}

/** Lee la base de datos una vez por sesión. Si es la primera vez, sube lo que había en este navegador. */
export function loadStore(force = false): Promise<void> {
  if (loading && !force) return loading;
  if (readOnly) {
    loading = (async () => {
      try {
        const r = await call<{ data: Partial<StoreDocs> }>({ action: 'load', collections: NAMES });
        store.data = { ...empty(), expenses: (r.data.expenses ?? []) as Expense[], channelLinks: (r.data.channelLinks ?? []) as ChannelLink[] };
        store.error = null;
      } catch (e) {
        if (e instanceof AuthError) { loading = null; throw e; }
        store.data = empty();
        store.error = null; // sin gastos el panel del socio funciona igual
      }
      store.mode = 'readonly';
    })();
    return loading;
  }
  loading = (async () => {
    try {
      const r = await call<{ data: StoreDocs }>({ action: 'load', collections: NAMES });
      const before = fromLocal();
      for (const c of NAMES) {
        const remote = (r.data[c] ?? []) as never[];
        known[c] = new Map(remote.map((d: { id: ID }) => [d.id, JSON.stringify(d)]));
        // Base vacía: se sube lo que había en el navegador (y el catálogo inicial de experiencias).
        (store.data[c] as unknown[]) = remote.length ? remote : (before[c] as unknown[]);
      }
      store.mode = 'remote';
      store.error = null;
      mirrorLocal();
      for (const c of NAMES) await persist(c);
    } catch (e) {
      if (e instanceof AuthError) { loading = null; throw e; }
      if (!(e instanceof NoStore)) store.error = e instanceof Error ? e.message : 'Error de la base de datos';
      store.mode = 'local';
      store.data = fromLocal();
      mirrorLocal();
    }
  })();
  return loading;
}

/** Guarda una colección: en el navegador siempre, y en la base de datos si está disponible. */
export function persist(c: Collection): Promise<void> {
  if (readOnly || store.mode === 'readonly') return Promise.resolve();
  mirrorLocal();
  if (store.mode !== 'remote') return Promise.resolve();
  const run = async () => {
    const docs = store.data[c] as { id: ID }[];
    const ids = new Set(docs.map((d) => d.id));
    const upsert = docs.filter((d) => known[c].get(d.id) !== JSON.stringify(d));
    const remove = [...known[c].keys()].filter((id) => !ids.has(id));
    for (let i = 0; i < Math.max(upsert.length, remove.length); i += 400) {
      await call({ action: 'sync', collection: c, upsert: upsert.slice(i, i + 400), remove: remove.slice(i, i + 400) });
    }
    for (const d of upsert) known[c].set(d.id, JSON.stringify(d));
    for (const id of remove) known[c].delete(id);
    store.error = null;
  };
  const next = queue[c].then(run, run);
  queue[c] = next.catch((e) => { store.error = e instanceof Error ? e.message : 'Error de la base de datos'; });
  return next;
}

/** Olvida lo leído (al cerrar sesión o cambiar de cuenta). */
export function resetStore(): void {
  loading = null;
  store.mode = 'unknown';
  store.data = empty();
  store.error = null;
  for (const c of NAMES) known[c] = new Map();
}
