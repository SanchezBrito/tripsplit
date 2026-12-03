import { z } from 'zod';

/**
 * Form validation. Error messages are i18n keys (see `auth.errors.*`),
 * translated by the screen, so the schemas stay language-independent.
 */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'auth.errors.invalidEmail' }));

// Same rule as the server (supabase/config.jsonc): 8+ chars with letters and digits.
const password = z
  .string()
  .min(8, { error: 'auth.errors.passwordTooShort' })
  .max(72, { error: 'auth.errors.passwordTooLong' })
  .regex(/[A-Za-z]/, { error: 'auth.errors.passwordNeedsLetter' })
  .regex(/\d/, { error: 'auth.errors.passwordNeedsDigit' });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: 'auth.errors.passwordRequired' }),
});

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'auth.errors.nameRequired' })
  .max(50, { error: 'auth.errors.nameTooLong' });

export const emailSchema = email;

/** The code from the "reset password" email: only digits. */
export const recoveryCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6,10}$/, { error: 'auth.errors.invalidCode' });

/** A new password follows the same rules as at sign-up. */
export const newPasswordSchema = password;

export const signUpSchema = z.object({
  displayName: displayNameSchema,
  email,
  password,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** First error message (an i18n key) per field, for showing under each input. */
export function fieldErrors(error: z.ZodError): Partial<Record<string, string>> {
  const result: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    result[field] ??= issue.message;
  }
  return result;
}
