import type { LucideIcon } from 'lucide-react-native';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { haptics } from '@/lib/haptics';
import { colors, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type SwipeAction = {
  name: string;
  label: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'danger';
  onPress: () => void;
};

/**
 * A list row that slides left to show quick actions (edit, delete...). The same actions
 * are offered to screen readers, so nothing depends on the gesture.
 */
export function SwipeRow({ actions, children }: { actions: SwipeAction[]; children: ReactNode }) {
  const swipeable = useRef<SwipeableMethods>(null);
  const run = (action: SwipeAction) => {
    swipeable.current?.close();
    action.onPress();
  };

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      friction={2}
      rightThreshold={sizes.touchTarget}
      overshootRight={false}
      // One tick when the actions catch open, as the visual settles.
      onSwipeableWillOpen={() => haptics.select()}
      renderRightActions={() => (
        <View style={styles.actions}>
          {actions.map((action) => {
            const Icon = action.icon;
            const danger = action.tone === 'danger';
            return (
              <PressableScale
                key={action.name}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                onPress={() => run(action)}
                style={[styles.action, danger ? styles.danger : styles.neutral]}
              >
                <Icon
                  size={sizes.icon.md}
                  color={danger ? colors.onAccent : colors.textPrimary}
                  strokeWidth={sizes.iconStroke}
                />
                <Text variant="captionStrong" color={danger ? colors.onAccent : colors.textPrimary}>
                  {action.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      )}
    >
      <View
        accessibilityActions={actions.map((action) => ({ name: action.name, label: action.label }))}
        onAccessibilityAction={(event) => {
          const action = actions.find(
            (candidate) => candidate.name === event.nativeEvent.actionName,
          );
          if (action) action.onPress();
        }}
        style={styles.content}
      >
        <View style={styles.glass}>{children}</View>
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  // The row needs a solid background so the actions don't show through while sliding:
  // the screen color plus the same glass as the list, so it looks exactly like the others.
  content: { backgroundColor: colors.background },
  glass: { backgroundColor: colors.glass },
  actions: { flexDirection: 'row' },
  action: {
    width: sizes.row + spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  neutral: { backgroundColor: colors.surface },
  danger: { backgroundColor: colors.danger },
});
