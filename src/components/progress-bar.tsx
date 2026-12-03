import { StyleSheet, View } from 'react-native';

import { colors, radius, shadows, sizes } from '@/theme';

type Props = {
  /** 0..1. Values over 1 mean "over budget" and are drawn in the danger color. */
  progress: number;
  accessibilityLabel?: string;
};

export function ProgressBar({ progress, accessibilityLabel }: Props) {
  const over = progress > 1;
  const percent = Math.round(Math.max(progress, 0) * 100);
  const width = `${Math.min(Math.max(progress, 0), 1) * 100}%` as const;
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
