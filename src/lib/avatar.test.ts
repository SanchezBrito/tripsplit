import { describe, expect, it } from '@jest/globals';

import { initials, stableIndex } from './avatar';

describe('initials', () => {
  it('takes first and last name initials', () => {
    expect(initials('Marta Ruiz')).toBe('MR');
    expect(initials('  ana maría  lópez ')).toBe('AL');
  });

  it('handles single names and empty strings', () => {
    expect(initials('pau')).toBe('P');
    expect(initials('')).toBe('');
  });
});

describe('stableIndex', () => {
  it('is stable and inside the range', () => {
    const index = stableIndex('user-123', 5);
    expect(stableIndex('user-123', 5)).toBe(index);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(5);
  });
});
