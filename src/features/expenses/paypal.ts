import { z } from 'zod';

import { currencyDecimals, fromMinorUnits } from '@/lib/money';

/** PayPal.me usernames: letters and digits, up to 20 (the database checks the same). */
const USERNAME = /^[A-Za-z0-9]{1,20}$/;

/**
 * What the user types in Settings: the username, or a pasted link such as
 * "https://paypal.me/AnaViaja". Empty means "remove it".
 */
export const paypalUsernameSchema = z
  .string()
  .trim()
  .transform((text) => text.replace(/^(https?:\/\/)?(www\.)?paypal\.(me|com\/paypalme)\//i, ''))
  .transform((text) => text.replace(/\/.*$/, '').replace(/^@/, ''))
  .refine((text) => text === '' || USERNAME.test(text), { error: 'paypal.errors.invalid' });

/**
 * PayPal.me link with the amount already filled in, e.g.
 * https://paypal.me/AnaViaja/12.50EUR. null if the username isn't valid.
 */
export function paypalLink(username: string, amountMinor: number, currency: string): string | null {
  if (!USERNAME.test(username) || !/^[A-Z]{3}$/.test(currency) || amountMinor <= 0) return null;
  const amount = fromMinorUnits(amountMinor, currency).toFixed(currencyDecimals(currency));
  return `https://paypal.me/${username}/${amount}${currency}`;
}
