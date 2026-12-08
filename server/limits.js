/**
 * Frenos contra intentos repetidos, en memoria (por instancia del servidor; se reinician con cada despliegue).
 * Alcanza para cortar a quien prueba contraseñas o crea cuentas en masa desde un mismo lugar.
 */
export function limiter({ windowMs, max }) {
  const hits = new Map();
  const current = (key, now = Date.now()) => {
    const e = hits.get(key);
    return e && now - e.first < windowMs ? e : null;
  };
  return {
    blocked: (key) => (current(key)?.count ?? 0) >= max,
    left: (key) => Math.max(0, max - (current(key)?.count ?? 0)),
    hit(key) {
      const now = Date.now();
      const e = current(key, now) ?? { first: now, count: 0 };
      e.count += 1;
      hits.set(key, e);
      if (hits.size > 5000) for (const [k, v] of hits) if (now - v.first >= windowMs) hits.delete(k);
      return e.count;
    },
    clear: (key) => { hits.delete(key); },
  };
}

export const clientIp = (request) => (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
