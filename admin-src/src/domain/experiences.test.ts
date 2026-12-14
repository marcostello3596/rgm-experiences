import { describe, expect, it } from 'vitest';
import type { ExperienceSale, Reservation } from '@/types';
import { balanceOfSale, CATALOG_2026, experienceMetrics, profitOf, seedCatalog, validateSale } from './experiences';

const sale = (p: Partial<ExperienceSale>): ExperienceSale => ({
  id: 's1', experienceId: 'exp_rafting', optionId: null, label: 'Rafting', date: '2026-12-10', quantity: 2, unitPrice: 75, total: 150, currency: 'USD',
  cost: 90, status: 'confirmed', reservationId: null, customerName: 'Ana', customerPhone: '', paid: 50, paymentMethod: 'transfer', notes: '', createdAt: '2026-12-01T00:00:00Z', ...p,
});
const view = { currency: 'USD' as const, convert: false, demoRate: 1000 };
const range = { start: '2026-12-01', end: '2027-01-01' };

describe('experiencias', () => {
  it('ganancia y saldo', () => {
    expect(profitOf(sale({}))).toBe(60);
    expect(balanceOfSale(sale({}))).toBe(100);
    expect(balanceOfSale(sale({ status: 'cancelled' }))).toBe(0);
  });

  it('suma sólo confirmadas y realizadas dentro del período', () => {
    const src = { experiences: seedCatalog(), reservations: [] as Reservation[], experienceSales: [
      sale({ id: 'a' }), sale({ id: 'b', status: 'done', total: 100, cost: 20, paid: 100 }), sale({ id: 'c', status: 'pending' }),
      sale({ id: 'd', status: 'cancelled' }), sale({ id: 'e', date: '2027-01-02' }), sale({ id: 'f', currency: 'ARS' }),
    ] };
    const m = experienceMetrics(src, { range }, view);
    expect(m.sales).toBe(2);
    expect(m.revenue).toBe(250);
    expect(m.cost).toBe(110);
    expect(m.profit).toBe(140);
    expect(m.pending).toBe(1);
    expect(m.receivable).toBe(200); // a: 100 + c (pendiente): 100
    expect(m.excludedByCurrency).toBe(1);
  });

  it('"ya ingresó" (Dashboard y Finanzas): sólo las realizadas', () => {
    const src = { experiences: seedCatalog(), reservations: [] as Reservation[], experienceSales: [
      sale({ id: 'a' }), sale({ id: 'b', status: 'done', total: 100, cost: 20, paid: 100 }), sale({ id: 'c', status: 'pending' }),
    ] };
    const m = experienceMetrics(src, { range, revenue: 'realized' }, view);
    expect(m.sales).toBe(1);
    expect(m.revenue).toBe(100);
    expect(m.profit).toBe(80);
    expect(m.receivable).toBe(200); // lo que falta cobrar no cambia: a 100 + c 100
  });

  it('con filtro de departamento cuenta sólo ventas vinculadas a reservas de ese departamento', () => {
    const r = { id: 'r1', propertyId: 'p1' } as Reservation;
    const src = { experiences: [], reservations: [r], experienceSales: [sale({ id: 'a', reservationId: 'r1' }), sale({ id: 'b' })] };
    expect(experienceMetrics(src, { range, propertyId: 'p1' }, view).sales).toBe(1);
    expect(experienceMetrics(src, { range, propertyId: 'all' }, view).sales).toBe(2);
  });

  it('valida la venta', () => {
    expect(() => validateSale({ ...sale({}), customerName: '' }, [])).toThrow(/reserva o poné el nombre/);
    expect(() => validateSale({ ...sale({}), paid: 200 }, [])).toThrow(/cobrado/);
    expect(() => validateSale({ ...sale({}), reservationId: 'x' }, [])).toThrow(/reserva/);
    expect(() => validateSale(sale({}), [])).not.toThrow();
  });

  it('catálogo con los precios de la temporada y ids estables', () => {
    const c = seedCatalog();
    expect(c).toHaveLength(CATALOG_2026.length);
    expect(new Set(c.map((e) => e.id)).size).toBe(c.length);
    expect(c.find((e) => e.name === 'Experiencia Luján de Cuyo')?.price).toBe(80);
    expect(c.find((e) => e.name === 'Termas de Cacheuta')?.options.map((o) => o.price)).toEqual([45, 70, 150]);
  });
});
