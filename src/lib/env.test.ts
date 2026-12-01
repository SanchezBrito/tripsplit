import { describe, expect, it } from '@jest/globals';

import { parseSupabaseConfig } from './env';

describe('parseSupabaseConfig', () => {
  it('accepts a valid https url and key', () => {
    const config = parseSupabaseConfig({
      url: 'https://abcd.supabase.co',
      publishableKey: 'sb_publishable_0123456789abcdef',
    });
    expect(config).toEqual({
      url: 'https://abcd.supabase.co',
      publishableKey: 'sb_publishable_0123456789abcdef',
    });
  });

  it('returns null when variables are missing (demo mode)', () => {
    expect(parseSupabaseConfig({ url: undefined, publishableKey: undefined })).toBeNull();
  });

  it('rejects insecure or malformed values', () => {
    expect(
      parseSupabaseConfig({ url: 'http://abcd.supabase.co', publishableKey: 'x'.repeat(30) }),
    ).toBeNull();
    expect(parseSupabaseConfig({ url: 'not a url', publishableKey: 'x'.repeat(30) })).toBeNull();
    expect(
      parseSupabaseConfig({ url: 'https://abcd.supabase.co', publishableKey: 'short' }),
    ).toBeNull();
  });
});
