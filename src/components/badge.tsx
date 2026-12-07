import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { colors, radius, sizes, spacing } from '@/theme';

import { Text } from './text';

type Props = {
  label: string;
  icon?: LucideIcon;
  accessibilityLabel: string;
};

export function Badge({ label, icon: Icon, accessibilityLabel }: Props) {
  return (
    <Animated.View
      entering={ZoomIn.springify()}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={styles.badge}
    >
      {Icon ? <Icon size={sizes.icon.sm - 2} color={colors.onAccent} strokeWidth={2.4} /> : null}
      <View>
        <Text variant="captionStrong" color={colors.onAccent}>
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: sizes.icon.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
});
