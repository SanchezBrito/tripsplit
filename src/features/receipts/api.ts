import { FunctionsHttpError } from '@supabase/supabase-js';
import { z } from 'zod';

import { supabase } from '@/lib/supabase';

import { ReceiptError, receiptErrorKey } from './errors';

/** What the Edge Function returns. Validated again here: never trust the network. */
const receiptSchema = z.object({
  merchant: z.string(),
  currency: z.string(),
  date: z.string(),
  total: z.string(),
  items: z.array(z.object({ name: z.string(), quantity: z.number(), amount: z.string() })),
});

export type ScannedReceipt = z.infer<typeof receiptSchema>;

/** Sends the photo to the `scan-receipt` Edge Function (which calls the AI). */
export async function scanReceipt(input: {
  tripId: string;
  image: string;
  language: string;
}): Promise<ScannedReceipt> {
  if (!supabase) throw new ReceiptError('receipts.errors.demo');
  const { data, error } = await supabase.functions.invoke('scan-receipt', { body: input });
  if (error) {
    let code: unknown;
    if (error instanceof FunctionsHttpError) {
      const body: unknown = await (error.context as Response).json().catch(() => null);
      code = (body as { error?: unknown } | null)?.error;
    }
    throw new ReceiptError(receiptErrorKey(code));
  }
  const parsed = receiptSchema.safeParse(data);
  if (!parsed.success) throw new ReceiptError('receipts.errors.generic');
  return parsed.data;
}
