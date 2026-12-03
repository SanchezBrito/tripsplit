import { describe, expect, it } from '@jest/globals';

import { createSeenStore } from './seen-store';

describe('createSeenStore', () => {
  it('starts from what was saved and saves when marked', () => {
    const saved = new Map<string, string>();
    const storage = {
      read: (key: string) => saved.get(key) ?? null,
      write: (key: string, value: string) => void saved.set(key, value),
    };
    const first = createSeenStore(storage);
    expect(first.get()).toBe(false);
    first.markSeen();
    expect(first.get()).toBe(true);
    expect(createSeenStore(storage).get()).toBe(true);
  });

  it('never crashes when the storage fails', () => {
    const broken = createSeenStore({
      read: () => {
        throw new Error('no storage');
      },
      write: () => {
        throw new Error('no storage');
      },
    });
    expect(broken.get()).toBe(false);
    expect(() => broken.markSeen()).not.toThrow();
    expect(broken.get()).toBe(true);
  });
});
