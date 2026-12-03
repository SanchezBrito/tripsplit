/** Web version of `sync-storage.ts`: localStorage is synchronous too. */
export function readSync(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeSync(key: string, value: string): void {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Not saved: harmless, it is only a convenience.
  }
}
