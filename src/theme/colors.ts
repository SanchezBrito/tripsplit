import { Appearance } from 'react-native';

import { ACCENTS } from './theme-options';
import { readThemePreference } from './theme-preference';

/**
 * "Vuelo nocturno" palette. Dark-first: the app lives on a night sky, with a light
 * "daytime flight" variant. The theme is chosen once at startup from the user's
 * preference (Settings > Appearance); changing it reloads the app.
 */
export const palette = {
  night: '#0C1A2B',
  nightDeep: '#08121F',
  cabin: '#1E3352',
  cabinLight: '#16304D',
  cityLight: '#FFB547',
  aurora: '#7BE0C3',
  fog: '#8FA3BA',
  moon: '#EAF0F7',
  ember: '#FF7A6B',
  sky: '#9DB8FF',
  // Daytime
  cloud: '#F4F7FB',
  haze: '#E6EDF5',
  steel: '#DCE5F0',
  slate: '#4E6278',
  pine: '#13866A',
  brick: '#C8412F',
} as const;

export const themePreference = readThemePreference();

/** The mode actually used: "system" follows the phone at startup. */
export const isLight =
  themePreference.mode === 'light' ||
  (themePreference.mode === 'system' && Appearance.getColorScheme() === 'light');

const accent = ACCENTS[themePreference.accent];

type ThemeColors = Record<
  | 'background'
  | 'backgroundDeep'
  | 'surface'
  | 'glass'
  | 'glassBorder'
  | 'glassPressed'
  | 'textPrimary'
  | 'textSecondary'
  | 'accent'
  | 'accentText'
  | 'onAccent'
  | 'route'
  | 'danger'
  | 'track',
  string
>;

const dark: ThemeColors = {
  background: palette.night,
  backgroundDeep: palette.nightDeep,
  surface: palette.cabin,
  /** Translucent "glass" panels on top of the background. */
  glass: 'rgba(255, 255, 255, 0.06)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassPressed: 'rgba(255, 255, 255, 0.12)',
  textPrimary: palette.moon,
  textSecondary: palette.fog,
  /** Fills: buttons, bars, selected chips. */
  accent: accent.fill,
  /** Accent used as text or icon color (readable on the background). */
  accentText: accent.fill,
  onAccent: palette.night,
  route: palette.aurora,
  danger: palette.ember,
  track: 'rgba(255, 255, 255, 0.10)',
};

const light: ThemeColors = {
  background: palette.cloud,
  backgroundDeep: palette.haze,
  surface: palette.steel,
  glass: 'rgba(12, 26, 43, 0.05)',
  glassBorder: 'rgba(12, 26, 43, 0.12)',
  glassPressed: 'rgba(12, 26, 43, 0.09)',
  textPrimary: palette.night,
  textSecondary: palette.slate,
  accent: accent.fill,
  accentText: accent.text,
  onAccent: palette.night,
  route: palette.pine,
  danger: palette.brick,
  track: 'rgba(12, 26, 43, 0.10)',
};

export const colors = {
  ...(isLight ? light : dark),
  /** Avatar backgrounds, picked by a stable hash of the user id. */
  avatars: [palette.aurora, palette.cityLight, palette.sky, '#F4A6C6', '#C6B4FF'],
} as const;

/**
 * Text and chips on top of photos and trip covers. Those are always dark night imagery
 * (with a shade), so these stay light in both light and dark mode.
 */
export const onPhoto = {
  text: palette.moon,
  textSoft: 'rgba(234, 240, 247, 0.78)',
  chip: 'rgba(8, 18, 31, 0.45)',
  /** Dims the screen behind pop-ups. */
  scrim: 'rgba(4, 9, 16, 0.6)',
} as const;
