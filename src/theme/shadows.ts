import { colors, isLight } from './colors';
import { withAlpha } from './theme-options';

/**
 * No grey drop shadows in this design. Depth comes from glass borders,
 * and important things glow with the accent color (softer in light mode).
 */
export const shadows = {
  glow: `0 0 24px ${withAlpha(colors.accent, isLight ? 0.35 : 0.45)}`,
  glowTight: `0 0 10px ${withAlpha(colors.accent, isLight ? 0.6 : 0.8)}`,
  atmosphere: `0 0 48px 6px ${withAlpha(colors.route, isLight ? 0.18 : 0.22)}`,
} as const;
