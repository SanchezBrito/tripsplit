import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { colors, radius, shadows, sizes } from '@/theme';

import { PressableScale } from './pressable-scale';

type Props = {
  icon: LucideIcon;
  /** Required: icon-only buttons need a spoken label for screen readers. */
  accessibilityLabel: string;
  onPress?: () => void;
  variant?: 'glass' | 'accent';
};

export function IconButton({ icon: Icon, accessibilityLabel, onPress, variant = 'glass' }: Props) {
  const accent = variant === 'accent';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.base, accent ? styles.accent : styles.glass]}
    >
      <Icon
        size={sizes.icon.md}
        color={accent ? colors.onAccent : colors.textPrimary}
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
  accent: { backgroundColor: colors.accent, boxShadow: shadows.glow },
});
