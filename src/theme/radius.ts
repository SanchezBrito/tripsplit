/** Pair every non-full radius with `borderCurve: 'continuous'` for iOS-style squircles. */
export const radius = {
  xs: 4, // tiny details: flag corners
  sm: 8,
  md: 14, // buttons, icon buttons
  lg: 22, // cards, panels
  full: 9999, // avatars, pills, progress bars
} as const;
