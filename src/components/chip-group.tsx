import { StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

type Option<T extends string> = {
  value: T;
  label: string;
  /** Spoken instead of the label, e.g. the full currency name for "USD". */
  accessibilityLabel?: string;
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  selected: string;
  onSelect: (value: T) => void;
  accessibilityLabel: string;
};

/** Single-choice group of pills (languages, currencies...). */
export function ChipGroup<T extends string>({
  options,
  selected,
  onSelect,
  accessibilityLabel,
}: Props<T>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <PressableScale
            key={option.value}
            haptic="select"
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ selected: isSelected }}
            style={[styles.chip, isSelected ? styles.selected : null]}
          >
            <Text variant="label" color={isSelected ? colors.onAccent : colors.textPrimary}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
});
