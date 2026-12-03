import { router } from 'expo-router';
import { Plus, ScanLine } from 'lucide-react-native';
import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, shadows, sizes, spacing } from '@/theme';

/** Room for the label when the button is open; it fades and folds when scrolling down. */
const LABEL_WIDTH = 120;

/**
 * "+ Expense", always at hand on the trip screen. Holding it offers "Scan receipt".
 * `collapsed` (0 = open, 1 = icon only) is driven by the screen's scroll on the UI thread.
 */
export function AddExpenseFab({
  tripId,
  collapsed,
  ref,
}: {
  tripId: string;
  collapsed: SharedValue<number>;
  /** For the guided tour. */
  ref?: Ref<ComponentRef<typeof View>>;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const add = () => {
    setMenuOpen(false);
    router.push({ pathname: '/trips/[id]/expense', params: { id: tripId } });
  };
  const scan = () => {
    setMenuOpen(false);
    router.push({ pathname: '/trips/[id]/scan', params: { id: tripId } });
  };

  // The button is absolutely positioned, so animating the label's width only lays out itself.
  const label = useAnimatedStyle(() => ({
    maxWidth: LABEL_WIDTH * (1 - collapsed.get()),
    opacity: 1 - collapsed.get(),
  }));

  return (
    <View pointerEvents="box-none" style={[styles.anchor, { bottom: insets.bottom + spacing.lg }]}>
      {menuOpen ? (
        <Animated.View
          entering={FadeIn.duration(motion.duration.fast)}
          exiting={FadeOut.duration(motion.duration.fast)}
        >
          <PressableScale accessibilityRole="button" onPress={scan} style={styles.mini}>
            <ScanLine
              size={sizes.icon.md}
              color={colors.textPrimary}
              strokeWidth={sizes.iconStroke}
            />
            <Text variant="label">{t('receipts.scan')}</Text>
          </PressableScale>
        </Animated.View>
      ) : null}
      <View ref={ref} collapsable={false}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('expenses.add')}
          accessibilityHint={t('trip.fab.hint')}
          accessibilityActions={[{ name: 'scan', label: t('receipts.scan') }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'scan') scan();
          }}
          onPress={menuOpen ? () => setMenuOpen(false) : add}
          onLongPress={() => {
            haptics.press();
            setMenuOpen(true);
          }}
          delayLongPress={350}
          style={styles.fab}
        >
          <Plus size={sizes.icon.md} color={colors.onAccent} strokeWidth={2.4} />
          <Animated.View style={[styles.labelClip, label]}>
            <Text variant="label" color={colors.onAccent} numberOfLines={1} style={styles.label}>
              {t('trip.fab.label')}
            </Text>
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: screenPadding, alignItems: 'flex-end', gap: spacing.sm },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizes.touchTarget + spacing.md,
    minWidth: sizes.touchTarget + spacing.md,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    boxShadow: shadows.glow,
  },
  labelClip: { overflow: 'hidden' },
  label: { paddingLeft: spacing.sm },
  mini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
});
