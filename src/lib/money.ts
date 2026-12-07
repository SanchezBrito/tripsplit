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

export function formatMoney(
  minor: number,
  currency: string,
  locale: string,
  options: { compact?: boolean } = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    ...(options.compact ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
  }).format(fromMinorUnits(minor, currency));
}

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

export function formatAmountInput(minor: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    maximumFractionDigits: currencyDecimals(currency),
  }).format(fromMinorUnits(minor, currency));
}

export function convertMinor(minor: number, from: string, to: string, rate: number): number {
  if (from === to) return minor;
  return Math.round(fromMinorUnits(minor, from) * rate * 10 ** currencyDecimals(to));
}
