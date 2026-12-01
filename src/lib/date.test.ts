import { describe, expect, it } from '@jest/globals';

import { formatDateRange } from './date';

describe('formatDateRange', () => {
  it('shows the month once when both days share it', () => {
    expect(formatDateRange('2027-03-12', '2027-03-16', 'en')).toBe('12 – Mar 16, 2027');
  });

  it('shows both months when they differ', () => {
    expect(formatDateRange('2027-02-28', '2027-03-03', 'en')).toBe('Feb 28 – Mar 3, 2027');
  });

  it('never shifts the day because of time zones', () => {
    expect(formatDateRange('2027-01-01', '2027-01-01', 'en')).toContain('Jan 1');
  });
});
