import { StyleSheet, View } from 'react-native';

import { colors, radius, shadows, sizes } from '@/theme';

type Props = {
  /** 0..1. Values over 1 mean "over budget" and are drawn in the danger color. */
  progress: number;
  accessibilityLabel?: string;
};

export function ProgressBar({ progress, accessibilityLabel }: Props) {
  const over = progress > 1;
  const width = `${Math.min(Math.max(progress, 0), 1) * 100}%` as const;
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <View style={[styles.fill, { width }, over ? styles.over : null]} />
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
    backgroundColor: colors.accent,
    boxShadow: shadows.glowTight,
  },
  over: { backgroundColor: colors.danger, boxShadow: 'none' },
});
