/**
 * Small values that must be read synchronously (at startup, during render).
 * Native: expo-sqlite's key-value store. Web: localStorage (`sync-storage.web.ts`).
 * Never throws: a broken storage just behaves as empty.
 */
import Storage from 'expo-sqlite/kv-store';

export function readSync(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function writeSync(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // Not saved: harmless, it is only a convenience.
  }
}
