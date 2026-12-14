import type { ExtraKind, ISODate, Reservation, ReservationExtra } from '@/types';
import { isValidDate } from '@/lib/dates';
import { DomainError } from './reservations';

/**
 * EXTRAS DE UNA RESERVA
 *
 * Cargos que no cambian las fechas de la reserva: un huésped que se queda hasta la tarde (check-out tardío) o que
 * entra a la mañana (check-in temprano), u otro cobro de la estadía. No bloquean ninguna noche: la noche siguiente
 * (o la anterior) sigue a la venta. Suman al total del huésped, al saldo y a los ingresos de la reserva (en Dashboard
 * y Finanzas, cuando la reserva queda Finalizada), pero no a la tarifa por noche (ADR) ni a la comisión del canal.
 */

export interface NewExtra {
  kind: ExtraKind;
  label: string;
  time?: string;
  date: ISODate;
  amount: number;
}

export const EXTRA_KIND: Record<ExtraKind, { label: string; timeLabel: string | null; prep: 'hasta' | 'desde' | null }> = {
  late_checkout: { label: 'Check-out tardío', timeLabel: 'Se queda hasta las', prep: 'hasta' },
  early_checkin: { label: 'Check-in temprano', timeLabel: 'Entra desde las', prep: 'desde' },
  other: { label: 'Otro', timeLabel: null, prep: null },
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateExtra(e: NewExtra): void {
  if (!e.label.trim()) throw new DomainError('Escribí qué es el extra.');
  if (!(e.amount > 0)) throw new DomainError('El importe tiene que ser mayor a cero.');
  if (!isValidDate(e.date)) throw new DomainError('La fecha no es válida.');
  if (e.time && !TIME.test(e.time)) throw new DomainError('La hora tiene que ser como 17:00.');
}

/** "Check-out tardío · hasta 17:00". */
export const extraSummary = (e: Pick<ReservationExtra, 'kind' | 'label' | 'time'>): string => {
  const prep = EXTRA_KIND[e.kind].prep;
  return [e.label, e.time && prep ? `${prep} ${e.time}` : ''].filter(Boolean).join(' · ');
};

/** Check-out tardío del día de salida, si lo hay (lo muestran limpieza y las salidas del Dashboard). */
export const lateCheckoutOf = (r: Pick<Reservation, 'checkOut' | 'extras'>): ReservationExtra | undefined =>
  r.extras?.find((x) => x.kind === 'late_checkout' && x.date === r.checkOut);
