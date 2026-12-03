import { z } from 'zod';

import { addDays, daysBetween } from '@/lib/date';

export type PlanItem = {
  id: string;
  tripId: string;
  /** "2027-03-13" */
  day: string;
  /** "10:00", or null for "any time that day". */
  startsAt: string | null;
  title: string;
  note: string | null;
};

/** "9:5" -> no; "9:05" / "09:05" -> "09:05"; empty -> null. */
export const planTimeSchema = z
  .string()
  .trim()
  .transform((text) => text.replace('.', ':').replace('h', ':'))
  .refine((text) => text === '' || /^([01]?\d|2[0-3]):[0-5]\d$/.test(text), {
    error: 'itinerary.errors.time',
  })
  .transform((text) => (text === '' ? null : text.padStart(5, '0')));

export const planFormSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startsAt: planTimeSchema,
  title: z.string().trim().min(1, { error: 'itinerary.errors.title' }).max(80),
  note: z
    .string()
    .trim()
    .max(300)
    .transform((text) => (text === '' ? null : text)),
});

export type PlanFormValues = z.output<typeof planFormSchema>;

/** Every day of the trip, first to last. */
export function tripDays(startDate: string, endDate: string): string[] {
  const count = Math.max(0, daysBetween(startDate, endDate)) + 1;
  return Array.from({ length: Math.min(count, 366) }, (_, index) => addDays(startDate, index));
}

export type PlanDay = { day: string; items: PlanItem[] };

/**
 * Plans grouped by day, in trip order. Inside a day: plans without a time first,
 * then by time. Days with nothing planned are left out; plans on days that are no
 * longer part of the trip (its dates changed) end up in `outside`.
 */
export function groupByDay(
  items: PlanItem[],
  startDate: string,
  endDate: string,
): { days: PlanDay[]; outside: PlanItem[] } {
  const order = (a: PlanItem, b: PlanItem) =>
    (a.startsAt ?? '').localeCompare(b.startsAt ?? '') || a.title.localeCompare(b.title);
  const days = tripDays(startDate, endDate)
    .map((day) => ({ day, items: items.filter((item) => item.day === day).sort(order) }))
    .filter((group) => group.items.length > 0);
  const outside = items
    .filter((item) => item.day < startDate || item.day > endDate)
    .sort((a, b) => a.day.localeCompare(b.day) || order(a, b));
  return { days, outside };
}
