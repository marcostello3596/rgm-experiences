import type { Benefit, ID, Reservation } from '@/types';
import { BENEFIT_CATEGORIES } from '@/types';
import { DomainError } from './reservations';

/**
 * BENEFICIOS PARA HUÉSPEDES — convenios con comercios y el Pase RGM.
 *
 * - Los convenios se cargan en el panel (Convenios) y se ven en rgmexperiences.com/beneficios.
 * - Pase RGM: cada reserva puede tener un código al azar (en Beds24, info item PASE). El link del pase lleva el
 *   número de reserva y el código; el comercio lo escanea y la web le dice si está vigente (del check-in al
 *   check-out, con la reserva confirmada). Si el comercio no puede escanear, escribe el código en
 *   rgmexperiences.com/pase ("número-CÓDIGO").
 */

export const SITE_URL = 'https://www.rgmexperiences.com';
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Código nuevo para un pase: 8 caracteres fáciles de dictar (sin 0/O, 1/I/L). */
export function newPassCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Número de la reserva tal como lo ve el comercio (el de Beds24). */
export const passNumber = (r: Pick<Reservation, 'id'>): string => r.id.split('_').pop() ?? r.id;
export const passUrl = (r: Pick<Reservation, 'id' | 'passCode'>): string | null => (r.passCode ? `${SITE_URL}/pase/?r=${passNumber(r)}&c=${r.passCode}` : null);
/** Para escribir a mano en rgmexperiences.com/pase si no se puede escanear. */
export const passTypedCode = (r: Pick<Reservation, 'id' | 'passCode'>): string | null => (r.passCode ? `${passNumber(r)}-${r.passCode}` : null);

/** Mensaje para mandarle el pase al huésped. */
export const passMessage = (firstName: string, url: string): string =>
  `Hola ${firstName || ''}! Este es tu Pase RGM: ${url}\nMostralo (o dejá que lo escaneen) en los comercios con convenio para usar tus beneficios durante la estadía. Todos los beneficios: ${SITE_URL}/beneficios/`.replace('Hola !', 'Hola!');

const httpsOrEmpty = (v: string | undefined, what: string) => {
  if (v && !/^https:\/\/\S+$/i.test(v.trim())) throw new DomainError(`${what} tiene que empezar con https://`);
};

export function validateBenefit(b: Omit<Benefit, 'id'> & { id?: ID }): void {
  if (!b.name.trim()) throw new DomainError('Poné el nombre del comercio.');
  if (!b.benefit.trim()) throw new DomainError('Escribí el beneficio (por ejemplo, "15 % de descuento").');
  if (b.benefit.trim().length > 80) throw new DomainError('El beneficio tiene que ser corto (hasta 80 caracteres). El detalle va en Condiciones.');
  if (!BENEFIT_CATEGORIES.includes(b.category)) throw new DomainError('Elegí el rubro.');
  httpsOrEmpty(b.mapsUrl, 'El link de Google Maps');
  httpsOrEmpty(b.link, 'El link de la web o Instagram');
  httpsOrEmpty(b.logo, 'El link del logo');
}
