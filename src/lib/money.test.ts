import { describe, expect, it } from '@jest/globals';

import {
  currencyDecimals,
  formatAmountInput,
  formatMoney,
  fromMinorUnits,
  parseAmountInput,
  convertMinor,
  toMinorUnits,
} from './money';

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

describe('parseAmountInput', () => {
  it('reads both decimal separators', () => {
    expect(parseAmountInput('12,50', 'EUR')).toBe(1250);
    expect(parseAmountInput('12.5', 'EUR')).toBe(1250);
    expect(parseAmountInput('12,', 'EUR')).toBe(1200);
    expect(parseAmountInput(' 300 ', 'EUR')).toBe(30000);
  });

  it('treats long groups as thousands separators', () => {
    expect(parseAmountInput('1.500', 'EUR')).toBe(150000);
    expect(parseAmountInput('1.250,75', 'EUR')).toBe(125075);
    expect(parseAmountInput('1,250.75', 'USD')).toBe(125075);
  });

  it('knows JPY has no decimals', () => {
    expect(parseAmountInput('1.500', 'JPY')).toBe(1500);
    expect(parseAmountInput('90000', 'JPY')).toBe(90000);
  });

  it('rejects anything that is not an amount', () => {
    expect(parseAmountInput('', 'EUR')).toBeNull();
    expect(parseAmountInput('-5', 'EUR')).toBeNull();
    expect(parseAmountInput('12a', 'EUR')).toBeNull();
    expect(parseAmountInput(',50', 'EUR')).toBeNull();
    expect(parseAmountInput('9'.repeat(30), 'EUR')).toBeNull();
  });
});

describe('formatAmountInput', () => {
  it('round-trips with parseAmountInput', () => {
    expect(formatAmountInput(65050, 'EUR', 'es')).toBe('650,5');
    expect(parseAmountInput(formatAmountInput(65050, 'EUR', 'es'), 'EUR')).toBe(65050);
    expect(formatAmountInput(150000, 'EUR', 'en')).toBe('1500');
  });
});

describe('convertMinor', () => {
  it('converts between currencies with different decimals', () => {
    expect(convertMinor(100000, 'JPY', 'EUR', 0.0062)).toBe(62000);
    expect(convertMinor(1000, 'EUR', 'JPY', 161.5)).toBe(1615);
    expect(convertMinor(1234, 'EUR', 'USD', 1.08)).toBe(1333);
  });

  it('keeps the amount when the currency is the same', () => {
    expect(convertMinor(999, 'EUR', 'EUR', 3)).toBe(999);
  });
});
