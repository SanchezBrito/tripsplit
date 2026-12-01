import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

const variants = {
  /** The one main action of a screen. Glows with city light. */
  primary: {
    container: { backgroundColor: colors.accent, boxShadow: shadows.glow },
    content: colors.onAccent,
  },
  /** Secondary actions: translucent glass. */
  glass: {
    container: {
      backgroundColor: colors.glass,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.glassBorder,
    },
    content: colors.textPrimary,
  },
} as const;

const buttonSizes = {
  md: { minHeight: sizes.touchTarget, paddingHorizontal: spacing.lg },
  lg: { minHeight: sizes.touchTarget + spacing.sm, paddingHorizontal: spacing.xxl },
} as const;

type Props = {
  label: string;
  onPress?: () => void;
  variant?: keyof typeof variants;
  size?: keyof typeof buttonSizes;
  icon?: LucideIcon;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled = false,
  style,
}: Props) {
  const v = variants[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.base, v.container, buttonSizes[size], disabled && styles.disabled, style]}
    >
      {Icon ? <Icon size={sizes.icon.sm} color={v.content} strokeWidth={2} /> : null}
      <Text variant="label" color={v.content}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  disabled: { opacity: 0.4 },
});
