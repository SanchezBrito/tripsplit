import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { useAuth } from '@/features/auth/auth-provider';
import { supabase } from '@/lib/supabase';

/** Data from the server is validated before the UI trusts it. */
const profileSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  preferred_language: z.string(),
  preferred_currency: z.string(),
  paypal_username: z.string().nullable(),
  passport_public: z.boolean().catch(true),
});

export type Profile = z.infer<typeof profileSchema>;

const profileKey = (userId: string | undefined) => ['profile', userId] as const;

export function useProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: profileKey(userId),
    enabled: Boolean(supabase && userId),
    queryFn: async (): Promise<Profile> => {
      if (!supabase || !userId) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'id, display_name, avatar_url, preferred_language, preferred_currency, paypal_username, passport_public',
        )
        .eq('id', userId)
        .single();
      if (error) throw error;
      return profileSchema.parse(data);
    },
  });
}

type PreferencesPatch = { preferred_language?: string; preferred_currency?: string };

/** Changes my display name (what my trip mates see). */
export function useUpdateDisplayName() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (displayName: string) => {
      if (!supabase || !userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: profileKey(userId) });
      // Trip members show this name.
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

/** Saves my PayPal.me username (null removes it). Trip mates see it to pay me back. */
export function useUpdatePaypal() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (username: string | null) => {
      if (!supabase || !userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('profiles')
        .update({ paypal_username: username })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: profileKey(userId) });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

/** Saves language / currency on the profile so they follow the user to other devices. */
export function useUpdatePreferences() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: PreferencesPatch) => {
      if (!supabase || !userId) return;
      const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey(userId) }),
  });
}
