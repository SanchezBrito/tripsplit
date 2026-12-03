import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion, radius, shadows, sizes } from '@/theme';

type Props = {
  /** 0..1. Values over 1 mean "over budget" and are drawn in the danger color. */
  progress: number;
  accessibilityLabel?: string;
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Fills up when it appears and whenever the value changes, and turns from amber to red
 * when it goes over. The fill has no children, so animating its width is cheap.
 */
export function ProgressBar({ progress, accessibilityLabel }: Props) {
  const reduceMotion = useReducedMotion();
  const over = progress > 1;
  const percent = Math.round(Math.max(progress, 0) * 100);
  const target = Math.min(Math.max(progress, 0), 1);

  const fill = useSharedValue(reduceMotion ? target : 0);
  const danger = useSharedValue(over ? 1 : 0);
  useEffect(() => {
    const timing = { duration: reduceMotion ? 0 : motion.duration.slow * 2, easing: EASE_OUT };
    fill.set(withTiming(target, timing));
    danger.set(withTiming(over ? 1 : 0, { duration: reduceMotion ? 0 : motion.duration.base }));
  }, [target, over, reduceMotion, fill, danger]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fill.get() * 100}%`,
    backgroundColor: interpolateColor(danger.get(), [0, 1], [colors.accent, colors.danger]),
  }));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      // Over budget reads as e.g. "120 %": the maximum grows so the value stays valid.
      accessibilityValue={{
        min: 0,
        max: Math.max(100, percent),
        now: percent,
        text: `${percent} %`,
      }}
    >
      <Animated.View style={[styles.fill, over ? styles.overGlow : null, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: sizes.progressBar,
    borderRadius: radius.full,
    backgroundColor: colors.track,
  },
  fill: {
    height: sizes.progressBar,
    borderRadius: radius.full,
    boxShadow: shadows.glowTight,
  },
  overGlow: { boxShadow: 'none' },
});
