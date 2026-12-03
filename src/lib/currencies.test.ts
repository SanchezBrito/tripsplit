import { describe, expect, it } from '@jest/globals';

import {
  currencyFlagCode,
  currencyForCountry,
  currencyName,
  currencySymbol,
  isSupportedCurrency,
  pickDefaultCurrency,
} from './currencies';
import { countryCodeToFlag } from './flag';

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

describe('currencyFlagCode', () => {
  it('maps a currency to its country (or the EU)', () => {
    expect(currencyFlagCode('JPY')).toBe('JP');
    expect(currencyFlagCode('EUR')).toBe('EU');
    expect(countryCodeToFlag(currencyFlagCode('EUR'))).toBe('🇪🇺');
  });
});

describe('currencyName', () => {
  it('names the currency in the given language', () => {
    expect(currencyName('USD', 'en')).toBe('US Dollar');
  });
});

describe('currencyForCountry', () => {
  it('suggests the local currency of the destination', () => {
    expect(currencyForCountry('PT', 'USD')).toBe('EUR');
    expect(currencyForCountry('jp', 'EUR')).toBe('JPY');
    expect(currencyForCountry('GB', 'EUR')).toBe('GBP');
    expect(currencyForCountry('TH', 'EUR')).toBe('THB');
  });

  it('falls back when the local currency is not supported', () => {
    expect(currencyForCountry('MA', 'EUR')).toBe('EUR');
    expect(currencyForCountry('PE', 'USD')).toBe('USD');
  });
});

describe('currencySymbol', () => {
  it('gives the short symbol of a currency', () => {
    expect(currencySymbol('EUR', 'es')).toBe('€');
    expect(currencySymbol('USD', 'es')).toBe('$');
    expect(currencySymbol('JPY', 'en')).toBe('¥');
  });
});
