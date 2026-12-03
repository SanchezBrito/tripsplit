/**
 * Which completed trips this person has already "stamped" (seen the ceremony for), so a
 * trip completed by the organiser shows "New stamp!" to everyone else once.
 * Pure: the storage is passed in, so it is easy to test.
 */

export type StampedStorage = {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
};

const keyFor = (userId: string) => `tripsplit.stamped.${userId}`;

function parse(text: string | null): string[] | null {
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Completed trips still waiting for their stamp. The very first time (nothing saved),
 * everything already completed counts as stamped: no ceremony for old trips.
 */
export function unstampedTrips(
  storage: StampedStorage,
  userId: string,
  completedIds: string[],
): string[] {
  const saved = parse(storage.read(keyFor(userId)));
  if (saved === null) {
    storage.write(keyFor(userId), JSON.stringify(completedIds));
    return [];
  }
  const stamped = new Set(saved);
  return completedIds.filter((id) => !stamped.has(id));
}

export function markStamped(storage: StampedStorage, userId: string, tripId: string): void {
  const saved = parse(storage.read(keyFor(userId))) ?? [];
  if (saved.includes(tripId)) return;
  // The last 500 are plenty: nobody completes that many trips.
  storage.write(keyFor(userId), JSON.stringify([...saved, tripId].slice(-500)));
}
