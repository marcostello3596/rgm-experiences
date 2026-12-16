import { describe, expect, it } from 'vitest';
import type { Benefit } from '@/types';
import { newPassCode, passMessage, passNumber, passTypedCode, passUrl, validateBenefit } from './benefits';

const base: Omit<Benefit, 'id'> = { name: 'Café Mendoza', category: 'cafe', benefit: '15 % de descuento', conditions: '', address: '', active: true };

describe('convenios', () => {
  it('valida lo mínimo para publicar', () => {
    expect(() => validateBenefit(base)).not.toThrow();
    expect(() => validateBenefit({ ...base, name: '  ' })).toThrow(/nombre/);
    expect(() => validateBenefit({ ...base, benefit: '' })).toThrow(/beneficio/);
    expect(() => validateBenefit({ ...base, benefit: 'x'.repeat(81) })).toThrow(/corto/);
    expect(() => validateBenefit({ ...base, category: 'casino' as never })).toThrow(/rubro/);
  });
  it('sólo links https', () => {
    expect(() => validateBenefit({ ...base, mapsUrl: 'https://maps.app.goo.gl/abc', link: 'https://instagram.com/cafe', logo: '' })).not.toThrow();
    expect(() => validateBenefit({ ...base, link: 'http://cafe.com' })).toThrow(/https/);
    expect(() => validateBenefit({ ...base, logo: 'javascript:alert(1)' })).toThrow(/https/);
  });
});

describe('Pase RGM', () => {
  it('código: 8 caracteres fáciles de dictar, distinto cada vez', () => {
    const codes = Array.from({ length: 200 }, newPassCode);
    for (const c of codes) expect(c).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it('link y código para escribir a mano con el número de Beds24', () => {
    const r = { id: 'res_b24_97471712', passCode: 'ABCD2345' };
    expect(passNumber(r)).toBe('97471712');
    expect(passUrl(r)).toBe('https://www.rgmexperiences.com/pase/?r=97471712&c=ABCD2345');
    expect(passTypedCode(r)).toBe('97471712-ABCD2345');
    expect(passUrl({ id: 'res_b24_1' })).toBeNull();
    expect(passTypedCode({ id: 'res_b24_1' })).toBeNull();
  });
  it('mensaje para el huésped', () => {
    expect(passMessage('Ana', 'https://x/pase')).toMatch(/^Hola Ana! Este es tu Pase RGM: https:\/\/x\/pase/);
    expect(passMessage('', 'https://x/pase')).toMatch(/^Hola! Este es tu Pase RGM/);
  });
});
