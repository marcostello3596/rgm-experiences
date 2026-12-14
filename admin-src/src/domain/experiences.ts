import type { Experience, ExperienceCategory, ExperienceSale, ID, Reservation } from '@/types';
import { EXPERIENCE_CATEGORIES } from '@/types';
import type { DateRange } from '@/lib/dates';
import { isValidDate } from '@/lib/dates';
import { DomainError, type RevenueBasis } from './reservations';
import { toView, type MoneyView } from './money';

/**
 * EXPERIENCIAS — reglas
 *
 * - Una venta suma ingresos si está Confirmada o Realizada, en el mes de la fecha de la salida. En Dashboard y
 *   Finanzas (`revenue: 'realized'`) sólo si está Realizada.
 * - Ganancia = total − costo de esa venta. Margen = ganancia ÷ total.
 * - Por cobrar = total − cobrado (ventas Pendientes, Confirmadas o Realizadas).
 * - Con el filtro de departamento, sólo cuentan las ventas vinculadas a reservas de ese departamento.
 */

export const countsAsIncome = (s: ExperienceSale, basis: RevenueBasis = 'booked'): boolean =>
  s.status === 'done' || (basis === 'booked' && s.status === 'confirmed');
export const profitOf = (s: ExperienceSale): number => s.total - s.cost;
export const balanceOfSale = (s: ExperienceSale): number => (s.status === 'cancelled' ? 0 : Math.max(0, s.total - s.paid));

/** Catálogo inicial: lista "Excursiones y actividades temporada 26/27" (US$; precio 0 = a convenir). */
export const CATALOG_2026: Omit<Experience, 'id'>[] = [
  { name: 'Experiencia Maipú', category: 'wine', unit: 'person', currency: 'USD', price: 70, active: true, options: [],
    description: 'Cavas de Don Arturo, Bodega Florio, Olivícola Centenario y almuerzo de 4 pasos en Esencia 1870. Traslado privado con espera.' },
  { name: 'Experiencia Luján de Cuyo', category: 'wine', unit: 'person', currency: 'USD', price: 80, active: true, options: [],
    description: 'Bodegas Viamonte y Renacer, y almuerzo de 3 o 5 pasos en Bodega Maal. Traslado privado con espera.' },
  { name: 'Experiencia Valle de Uco', category: 'wine', unit: 'person', currency: 'USD', price: 100, active: true, options: [],
    description: 'Jean Bousquet, Familia Zaina y almuerzo de 3 o 5 pasos con vino libre en Bodega Azul. Traslado privado con espera.' },
  { name: 'Alta Montaña', category: 'mountain', unit: 'person', currency: 'USD', price: 60, active: true, options: [],
    description: 'Ruta 7 hasta el Cristo Redentor: Potrerillos, Uspallata, Puente del Inca, Aconcagua. Sin almuerzo.' },
  { name: 'Termas de Cacheuta', category: 'mountain', unit: 'person', currency: 'USD', price: 45, active: true, description: 'Parque termal, a primera hora o por la tarde.',
    options: [
      { id: 'opt_cacheuta_entrada', name: 'Traslado + entrada', price: 45 },
      { id: 'opt_cacheuta_buffet', name: 'Traslado + entrada + almuerzo buffet', price: 70 },
      { id: 'opt_cacheuta_hotel', name: 'Día en hotel privado (almuerzo, colaciones y traslados)', price: 150 },
    ] },
  { name: 'Potrerillos + cabalgata', category: 'mountain', unit: 'person', currency: 'USD', price: 70, active: true, options: [],
    description: 'Recorrido por el valle, caminatas y cabalgata de 1 h 30. Almuerzo no incluido.' },
  { name: 'Rafting', category: 'adventure', unit: 'person', currency: 'USD', price: 75, active: true, options: [], description: '12 km · 2 h · dificultad 2/3 · desde 8 años.' },
  { name: 'Rafting full day', category: 'adventure', unit: 'person', currency: 'USD', price: 240, active: true, options: [], description: '30 km · 3 h · dificultad 3 · desde 10 años. Asado y bebidas.' },
  { name: 'Canopy adrenalina', category: 'adventure', unit: 'person', currency: 'USD', price: 75, active: true, options: [], description: '6 tramos, 1.400 m · 2 h · dificultad intermedia.' },
  { name: 'Trekking con rappel', category: 'adventure', unit: 'person', currency: 'USD', price: 80, active: true, options: [], description: 'Garganta del Diablo · 2 h 30 · dificultad moderada.' },
  { name: 'Kayak', category: 'adventure', unit: 'person', currency: 'USD', price: 80, active: true, options: [], description: 'Dique Potrerillos · 1 h 30 · desde 8 años.' },
  { name: 'Escalada', category: 'adventure', unit: 'person', currency: 'USD', price: 200, active: true, options: [], description: 'Potrerillos · 2 h · desde 12 años.' },
  { name: 'Escalada full day', category: 'adventure', unit: 'person', currency: 'USD', price: 260, active: true, options: [], description: 'Potrerillos · 5 h · con experiencia · box de almuerzo.' },
  { name: 'Sunset', category: 'service', unit: 'person', currency: 'USD', price: 0, active: true, options: [], description: 'Traslados y entradas al sunset que elija el cliente.' },
  { name: 'Alquiler de auto', category: 'service', unit: 'day', currency: 'USD', price: 50, active: true, options: [], description: 'Desde US$ 50 por día según el vehículo. Mínimo 2 días fines de semana, 1 entre semana.' },
  { name: 'Traslado', category: 'service', unit: 'group', currency: 'USD', price: 0, active: true, options: [], description: 'Aeropuerto, tours, bodegas y eventos. Auto hasta 4 pasajeros; minivan o Trafic hasta 18.' },
];

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
/** El catálogo inicial con ids estables (así cargarlo dos veces no duplica nada). */
export const seedCatalog = (): Experience[] => CATALOG_2026.map((e) => ({ ...e, id: `exp_${slug(e.name)}`, options: e.options.map((o) => ({ ...o })) }));

export function validateExperience(e: Omit<Experience, 'id'>): void {
  if (!e.name.trim()) throw new DomainError('Poné un nombre.');
  if (!EXPERIENCE_CATEGORIES.includes(e.category)) throw new DomainError('Elegí una categoría.');
  if (!(e.price >= 0)) throw new DomainError('El precio no puede ser negativo.');
  if (e.options.some((o) => !o.name.trim() || !(o.price >= 0))) throw new DomainError('Cada variante necesita nombre y precio.');
}

export function validateSale(s: Omit<ExperienceSale, 'id' | 'createdAt'>, reservations: Reservation[]): void {
  if (!s.experienceId) throw new DomainError('Elegí la experiencia.');
  if (!isValidDate(s.date)) throw new DomainError('La fecha no es válida.');
  if (!(s.quantity >= 1) || !Number.isInteger(s.quantity)) throw new DomainError('La cantidad tiene que ser un número entero, 1 o más.');
  if (!(s.total >= 0) || !(s.cost >= 0) || !(s.paid >= 0)) throw new DomainError('Los importes no pueden ser negativos.');
  if (s.paid > s.total + 0.005) throw new DomainError('Lo cobrado no puede ser mayor que el total.');
  if (s.reservationId && !reservations.some((r) => r.id === s.reservationId)) throw new DomainError('No se encontró la reserva vinculada.');
  if (!s.reservationId && !s.customerName.trim()) throw new DomainError('Vinculá la venta a una reserva o poné el nombre del cliente.');
}

export interface ExperienceRow {
  experienceId: ID;
  name: string;
  category: ExperienceCategory | null;
  sales: number;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
}

export interface ExperienceMetrics {
  sales: number;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  /** Saldo por cobrar de ventas no canceladas con fecha en el período. */
  receivable: number;
  pending: number;
  byExperience: ExperienceRow[];
  excludedByCurrency: number;
}

export interface ExperienceSource {
  experiences: Experience[];
  experienceSales: ExperienceSale[];
  reservations: Reservation[];
}

export function experienceMetrics(src: ExperienceSource, f: { range: DateRange; propertyId?: ID | 'all'; revenue?: RevenueBasis }, view: MoneyView): ExperienceMetrics {
  const resProp = new Map(src.reservations.map((r) => [r.id, r.propertyId]));
  const rows = new Map<ID, ExperienceRow>();
  const m: ExperienceMetrics = { sales: 0, quantity: 0, revenue: 0, cost: 0, profit: 0, margin: 0, receivable: 0, pending: 0, byExperience: [], excludedByCurrency: 0 };
  for (const s of src.experienceSales) {
    if (s.date < f.range.start || s.date >= f.range.end || s.status === 'cancelled') continue;
    if (f.propertyId && f.propertyId !== 'all' && (!s.reservationId || resProp.get(s.reservationId) !== f.propertyId)) continue;
    const total = toView(s.total, s.currency, view);
    if (total == null) { m.excludedByCurrency++; continue; }
    m.receivable += toView(balanceOfSale(s), s.currency, view) ?? 0;
    if (!countsAsIncome(s, f.revenue)) { m.pending++; continue; }
    const cost = toView(s.cost, s.currency, view) ?? 0;
    m.sales++;
    m.quantity += s.quantity;
    m.revenue += total;
    m.cost += cost;
    const exp = src.experiences.find((e) => e.id === s.experienceId);
    const row = rows.get(s.experienceId) ?? { experienceId: s.experienceId, name: exp?.name ?? s.label, category: exp?.category ?? null, sales: 0, quantity: 0, revenue: 0, cost: 0, profit: 0 };
    row.sales++; row.quantity += s.quantity; row.revenue += total; row.cost += cost; row.profit = row.revenue - row.cost;
    rows.set(s.experienceId, row);
  }
  m.profit = m.revenue - m.cost;
  m.margin = m.revenue > 0 ? m.profit / m.revenue : 0;
  m.byExperience = [...rows.values()].sort((a, b) => b.revenue - a.revenue);
  return m;
}
