/**
 * Money is always stored as integer minor units to avoid floating point errors.
 * Minor units depend on the currency: 12.34 EUR -> 1234 (cents), but JPY has
 * no decimals, so 1500 JPY -> 1500.
 */

/** Number of decimals a currency uses (EUR: 2, JPY: 0), per ISO 4217 via Intl. */
export function currencyDecimals(currency: string): number {
  return (
    new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

export function toMinorUnits(amount: number, currency: string): number {
  return Math.round(amount * 10 ** currencyDecimals(currency));
}

export function fromMinorUnits(minor: number, currency: string): number {
  return minor / 10 ** currencyDecimals(currency);
}

/** Formats minor units for display, e.g. (124000, 'EUR', 'es') -> "1240,00 €". */
export function formatMoney(
  minor: number,
  currency: string,
  locale: string,
  options: { compact?: boolean } = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    // compact drops the decimals: "1240 €" instead of "1240,00 €"
    ...(options.compact ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
  }).format(fromMinorUnits(minor, currency));
}
