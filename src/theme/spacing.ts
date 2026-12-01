/** 4-point grid. Name by size, not by use. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/** Horizontal padding of every screen. */
export const screenPadding = spacing.xl;
