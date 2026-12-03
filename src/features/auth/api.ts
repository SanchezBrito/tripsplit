import type { AuthError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

import type { SignInInput, SignUpInput } from './schemas';

/** Result of an auth action: an i18n key on failure, so screens never show raw server text. */
export type AuthResult =
  { ok: true; needsEmailConfirmation?: boolean } | { ok: false; errorKey: AuthErrorKey };

export type AuthErrorKey =
  | 'auth.errors.invalidCredentials'
  | 'auth.errors.emailTaken'
  | 'auth.errors.emailNotConfirmed'
  | 'auth.errors.weakPassword'
  | 'auth.errors.rateLimited'
  | 'auth.errors.generic';

/** Maps Supabase Auth error codes to our messages. */
export function authErrorKey(error: Pick<AuthError, 'code'>): AuthErrorKey {
  switch (error.code) {
    case 'invalid_credentials':
      return 'auth.errors.invalidCredentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'auth.errors.emailTaken';
    case 'email_not_confirmed':
      return 'auth.errors.emailNotConfirmed';
    case 'weak_password':
      return 'auth.errors.weakPassword';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'auth.errors.rateLimited';
    default:
      return 'auth.errors.generic';
  }
}

export async function signIn({ email, password }: SignInInput): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, errorKey: authErrorKey(error) } : { ok: true };
}

export async function signUp({ displayName, email, password }: SignUpInput): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // Only used by the database trigger as the initial display name.
    options: { data: { display_name: displayName } },
  });
  if (error) return { ok: false, errorKey: authErrorKey(error) };
  // With email confirmation on (Supabase default), there is no session until the link is opened.
  return { ok: true, needsEmailConfirmation: data.session === null };
}

/** Changes the password of the signed-in user (no email needed). */
export async function changePassword(newPassword: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return error ? { ok: false, errorKey: authErrorKey(error) } : { ok: true };
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
