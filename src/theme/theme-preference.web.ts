import { parseThemePreference, type ThemePreference } from './theme-options';

const KEY = 'tripsplit.theme';

/** Web version of `theme-preference.ts`: localStorage is synchronous too. */
export function readThemePreference(): ThemePreference {
  try {
    return parseThemePreference(globalThis.localStorage?.getItem(KEY) ?? null);
  } catch {
    return parseThemePreference(null);
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(preference));
}
