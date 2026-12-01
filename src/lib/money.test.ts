import { describe, expect, it } from '@jest/globals';

import { currencyDecimals, formatMoney, fromMinorUnits, toMinorUnits } from './money';

describe('currencyDecimals', () => {
  it('knows EUR uses 2 decimals and JPY none', () => {
    expect(currencyDecimals('EUR')).toBe(2);
    expect(currencyDecimals('JPY')).toBe(0);
  });
});

describe('toMinorUnits', () => {
  it('converts decimal amounts to integer cents', () => {
    expect(toMinorUnits(12.34, 'EUR')).toBe(1234);
  });

  it('avoids floating point drift', () => {
    // 0.1 + 0.2 === 0.30000000000000004 in JS
    expect(toMinorUnits(0.1 + 0.2, 'EUR')).toBe(30);
  });

  it('does not multiply currencies without decimals', () => {
    expect(toMinorUnits(1500, 'JPY')).toBe(1500);
  });

  it('round-trips with fromMinorUnits', () => {
    expect(fromMinorUnits(toMinorUnits(19.99, 'USD'), 'USD')).toBe(19.99);
  });
});

describe('formatMoney', () => {
  it('formats with the locale conventions', () => {
    expect(formatMoney(123456, 'USD', 'en')).toBe('$1,234.56');
  });

  it('drops decimals in compact mode', () => {
    expect(formatMoney(123456, 'USD', 'en', { compact: true })).toBe('$1,235');
  });

  it('formats JPY without decimals', () => {
    expect(formatMoney(1500, 'JPY', 'en')).toBe('¥1,500');
  });
});
