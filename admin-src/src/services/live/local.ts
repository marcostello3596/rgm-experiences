import type { Benefit, ChannelLink, Expense, Experience, ExperienceSale, Guest, ID, MessageTemplate, Settings, SyncLogEntry, Task } from '@/types';
import { DEFAULT_SETTINGS } from '@/services/mock/seed';
import type { PropertyProfile } from './mapping';

/**
 * Datos que Beds24 no guarda y que, por ahora, viven sólo en este navegador (localStorage).
 * Para compartirlos entre dispositivos hace falta una base de datos propia (próxima etapa).
 */
export interface GuestProfile { notes: string; preferences: string[]; document?: string }

/** Plantilla con el link del Pase RGM (beneficios con comercios). */
export const PASS_TEMPLATE: MessageTemplate = { id: 'tpl_pase', name: 'Pase RGM (beneficios)', text: 'Hola {huesped}! Durante tu estadía tenés beneficios en comercios de Mendoza con convenio con RGM. Este es tu Pase RGM: {pase}\nMostralo en el comercio (te escanean el QR) y listo. Vale del {checkin} al {checkout}.' };

export interface LocalState {
  version: 1;
  /** Plantillas por defecto que ya se agregaron a este navegador (para no volver a agregarlas si se borran). */
  seededTemplates?: string[];
  expenses: Expense[];
  tasks: Task[];
  /** Copia local de la base de datos propia (o los datos, si no hay base de datos). */
  experiences?: Experience[];
  experienceSales?: ExperienceSale[];
  channelLinks?: ChannelLink[];
  benefits?: Benefit[];
  settings: Settings;
  templates: MessageTemplate[];
  propertyProfiles: Record<ID, PropertyProfile>;
  guestProfiles: Record<ID, GuestProfile>;
  /** Huéspedes cargados en el panel que todavía no tienen una reserva en Beds24. */
  pendingGuests: Guest[];
  syncLog: SyncLogEntry[];
  lastSyncAt?: string;
}

const KEY = 'rgm-pms-beds24-v1';

const defaults = (): LocalState => ({
  version: 1,
  expenses: [],
  tasks: [],
  settings: {
    ...structuredClone(DEFAULT_SETTINGS),
    // Sin comisiones inventadas: con Beds24 la comisión viene en cada reserva.
    demoChannelFees: { airbnb: 0, booking: 0, web: 0, manual: 0 },
    users: [{ id: 'usr_admin', name: 'Administrador', email: '', role: 'admin', active: true }],
    staff: [],
  },
  templates: [
    { id: 'tpl_bienvenida', name: 'Bienvenida', text: 'Hola {huesped}, ¡gracias por tu reserva en {departamento}! Te esperamos el {checkin}. Cualquier consulta, escribinos por acá.' },
    { id: 'tpl_checkin', name: 'Instrucciones de check-in', text: 'Hola {huesped}. El check-in es desde las 14 h en {direccion}. Avisanos tu horario de llegada así coordinamos la entrega de llaves.' },
    { id: 'tpl_checkout', name: 'Recordatorio de check-out', text: 'Hola {huesped}. Te recordamos que el check-out es mañana {checkout} hasta las 10 h. ¡Esperamos que hayas disfrutado la estadía!' },
    PASS_TEMPLATE,
  ],
  seededTemplates: [PASS_TEMPLATE.id],
  propertyProfiles: {},
  guestProfiles: {},
  pendingGuests: [],
  syncLog: [],
});

let state: LocalState | null = null;
/**
 * Socios: el estado vive sólo en memoria. No se lee ni se escribe localStorage, así un socio que entra en un
 * navegador donde antes se usó la cuenta del administrador no ve nada de lo que quedó guardado ahí.
 */
let volatile = false;

export function setLocalVolatile(v: boolean): void {
  if (v !== volatile) state = null;
  volatile = v;
}

export function local(): LocalState {
  if (state) return state;
  if (volatile) { state = defaults(); return state; }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalState;
      state = { ...defaults(), ...parsed, settings: { ...defaults().settings, ...parsed.settings } };
      // Plantillas nuevas: se agregan una sola vez (si después se borran, no vuelven).
      const seeded = new Set(parsed.seededTemplates ?? []);
      if (!seeded.has(PASS_TEMPLATE.id)) {
        if (!state.templates.some((t) => t.id === PASS_TEMPLATE.id)) state.templates = [...state.templates, { ...PASS_TEMPLATE }];
        state.seededTemplates = [...seeded, PASS_TEMPLATE.id];
      }
      return state;
    }
  } catch {
    // almacenamiento no disponible: se usa memoria
  }
  state = defaults();
  return state;
}

export function saveLocal(): void {
  if (volatile) return;
  try {
    if (state) localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // sin almacenamiento: los cambios locales duran mientras la pestaña esté abierta
  }
}

export function logSync(entry: Omit<SyncLogEntry, 'id' | 'at'>): void {
  const s = local();
  const at = new Date().toISOString();
  s.syncLog = [{ ...entry, id: `sync_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, at }, ...s.syncLog].slice(0, 60);
  if (entry.result === 'ok') s.lastSyncAt = at;
  saveLocal();
}
