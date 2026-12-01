import { z } from 'zod';

/**
 * Public configuration read from `.env`. EXPO_PUBLIC_* values are inlined into the
 * app bundle at build time, so they are PUBLIC: only the Supabase URL and the
 * publishable key may live here (Row Level Security protects the data).
 *
 * Each variable must be read with its full static name (`process.env.EXPO_PUBLIC_X`),
 * otherwise Expo cannot inline it.
 */
const supabaseEnvSchema = z.object({
  url: z.url().startsWith('https://'),
  publishableKey: z.string().min(20),
});

export type SupabaseConfig = z.infer<typeof supabaseEnvSchema>;

export function parseSupabaseConfig(raw: {
  url: string | undefined;
  publishableKey: string | undefined;
}): SupabaseConfig | null {
  const result = supabaseEnvSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** null = keys not set yet: the app runs in demo mode with sample data. */
export const supabaseConfig = parseSupabaseConfig({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
