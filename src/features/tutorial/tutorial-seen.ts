/** Whether this phone already saw the guided tour of the trip screen. */
import { readSync, writeSync } from '@/lib/sync-storage';
import { createSeenStore } from '@/features/onboarding/seen-store';

export const tutorialSeen = createSeenStore(
  { read: readSync, write: writeSync },
  'tripsplit.tutorial-seen',
);
