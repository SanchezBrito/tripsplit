import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion, radius, sizes, spacing, typography } from '@/theme';

type BoxProps = { width?: DimensionValue; height: number; round?: boolean };

/** One placeholder shape. Use several to sketch the content that is loading. */
export function SkeletonBox({ width = '100%', height, round = false }: BoxProps) {
  return (
    <View style={[styles.box, { width, height, borderRadius: round ? radius.full : radius.sm }]} />
  );
}

/** Breathing wrapper: everything inside fades softly while data loads. */
export function Skeleton({ children }: { children: ReactNode }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.45, { duration: motion.duration.slow * 2 }), -1, true));
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      style={style}
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
    >
      {children}
    </Animated.View>
  );
}

/** Placeholder with the shape of a TripCard. */
export function TripCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <SkeletonBox width={sizes.flagLarge} height={sizes.flagLarge} round />
        <View style={styles.lines}>
          <SkeletonBox width="70%" height={typography.headline.fontSize} />
          <SkeletonBox width="45%" height={typography.caption.fontSize} />
        </View>
      </View>
      <SkeletonBox height={sizes.progressBar} />
      <SkeletonBox width="40%" height={typography.caption.fontSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.track },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lines: { flex: 1, gap: spacing.sm },
});
