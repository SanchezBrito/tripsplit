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

/**
 * Reads what the user typed in an amount field and returns minor units, or null if it
 * isn't a valid amount. Accepts both decimal separators ("12,50" and "12.50") and
 * thousands separators ("1.250,00"). A separator followed by more digits than the
 * currency has decimals is a thousands separator: "1.500" EUR is 1500 €, not 1,50 €.
 */
export function parseAmountInput(text: string, currency: string): number | null {
  const decimals = currencyDecimals(currency);
  const clean = text.replace(/\s/g, '');
  if (!/^\d[\d.,]*$/.test(clean)) return null;

  const lastSeparator = Math.max(clean.lastIndexOf('.'), clean.lastIndexOf(','));
  let integerPart = clean;
  let fraction = '';
  if (lastSeparator !== -1 && decimals > 0) {
    const after = clean.slice(lastSeparator + 1);
    if (after.length <= decimals) {
      integerPart = clean.slice(0, lastSeparator);
      fraction = after;
    }
  }

  const digits = integerPart.replace(/[.,]/g, '');
  if (digits === '') return null;
  const minor = Number(digits) * 10 ** decimals + Number(fraction.padEnd(decimals, '0') || '0');
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Minor units as editable text without grouping: (65050, 'EUR', 'es') -> "650,5". */
export function formatAmountInput(minor: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    maximumFractionDigits: currencyDecimals(currency),
  }).format(fromMinorUnits(minor, currency));
}

/**
 * Converts minor units between currencies with a rate (1 `from` = rate `to`), rounding
 * to the nearest minor unit of the target: (1000 JPY, rate 0.0062 EUR) -> 620 cents.
 */
export function convertMinor(minor: number, from: string, to: string, rate: number): number {
  if (from === to) return minor;
  return Math.round(fromMinorUnits(minor, from) * rate * 10 ** currencyDecimals(to));
}
