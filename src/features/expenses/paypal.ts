import { z } from 'zod';

import { currencyDecimals, fromMinorUnits } from '@/lib/money';

const USERNAME = /^[A-Za-z0-9]{1,20}$/;

export const paypalUsernameSchema = z
  .string()
  .trim()
  .transform((text) => text.replace(/^(https?:\/\/)?(www\.)?paypal\.(me|com\/paypalme)\//i, ''))
  .transform((text) => text.replace(/\/.*$/, '').replace(/^@/, ''))
  .refine((text) => text === '' || USERNAME.test(text), { error: 'paypal.errors.invalid' });

export function paypalLink(username: string, amountMinor: number, currency: string): string | null {
  if (!USERNAME.test(username) || !/^[A-Z]{3}$/.test(currency) || amountMinor <= 0) return null;
  const amount = fromMinorUnits(amountMinor, currency).toFixed(currencyDecimals(currency));
  return `https://paypal.me/${username}/${amount}${currency}`;
}
