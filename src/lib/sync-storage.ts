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
  } catch {}
}
