import { z } from 'zod';

const ENDPOINT = 'https://api.frankfurter.dev/v1';

const responseSchema = z.object({
  date: z.string(),
  rates: z.record(z.string(), z.number().positive()),
});

export type Rate = {
  value: number;
  date: string;
};

export function parseRateResponse(json: unknown, to: string): Rate | null {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return null;
  const value = parsed.data.rates[to];
  return value ? { value, date: parsed.data.date } : null;
}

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
