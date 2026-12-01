import type { TextStyle } from 'react-native';

import { colors } from './colors';

/**
 * Font family names as registered by `useFonts` in `src/app/_layout.tsx`.
 * Static font files: weight is chosen by family name, never by `fontWeight`.
 */
export const fonts = {
  displayBold: 'Syne_700Bold',
  displayExtraBold: 'Syne_800ExtraBold',
  bodyRegular: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
} as const;

export const typography = {
  /** Brand moments only (sign-in): the wordmark. */
  hero: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1.5,
    color: colors.textPrimary,
  },
  display: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  title: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 28, color: colors.textPrimary },
  headline: {
    fontFamily: fonts.displayBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  body: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.textPrimary },
  bodyStrong: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  captionStrong: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  label: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20, color: colors.textPrimary },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
