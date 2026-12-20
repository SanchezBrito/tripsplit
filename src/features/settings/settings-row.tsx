import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, sizes, spacing } from '@/theme';

type Props = {
  icon: LucideIcon;
  label: string;
  value?: string;
  danger?: boolean;
  role?: 'button' | 'link';
  onPress: () => void;
};

export function SettingsRow({ icon: Icon, label, value, danger, role = 'button', onPress }: Props) {
  const tint = danger ? colors.danger : colors.textPrimary;
  return (
    <PressableScale
      haptic="select"
      accessibilityRole={role}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      onPress={onPress}
      style={styles.row}
    >
      <Icon size={sizes.icon.md} color={tint} strokeWidth={sizes.iconStroke} />
      <Text variant={danger ? 'bodyStrong' : 'body'} color={tint} style={styles.label}>
        {label}
      </Text>
      {value ? (
        <Text variant="caption" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {danger ? null : (
        <ChevronRight
          size={sizes.icon.sm}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  label: { flex: 1 },
  value: { maxWidth: '45%', textAlign: 'right' },
});
