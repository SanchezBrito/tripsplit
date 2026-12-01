import { describe, expect, it } from '@jest/globals';

import { currencyName, isSupportedCurrency, pickDefaultCurrency } from './currencies';

describe('pickDefaultCurrency', () => {
  it('uses the device currency when supported', () => {
    expect(pickDefaultCurrency('USD')).toBe('USD');
  });

  it('falls back to EUR for unsupported or missing currencies', () => {
    expect(pickDefaultCurrency('XYZ')).toBe('EUR');
    expect(pickDefaultCurrency(null)).toBe('EUR');
    expect(pickDefaultCurrency(undefined)).toBe('EUR');
  });
});

describe('isSupportedCurrency', () => {
  it('accepts only listed codes', () => {
    expect(isSupportedCurrency('JPY')).toBe(true);
    expect(isSupportedCurrency('jpy')).toBe(false);
  });
});

describe('currencyName', () => {
  it('names the currency in the given language', () => {
    expect(currencyName('USD', 'en')).toBe('US Dollar');
  });
});
