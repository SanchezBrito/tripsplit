/**
 * Dates of a trip are calendar days without time ("2027-03-12").
 * We parse them as UTC so the day never shifts with the phone's time zone.
 */
function parseDay(isoDay: string): Date {
  return new Date(`${isoDay}T00:00:00Z`);
}

/** "12 – 16 mar 2027", or "28 feb – 3 mar 2027" across months. */
export function formatDateRange(startDay: string, endDay: string, locale: string): string {
  const start = parseDay(startDay);
  const end = parseDay(endDay);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();

  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });

  const endText = fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(end);
  const startText = sameMonth
    ? fmt({ day: 'numeric' }).format(start)
    : fmt(sameYear ? { day: 'numeric', month: 'short' } : { dateStyle: 'medium' }).format(start);

  return `${startText} – ${endText}`;
}

/** "YYYY-MM-DD" for a UTC date. */
export function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today as a calendar day in the phone's time zone. */
export function today(): string {
  const now = new Date();
  return toDay(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** A month to show in a calendar: { year: 2027, month: 2 } is March (months start at 0). */
export type CalendarMonth = { year: number; month: number };

export function monthOf(isoDay: string): CalendarMonth {
  const date = parseDay(isoDay);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

export function addMonths({ year, month }: CalendarMonth, delta: number): CalendarMonth {
  const date = new Date(Date.UTC(year, month + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

/**
 * The days of a month laid out in weeks that start on Monday. Empty cells before the
 * 1st and after the last day are null, so every row has 7 cells.
 */
export function monthGrid({ year, month }: CalendarMonth): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7; // Monday = 0

  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day++)
    cells.push(toDay(new Date(Date.UTC(year, month, day))));
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Number of days from start to end (same day = 0). */
export function daysBetween(startDay: string, endDay: string): number {
  return Math.round((parseDay(endDay).getTime() - parseDay(startDay).getTime()) / 86_400_000);
}

/** "marzo de 2027" */
export function formatMonth({ year, month }: CalendarMonth, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month, 1)));
}

/** Narrow weekday names starting on Monday: ["L", "M", "X", ...] in Spanish. */
export function weekdayNames(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'narrow' });
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(Date.UTC(2024, 0, 1 + i))));
}

/** The calendar day `count` days after `isoDay` (negative goes back). */
export function addDays(isoDay: string, count: number): string {
  return toDay(new Date(parseDay(isoDay).getTime() + count * 86_400_000));
}
