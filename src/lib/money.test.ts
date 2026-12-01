import { describe, expect, it } from '@jest/globals';
import { toMinorUnits } from './money';

describe('toMinorUnits', () => {
  it('converts decimal amounts to integer cents', () => {
    expect(toMinorUnits(12.34)).toBe(1234);
  });

  it('avoids floating point drift', () => {
    // 0.1 + 0.2 === 0.30000000000000004 in JS
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
  });
});
