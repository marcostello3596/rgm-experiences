import { useEffect, useState } from 'react';
import { services } from '@/services';
import { webConfigApi } from '@/services/live/api';

/** Recargo de Airbnb y Booking.com sobre el precio de la web que decidió RGM (diciembre 2026). */
export const DEFAULT_CHANNEL_MARKUP = 20;

let cached: number | null = null;
let pending: Promise<number> | null = null;
const listeners = new Set<(v: number) => void>();

/** Lo lee una vez de la configuración del servidor (la misma de Reservas web) y lo comparte entre pantallas. */
function load(): Promise<number> {
  if (cached != null) return Promise.resolve(cached);
  if (services.mode !== 'live') return Promise.resolve(DEFAULT_CHANNEL_MARKUP);
  pending ??= webConfigApi.get()
    .then((r) => (cached = r.config.channelMarkupPct ?? DEFAULT_CHANNEL_MARKUP))
    .catch(() => DEFAULT_CHANNEL_MARKUP)
    .finally(() => { pending = null; });
  return pending;
}

/** Después de guardar la configuración, para que Tarifas muestre el número nuevo sin recargar. */
export function setChannelMarkup(v: number): void {
  cached = v;
  listeners.forEach((f) => f(v));
}

export function useChannelMarkup(): number {
  const [v, setV] = useState(cached ?? DEFAULT_CHANNEL_MARKUP);
  useEffect(() => {
    let on = true;
    void load().then((x) => { if (on) setV(x); });
    listeners.add(setV);
    return () => { on = false; listeners.delete(setV); };
  }, []);
  return v;
}
