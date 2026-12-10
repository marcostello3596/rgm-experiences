import type { ISODate } from '@/types';
import { addDays } from '@/lib/dates';
import { AvailabilityError, type beds24, type WriteResult } from './api';
import type { B24Booking, B24RoomCalendar } from './raw';
import { BLOCKING_STATUSES, heldClosedNights, toRanges } from './mapping';

/**
 * Cargar una reserva sobre noches que están cerradas a mano en Beds24.
 *
 * Beds24 revisa la disponibilidad al crear una reserva y rechaza las noches sin unidades libres, sean de una reserva
 * ajena o un cierre del calendario. Los cierres a mano son a propósito: por ejemplo, las noches que ya se vendieron
 * por fuera o que se cerraron para que Airbnb y Booking.com no las vendan. Después las reservas reales se cargan acá,
 * y Beds24 las rechazaba. Este camino las acepta, pero sólo cuando el cierre es lo único que lo impide.
 */

type Port = Pick<typeof beds24, 'list' | 'write'>;

/**
 * Revisa el calendario y las reservas de la habitación (datos nuevos, no los de la pantalla) y devuelve las noches
 * cerradas a mano, o null si hay algo más: una reserva o bloqueo activo, un cierre "blackout", etc.
 */
async function closedNightsOf(port: Port, roomId: number, stay: { checkIn: ISODate; checkOut: ISODate }): Promise<ISODate[] | null> {
  const [calendar, bookings] = await Promise.all([
    port.list<B24RoomCalendar>('/inventory/rooms/calendar', { roomId: [roomId], startDate: stay.checkIn, endDate: addDays(stay.checkOut, -1), includeNumAvail: true, includeOverride: true }),
    port.list<B24Booking>('/bookings', { roomId: [roomId], departureFrom: addDays(stay.checkIn, 1), arrivalTo: addDays(stay.checkOut, -1), status: BLOCKING_STATUSES }),
  ]);
  return heldClosedNights(stay, calendar.filter((c) => Number(c.roomId) === roomId).flatMap((c) => c.calendar ?? []), bookings);
}

/**
 * Crea la reserva en Beds24 controlando la disponibilidad. Si Beds24 la rechaza sólo por falta de lugar y las noches
 * están cerradas a mano (sin ninguna reserva ni bloqueo encima), la carga igual y las deja ocupadas por la reserva,
 * sin abrirlas a la venta ni por un instante. Si Beds24 vuelve a rechazarla, no se guarda nada.
 *
 * Devuelve la respuesta de Beds24 y las noches cerradas que quedaron ocupadas (vacío si no hizo falta).
 */
export async function createBooking(
  port: Port,
  roomId: number,
  booking: Record<string, unknown>,
  stay: { checkIn: ISODate; checkOut: ISODate },
): Promise<{ result: WriteResult[]; held: ISODate[] }> {
  try {
    return { result: await port.write('/bookings', [{ ...booking, actions: { checkAvailability: true } }]), held: [] };
  } catch (e) {
    // Una reserva cancelada no ocupa nada: no hay nada que controlar.
    if (!(e instanceof AvailabilityError) || booking.status === 'cancelled') throw e;
    const held = await closedNightsOf(port, roomId, stay);
    if (!held) throw e;
    const result = await port.write('/bookings', [{ ...booking, actions: { checkAvailability: false } }]);
    // Con la reserva guardada, las noches pasan de "cero libres" a "-1". Se vuelve a dejar en cero (la reserva ocupa la
    // unidad) para que quede igual que cualquier otra reserva. Si falla, las noches siguen cerradas: no se pierde nada.
    await port.write('/inventory/rooms/calendar', [{ roomId, calendar: toRanges(held).map((r) => ({ ...r, numAvail: 0 })) }]).catch(() => undefined);
    return { result, held };
  }
}
