import { ChevronDown } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

type Props = {
  title: string;
  /** Current value shown on the right while closed, e.g. "Français". */
  value?: string;
  leading?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/**
 * A row that expands to reveal its content (an accordion item).
 * Meant to live inside a `ListGroup`; the group animates the height change.
 */
export function Disclosure({ title, value, leading, open, onToggle, children }: Props) {
  const rotation = useSharedValue(open ? 180 : 0);

  useEffect(() => {
    rotation.set(withTiming(open ? 180 : 0, { duration: motion.duration.base }));
  }, [open, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <View>
      <PressableScale
        haptic="select"
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={value ? `${title}: ${value}` : title}
        style={styles.header}
      >
        {leading}
        <Text variant="bodyStrong" style={styles.title}>
          {title}
        </Text>
        {value ? (
          <Text variant="caption" numberOfLines={1} style={styles.value}>
            {value}
          </Text>
        ) : null}
        <Animated.View style={chevronStyle}>
          <ChevronDown
            size={sizes.icon.md}
            color={colors.textSecondary}
            strokeWidth={sizes.iconStroke}
          />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Animated.View
          entering={FadeIn.duration(motion.duration.base)}
          exiting={FadeOut.duration(motion.duration.fast)}
          style={styles.content}
        >
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: sizes.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  title: { flex: 1 },
  value: { maxWidth: '45%' },
  content: { paddingBottom: spacing.sm },
});
