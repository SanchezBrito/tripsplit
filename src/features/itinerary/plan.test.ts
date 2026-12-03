import { describe, expect, it } from '@jest/globals';

import { groupByDay, planFormSchema, planTimeSchema, tripDays, type PlanItem } from './plan';

const item = (id: string, day: string, startsAt: string | null, title = id): PlanItem => ({
  id,
  tripId: 't-1',
  day,
  startsAt,
  title,
  note: null,
});

describe('planTimeSchema', () => {
  it('accepts the usual ways of writing a time', () => {
    expect(planTimeSchema.parse('9:05')).toBe('09:05');
    expect(planTimeSchema.parse('21.30')).toBe('21:30');
    expect(planTimeSchema.parse('10h00')).toBe('10:00');
    expect(planTimeSchema.parse('  ')).toBeNull();
  });

  it('rejects impossible times', () => {
    expect(planTimeSchema.safeParse('25:00').success).toBe(false);
    expect(planTimeSchema.safeParse('10:7').success).toBe(false);
    expect(planTimeSchema.safeParse('mañana').success).toBe(false);
  });
});

describe('planFormSchema', () => {
  it('trims and turns an empty note into null', () => {
    expect(
      planFormSchema.parse({ day: '2027-03-13', startsAt: '', title: ' Belém ', note: ' ' }),
    ).toEqual({ day: '2027-03-13', startsAt: null, title: 'Belém', note: null });
  });

  it('needs a title', () => {
    expect(
      planFormSchema.safeParse({ day: '2027-03-13', startsAt: '', title: '  ', note: '' }).success,
    ).toBe(false);
  });
});

describe('tripDays', () => {
  it('lists every day, both ends included', () => {
    expect(tripDays('2027-03-30', '2027-04-02')).toEqual([
      '2027-03-30',
      '2027-03-31',
      '2027-04-01',
      '2027-04-02',
    ]);
  });
});

describe('groupByDay', () => {
  it('groups by day in trip order, untimed plans first', () => {
    const { days, outside } = groupByDay(
      [
        item('museum', '2027-03-13', '16:00'),
        item('walk', '2027-03-13', null),
        item('tower', '2027-03-13', '10:00'),
        item('flight', '2027-03-12', '08:00'),
        item('old', '2027-03-20', null),
      ],
      '2027-03-12',
      '2027-03-16',
    );
    expect(days.map((group) => [group.day, group.items.map((plan) => plan.id)])).toEqual([
      ['2027-03-12', ['flight']],
      ['2027-03-13', ['walk', 'tower', 'museum']],
    ]);
    expect(outside.map((plan) => plan.id)).toEqual(['old']);
  });
});
