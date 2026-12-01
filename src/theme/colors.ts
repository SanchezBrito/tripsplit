/**
 * "Vuelo nocturno" palette. Dark-first: the app lives on a night sky.
 * A light variant will be added in the polish phase; keep every color here
 * so that switch only touches this file.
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

export const colors = {
  background: palette.night,
  backgroundDeep: palette.nightDeep,
  surface: palette.cabin,
  /** Translucent "glass" panels on top of the night background. */
  glass: 'rgba(255, 255, 255, 0.06)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassPressed: 'rgba(255, 255, 255, 0.12)',

  textPrimary: palette.moon,
  textSecondary: palette.fog,

  accent: palette.cityLight,
  onAccent: palette.night,
  route: palette.aurora,
  danger: palette.ember,

  track: 'rgba(255, 255, 255, 0.10)',

  /** Avatar backgrounds, picked by a stable hash of the user id. */
  avatars: [palette.aurora, palette.cityLight, palette.sky, '#F4A6C6', '#C6B4FF'],
} as const;
