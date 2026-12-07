import { z } from 'zod';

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

export const supabaseConfig = parseSupabaseConfig({
  url: process.env.EXPO_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
