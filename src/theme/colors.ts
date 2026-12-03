import { buildPalette } from './theme-options';
import { readThemePreference } from './theme-preference';

/**
 * Fixed colors that are not part of the user's theme: photo overlays, trip covers
 * (drawn night art) and avatar backgrounds.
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
} as const;

/**
 * The user's appearance (Settings > Appearance): one of the three templates plus their
 * own changes. Read once at startup, because styles are created at import time;
 * changing it saves and reloads the app.
 */
export const themePreference = readThemePreference();

const theme = buildPalette(themePreference);

/** Whether the background is light (dark status bar text, etc.). */
export const isLight = theme.isLight;

export const colors = {
  background: theme.background,
  backgroundDeep: theme.backgroundDeep,
  /** Cards and pop-ups. */
  surface: theme.surface,
  /** Translucent panels on top of the background. */
  glass: theme.glass,
  glassBorder: theme.glassBorder,
  glassPressed: theme.glassPressed,
  textPrimary: theme.textPrimary,
  textSecondary: theme.textSecondary,
  /** Fills: buttons, bars, selected chips. */
  accent: theme.accent,
  /** Accent used as text or icon color (always readable on the background). */
  accentText: theme.accentText,
  onAccent: theme.onAccent,
  route: theme.route,
  danger: theme.danger,
  /** Passport stamps and visited countries. */
  stamp: theme.stamp,
  track: theme.track,
  /** Top of the home screen (template B paints it sea green). */
  hero: theme.hero,
  onHero: theme.onHero,
  onHeroSoft: theme.onHeroSoft,
  globe: theme.globe,
  /** Avatar backgrounds, picked by a stable hash of the user id. */
  avatars: [palette.aurora, palette.cityLight, palette.sky, '#F4A6C6', '#C6B4FF'],
} as const;

/**
 * Text and chips on top of photos and trip covers. Those are always dark imagery
 * (with a shade), so these stay light whatever the theme.
 */
export const onPhoto = {
  text: palette.moon,
  textSoft: 'rgba(234, 240, 247, 0.78)',
  chip: 'rgba(8, 18, 31, 0.45)',
  /** Dims the screen behind pop-ups. */
  scrim: 'rgba(4, 9, 16, 0.6)',
} as const;
