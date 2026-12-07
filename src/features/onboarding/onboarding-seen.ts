import Storage from 'expo-sqlite/kv-store';

import { createSeenStore } from './seen-store';

export const onboardingSeen = createSeenStore({
  read: (key) => Storage.getItemSync(key),
  write: (key, value) => Storage.setItemSync(key, value),
});
