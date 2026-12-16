import type { Dataset } from '@/types';
import type { Services } from './contracts';
import { mockServices } from './mock';
import { liveServices } from './live';
import { DomainError } from '@/domain/reservations';

/**
 * ÚNICO PUNTO DE CAMBIO entre datos simulados y reales.
 * - `VITE_DATA_SOURCE=beds24` (producción y `npm run dev:live`): Beds24 a través de las funciones de /api.
 * - Sin esa variable (`npm run dev`): demostración con datos ficticios en el navegador.
 */
export const DATA_SOURCE: 'beds24' | 'demo' = import.meta.env.VITE_DATA_SOURCE === 'beds24' ? 'beds24' : 'demo';

/*
 * Sesión de socio = sólo lectura. El servidor ya rechaza cualquier escritura; esto además corta el intento en el
 * navegador con un mensaje claro. Todo lo que no es una lectura (list, get…) queda bloqueado.
 */
const READS = new Set(['list', 'listBlocks', 'listRates', 'listSeasons', 'listConversations', 'listTemplates', 'listSales', 'syncStatus', 'get']);
const PROVIDERS = ['reservations', 'payments', 'properties', 'availability', 'pricing', 'guests', 'messaging', 'expenses', 'tasks', 'experiences', 'benefits', 'channels', 'settings'] as const;
let readOnly = false;
export const READ_ONLY_MESSAGE = 'Tu cuenta es de solo lectura: no podés modificar datos.';

function guardWrites(s: Services): Services {
  const wrap = <T extends object>(provider: T): T => new Proxy(provider, {
    get(target, prop, receiver) {
      const v = Reflect.get(target, prop, receiver) as unknown;
      if (typeof v !== 'function' || READS.has(String(prop))) return v;
      return (...args: unknown[]) => (readOnly ? Promise.reject(new DomainError(READ_ONLY_MESSAGE)) : (v as (...a: unknown[]) => unknown).apply(target, args));
    },
  });
  const out: Services = {
    ...s,
    configure: (access) => { readOnly = access.partner; s.configure?.(access); },
    clearCache: () => { readOnly = false; s.clearCache?.(); },
  };
  for (const k of PROVIDERS) (out as unknown as Record<string, object>)[k] = wrap(s[k]);
  return out;
}

export const services: Services = DATA_SOURCE === 'beds24' ? guardWrites(liveServices) : mockServices;

/** Lee todo el estado. Usa `snapshot` si el proveedor lo ofrece; si no, pide cada lista por separado. */
export async function fetchAll(s: Services = services): Promise<Dataset> {
  if (s.snapshot) return s.snapshot();
  const [properties, guests, reservations, payments, expenses, blocks, rates, seasons, tasks, conversations, templates, channels, sync, settings] = await Promise.all([
    s.properties.list(), s.guests.list(), s.reservations.list(), s.payments.list(), s.expenses.list(), s.availability.listBlocks(), s.pricing.listRates(),
    s.pricing.listSeasons(), s.tasks.list(), s.messaging.listConversations(), s.messaging.listTemplates(), s.channels.list(), s.channels.syncStatus(), s.settings.get(),
  ]);
  const [experiences, experienceSales, benefits] = await Promise.all([s.experiences.list(), s.experiences.listSales(), s.benefits.list()]);
  return { properties, guests, reservations, payments, expenses, blocks, rates, seasons, tasks, conversations, templates, channels, sync, settings, experiences, experienceSales, benefits };
}

export type { Services } from './contracts';
