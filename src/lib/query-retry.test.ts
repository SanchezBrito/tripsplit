import { describe, expect, it } from '@jest/globals';

import { shouldRetry } from './query-retry';

describe('shouldRetry', () => {
  it('does not retry errors that will not change', () => {
    expect(shouldRetry(0, { key: 'trips.errors.notFound' })).toBe(false);
    expect(shouldRetry(0, { key: 'join.errors.notFound' })).toBe(false);
    expect(shouldRetry(0, { key: 'trips.errors.forbidden' })).toBe(false);
  });

  it('retries network and unknown errors up to 3 times', () => {
    expect(shouldRetry(0, new Error('Failed to fetch'))).toBe(true);
    expect(shouldRetry(2, { key: 'trips.errors.generic' })).toBe(true);
    expect(shouldRetry(3, null)).toBe(false);
  });
});
