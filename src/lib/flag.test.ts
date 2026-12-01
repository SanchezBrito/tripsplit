import { describe, expect, it } from '@jest/globals';

import { countryCodeToFlag } from './flag';

describe('countryCodeToFlag', () => {
  it('builds the flag from an ISO code', () => {
    expect(countryCodeToFlag('PT')).toBe('🇵🇹');
    expect(countryCodeToFlag('jp')).toBe('🇯🇵');
  });

  it('rejects invalid codes', () => {
    expect(countryCodeToFlag('ESP')).toBeNull();
    expect(countryCodeToFlag('1A')).toBeNull();
    expect(countryCodeToFlag('')).toBeNull();
  });
});
