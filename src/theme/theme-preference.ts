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
