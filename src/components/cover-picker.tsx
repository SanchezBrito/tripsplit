import { Check } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { TRIP_COVERS, type TripCover as TripCoverKey } from '@/features/trips/types';
import { colors, radius, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { TripCover } from './trip-cover';

type Props = {
  value: TripCoverKey;
  onChange: (cover: TripCoverKey) => void;
  /** Spoken name of each cover, already translated. */
  labels: Record<TripCoverKey, string>;
};

const THUMB_WIDTH = 112;
const THUMB_HEIGHT = 64;

/** A horizontal strip of cover thumbnails; the selected one gets an amber frame. */
export function CoverPicker({ value, onChange, labels }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
    >
      {TRIP_COVERS.map((cover) => {
        const selected = cover === value;
        return (
          <PressableScale
            key={cover}
            haptic="select"
            accessibilityRole="radio"
            accessibilityLabel={labels[cover]}
            accessibilityState={{ selected }}
            onPress={() => onChange(cover)}
            style={[styles.thumb, selected && styles.selected]}
          >
            <TripCover cover={cover} />
            {selected ? (
              <View style={styles.check}>
                <Check size={sizes.icon.sm} color={colors.onAccent} strokeWidth={2.5} />
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
  thumb: {
    width: THUMB_WIDTH,
    height: THUMB_HEIGHT,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  selected: { borderWidth: 2, borderColor: colors.accent },
  check: {
    position: 'absolute',
    right: spacing.xs,
    top: spacing.xs,
    width: sizes.icon.lg,
    height: sizes.icon.lg,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
