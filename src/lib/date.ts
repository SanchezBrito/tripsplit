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
