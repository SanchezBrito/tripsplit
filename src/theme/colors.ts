import { buildPalette } from './theme-options';
import { readThemePreference } from './theme-preference';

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

export const themePreference = readThemePreference();

const theme = buildPalette(themePreference);

export const isLight = theme.isLight;

export const colors = {
  background: theme.background,
  backgroundDeep: theme.backgroundDeep,
  surface: theme.surface,
  glass: theme.glass,
  glassBorder: theme.glassBorder,
  glassPressed: theme.glassPressed,
  textPrimary: theme.textPrimary,
  textSecondary: theme.textSecondary,
  accent: theme.accent,
  accentText: theme.accentText,
  onAccent: theme.onAccent,
  route: theme.route,
  danger: theme.danger,
  stamp: theme.stamp,
  track: theme.track,
  hero: theme.hero,
  onHero: theme.onHero,
  onHeroSoft: theme.onHeroSoft,
  globe: theme.globe,
  avatars: [palette.aurora, palette.cityLight, palette.sky, '#F4A6C6', '#C6B4FF'],
} as const;

export const onPhoto = {
  text: palette.moon,
  textSoft: 'rgba(234, 240, 247, 0.78)',
  chip: 'rgba(8, 18, 31, 0.45)',
  scrim: 'rgba(4, 9, 16, 0.6)',
} as const;
