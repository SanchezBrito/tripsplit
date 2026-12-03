import { describe, expect, it } from '@jest/globals';

import { fieldErrors, recoveryCodeSchema, signInSchema, signUpSchema } from './schemas';

describe('signUpSchema', () => {
  it('accepts valid data and normalises the email', () => {
    const result = signUpSchema.parse({
      displayName: '  Alex ',
      email: ' Alex@Example.COM ',
      password: 'viaje2027',
    });
    expect(result).toEqual({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'viaje2027',
    });
  });

  it('reports one i18n key per invalid field', () => {
    const result = signUpSchema.safeParse({ displayName: ' ', email: 'nope', password: 'short' });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(fieldErrors(result.error)).toEqual({
      displayName: 'auth.errors.nameRequired',
      email: 'auth.errors.invalidEmail',
      password: 'auth.errors.passwordTooShort',
    });
  });

  it('requires letters and digits in the password', () => {
    const noDigit = signUpSchema.safeParse({
      displayName: 'A',
      email: 'a@b.co',
      password: 'onlyletters',
    });
    const noLetter = signUpSchema.safeParse({
      displayName: 'A',
      email: 'a@b.co',
      password: '12345678',
    });
    expect(noDigit.success).toBe(false);
    expect(noLetter.success).toBe(false);
  });
});

describe('signInSchema', () => {
  it('only requires a password to be present', () => {
    expect(signInSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(signInSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });
});

describe('recoveryCodeSchema', () => {
  it('accepts the digits of the email code and nothing else', () => {
    expect(recoveryCodeSchema.safeParse(' 123456 ').success).toBe(true);
    expect(recoveryCodeSchema.safeParse('12345678').success).toBe(true);
    expect(recoveryCodeSchema.safeParse('12345').success).toBe(false);
    expect(recoveryCodeSchema.safeParse('12a456').success).toBe(false);
  });
});
