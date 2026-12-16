import { describe, expect, it } from 'vitest';
import type { B24Booking, B24RoomCalendar } from './raw';
import { blackoutsFrom, bookingCurrency, breakdownOf, channelOf, chargesFor, currencyInfoItems, extraDescription, extrasFrom, guestIdFor, heldClosedNights, isExtraCharge, passCodeOf, paymentDescription, paymentsFrom, parsePaymentDescription, propertiesFrom, ratesFrom, reservationFrom, statusOf, toRanges } from './mapping';
import { totalOf } from '@/domain/reservations';

const booking = (o: Partial<B24Booking> = {}): B24Booking => ({ id: 1001, propertyId: 368016, roomId: 757554, status: 'confirmed', arrival: '2026-12-01', departure: '2026-12-04', numAdult: 2, numChild: 0, firstName: 'Ana', lastName: 'Pérez', email: 'Ana@Ejemplo.com', channel: 'direct', bookingTime: '2026-11-10T12:00:00Z', ...o });

describe('Beds24 → panel', () => {
  it('canales', () => {
    expect(channelOf('airbnb')).toBe('airbnb');
    expect(channelOf('airbnbical')).toBe('airbnb');
    expect(channelOf('booking')).toBe('booking');
    expect(channelOf('bookingpage')).toBe('web');
    expect(channelOf('direct')).toBe('manual');
    expect(channelOf(undefined)).toBe('manual');
  });
  it('estados', () => {
    expect(statusOf('new', '2026-12-04', '2026-11-13')).toBe('confirmed');
    expect(statusOf('confirmed', '2026-11-10', '2026-11-13')).toBe('completed');
    expect(statusOf('request', '2026-12-04', '2026-11-13')).toBe('pending');
    expect(statusOf('cancelled', '2026-12-04', '2026-11-13')).toBe('cancelled');
  });
  it('importes desde cargos de factura', () => {
    const b = booking({ commission: 12, invoiceItems: [
      { id: 1, type: 'charge', description: 'Alojamiento', qty: 1, amount: 300 },
      { id: 2, type: 'charge', description: 'Limpieza', qty: 1, amount: 25 },
      { id: 3, type: 'charge', description: 'Descuento', qty: 1, amount: -30 },
      { id: 4, type: 'payment', description: 'Transferencia · Seña', qty: 1, amount: 90, createTime: '2026-11-11T10:00:00Z' },
    ] });
    const br = breakdownOf(b);
    expect(br).toEqual({ accommodation: 300, cleaning: 25, discount: 30, taxes: 0, channelFee: 12 });
    expect(totalOf(br)).toBe(295);
    const pays = paymentsFrom(b, 'USD');
    expect(pays).toHaveLength(1);
    expect(pays[0]).toMatchObject({ amount: 90, method: 'transfer', note: 'Seña', date: '2026-11-11' });
  });
  it('sin cargos usa el precio de la reserva', () => {
    expect(breakdownOf(booking({ price: 210 }))).toMatchObject({ accommodation: 210, cleaning: 0 });
  });
  it('ida y vuelta de cargos', () => {
    const br = { accommodation: 400, cleaning: 30, discount: 40, taxes: 10, channelFee: 0 };
    const items = chargesFor(br).map((c, i) => ({ id: i, ...c }));
    expect(breakdownOf(booking({ invoiceItems: items }))).toEqual(br);
  });
  it('fecha del pago en la descripción', () => {
    const d = paymentDescription('cash', 'Saldo', '2026-11-02');
    expect(d).toBe('Efectivo · Saldo · fecha 02/11/2026');
    expect(parsePaymentDescription(d)).toEqual({ method: 'cash', note: 'Saldo', date: '2026-11-02' });
    expect(parsePaymentDescription('Pago Airbnb')).toEqual({ method: 'other', note: 'Pago Airbnb', date: undefined });
  });
  it('mismo huésped en varias reservas (por email, sin importar mayúsculas)', () => {
    expect(guestIdFor({ email: 'ana@ejemplo.com' })).toBe(guestIdFor({ email: ' ANA@ejemplo.com', firstName: 'Otra' }));
    expect(guestIdFor({ firstName: 'Juan', lastName: 'Gómez', phone: '+54 261 555' })).toBe(guestIdFor({ firstName: 'juan', lastName: 'gomez', mobile: '54261555' }));
  });
  it('reserva', () => {
    const r = reservationFrom(booking({ notes: 'Llega tarde', infoItems: [{ id: 9, code: 'NOTA', text: '[Marcos] Pidió cuna', createTime: '2026-11-12T09:00:00Z' }, { id: 10, code: 'OTRA', text: 'x' }] }), 'prop_b24_757554', 'USD', '2026-11-13');
    expect(r).toMatchObject({ id: 'res_b24_1001', code: '1001', checkIn: '2026-12-01', checkOut: '2026-12-04', observations: 'Llega tarde', status: 'confirmed', channel: 'manual' });
    expect(r.notes).toEqual([{ id: 'note_b24_9', at: '2026-11-12T09:00:00Z', author: 'Marcos', text: 'Pidió cuna' }]);
  });
  it('pase RGM: info item PASE (no es una nota)', () => {
    const b = booking({ infoItems: [{ id: 9, code: 'NOTA', text: '[Marcos] hola' }, { id: 11, code: 'pase', text: ' abcd2345 ' }] });
    const r = reservationFrom(b, 'prop_b24_757554', 'USD', '2026-11-13');
    expect(r.passCode).toBe('ABCD2345');
    expect(r.notes.map((n) => n.text)).toEqual(['hola']);
    expect(reservationFrom(booking(), 'prop_b24_757554', 'USD', '2026-11-13').passCode).toBeUndefined();
    expect(passCodeOf(booking({ infoItems: [{ id: 12, code: 'PASE', text: 'no vale!' }] }))).toBeUndefined();
  });
  it('moneda de la reserva: la del departamento salvo que lleve la marca MONEDA', () => {
    const marked = booking({ infoItems: [{ id: 5, code: 'NOTA', text: '[Marcos] hola' }, { id: 6, code: 'moneda', text: ' ars ' }] });
    expect(bookingCurrency(booking(), 'USD')).toBe('USD');
    expect(bookingCurrency(marked, 'USD')).toBe('ARS');
    expect(bookingCurrency(booking({ infoItems: [{ id: 6, code: 'MONEDA', text: 'EUR' }] }), 'USD')).toBe('USD');
    expect(bookingCurrency(booking({ infoItems: [{ id: 6, code: 'MONEDA', text: 'USD' }] }), 'ARS')).toBe('USD');
    // La marca no es una nota ni cambia los importes: los números quedan como están.
    const r = reservationFrom(marked, 'prop_b24_757554', bookingCurrency(marked, 'USD'), '2026-11-13');
    expect(r.currency).toBe('ARS');
    expect(r.notes.map((n) => n.text)).toEqual(['hola']);
    expect(paymentsFrom(booking({ invoiceItems: [{ id: 7, type: 'payment', amount: 20000, description: 'Efectivo' }] }), 'ARS')[0]).toMatchObject({ amount: 20000, currency: 'ARS' });
  });
  it('escribir la moneda: marca sólo cuando difiere del departamento', () => {
    // Reserva nueva en pesos en un departamento en dólares → se crea la marca.
    expect(currencyInfoItems({}, 'ARS', 'USD')).toEqual([{ code: 'MONEDA', text: 'ARS' }]);
    // En la moneda del departamento no hace falta marca.
    expect(currencyInfoItems({}, 'USD', 'USD')).toEqual([]);
    // Ya marcada como corresponde: no se escribe nada.
    expect(currencyInfoItems({ infoItems: [{ id: 6, code: 'MONEDA', text: 'ARS' }] }, 'ARS', 'USD')).toEqual([]);
    // Pasar de pesos a dólares: se borra la marca. Pasar de un valor viejo a pesos: se corrige el texto.
    expect(currencyInfoItems({ infoItems: [{ id: 6, code: 'MONEDA', text: 'ARS' }] }, 'USD', 'USD')).toEqual([{ id: 6 }]);
    expect(currencyInfoItems({ infoItems: [{ id: 6, code: 'MONEDA', text: 'USD' }] }, 'ARS', 'USD')).toEqual([{ id: 6, text: 'ARS' }]);
    // Marcas repetidas: queda una sola. Las notas no se tocan.
    expect(currencyInfoItems({ infoItems: [{ id: 6, code: 'MONEDA', text: 'ARS' }, { id: 8, code: 'MONEDA', text: 'ARS' }, { id: 9, code: 'NOTA', text: '[x] y' }] }, 'ARS', 'USD')).toEqual([{ id: 8 }]);
  });
  it('departamentos con fotos del sitio', () => {
    const [p] = propertiesFrom([{ id: 368016, name: 'Mitre I', currency: 'USD', address: 'Mitre 753', city: 'Mendoza', checkInStart: '14:00', checkOutEnd: '10:00', roomTypes: [{ id: 757554, name: 'Mitre I', maxPeople: 4, minStay: 1, maxStay: 365 }] }], {});
    expect(p).toMatchObject({ id: 'prop_b24_757554', internalName: 'Mitre I', capacity: 4, bedrooms: 2, basePrice: 65, checkInTime: '14:00' });
    expect(p.photos[0]).toContain('/img/apts/mitre-i/');
    expect(p.amenities).toContain('Pileta');
  });
});

describe('calendario', () => {
  const cal: B24RoomCalendar[] = [{ roomId: 757554, propertyId: 368016, calendar: [
    { from: '2026-12-01', to: '2026-12-03', price1: 65, minStay: 1, override: 'none' },
    { from: '2026-12-04', to: '2026-12-05', price1: 80, minStay: 2, override: 'blackout' },
    { from: '2026-12-06', to: '2026-12-06', minStay: 1, override: 'blackout' },
  ] }];
  it('precios por fecha (to inclusivo)', () => {
    const r = ratesFrom(cal);
    expect(r.filter((x) => x.price === 65).map((x) => x.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(r.find((x) => x.date === '2026-12-05')).toMatchObject({ price: 80, minStay: 2 });
  });
  it('cierres seguidos se juntan en un bloqueo (fin exclusivo)', () => {
    expect(blackoutsFrom(cal)).toEqual([expect.objectContaining({ start: '2026-12-04', end: '2026-12-07', propertyId: 'prop_b24_757554' })]);
  });
  it('fechas sueltas a tramos', () => {
    expect(toRanges(['2026-12-03', '2026-12-01', '2026-12-02', '2026-12-05'])).toEqual([{ from: '2026-12-01', to: '2026-12-03' }, { from: '2026-12-05', to: '2026-12-05' }]);
  });
});

describe('noches cerradas a mano', () => {
  // Hoy es el 11/12/2026: todas estas noches son futuras.
  const TODAY = '2026-12-11';
  const held = (s: Parameters<typeof heldClosedNights>[0], c: Parameters<typeof heldClosedNights>[1], b: Parameters<typeof heldClosedNights>[2]) => heldClosedNights(s, c, b, TODAY);
  // Fin de año en Casa Potrerillos: 29/12 abierta, del 30/12 al 4/1 cerradas a mano (cero libres), 5/1 abierta.
  const cal = [
    { from: '2026-12-29', to: '2026-12-29', numAvail: 1, override: 'none' as const },
    { from: '2026-12-30', to: '2027-01-04', numAvail: 0, override: 'none' as const },
    { from: '2027-01-05', to: '2027-01-05', numAvail: 1, override: 'none' as const },
  ];
  const stay = (checkIn: string, checkOut: string) => ({ checkIn, checkOut });
  const other = (o: Partial<B24Booking>) => ({ arrival: '2027-01-01', departure: '2027-01-03', status: 'confirmed' as const, ...o });

  it('devuelve las noches cerradas de la estadía', () => {
    expect(held(stay('2026-12-30', '2027-01-03'), cal, [])).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
  it('si la estadía mezcla noches abiertas y cerradas, sólo cuenta las cerradas', () => {
    expect(held(stay('2026-12-29', '2027-01-02'), cal, [])).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(held(stay('2027-01-03', '2027-01-06'), cal, [])).toEqual(['2027-01-03', '2027-01-04']);
  });
  it('sin noches cerradas, el rechazo se debe a otra cosa: null', () => {
    expect(held(stay('2026-12-29', '2026-12-30'), cal, [])).toBeNull();
    expect(held(stay('2027-01-05', '2027-01-07'), cal, [])).toBeNull();
    expect(held(stay('2027-01-02', '2027-01-02'), cal, [])).toBeNull();
  });
  it('una reserva o bloqueo activo encima impide cargarla', () => {
    for (const status of ['confirmed', 'new', 'request', 'black'] as const) {
      expect(held(stay('2026-12-30', '2027-01-03'), cal, [other({ status })])).toBeNull();
    }
  });
  it('reservas canceladas o consultas no ocupan las noches', () => {
    expect(held(stay('2026-12-30', '2027-01-03'), cal, [other({ status: 'cancelled' }), other({ status: 'inquiry' })])).toHaveLength(4);
  });
  it('el día de salida de otra reserva puede ser el de entrada, y al revés', () => {
    expect(held(stay('2026-12-30', '2027-01-03'), cal, [other({ arrival: '2026-12-27', departure: '2026-12-30' }), other({ arrival: '2027-01-03', departure: '2027-01-05' })])).toHaveLength(4);
    expect(held(stay('2026-12-30', '2027-01-03'), cal, [other({ arrival: '2026-12-27', departure: '2026-12-31' })])).toBeNull();
  });
  it('un cierre "blackout" o unidades negativas (algo la ocupa) impiden cargarla', () => {
    expect(held(stay('2026-12-30', '2027-01-03'), [{ from: '2026-12-30', to: '2027-01-04', numAvail: 0, override: 'blackout' }], [])).toBeNull();
    expect(held(stay('2026-12-30', '2027-01-03'), [{ from: '2026-12-30', to: '2026-12-31', numAvail: 0 }, { from: '2027-01-01', to: '2027-01-04', numAvail: -1 }], [])).toBeNull();
  });
  it('si el calendario no trae las unidades de una noche, no la cuenta como cerrada', () => {
    expect(held(stay('2026-12-30', '2027-01-02'), [{ from: '2026-12-30', to: '2026-12-30', numAvail: 0 }, { from: '2026-12-31', to: '2027-01-04' }], [])).toEqual(['2026-12-30']);
  });
  it('estadía que ya empezó: las noches pasadas no se revisan (la API no las devuelve)', () => {
    // España III: llegó el miércoles 9 y se va el viernes 11 (hoy). Sin calendario de esas noches y sin reservas encima.
    expect(heldClosedNights(stay('2026-12-09', '2026-12-11'), [], [], TODAY)).toEqual([]);
    // Empezó ayer y sigue: sólo cuentan las noches de hoy en adelante.
    expect(heldClosedNights(stay('2026-12-10', '2026-12-13'), [{ from: '2026-12-11', to: '2026-12-12', numAvail: 0 }], [], TODAY)).toEqual(['2026-12-11', '2026-12-12']);
    expect(heldClosedNights(stay('2026-12-10', '2026-12-13'), [{ from: '2026-12-11', to: '2026-12-12', numAvail: 1 }], [], TODAY)).toEqual([]);
    // Otra reserva encima, aunque sea de noches pasadas, lo impide. También un "blackout" de hoy en adelante.
    expect(heldClosedNights(stay('2026-12-09', '2026-12-11'), [], [other({ arrival: '2026-12-08', departure: '2026-12-10' })], TODAY)).toBeNull();
    expect(heldClosedNights(stay('2026-12-10', '2026-12-13'), [{ from: '2026-12-11', to: '2026-12-12', numAvail: 0, override: 'blackout' }], [], TODAY)).toBeNull();
  });
});

describe('extras de la estadía', () => {
  const late = { kind: 'late_checkout' as const, label: 'Check-out tardío', time: '17:00', date: '2026-12-14', amount: 30 };
  it('se escriben como un cargo "Extra · …" y se leen igual', () => {
    expect(extraDescription(late)).toBe('Extra · Check-out tardío · hasta 17:00 · fecha 14/12/2026');
    expect(extraDescription({ kind: 'early_checkin', label: 'Check-in temprano', time: '09:30', date: '2026-12-11', amount: 20 })).toBe('Extra · Check-in temprano · desde 09:30 · fecha 11/12/2026');
    expect(extraDescription({ kind: 'other', label: 'Cuna · bebé', date: '2026-12-14', amount: 10 })).toBe('Extra · Cuna - bebé · fecha 14/12/2026');
    const b = booking({ invoiceItems: [
      { id: 1, type: 'charge', description: 'Alojamiento', qty: 1, amount: 300 },
      { id: 9, type: 'charge', description: extraDescription(late), qty: 1, amount: 30 },
      { id: 10, type: 'charge', description: 'Extra · Cuna - bebé · fecha 14/12/2026', qty: 1, amount: 10 },
    ] });
    expect(extrasFrom(b)).toEqual([
      { id: 'xtra_b24_9', kind: 'late_checkout', label: 'Check-out tardío', time: '17:00', date: '2026-12-14', amount: 30 },
      { id: 'xtra_b24_10', kind: 'other', label: 'Cuna - bebé', date: '2026-12-14', amount: 10 },
    ]);
  });
  it('no cuentan como alojamiento: suman aparte al total', () => {
    const b = booking({ invoiceItems: [
      { id: 1, type: 'charge', description: 'Alojamiento', qty: 1, amount: 300 },
      { id: 2, type: 'charge', description: 'Limpieza', qty: 1, amount: 25 },
      { id: 9, type: 'charge', description: extraDescription(late), qty: 1, amount: 30 },
    ] });
    const br = breakdownOf(b);
    expect(br).toMatchObject({ accommodation: 300, cleaning: 25, extras: 30 });
    expect(totalOf(br)).toBe(355);
    // Sin extras, el desglose queda como siempre (sin la clave extras).
    expect(breakdownOf(booking({ invoiceItems: [{ id: 1, type: 'charge', description: 'Alojamiento', qty: 1, amount: 300 }] }))).not.toHaveProperty('extras');
  });
  it('en una reserva de canal sin cargos, el alojamiento sigue siendo el precio', () => {
    const b = booking({ channel: 'airbnb', price: 240, invoiceItems: [{ id: 9, type: 'charge', description: extraDescription(late), qty: 1, amount: 30 }] });
    expect(breakdownOf(b)).toMatchObject({ accommodation: 240, extras: 30 });
  });
  it('sólo los cargos (no los pagos) con la marca son extras', () => {
    expect(isExtraCharge({ type: 'charge', description: 'Extra · Check-out tardío · fecha 14/12/2026' })).toBe(true);
    expect(isExtraCharge({ type: 'payment', description: 'Extra · algo' })).toBe(false);
    expect(isExtraCharge({ type: 'charge', description: 'Alojamiento extra' })).toBe(false);
  });
  it('la reserva trae sus extras', () => {
    const r = reservationFrom(booking({ invoiceItems: [{ id: 9, type: 'charge', description: extraDescription(late), qty: 1, amount: 30 }] }), 'prop_b24_757554', 'USD', '2026-11-13');
    expect(r.extras).toHaveLength(1);
    expect(reservationFrom(booking({}), 'prop_b24_757554', 'USD', '2026-11-13')).not.toHaveProperty('extras');
  });
});

