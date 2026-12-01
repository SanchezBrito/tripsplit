/** Pure data about the appearance options (no React Native imports, so it is easy to test). */

export const THEME_MODES = ['system', 'dark', 'light'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/**
 * Accent colors the user can pick. `fill` is for buttons, bars and selections;
 * `text` is a darker shade with enough contrast to be read on the light background.
 */
export const ACCENTS = {
  cityLight: { fill: '#FFB547', text: '#8F5600' },
  aurora: { fill: '#7BE0C3', text: '#11735C' },
  coral: { fill: '#FF8A7A', text: '#A8362A' },
  sky: { fill: '#9DB8FF', text: '#3052AD' },
  rose: { fill: '#F4A6C6', text: '#9A3863' },
} as const;
export type AccentKey = keyof typeof ACCENTS;
export const ACCENT_KEYS = Object.keys(ACCENTS) as AccentKey[];

export type ThemePreference = { mode: ThemeMode; accent: AccentKey };

export const DEFAULT_THEME: ThemePreference = { mode: 'dark', accent: 'cityLight' };

/** Stored text is untrusted: keep only values we know. */
export function parseThemePreference(stored: string | null): ThemePreference {
  if (!stored) return DEFAULT_THEME;
  try {
    const value = JSON.parse(stored) as Partial<Record<keyof ThemePreference, unknown>>;
    return {
      mode: THEME_MODES.includes(value.mode as ThemeMode)
        ? (value.mode as ThemeMode)
        : DEFAULT_THEME.mode,
      accent: ACCENT_KEYS.includes(value.accent as AccentKey)
        ? (value.accent as AccentKey)
        : DEFAULT_THEME.accent,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** "#FFB547" + 0.45 -> "rgba(255, 181, 71, 0.45)" (for glows). */
export function withAlpha(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
