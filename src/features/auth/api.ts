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
  | 'auth.errors.invalidCode'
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
    case 'otp_expired':
    case 'otp_disabled':
      return 'auth.errors.invalidCode';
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

/**
 * "Forgot password", step 1: Supabase emails a one-time code. For privacy the answer is the
 * same whether or not the email has an account.
 */
export async function sendPasswordReset(email: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  return error ? { ok: false, errorKey: authErrorKey(error) } : { ok: true };
}

/**
 * Step 2: the code proves the email is yours (it signs you in), then the new password is
 * saved straight away.
 */
export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string,
): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const verified = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
  if (verified.error) return { ok: false, errorKey: authErrorKey(verified.error) };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return error ? { ok: false, errorKey: authErrorKey(error) } : { ok: true };
}

/** Changes the password of the signed-in user (no email needed). */
export async function changePassword(newPassword: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return error ? { ok: false, errorKey: authErrorKey(error) } : { ok: true };
}

/** Deletes my account for good (see the delete_account migration), then signs out here. */
export async function deleteAccount(): Promise<AuthResult> {
  if (!supabase) return { ok: false, errorKey: 'auth.errors.generic' };
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, errorKey: 'auth.errors.generic' };
  // The login no longer exists: only this device's session needs clearing.
  await supabase.auth.signOut({ scope: 'local' });
  return { ok: true };
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
