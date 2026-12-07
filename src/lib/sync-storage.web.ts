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
  } catch {}
}
