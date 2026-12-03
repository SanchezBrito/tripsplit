import { describe, expect, it } from '@jest/globals';

import { markStamped, unstampedTrips } from './stamped';

function memory() {
  const saved = new Map<string, string>();
  return {
    read: (key: string) => saved.get(key) ?? null,
    write: (key: string, value: string) => void saved.set(key, value),
  };
}

describe('stamped trips', () => {
  it('stamps old trips silently the first time, then reports new ones once', () => {
    const storage = memory();
    expect(unstampedTrips(storage, 'ana', ['t1', 't2'])).toEqual([]);
    expect(unstampedTrips(storage, 'ana', ['t1', 't2', 't3'])).toEqual(['t3']);
    markStamped(storage, 'ana', 't3');
    expect(unstampedTrips(storage, 'ana', ['t1', 't2', 't3'])).toEqual([]);
  });

  it('keeps each person apart on a shared phone', () => {
    const storage = memory();
    unstampedTrips(storage, 'ana', ['t1']);
    expect(unstampedTrips(storage, 'ben', ['t1', 't2'])).toEqual([]);
    expect(unstampedTrips(storage, 'ana', ['t1', 't2'])).toEqual(['t2']);
  });

  it('survives broken saved data', () => {
    const storage = memory();
    storage.write('tripsplit.stamped.ana', '{oops');
    expect(unstampedTrips(storage, 'ana', ['t1'])).toEqual(['t1']);
  });
});
