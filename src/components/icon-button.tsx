import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { colors, radius, shadows, sizes, withAlpha } from '@/theme';

import { PressableScale } from './pressable-scale';

type Props = {
  icon: LucideIcon;
  /** Required: icon-only buttons need a spoken label for screen readers. */
  accessibilityLabel: string;
  onPress?: () => void;
  variant?: 'glass' | 'accent';
  /** On the colored header of the home (template B): icon and glass follow its text color. */
  onHero?: boolean;
};

export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  variant = 'glass',
  onHero = false,
}: Props) {
  const accent = variant === 'accent';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.base, accent ? styles.accent : onHero ? styles.heroGlass : styles.glass]}
    >
      <Icon
        size={sizes.icon.md}
        color={accent ? colors.onAccent : onHero ? colors.onHero : colors.textPrimary}
        strokeWidth={accent ? 2.2 : sizes.iconStroke}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glass: {
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  heroGlass: {
    backgroundColor: withAlpha(colors.onHero, 0.12),
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: withAlpha(colors.onHero, 0.24),
  },
  accent: { backgroundColor: colors.accent, boxShadow: shadows.glow },
});
