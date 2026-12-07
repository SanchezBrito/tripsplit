import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'auth.errors.invalidEmail' }));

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

export const recoveryCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6,10}$/, { error: 'auth.errors.invalidCode' });

export const newPasswordSchema = password;

export const signUpSchema = z.object({
  displayName: displayNameSchema,
  email,
  password,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export function fieldErrors(error: z.ZodError): Partial<Record<string, string>> {
  const result: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    result[field] ??= issue.message;
  }
  return result;
}
