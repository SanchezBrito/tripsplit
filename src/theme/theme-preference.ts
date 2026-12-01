/**
 * Appearance chosen in Settings: light/dark mode and accent color.
 *
 * The theme is built once, when the app starts (styles are created at import time),
 * so this preference must be readable synchronously. Native: expo-sqlite's key-value
 * store. Web: localStorage (`theme-preference.web.ts`). Changing it reloads the app.
 */
import Storage from 'expo-sqlite/kv-store';

import { parseThemePreference, type ThemePreference } from './theme-options';

const KEY = 'tripsplit.theme';

export function readThemePreference(): ThemePreference {
  try {
    return parseThemePreference(Storage.getItemSync(KEY));
  } catch {
    return parseThemePreference(null);
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  Storage.setItemSync(KEY, JSON.stringify(preference));
}
