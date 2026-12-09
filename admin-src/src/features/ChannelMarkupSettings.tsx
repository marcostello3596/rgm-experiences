import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Save } from 'lucide-react';
import { services } from '@/services';
import { webConfigApi, type WebConfig } from '@/services/live/api';
import { beds24Multiplier, channelPrice } from '@/domain/pricing';
import { moneyCents } from '@/lib/format';
import { Button, Card, CardHeader, Field, Notice, NumberInput } from '@/ui/primitives';
import { useStore } from '@/store/useStore';
import { DEFAULT_CHANNEL_MARKUP, setChannelMarkup } from './channel-markup';

/**
 * Cuánto más caros que la web están Airbnb y Booking.com. Se guarda en el servidor (con la configuración de
 * Reservas web) para que todo el equipo vea lo mismo en Tarifas. El recargo real lo aplica Beds24.
 */
export function ChannelMarkupSettings() {
  const live = services.mode === 'live';
  const toast = useStore((s) => s.toast);
  const [saved, setSaved] = useState<WebConfig | null>(null);
  const [pct, setPct] = useState<number | ''>(DEFAULT_CHANNEL_MARKUP);
  const [store, setStore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!live) return;
    webConfigApi.get()
      .then((r) => { setSaved(r.config); setPct(r.config.channelMarkupPct); setStore(r.store); })
      .catch((e: Error) => setError(e.message));
  }, [live]);

  const value = pct === '' ? 0 : pct;
  const dirty = saved != null && value !== saved.channelMarkupPct;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!saved) return;
    setSaving(true);
    setError(null);
    try {
      const next = await webConfigApi.save({ ...saved, channelMarkupPct: value });
      setSaved(next);
      setPct(next.channelMarkupPct);
      setChannelMarkup(next.channelMarkupPct);
      toast('Guardado. Tarifas ya muestra el precio nuevo de Airbnb y Booking.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-4 max-w-3xl">
      <Card>
        <CardHeader title="Precio en Airbnb y Booking.com" hint="Cuánto más caros que la página web. Con esto, Tarifas muestra el precio de esos canales. Se guarda en el servidor." />
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-end">
            <Field label="Recargo sobre la web">
              <NumberInput value={pct} onChange={setPct} min={0} max={100} step="0.5" prefix="%" disabled={!live || !saved} aria-label="Recargo de Airbnb y Booking.com sobre el precio de la web" />
            </Field>
            <p className="pb-2 text-[13px] text-body">Ejemplo: {moneyCents(32, 'USD')} en la web → <strong>{moneyCents(channelPrice(32, value), 'USD')}</strong> en Airbnb y Booking.</p>
          </div>
          <Notice tone="amber" icon={AlertCircle}>
            El recargo lo aplica Beds24: en cada departamento, en la configuración de Booking.com y en la de Airbnb, el campo Multiplier tiene que decir <strong>{beds24Multiplier(value)}</strong>. Si cambiás este número, cambiá también ese multiplicador.
          </Notice>
          {!live && <Notice tone="blue">En la demo se usa el {DEFAULT_CHANNEL_MARKUP} % y no se guarda.</Notice>}
          {live && !store && <Notice tone="amber" icon={AlertCircle}>Falta la base de datos (Supabase) en el servidor: sin ella no se puede guardar.</Notice>}
          {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
        </div>
        {live && (
          <div className="mt-5 flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => { if (saved) setPct(saved.channelMarkupPct); }} disabled={!dirty}>Descartar</Button>
            <Button variant="primary" type="submit" icon={Save} loading={saving} disabled={!dirty || !store}>Guardar</Button>
          </div>
        )}
      </Card>
    </form>
  );
}
