export const SUPPORTED_CURRENCIES = [
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'JPY',
  'CAD',
  'AUD',
  'MXN',
  'BRL',
  'SEK',
  'NOK',
  'DKK',
  'PLN',
  'CZK',
  'TRY',
  'CNY',
  'THB',
] as const;

export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export const FALLBACK_CURRENCY: Currency = 'EUR';

export function isSupportedCurrency(code: string | null | undefined): code is Currency {
  return SUPPORTED_CURRENCIES.includes(code as Currency);
}

export function pickDefaultCurrency(deviceCurrency: string | null | undefined): Currency {
  return isSupportedCurrency(deviceCurrency) ? deviceCurrency : FALLBACK_CURRENCY;
}

export function currencyFlagCode(code: string): string {
  return code.slice(0, 2);
}

export function currencyName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
}

const EURO_COUNTRIES = new Set([
  'AT',
  'BE',
  'BG',
  'CY',
  'DE',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PT',
  'SI',
  'SK',
  'AD',
  'MC',
  'SM',
  'VA',
  'ME',
  'XK',
  'GP',
  'MQ',
  'GF',
  'RE',
  'YT',
  'PM',
  'BL',
  'MF',
]);

export function currencyForCountry(countryCode: string, fallback: Currency): Currency {
  const country = countryCode.toUpperCase();
  if (EURO_COUNTRIES.has(country)) return 'EUR';
  return SUPPORTED_CURRENCIES.find((code) => currencyFlagCode(code) === country) ?? fallback;
}

export function currencySymbol(code: string, locale: string): string {
  try {
    const part = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((piece) => piece.type === 'currency');
    return part?.value ?? code;
  } catch {
    return code;
  }
}
