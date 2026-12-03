import { describe, expect, it } from '@jest/globals';

import { shouldSaveQuery } from './query-cache-rules';

const query = (queryKey: unknown[], status: 'success' | 'error' | 'pending' = 'success') => ({
  queryKey,
  state: { status },
});

describe('shouldSaveQuery', () => {
  it('keeps trips, expenses and other server data that loaded fine', () => {
    expect(shouldSaveQuery(query(['trips']))).toBe(true);
    expect(shouldSaveQuery(query(['trips', 'expenses', 't-1']))).toBe(true);
  });

  it('skips live searches, expiring photo links and failed answers', () => {
    expect(shouldSaveQuery(query(['destinations', 'es', 'lis']))).toBe(false);
    expect(shouldSaveQuery(query(['trip-cover', 't-1/a.jpg']))).toBe(false);
    expect(shouldSaveQuery(query(['trips'], 'error'))).toBe(false);
  });
});
