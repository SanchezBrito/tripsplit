import { describe, expect, it } from '@jest/globals';

import { tripFormSchema } from '@/features/trips/schemas';

import { sampleTrip, type SampleTexts } from './sample-trip';

const texts: SampleTexts = {
  tripName: 'Lisboa (ejemplo)',
  lodging: 'Alojamiento',
  food: 'Comida',
  transport: 'Transporte',
  dinner: 'Cena',
  taxi: 'Taxi',
  museum: 'Museo',
  flat: 'Apartamento',
  planTram: 'Tranvía 28',
  planDinner: 'Fado',
};

describe('sampleTrip', () => {
  const sample = sampleTrip(texts, '2027-03-12');

  it('is a valid trip of 5 days starting today', () => {
    expect(tripFormSchema.safeParse(sample.trip).success).toBe(true);
    expect(sample.trip.startDate).toBe('2027-03-12');
    expect(sample.trip.endDate).toBe('2027-03-16');
  });

  it('has a 600 € budget and every expense goes to one of its blocks', () => {
    expect(sample.blocks.reduce((sum, block) => sum + block.amountMinor, 0)).toBe(60000);
    const categories = sample.blocks.map((block) => block.category);
    for (const expense of sample.expenses) expect(categories).toContain(expense.category);
  });

  it('leaves me with something owed, so the balance screen has something to show', () => {
    const paidByMe = sample.expenses
      .filter((expense) => expense.paidBy === 'me')
      .reduce((sum, expense) => sum + expense.amountMinor, 0);
    expect(paidByMe).toBeGreaterThan(0);
    expect(sample.expenses.some((expense) => expense.paidBy !== 'me')).toBe(true);
  });
});
