import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Globe, Save } from 'lucide-react';
import { services } from '@/services';
import { webConfigApi, type WebConfig } from '@/services/live/api';
import { fmtDateTime } from '@/lib/dates';
import { Button, Card, CardHeader, Field, Notice, NumberInput, Textarea, Toggle } from '@/ui/primitives';
import { useStore } from '@/store/useStore';

const usd = (n: number) => `US$ ${n.toLocaleString('es-AR')}`;
const ars = (n: number) => `$ ${Math.round(n).toLocaleString('es-AR')}`;

/** Configuración de las reservas desde rgmexperiences.com. Se guarda en el servidor: la lee la página web. */
export function WebBookingSettings() {
  const live = services.mode === 'live';
  const toast = useStore((s) => s.toast);
  const [saved, setSaved] = useState<WebConfig | null>(null);
  const [d, setD] = useState<WebConfig | null>(null);
  const [store, setStore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!live) return;
    webConfigApi.get()
      .then((r) => { setSaved(r.config); setD(r.config); setStore(r.store); })
      .catch((e: Error) => setError(e.message));
  }, [live]);

  if (!live) {
    return <Notice tone="blue" className="max-w-3xl">Las reservas desde la página web funcionan con los datos reales (Beds24). En la demo no hay nada para configurar.</Notice>;
  }
  if (!d || !saved) {
    return error
      ? <Notice tone="red" icon={AlertCircle} className="max-w-3xl">{error}</Notice>
      : <Card className="max-w-3xl"><p className="text-sm text-muted">Cargando…</p></Card>;
  }

  const set = <K extends keyof WebConfig>(k: K, v: WebConfig[K]) => setD({ ...d, [k]: v });
  const dirty = JSON.stringify(d) !== JSON.stringify(saved);
  const canUSD = d.transferUSD.trim().length > 0;
  const canARS = d.transferARS.trim().length > 0 && d.arsRate > 0;
  const example = 300, deposit = d.depositPct >= 100 ? example : Math.ceil((example * d.depositPct) / 100);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const next = await webConfigApi.save(d);
      setSaved(next);
      setD(next);
      toast(next.enabled ? 'Guardado. Las reservas online quedan activas.' : 'Guardado.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      {!store && <Notice tone="amber" icon={AlertCircle}>Falta la base de datos (Supabase) en el servidor: sin ella no se puede guardar esta configuración.</Notice>}
      <form onSubmit={submit} noValidate>
        <Card>
          <CardHeader title="Reservas desde la página web" hint="Se guarda en el servidor y la página lo toma en un par de minutos. Los precios y la disponibilidad salen de Tarifas y del calendario de Beds24." />
          <div className="space-y-5">
            <Toggle
              checked={d.enabled}
              onChange={(v) => set('enabled', v)}
              label="Reservas online activas"
              description={d.enabled
                ? 'En la web se ve el precio, se eligen fechas libres y se reserva pagando la seña por transferencia.'
                : 'Apagado: la web muestra los precios, pero los botones mandan la consulta por WhatsApp como antes.'}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Seña al reservar" hint="Del total de la estadía.">
                <NumberInput value={d.depositPct} onChange={(v) => set('depositPct', v === '' ? 0 : v)} min={0} max={100} prefix="%" />
              </Field>
              <Field label="Plazo para pagarla" hint="Después se cancela sola. 0 = no se cancela.">
                <NumberInput value={d.holdHours} onChange={(v) => set('holdHours', v === '' ? 0 : v)} min={0} max={168} prefix="h" />
              </Field>
              <Field label="Dólar para pagar en pesos" hint="Pesos por cada US$ 1.">
                <NumberInput value={d.arsRate} onChange={(v) => set('arsRate', v === '' ? 0 : v)} min={0} prefix="$" />
              </Field>
            </div>
            <Field label="Datos para transferir en dólares" hint="Banco, titular, CBU o alias. Lo ve sólo quien reserva, en el último paso. Vacío = no se ofrece pagar en dólares.">
              <Textarea value={d.transferUSD} onChange={(e) => set('transferUSD', e.target.value)} rows={3} maxLength={600} />
            </Field>
            <Field label="Datos para transferir en pesos" hint="Se muestran con el importe en pesos calculado con el dólar de arriba. Vacío = no se ofrece pagar en pesos.">
              <Textarea value={d.transferARS} onChange={(e) => set('transferARS', e.target.value)} rows={3} maxLength={600} />
            </Field>
            <div className="rounded-lg border border-line bg-subtle px-3.5 py-3 text-[13px] text-body">
              <p className="font-medium text-ink">Ejemplo con una estadía de {usd(example)}</p>
              <p className="mt-1">
                Seña de {usd(deposit)}
                {canUSD ? ' en dólares' : ''}
                {canUSD && canARS ? ' o ' : ''}
                {canARS ? `${ars(deposit * d.arsRate)} en pesos` : ''}
                {!canUSD && !canARS ? ' (falta cargar los datos para transferir)' : ''}
                {d.holdHours > 0 ? `; si no llega el comprobante en ${d.holdHours} h, la reserva se cancela sola.` : '; la reserva no se cancela sola.'}
              </p>
            </div>
            {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
            <span className="text-xs text-muted">{saved.updatedAt ? `Última modificación: ${fmtDateTime(saved.updatedAt)}` : 'Todavía sin guardar.'}</span>
            <div className="flex gap-2">
              <Button onClick={() => { setD(saved); setError(null); }} disabled={!dirty}>Descartar</Button>
              <Button variant="primary" type="submit" icon={Save} loading={saving} disabled={!dirty || !store}>Guardar</Button>
            </div>
          </div>
        </Card>
      </form>

      <Card>
        <CardHeader title="Cómo funciona" />
        <ol className="space-y-2.5 text-[13px] text-body">
          {[
            'En la ficha de cada departamento se ve el precio y el calendario: las noches ocupadas o cerradas en Beds24 no se pueden elegir y se respeta la estadía mínima.',
            'El huésped completa sus datos y reserva. La reserva entra a Beds24 como Pendiente y bloquea las fechas en todos los canales.',
            'Ve los datos para transferir la seña y manda el comprobante por WhatsApp con el código de la reserva (WEB-…).',
            'Abrís la reserva (canal Página web) y registrás el pago: pasa a Confirmada. Si no se registra ningún pago en el plazo, se cancela sola.',
            'Las experiencias quedan Pendientes en Experiencias, con el precio del catálogo: confirmás el cupo por WhatsApp y cobrás.',
          ].map((t, i) => (
            <li key={i} className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">{i + 1}</span>{t}</li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2 text-xs text-muted"><Globe className="mt-px size-3.5 shrink-0" />Si cambiás un precio en Tarifas, la web lo muestra en un par de minutos. Para que también llegue a Airbnb y Booking.com, esos canales tienen que estar conectados en Beds24 con la sincronización de precios activa.</p>
        {saved.enabled && <p className="mt-2 flex items-center gap-2 text-xs text-ok"><CheckCircle2 className="size-3.5" />Las reservas online están activas.</p>}
      </Card>
    </div>
  );
}
