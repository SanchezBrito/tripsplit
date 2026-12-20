import { describe, expect, it } from '@jest/globals';

import {
  formatMonth,
  addDays,
  addMonths,
  daysBetween,
  formatDateRange,
  monthGrid,
  monthOf,
  weekdayNames,
} from './date';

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

describe('calendar helpers', () => {
  it('lays out a month in Monday-first weeks', () => {
    const weeks = monthGrid({ year: 2027, month: 2 });
    expect(weeks[0]?.[0]).toBe('2027-03-01');
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  it('pads the days before the 1st', () => {
    const weeks = monthGrid({ year: 2027, month: 0 });
    expect(weeks[0]?.slice(0, 4)).toEqual([null, null, null, null]);
    expect(weeks[0]?.[4]).toBe('2027-01-01');
  });

  it('moves across years', () => {
    expect(addMonths({ year: 2027, month: 11 }, 1)).toEqual({ year: 2028, month: 0 });
    expect(addMonths({ year: 2027, month: 0 }, -1)).toEqual({ year: 2026, month: 11 });
    expect(monthOf('2027-08-03')).toEqual({ year: 2027, month: 7 });
  });

  it('counts days and names weekdays', () => {
    expect(daysBetween('2027-03-12', '2027-03-16')).toBe(4);
    expect(weekdayNames('en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
  });

  it('capitalises only the first letter of the month title', () => {
    expect(formatMonth({ year: 2026, month: 11 }, 'es')).toBe('Diciembre de 2026');
  });
});

describe('addDays', () => {
  it('moves across months and years', () => {
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});
