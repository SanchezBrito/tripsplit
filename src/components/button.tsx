import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion, radius, shadows, sizes, spacing } from '@/theme';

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
  /** Waiting for the result of the press: the label breathes instead of a spinner. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled = false,
  loading = false,
  style,
}: Props) {
  const v = variants[variant];
  const breath = useSharedValue(1);
  useEffect(() => {
    if (loading) {
      breath.set(withRepeat(withTiming(0.35, { duration: motion.duration.slow * 2 }), -1, true));
    } else {
      cancelAnimation(breath);
      breath.set(withTiming(1, { duration: motion.duration.fast }));
    }
  }, [loading, breath]);
  const contentStyle = useAnimatedStyle(() => ({ opacity: breath.get() }));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.base, v.container, buttonSizes[size], disabled && styles.disabled, style]}
    >
      <Animated.View style={[styles.content, contentStyle]}>
        {Icon ? <Icon size={sizes.icon.sm} color={v.content} strokeWidth={2} /> : null}
        <Text variant="label" color={v.content}>
          {label}
        </Text>
      </Animated.View>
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
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  disabled: { opacity: 0.4 },
});
