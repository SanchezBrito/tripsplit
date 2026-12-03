import { ReceiptText, type LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import type { BudgetBlock } from '@/features/trips/types';
import { colors, radius, sizes, spacing } from '@/theme';

/** The trip's budget blocks as round icons; the chosen one fills with amber. */
export function CategoryPicker({
  blocks,
  value,
  onChange,
  noneLabel,
  accessibilityLabel,
}: {
  blocks: BudgetBlock[];
  /** A block id, or "none". */
  value: string;
  onChange: (value: string) => void;
  noneLabel: string;
  accessibilityLabel: string;
}) {
  const options: { id: string; label: string; icon: LucideIcon }[] = [
    { id: 'none', label: noneLabel, icon: ReceiptText },
    ...blocks.map((block) => ({
      id: block.id,
      label: block.name,
      icon: CATEGORY_ICONS[block.category],
    })),
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const on = option.id === value;
        const Icon = option.icon;
        return (
          <PressableScale
            key={option.id}
            haptic="select"
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.id)}
            style={styles.option}
          >
            <View style={[styles.circle, on ? styles.circleOn : null]}>
              <Icon
                size={sizes.icon.md}
                color={on ? colors.onAccent : colors.accentText}
                strokeWidth={on ? 2.2 : sizes.iconStroke}
              />
            </View>
            <Text
              variant={on ? 'captionStrong' : 'caption'}
              color={on ? colors.textPrimary : colors.textSecondary}
              numberOfLines={1}
              style={styles.label}
            >
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const CIRCLE = sizes.touchTarget + spacing.sm;

const styles = StyleSheet.create({
  row: { gap: spacing.md, paddingVertical: spacing.xs },
  option: { alignItems: 'center', gap: spacing.xs, width: CIRCLE + spacing.lg },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  circleOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { maxWidth: CIRCLE + spacing.lg, textAlign: 'center' },
});
