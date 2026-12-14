import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import type { Currency, ExperienceSale, ExperienceSaleStatus, ID, PaymentMethod } from '@/types';
import { CURRENCIES, EXPERIENCE_CATEGORIES } from '@/types';
import { useStore } from '@/store/useStore';
import { useLookup, useToday } from '@/store/hooks';
import { services } from '@/services';
import { money, SYMBOL } from '@/lib/format';
import { fmtDate } from '@/lib/dates';
import { EXP_CAT, EXP_STATUS, EXP_UNIT, PAY_METHOD } from '@/lib/labels';
import { profitOf } from '@/domain/experiences';
import { Button, Field, Input, Notice, NumberInput, Segmented, Select, Textarea } from '@/ui/primitives';
import { Modal } from '@/ui/overlays';

type Form = Omit<ExperienceSale, 'id' | 'createdAt' | 'quantity' | 'unitPrice' | 'total' | 'cost' | 'paid'> & {
  quantity: number | ''; unitPrice: number | ''; total: number | ''; cost: number | ''; paid: number | '';
};

const METHODS: PaymentMethod[] = ['transfer', 'cash', 'card', 'other'];

/** Alta y edición de una venta de experiencia. Con `reservationId` queda vinculada a esa reserva. */
export function ExperienceSaleModal({ sale, reservationId, onClose }: { sale: ExperienceSale | null; reservationId?: ID; onClose: () => void }) {
  const { experiences, reservations, run } = useStore();
  const look = useLookup();
  const today = useToday();
  const catalog = useMemo(() => experiences.filter((e) => e.active || e.id === sale?.experienceId), [experiences, sale]);
  const res0 = reservationId ? reservations.find((r) => r.id === reservationId) : undefined;
  const [f, setF] = useState<Form>(() => sale ?? {
    experienceId: '', optionId: null, label: '', date: res0 && res0.checkIn > today ? res0.checkIn : today, quantity: res0?.adults ?? 2, unitPrice: '', total: '', currency: 'USD',
    cost: '', status: 'confirmed', reservationId: reservationId ?? null, customerName: '', customerPhone: '', paid: 0, paymentMethod: 'transfer', notes: '',
  });
  const [who, setWho] = useState<'guest' | 'external'>(f.reservationId ? 'guest' : sale ? 'external' : 'guest');
  const [manualTotal, setManualTotal] = useState(Boolean(sale && sale.total !== sale.unitPrice * sale.quantity));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const exp = experiences.find((e) => e.id === f.experienceId);
  const unit = EXP_UNIT[exp?.unit ?? 'person'];
  const calcTotal = (u: number | '', q: number | '') => (u === '' || q === '' ? '' : Math.round(Number(u) * Number(q) * 100) / 100);
  const set = (patch: Partial<Form>) => setF((prev) => {
    const next = { ...prev, ...patch };
    if (!manualTotal && ('unitPrice' in patch || 'quantity' in patch)) next.total = calcTotal(next.unitPrice, next.quantity);
    return next;
  });

  const pickExperience = (id: ID) => {
    const e = experiences.find((x) => x.id === id);
    if (!e) { set({ experienceId: '', optionId: null, label: '' }); return; }
    const o = e.options[0];
    set({ experienceId: id, optionId: o?.id ?? null, label: o ? `${e.name} · ${o.name}` : e.name, currency: e.currency, unitPrice: (o?.price ?? e.price) || '' });
  };
  const pickOption = (id: ID) => {
    const o = exp?.options.find((x) => x.id === id);
    if (exp && o) set({ optionId: o.id, label: `${exp.name} · ${o.name}`, unitPrice: o.price || '' });
  };

  // Reservas para vincular: activas, ordenadas por cercanía a la fecha de la salida.
  const resOptions = useMemo(() => reservations
    .filter((r) => r.status !== 'cancelled' || r.id === f.reservationId)
    .map((r) => ({ r, d: Math.abs(new Date(r.checkIn).getTime() - new Date(f.date || today).getTime()) }))
    .sort((a, b) => a.d - b.d).slice(0, 80).map((x) => x.r), [reservations, f.date, f.reservationId, today]);

  const total = Number(f.total || 0), cost = Number(f.cost || 0);
  const profit = profitOf({ total, cost } as ExperienceSale);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        ...f, id: sale?.id, quantity: Number(f.quantity || 0), unitPrice: Number(f.unitPrice || 0), total, cost, paid: Number(f.paid || 0),
        reservationId: who === 'guest' ? f.reservationId : null,
        customerName: who === 'external' ? f.customerName.trim() : '', customerPhone: who === 'external' ? f.customerPhone.trim() : '', notes: f.notes.trim(),
        label: f.label || exp?.name || '',
      };
      await run(() => services.experiences.saveSale(payload), { rethrow: true, success: sale ? 'Venta actualizada.' : 'Venta registrada.' });
      onClose();
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.'); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} size="md" title={sale ? 'Editar venta de experiencia' : 'Registrar venta de experiencia'}
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" type="submit" form="xsale-form" loading={saving}>Guardar</Button></>}>
      <form id="xsale-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Field label="Experiencia">
            <Select value={f.experienceId} onChange={(e) => pickExperience(e.target.value)} required autoFocus={!sale}>
              <option value="">Elegí una experiencia…</option>
              {EXPERIENCE_CATEGORIES.map((c) => {
                const items = catalog.filter((x) => x.category === c);
                return items.length ? <optgroup key={c} label={EXP_CAT[c].label}>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup> : null;
              })}
            </Select>
          </Field>
          <Field label="Fecha de la salida"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} required /></Field>
        </div>
        {exp && exp.options.length > 0 && (
          <Field label="Variante"><Select value={f.optionId ?? ''} onChange={(e) => pickOption(e.target.value)}>{exp.options.map((o) => <option key={o.id} value={o.id}>{o.name} · {money(o.price, exp.currency)}</option>)}</Select></Field>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label={unit.qty}><NumberInput value={f.quantity} onChange={(v) => set({ quantity: v })} min={1} step="1" required /></Field>
          <Field label="Moneda"><Select value={f.currency} onChange={(e) => set({ currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label={`Precio ${unit.per}`} hint={exp && !exp.price && !exp.options.length ? 'A convenir' : undefined}><NumberInput value={f.unitPrice} onChange={(v) => set({ unitPrice: v })} min={0} step="0.01" prefix={SYMBOL[f.currency]} /></Field>
          <Field label="Total" hint={manualTotal ? <button type="button" className="underline" onClick={() => { setManualTotal(false); setF((p) => ({ ...p, total: calcTotal(p.unitPrice, p.quantity) })); }}>Calcular</button> : 'Precio × cantidad'}>
            <NumberInput value={f.total} onChange={(v) => { setManualTotal(true); setF((p) => ({ ...p, total: v })); }} min={0} step="0.01" prefix={SYMBOL[f.currency]} required />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Costo de esta venta" hint="Bodega, guía, chofer…"><NumberInput value={f.cost} onChange={(v) => set({ cost: v })} min={0} step="0.01" prefix={SYMBOL[f.currency]} /></Field>
          <Field label="Ganancia"><div className={`flex h-9 items-center font-semibold tnum ${profit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{money(profit, f.currency)}{total > 0 && <span className="ml-1.5 text-xs font-normal text-muted">({Math.round((profit / total) * 100)} %)</span>}</div></Field>
          <Field label="Cobrado"><NumberInput value={f.paid} onChange={(v) => set({ paid: v })} min={0} step="0.01" prefix={SYMBOL[f.currency]} /></Field>
          <Field label="Medio de cobro"><Select value={f.paymentMethod} onChange={(e) => set({ paymentMethod: e.target.value as PaymentMethod })}>{METHODS.map((m) => <option key={m} value={m}>{PAY_METHOD[m]}</option>)}</Select></Field>
        </div>
        {total > 0 && Number(f.paid || 0) < total && <p className="-mt-2 text-xs text-muted">Falta cobrar {money(total - Number(f.paid || 0), f.currency)}. <button type="button" className="underline" onClick={() => set({ paid: total })}>Marcar todo cobrado</button></p>}

        <Field label="Cliente">
          <Segmented value={who} onChange={setWho} size="sm" options={[{ value: 'guest', label: 'Huésped con reserva' }, { value: 'external', label: 'Cliente externo' }]} />
        </Field>
        {who === 'guest' ? (
          <Field label="Reserva" hint="Las más cercanas a la fecha de la salida aparecen primero.">
            <Select value={f.reservationId ?? ''} onChange={(e) => set({ reservationId: e.target.value || null })} required disabled={Boolean(reservationId)}>
              <option value="">Elegí la reserva…</option>
              {resOptions.map((r) => <option key={r.id} value={r.id}>{r.code} · {look.guestName(r.guestId)} · {look.propertyName(r.propertyId)} · {fmtDate(r.checkIn)}</option>)}
            </Select>
          </Field>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre"><Input value={f.customerName} onChange={(e) => set({ customerName: e.target.value })} required maxLength={80} /></Field>
            <Field label="WhatsApp" optional><Input value={f.customerPhone} onChange={(e) => set({ customerPhone: e.target.value })} maxLength={40} placeholder="+54 9 261 …" /></Field>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
          <Field label="Estado"><Select value={f.status} onChange={(e) => set({ status: e.target.value as ExperienceSaleStatus })}>{(Object.keys(EXP_STATUS) as ExperienceSaleStatus[]).map((s) => <option key={s} value={s}>{EXP_STATUS[s].label}</option>)}</Select></Field>
          <Field label="Notas" optional><Textarea value={f.notes} onChange={(e) => set({ notes: e.target.value })} rows={1} maxLength={500} placeholder="Ej.: almuerzo de 5 pasos, vegetariano" /></Field>
        </div>
        <p className="text-xs text-muted">Suman a los ingresos del mes de la salida: en Dashboard y Finanzas sólo las Realizadas; en Experiencias, también las Confirmadas. Las Pendientes todavía no.</p>
        {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
      </form>
    </Modal>
  );
}
