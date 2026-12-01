import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type Option<T extends string> = {
  value: T;
  label: string;
  /** Secondary text, e.g. the currency code. */
  detail?: string;
  leading?: ReactNode;
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  selected: string;
  onSelect: (value: T) => void;
  accessibilityLabel: string;
};

/** Single-choice list (languages, currencies...). Used inside a `Disclosure`. */
export function OptionList<T extends string>({
  options,
  selected,
  onSelect,
  accessibilityLabel,
}: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <PressableScale
            key={option.value}
            haptic="select"
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={option.label}
            style={[styles.row, isSelected ? styles.selected : null]}
          >
            {option.leading}
            <Text variant="body" style={styles.label} numberOfLines={1}>
              {option.label}
            </Text>
            {option.detail ? <Text variant="caption">{option.detail}</Text> : null}
            <View style={styles.check}>
              {isSelected ? (
                <Check size={sizes.icon.md} color={colors.accentText} strokeWidth={2.2} />
              ) : null}
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  selected: { backgroundColor: colors.glassPressed },
  label: { flex: 1 },
  check: { width: sizes.icon.md, alignItems: 'center' },
});
