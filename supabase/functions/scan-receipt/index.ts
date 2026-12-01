// Edge Function: reads a receipt photo with Claude and returns its lines as JSON.
//
// Security:
// - Only signed-in users (`auth: 'user'`); the Supabase client is scoped to them, so RLS
//   decides whether they belong to the trip.
// - The AI key lives only in this function's secrets (ANTHROPIC_API_KEY). The app never sees it.
// - Each user can scan at most DAILY_LIMIT receipts per 24 h (table receipt_scans).
// - The photo is not stored anywhere. Input and AI output are validated with Zod.
import '@supabase/functions-js/edge-runtime.d.ts';
import Anthropic from '@anthropic-ai/sdk';
import { withSupabase } from '@supabase/server';
import { z } from 'zod';

const MODEL = 'claude-opus-5-5';
const DAILY_LIMIT = 30;
/** ~4 MB of JPEG once decoded. The app resizes photos well below this. */
const MAX_BASE64_LENGTH = 5_500_000;

const requestSchema = z.object({
  tripId: z.uuid(),
  image: z
    .string()
    .min(100)
    .max(MAX_BASE64_LENGTH)
    .regex(/^[A-Za-z0-9+/]+=*$/),
  /** Language for item names that need translating (es, en, ca, fr). */
  language: z.enum(['es', 'en', 'ca', 'fr']).default('es'),
});

/** What we ask Claude to return. Amounts are text ("12.50") so no float rounding sneaks in. */
const receiptSchema = z.object({
  readable: z.boolean(),
  merchant: z.string().max(120),
  currency: z.string().max(3),
  date: z.string().max(10),
  total: z.string().max(20),
  items: z
    .array(
      z.object({
        name: z.string().max(120),
        quantity: z.number().int().min(1).max(999),
        amount: z.string().max(20),
      }),
    )
    .max(80),
});

// JSON schema for structured outputs: the API guarantees the reply matches it.
const RECEIPT_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['readable', 'merchant', 'currency', 'date', 'total', 'items'],
  properties: {
    readable: { type: 'boolean', description: 'false if the image is not a legible receipt' },
    merchant: { type: 'string', description: 'Shop or restaurant name, or "" if unknown' },
    currency: { type: 'string', description: 'ISO 4217 code like "EUR", or "" if unknown' },
    date: { type: 'string', description: 'YYYY-MM-DD, or "" if not printed' },
    total: { type: 'string', description: 'Grand total paid, digits with "." decimals, or ""' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'quantity', 'amount'],
        properties: {
          name: { type: 'string' },
          quantity: { type: 'integer' },
          amount: { type: 'string', description: 'Line total, digits with "." decimals' },
        },
      },
    },
  },
} as const;

const SYSTEM_PROMPT = `You read photos of shop and restaurant receipts for a group travel app.
Return every purchased line with its line total (quantity already multiplied).
Include tax, service charge or tip as their own lines only when they are added on top of the item prices.
Never include subtotals, totals, payments, change or card details as lines.
Amounts use digits and "." as the decimal separator, with no currency symbol or thousands separator.
Keep item names as printed; if they are cryptic abbreviations, write a short readable name in the requested language.
If the image is not a receipt or can't be read, set readable to false and leave the rest empty.`;

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });

function error(status: number, code: string) {
  return Response.json({ error: code }, { status });
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return error(405, 'method_not_allowed');
    if (!Deno.env.get('ANTHROPIC_API_KEY')) return error(503, 'ai_not_configured');

    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return error(400, 'invalid_request');
    const { tripId, image, language } = parsed.data;
    const supabase = ctx.supabase;

    // RLS: the trip is only visible to its members.
    const { data: trip } = await supabase.from('trips').select('id').eq('id', tripId).maybeSingle();
    if (!trip) return error(404, 'trip_not_found');

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from('receipt_scans')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', since);
    if ((count ?? 0) >= DAILY_LIMIT) return error(429, 'daily_limit');

    const { error: logError } = await supabase.from('receipt_scans').insert({ trip_id: tripId });
    if (logError) return error(403, 'not_allowed');

    try {
      const response = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        // If a safety check declines, the API retries on a suitable fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        // Reading a receipt is a simple task: low effort is faster and cheaper.
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: RECEIPT_JSON_SCHEMA },
        },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
              { type: 'text', text: `Language for readable names: ${language}.` },
            ],
          },
        ],
      });

      if (response.stop_reason === 'refusal') return error(422, 'unreadable');
      const text = response.content.find((block) => block.type === 'text');
      if (!text || text.type !== 'text') return error(502, 'ai_error');

      const receipt = receiptSchema.safeParse(JSON.parse(text.text));
      if (!receipt.success || !receipt.data.readable) return error(422, 'unreadable');
      return Response.json(receipt.data);
    } catch (caught) {
      if (caught instanceof Anthropic.RateLimitError) return error(503, 'ai_busy');
      if (caught instanceof Anthropic.APIError) {
        console.error('Anthropic API error', caught.status);
        return error(502, 'ai_error');
      }
      console.error('Unexpected error', caught instanceof Error ? caught.message : 'unknown');
      return error(500, 'ai_error');
    }
  }),
};
