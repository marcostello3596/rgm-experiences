import { describe, expect, it } from 'vitest';
import type { Reservation } from '@/types';
import { extraSummary, lateCheckoutOf, validateExtra } from './extras';
import { netOf, roomRevenueOf, totalOf } from './reservations';

describe('extras de la estadía', () => {
  const late = { kind: 'late_checkout' as const, label: 'Check-out tardío', time: '17:00', date: '2026-12-14', amount: 30 };

  it('suman al total y al neto, pero no a la tarifa por noche', () => {
    const b = { accommodation: 300, cleaning: 25, discount: 0, taxes: 0, channelFee: 40, extras: 30 };
    expect(totalOf(b)).toBe(355);
    expect(netOf(b)).toBe(315);
    expect(roomRevenueOf(b)).toBe(300);
  });

  it('validaciones', () => {
    expect(() => validateExtra(late)).not.toThrow();
    expect(() => validateExtra({ ...late, amount: 0 })).toThrow(/mayor a cero/);
    expect(() => validateExtra({ ...late, label: ' ' })).toThrow(/qué es el extra/);
    expect(() => validateExtra({ ...late, time: '17' })).toThrow(/17:00/);
    expect(() => validateExtra({ ...late, date: '2026-13-01' })).toThrow(/fecha/);
  });

  it('resumen y check-out tardío del día de salida', () => {
    expect(extraSummary(late)).toBe('Check-out tardío · hasta 17:00');
    expect(extraSummary({ kind: 'other', label: 'Cuna' })).toBe('Cuna');
    const r = { checkOut: '2026-12-14', extras: [{ ...late, id: 'x1' }, { ...late, id: 'x2', kind: 'other' as const, label: 'Cuna', date: '2026-12-14' }] } as Pick<Reservation, 'checkOut' | 'extras'>;
    expect(lateCheckoutOf(r)?.id).toBe('x1');
    expect(lateCheckoutOf({ ...r, checkOut: '2026-12-15' })).toBeUndefined();
  });
});
