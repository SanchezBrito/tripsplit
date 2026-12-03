/**
 * Whether this phone already saw the welcome screens. Read synchronously at startup
 * (like the theme), so the first screen never flickers. Native: expo-sqlite key-value
 * store. Web: localStorage (`onboarding-seen.web.ts`).
 */
import Storage from 'expo-sqlite/kv-store';

import { createSeenStore } from './seen-store';

export const onboardingSeen = createSeenStore({
  read: (key) => Storage.getItemSync(key),
  write: (key, value) => Storage.setItemSync(key, value),
});
