import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@/lib/supabase', () => ({ supabase: null, isDemoMode: true }));

// eslint-disable-next-line import/first
import { authErrorKey, signIn } from './api';

describe('authErrorKey', () => {
  it('maps known Supabase codes', () => {
    expect(authErrorKey({ code: 'invalid_credentials' })).toBe('auth.errors.invalidCredentials');
    expect(authErrorKey({ code: 'user_already_exists' })).toBe('auth.errors.emailTaken');
    expect(authErrorKey({ code: 'over_email_send_rate_limit' })).toBe('auth.errors.rateLimited');
  });

  it('falls back to a generic message', () => {
    expect(authErrorKey({ code: undefined })).toBe('auth.errors.generic');
    expect(authErrorKey({ code: 'something_new' })).toBe('auth.errors.generic');
  });
});

describe('signIn in demo mode', () => {
  it('fails gracefully when Supabase is not configured', async () => {
    await expect(signIn({ email: 'a@b.co', password: 'x' })).resolves.toEqual({
      ok: false,
      errorKey: 'auth.errors.generic',
    });
  });
});
