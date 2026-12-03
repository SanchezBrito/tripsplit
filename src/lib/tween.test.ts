import { describe, expect, it } from '@jest/globals';

import { tweenValue } from './tween';

describe('tweenValue', () => {
  it('starts and ends exactly on the values, in whole numbers', () => {
    expect(tweenValue(1000, 2500, 0)).toBe(1000);
    expect(tweenValue(1000, 2500, 1)).toBe(2500);
    expect(Number.isInteger(tweenValue(1000, 2501, 0.37))).toBe(true);
  });

  it('moves fast at first (ease-out) and also counts down', () => {
    expect(tweenValue(0, 100, 0.5)).toBeGreaterThan(50);
    expect(tweenValue(100, 0, 0.5)).toBeLessThan(50);
  });

  it('never overshoots', () => {
    expect(tweenValue(0, 100, 1.4)).toBe(100);
    expect(tweenValue(0, 100, -1)).toBe(0);
  });
});
