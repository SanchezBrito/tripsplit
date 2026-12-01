import { z } from 'zod';

/**
 * Exchange rates from Frankfurter: free, no API key, published daily by the European
 * Central Bank. Only currency codes and a date are sent.
 */
const ENDPOINT = 'https://api.frankfurter.dev/v1';

const responseSchema = z.object({
  date: z.string(),
  rates: z.record(z.string(), z.number().positive()),
});

export type Rate = {
  /** 1 `from` = `value` `to`. */
  value: number;
  /** Day the ECB published it (weekends use Friday's rate). */
  date: string;
};

/** Validates the response and picks the requested rate. */
export function parseRateResponse(json: unknown, to: string): Rate | null {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return null;
  const value = parsed.data.rates[to];
  return value ? { value, date: parsed.data.date } : null;
}

/**
 * Rate for a day ("YYYY-MM-DD"), or the latest one when the day is today or in the
 * future (the ECB has nothing for tomorrow yet).
 */
export async function fetchRate(
  from: string,
  to: string,
  day: string | null,
  today: string,
  signal?: AbortSignal,
): Promise<Rate> {
  if (from === to) return { value: 1, date: day ?? today };
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) throw new Error('Invalid currency');

  const path = day && day < today ? day : 'latest';
  const params = new URLSearchParams({ base: from, symbols: to });
  const response = await fetch(`${ENDPOINT}/${path}?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`Rates failed: ${response.status}`);
  const rate = parseRateResponse(await response.json(), to);
  if (!rate) throw new Error('Rate not available');
  return rate;
}
