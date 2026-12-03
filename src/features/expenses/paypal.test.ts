import { describe, expect, it } from '@jest/globals';

import { paypalLink, paypalUsernameSchema } from './paypal';

describe('paypalLink', () => {
  it('fills in the amount and currency', () => {
    expect(paypalLink('AnaViaja', 1250, 'EUR')).toBe('https://paypal.me/AnaViaja/12.50EUR');
    expect(paypalLink('AnaViaja', 1500, 'JPY')).toBe('https://paypal.me/AnaViaja/1500JPY');
  });

  it('refuses anything that could point somewhere else', () => {
    expect(paypalLink('evil.com/x', 100, 'EUR')).toBeNull();
    expect(paypalLink('', 100, 'EUR')).toBeNull();
    expect(paypalLink('Ana', 0, 'EUR')).toBeNull();
    expect(paypalLink('Ana', 100, 'eur')).toBeNull();
  });
});

describe('paypalUsernameSchema', () => {
  it('accepts a username or a pasted link', () => {
    expect(paypalUsernameSchema.parse(' AnaViaja ')).toBe('AnaViaja');
    expect(paypalUsernameSchema.parse('https://paypal.me/AnaViaja')).toBe('AnaViaja');
    expect(paypalUsernameSchema.parse('paypal.me/AnaViaja/10')).toBe('AnaViaja');
    expect(paypalUsernameSchema.parse('https://www.paypal.com/paypalme/AnaViaja')).toBe('AnaViaja');
    expect(paypalUsernameSchema.parse('')).toBe('');
  });

  it('rejects emails and other text', () => {
    expect(paypalUsernameSchema.safeParse('ana@mail.com').success).toBe(false);
    expect(paypalUsernameSchema.safeParse('Ana Viaja').success).toBe(false);
  });
});
