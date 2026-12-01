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
