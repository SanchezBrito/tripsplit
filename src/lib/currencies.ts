/**
 * Currencies the user can pick as "preferred". All of them are published daily by the
 * European Central Bank, so the conversion API (Frankfurter, phase 4) can convert them.
 */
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

/** Uses the phone's region currency when we support it, otherwise EUR. */
export function pickDefaultCurrency(deviceCurrency: string | null | undefined): Currency {
  return isSupportedCurrency(deviceCurrency) ? deviceCurrency : FALLBACK_CURRENCY;
}

/**
 * The first two letters of an ISO 4217 code are the issuing country (USD -> US, JPY -> JP),
 * and EUR gives "EU", which also has a flag. Used to show a flag next to each currency.
 */
export function currencyFlagCode(code: string): string {
  return code.slice(0, 2);
}

/** "US Dollar" / "dólar estadounidense". Falls back to the code if Intl can't name it. */
export function currencyName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Countries (and territories) that use the euro, ISO 3166-1 alpha-2. */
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

/**
 * Suggested currency for a destination: the local one when we support it
 * (Lisbon -> EUR, Tokyo -> JPY), otherwise the fallback (the user's preferred currency).
 */
export function currencyForCountry(countryCode: string, fallback: Currency): Currency {
  const country = countryCode.toUpperCase();
  if (EURO_COUNTRIES.has(country)) return 'EUR';
  return SUPPORTED_CURRENCIES.find((code) => currencyFlagCode(code) === country) ?? fallback;
}

/** "€", "$", "¥"… the short symbol of a currency; the code itself if there is none. */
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
