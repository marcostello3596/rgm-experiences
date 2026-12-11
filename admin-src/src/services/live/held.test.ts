import { describe, expect, it, vi } from 'vitest';
import { AvailabilityError, checkWrite } from './api';
import { DomainError } from '@/domain/reservations';
import { createBooking } from './held';
import type { B24Booking, B24RoomCalendar } from './raw';

const ROOM = 757562;
const NO_ROOM = { success: false, errors: [{ action: 'new booking', message: 'Room not available' }] };
const SAVED = [{ success: true, new: { id: 97480001 } }];
const STAY = { checkIn: '2026-12-30', checkOut: '2027-01-03' };
const TODAY = '2026-12-11';
const BOOKING = { roomId: ROOM, status: 'confirmed', arrival: STAY.checkIn, departure: STAY.checkOut, price: 400 };

// Del 30/12 al 4/1 las noches están cerradas a mano (cero libres) y no hay ninguna reserva.
const closedCalendar: B24RoomCalendar[] = [{ roomId: ROOM, propertyId: 368024, calendar: [{ from: '2026-12-30', to: '2027-01-02', numAvail: 0, override: 'none' }] }];
const otherBooking = { id: 5, roomId: ROOM, propertyId: 368024, status: 'confirmed', arrival: '2027-01-01', departure: '2027-01-03', numAdult: 2, numChild: 0 } as B24Booking;

/** Beds24 de mentira: la primera escritura la rechaza con el error de disponibilidad y las demás las acepta. */
function fake(opts: { calendar?: B24RoomCalendar[]; bookings?: B24Booking[]; failWrites?: number[] } = {}) {
  let n = 0;
  const write = vi.fn(async (path: string, body: unknown[]) => {
    n += 1;
    if (path === '/bookings') {
      const check = (body[0] as { actions?: { checkAvailability?: boolean } }).actions?.checkAvailability;
      return checkWrite(check ? [NO_ROOM] : SAVED);
    }
    if (opts.failWrites?.includes(n)) throw new DomainError('Beds24 no responde');
    return checkWrite([{ success: true }]);
  });
  const list = vi.fn(async (path: string) => (path === '/inventory/rooms/calendar' ? opts.calendar ?? closedCalendar : opts.bookings ?? []) as unknown[]);
  return { write, list } as unknown as Parameters<typeof createBooking>[0] & { write: typeof write; list: typeof list };
}

describe('respuesta de Beds24 a una escritura', () => {
  it('el rechazo por falta de lugar se distingue de los demás errores', () => {
    expect(() => checkWrite([NO_ROOM])).toThrow(AvailabilityError);
    expect(() => checkWrite([NO_ROOM])).toThrow('Beds24 no aceptó el cambio: Beds24 no tiene disponibilidad en esas fechas');
    expect(() => checkWrite([{ success: false, errors: [{ message: 'Cannot delete active bookings' }] }])).toThrow(DomainError);
    expect(() => checkWrite([{ success: false, errors: [{ message: 'Cannot delete active bookings' }] }])).not.toThrow(AvailabilityError);
  });
  it('si hay otro error además, no es sólo falta de lugar', () => {
    expect(() => checkWrite([{ success: false, errors: [{ message: 'Room not available' }, { field: 'numAdult', message: 'too many guests' }] }])).not.toThrow(AvailabilityError);
  });
  it('lo aceptado pasa derecho', () => {
    expect(checkWrite(SAVED)).toEqual(SAVED);
  });
});

describe('cargar una reserva sobre noches cerradas a mano', () => {
  it('con lugar libre, una sola escritura con el control de disponibilidad', async () => {
    const port = { write: vi.fn(async () => SAVED), list: vi.fn() } as unknown as Parameters<typeof createBooking>[0];
    const r = await createBooking(port, ROOM, BOOKING, STAY, TODAY);
    expect(r).toEqual({ result: SAVED, held: [] });
    expect(port.write).toHaveBeenCalledTimes(1);
    expect(port.write).toHaveBeenCalledWith('/bookings', [{ ...BOOKING, actions: { checkAvailability: true } }]);
    expect(port.list).not.toHaveBeenCalled();
  });

  it('noches cerradas y sin nada encima: carga la reserva y deja las noches en cero libres, sin abrirlas', async () => {
    const port = fake();
    const r = await createBooking(port, ROOM, BOOKING, STAY, TODAY);
    expect(r).toEqual({ result: SAVED, held: ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'] });
    // Primero con control (rechazada), después sin control, y al final las noches vuelven a "cero libres".
    expect(port.write.mock.calls.map((c) => [c[0], (c[1][0] as { actions?: unknown }).actions])).toEqual([
      ['/bookings', { checkAvailability: true }], ['/bookings', { checkAvailability: false }], ['/inventory/rooms/calendar', undefined],
    ]);
    expect(port.write.mock.calls[2][1]).toEqual([{ roomId: ROOM, calendar: [{ from: '2026-12-30', to: '2027-01-02', numAvail: 0 }] }]);
    // En ningún momento se escribe una noche abierta (numAvail mayor a cero).
    const sent = JSON.stringify(port.write.mock.calls);
    expect(sent).not.toMatch(/"numAvail":[1-9]/);
  });

  it('revisa el calendario y las reservas de esa habitación y esas noches', async () => {
    const port = fake();
    await createBooking(port, ROOM, BOOKING, STAY, TODAY);
    expect(port.list).toHaveBeenCalledWith('/inventory/rooms/calendar', expect.objectContaining({ roomId: [ROOM], startDate: '2026-12-30', endDate: '2027-01-02', includeNumAvail: true, includeOverride: true }));
    expect(port.list).toHaveBeenCalledWith('/bookings', expect.objectContaining({ roomId: [ROOM], departureFrom: '2026-12-31', arrivalTo: '2027-01-02' }));
  });

  it('con otra reserva encima no la carga y devuelve el error de Beds24', async () => {
    const port = fake({ bookings: [otherBooking] });
    await expect(createBooking(port, ROOM, BOOKING, STAY, TODAY)).rejects.toThrow(AvailabilityError);
    expect(port.write).toHaveBeenCalledTimes(1);
  });

  it('si las noches no están cerradas a mano, el error sigue siendo el de Beds24', async () => {
    const port = fake({ calendar: [{ roomId: ROOM, propertyId: 368024, calendar: [{ from: '2026-12-30', to: '2027-01-02', numAvail: 1, override: 'none' }] }] });
    await expect(createBooking(port, ROOM, BOOKING, STAY, TODAY)).rejects.toThrow(AvailabilityError);
    expect(port.write).toHaveBeenCalledTimes(1);
  });

  it('otros errores de Beds24 no se reintentan', async () => {
    const port = { write: vi.fn(async () => checkWrite([{ success: false, errors: [{ field: 'numAdult', message: 'too many guests' }] }])), list: vi.fn() } as unknown as Parameters<typeof createBooking>[0];
    await expect(createBooking(port, ROOM, BOOKING, STAY, TODAY)).rejects.toThrow('too many guests');
    expect(port.write).toHaveBeenCalledTimes(1);
    expect(port.list).not.toHaveBeenCalled();
  });

  it('una reserva cancelada no se reintenta', async () => {
    const port = fake();
    await expect(createBooking(port, ROOM, { ...BOOKING, status: 'cancelled' }, STAY, TODAY)).rejects.toThrow(AvailabilityError);
    expect(port.list).not.toHaveBeenCalled();
  });

  it('si Beds24 vuelve a rechazarla sin el control, no se guarda nada ni se toca el calendario', async () => {
    const port = fake();
    port.write.mockImplementation(async (path: string) => { throw path === '/bookings' ? new AvailabilityError('Beds24 no aceptó el cambio: sin lugar') : new Error('no debería escribir'); });
    await expect(createBooking(port, ROOM, BOOKING, STAY, TODAY)).rejects.toThrow('sin lugar');
    expect(port.write.mock.calls.every((c) => c[0] === '/bookings')).toBe(true);
  });

  it('si falla el último ajuste del calendario, la reserva igual queda cargada', async () => {
    const port = fake({ failWrites: [3] });
    const r = await createBooking(port, ROOM, BOOKING, STAY, TODAY);
    expect(r.result).toEqual(SAVED);
    expect(r.held).toHaveLength(4);
  });

  it('si no puede revisar el calendario, el error se muestra y no se guarda nada', async () => {
    const port = fake();
    port.list.mockRejectedValue(new DomainError('Beds24 está limitando los pedidos.'));
    await expect(createBooking(port, ROOM, BOOKING, STAY, TODAY)).rejects.toThrow('limitando');
    expect(port.write).toHaveBeenCalledTimes(1);
  });
});

describe('estadías que ya empezaron', () => {
  it('España III, del 9 al 11 con hoy 11: la carga sin el control y no toca el calendario', async () => {
    const port = fake({ calendar: [] });
    const r = await createBooking(port, ROOM, { ...BOOKING, arrival: '2026-12-09', departure: '2026-12-11' }, { checkIn: '2026-12-09', checkOut: '2026-12-11' }, TODAY);
    expect(r).toEqual({ result: SAVED, held: [] });
    expect(port.write.mock.calls.map((c) => [c[0], (c[1][0] as { actions?: unknown }).actions])).toEqual([['/bookings', { checkAvailability: true }], ['/bookings', { checkAvailability: false }]]);
    // No pide el calendario de noches pasadas, pero sí revisa las reservas de esas noches.
    expect(port.list).toHaveBeenCalledTimes(1);
    expect(port.list).toHaveBeenCalledWith('/bookings', expect.objectContaining({ roomId: [ROOM], departureFrom: '2026-12-10', arrivalTo: '2026-12-10' }));
  });

  it('si empezó y sigue, revisa el calendario desde hoy y deja cerradas las noches cerradas', async () => {
    const port = fake({ calendar: [{ roomId: ROOM, propertyId: 368024, calendar: [{ from: '2026-12-11', to: '2026-12-12', numAvail: 0, override: 'none' }] }] });
    const r = await createBooking(port, ROOM, BOOKING, { checkIn: '2026-12-10', checkOut: '2026-12-13' }, TODAY);
    expect(r.held).toEqual(['2026-12-11', '2026-12-12']);
    expect(port.list).toHaveBeenCalledWith('/inventory/rooms/calendar', expect.objectContaining({ startDate: '2026-12-11', endDate: '2026-12-12' }));
    expect(port.write.mock.calls[2][1]).toEqual([{ roomId: ROOM, calendar: [{ from: '2026-12-11', to: '2026-12-12', numAvail: 0 }] }]);
  });

  it('con otra reserva en esas noches pasadas no la carga', async () => {
    const port = fake({ calendar: [], bookings: [{ ...otherBooking, arrival: '2026-12-08', departure: '2026-12-10' }] });
    await expect(createBooking(port, ROOM, BOOKING, { checkIn: '2026-12-09', checkOut: '2026-12-11' }, TODAY)).rejects.toThrow(AvailabilityError);
    expect(port.write).toHaveBeenCalledTimes(1);
  });
});
