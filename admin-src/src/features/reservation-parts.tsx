import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Info, Lock, X } from 'lucide-react';
import type { ExtraKind, PaymentMethod, Reservation, ReservationExtra } from '@/types';
import { useStore } from '@/store/useStore';
import { useAccess, useLookup, useToday } from '@/store/hooks';
import { services } from '@/services';
import { balanceOf, isActive, netOf, paidOf, totalOf } from '@/domain/reservations';
import { EXTRA_KIND, extraSummary, type NewExtra } from '@/domain/extras';
import { fmtDate, fmtShort } from '@/lib/dates';
import { money, SYMBOL } from '@/lib/format';
import { CHANNEL, PAY_METHOD } from '@/lib/labels';
import { cn } from '@/lib/cn';
import { Button, Field, IconButton, Input, Notice, NumberInput, Segmented, Select, Toggle } from '@/ui/primitives';
import { confirm, Modal } from '@/ui/overlays';
import { useUI } from './ui-store';

/** Reservas que se modifican en su canal (Airbnb, Booking.com) y no desde el panel. */
export const isLocked = (r: Reservation): boolean => services.policy.lockedChannels.includes(r.channel);

export function LockedNotice({ reservation: r, className }: { reservation: Reservation; className?: string }) {
  if (!isLocked(r)) return null;
  return (
    <Notice tone="blue" icon={Lock} className={className}>
      Reserva de {CHANNEL[r.channel].label}: fechas, estado e importe se cambian en {CHANNEL[r.channel].label} y Beds24 los actualiza solo. Desde acá podés registrar pagos, extras (como un check-out tardío) y notas.
    </Notice>
  );
}

/** Desglose del importe de una reserva. */
export function PriceBreakdown({ reservation: r, className }: { reservation: Reservation; className?: string }) {
  const payments = useStore((s) => s.payments);
  const run = useStore((s) => s.run);
  const { canEdit } = useAccess();
  const demo = services.mode === 'demo';
  const removeExtra = async (x: ReservationExtra) => {
    if (await confirm({ title: 'Quitar extra', message: `${extraSummary(x)} · ${money(x.amount, r.currency)}. Si ya lo cobraste, el pago queda registrado igual.`, confirmLabel: 'Quitar' })) {
      await run(() => services.reservations.removeExtra(r.id, x.id), { success: 'Extra quitado.' });
    }
  };
  const b = r.breakdown;
  const paid = paidOf(r.id, payments);
  const balance = balanceOf(r, payments);
  const Row = ({ label, value, strong, muted, tone }: { label: string; value: string; strong?: boolean; muted?: boolean; tone?: 'bad' | 'ok' }) => (
    <div className={cn('flex items-baseline justify-between gap-4 py-1.5 text-sm', strong && 'font-semibold text-ink', muted && 'text-muted')}>
      <span>{label}</span>
      <span className={cn('tnum', tone === 'bad' && 'text-bad', tone === 'ok' && 'text-ok')}>{value}</span>
    </div>
  );
  return (
    <div className={className}>
      <Row label="Alojamiento" value={money(b.accommodation, r.currency)} />
      <Row label="Limpieza" value={money(b.cleaning, r.currency)} />
      {b.discount > 0 && <Row label="Descuentos" value={money(-b.discount, r.currency)} />}
      {b.taxes > 0 && <Row label="Impuestos" value={money(b.taxes, r.currency)} />}
      {(r.extras ?? []).map((x) => (
        <div key={x.id} className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
          <span className="min-w-0">{extraSummary(x)} <span className="text-xs text-muted">· {fmtShort(x.date)}</span></span>
          <span className="flex shrink-0 items-center gap-1">
            <span className="tnum">{money(x.amount, r.currency)}</span>
            {canEdit && r.status !== 'cancelled' && <IconButton icon={X} label="Quitar extra" tipPos="left" className="-my-1 size-6" onClick={() => void removeExtra(x)} />}
          </span>
        </div>
      ))}
      <div className="my-1 border-t border-line" />
      <Row label="Total del huésped" value={money(totalOf(b), r.currency)} strong />
      <Row label="Pagos registrados" value={money(paid, r.currency)} />
      <Row label="Saldo pendiente" value={money(balance, r.currency)} strong tone={balance > 0.005 ? 'bad' : 'ok'} />
      <div className="my-1 border-t border-dashed border-line" />
      <Row label={`Comisión de ${CHANNEL[r.channel].label}${demo ? ' (valor ficticio)' : ''}`} value={money(-b.channelFee, r.currency)} muted />
      <Row label="Neto para el anfitrión" value={money(netOf(b), r.currency)} muted />
    </div>
  );
}

/** Acciones sobre una reserva con su confirmación. */
export function useReservationActions() {
  const run = useStore((s) => s.run);
  const navigate = useNavigate();
  const look = useLookup();
  return {
    cancel: async (r: Reservation): Promise<boolean> => {
      const ok = await confirm({
        title: `Cancelar la reserva ${r.code}`,
        message: <>Se liberan las fechas del {fmtDate(r.checkIn)} al {fmtDate(r.checkOut)} en <strong>{look.propertyName(r.propertyId)}</strong>. La reserva queda en el historial como cancelada y los pagos registrados no se borran.</>,
        confirmLabel: 'Cancelar reserva',
      });
      if (!ok) return false;
      return (await run(() => services.reservations.cancel(r.id), { success: `Reserva ${r.code} cancelada.` })) !== null;
    },
    remove: async (r: Reservation, redirect?: string): Promise<boolean> => {
      const ok = await confirm({ title: `Eliminar la reserva ${r.code}`, message: 'Se borra definitivamente junto con sus pagos y notas. Esta acción no se puede deshacer.', confirmLabel: 'Eliminar' });
      if (!ok) return false;
      const done = (await run(async () => { await services.reservations.remove(r.id); return true; }, { success: `Reserva ${r.code} eliminada.` })) !== null;
      if (done && redirect) navigate(redirect);
      return done;
    },
  };
}

export function PaymentModal() {
  const id = useUI((s) => s.paymentReservationId);
  if (!id) return null;
  return <PaymentForm key={id} reservationId={id} />;
}

function PaymentForm({ reservationId }: { reservationId: string }) {
  const close = useUI((s) => s.closePayment);
  const { reservations, payments, run } = useStore();
  const today = useToday();
  const r = reservations.find((x) => x.id === reservationId);
  const balance = r ? balanceOf(r, payments) : 0;
  const [amount, setAmount] = useState<number | ''>(balance > 0 ? balance : '');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>('transfer');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!r) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await run(() => services.payments.create({ reservationId: r.id, date, amount: amount === '' ? 0 : amount, currency: r.currency, method, note: note.trim() }), { rethrow: true, success: 'Pago registrado.' });
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={close}
      title={`Registrar pago · ${r.code}`}
      description={`Saldo pendiente: ${money(balance, r.currency)}`}
      footer={<><Button onClick={close}>Cancelar</Button><Button variant="primary" type="submit" form="payment-form" loading={saving} disabled={balance <= 0.005}>Registrar pago</Button></>}
    >
      <form id="payment-form" onSubmit={submit} className="space-y-4">
        {balance <= 0.005 && <Notice tone="green">Esta reserva ya está pagada.</Notice>}
        {services.mode === 'live' && r.channel === 'web' && r.status === 'pending' && <Notice tone="blue">Es una reserva de la página web: al registrar la seña queda Confirmada.</Notice>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Importe (${r.currency})`}><NumberInput value={amount} onChange={setAmount} min={0} step="0.01" prefix={SYMBOL[r.currency]} required autoFocus /></Field>
          <Field label="Fecha"><Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required /></Field>
        </div>
        <Field label="Medio de pago">
          <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {(Object.keys(PAY_METHOD) as PaymentMethod[]).map((m) => <option key={m} value={m}>{PAY_METHOD[m]}</option>)}
          </Select>
        </Field>
        <Field label="Nota" optional><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: seña 30 %" maxLength={80} /></Field>
        {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
        <p className="text-xs text-muted">{services.mode === 'live' ? 'Se registra en la reserva de Beds24. No cobra al huésped ni genera comprobantes fiscales.' : 'Es un registro interno: no cobra ni genera comprobantes fiscales.'}</p>
      </form>
    </Modal>
  );
}

/**
 * Agregar un extra a la reserva sin cambiar sus fechas: por ejemplo, un huésped que se queda hasta la tarde.
 * La noche siguiente sigue a la venta. Opcionalmente registra el pago en el mismo paso.
 */
export function ExtraModal({ reservation: r, onClose }: { reservation: Reservation; onClose: () => void }) {
  const { reservations, properties, run } = useStore();
  const look = useLookup();
  const today = useToday();
  const property = properties.find((p) => p.id === r.propertyId);
  const [kind, setKind] = useState<ExtraKind>('late_checkout');
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState(r.checkOut);
  const [paidNow, setPaidNow] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const changeKind = (k: ExtraKind) => {
    setKind(k);
    setDate(k === 'late_checkout' ? r.checkOut : k === 'early_checkin' ? r.checkIn : today);
  };
  // Otra reserva del mismo departamento que entra ese día (check-out tardío) o que sale ese día (check-in temprano).
  const others = reservations.filter((x) => x.id !== r.id && isActive(x) && x.propertyId === r.propertyId);
  const clash = kind === 'late_checkout' ? others.find((x) => x.checkIn === date) : kind === 'early_checkin' ? others.find((x) => x.checkOut === date) : undefined;
  const meta = EXTRA_KIND[kind];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const input: NewExtra = { kind, label: kind === 'other' ? label.trim() : meta.label, ...(kind !== 'other' && time ? { time } : {}), date, amount: amount === '' ? 0 : amount };
    try {
      await run(() => services.reservations.addExtra(r.id, input), { rethrow: true, success: paidNow ? undefined : 'Extra agregado.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar el extra.');
      setSaving(false);
      return;
    }
    // El extra ya quedó guardado: si el pago falla, se avisa pero no se vuelve a cargar el extra.
    if (paidNow) await run(() => services.payments.create({ reservationId: r.id, date: date > today ? today : date, amount: input.amount, currency: r.currency, method, note: extraSummary(input) }), { success: 'Extra y pago registrados.' });
    setSaving(false);
    onClose();
  };

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={`Agregar extra · ${r.code}`}
      description={`${look.guestName(r.guestId)} · ${look.propertyName(r.propertyId)} · ${fmtDate(r.checkIn)} al ${fmtDate(r.checkOut)}`}
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" type="submit" form="extra-form" loading={saving}>Agregar extra</Button></>}
    >
      <form id="extra-form" onSubmit={submit} className="space-y-4">
        <Segmented value={kind} onChange={changeKind} options={(Object.keys(EXTRA_KIND) as ExtraKind[]).map((k) => ({ value: k, label: EXTRA_KIND[k].label }))} />
        {kind !== 'other' && (
          <Notice tone="blue" icon={Info}>
            {kind === 'late_checkout'
              ? <>No cambia las fechas de la reserva: la noche del {fmtDate(r.checkOut)} sigue a la venta en todos los canales.</>
              : <>No cambia las fechas de la reserva: la noche anterior al {fmtDate(r.checkIn)} sigue a la venta en todos los canales.</>}
          </Notice>
        )}
        <div className="grid grid-cols-2 gap-3">
          {kind === 'other'
            ? <Field label="Concepto" className="col-span-2"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ej.: cuna, compras de bienvenida" maxLength={60} required autoFocus /></Field>
            : <Field label={meta.timeLabel} optional hint={kind === 'late_checkout' ? `Check-out normal: ${property?.checkOutTime ?? '—'} h` : `Check-in normal: ${property?.checkInTime ?? '—'} h`}><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>}
          <Field label="Fecha"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
          <Field label={`Importe (${r.currency})`}><NumberInput value={amount} onChange={setAmount} min={0} step="0.01" prefix={SYMBOL[r.currency]} required autoFocus={kind !== 'other'} /></Field>
        </div>
        {clash && (
          <Notice tone="amber" icon={AlertCircle}>
            {kind === 'late_checkout'
              ? <>Ese día entra otra reserva en {look.propertyName(r.propertyId)} ({clash.code}, {look.guestName(clash.guestId)}, check-in {property?.checkInTime ?? '—'} h): avisale a limpieza y al huésped que llega.</>
              : <>Ese día sale otra reserva de {look.propertyName(r.propertyId)} ({clash.code}, check-out {property?.checkOutTime ?? '—'} h): el departamento recién se libera a esa hora.</>}
          </Notice>
        )}
        <Toggle checked={paidNow} onChange={setPaidNow} label="Ya lo pagó" description="Registra también el pago del extra en la reserva." />
        {paidNow && (
          <Field label="Medio de pago">
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {(Object.keys(PAY_METHOD) as PaymentMethod[]).map((m) => <option key={m} value={m}>{PAY_METHOD[m]}</option>)}
            </Select>
          </Field>
        )}
        {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
        <p className="text-xs text-muted">Suma al total y al saldo de la reserva{services.mode === 'live' ? ', como un cargo más en Beds24 (no se manda a Airbnb ni a Booking.com)' : ''}. Cuenta en los ingresos cuando la reserva queda Finalizada.</p>
      </form>
    </Modal>
  );
}

