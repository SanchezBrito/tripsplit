import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, motion, radius, sizes, spacing } from '@/theme';

export const TRIP_TABS = ['overview', 'expenses', 'accounts', 'plan', 'group'] as const;
export type TripTab = (typeof TRIP_TABS)[number];

export function isTripTab(value: unknown): value is TripTab {
  return typeof value === 'string' && (TRIP_TABS as readonly string[]).includes(value);
}

type Slot = { x: number; width: number };

/**
 * The trip's sections as tabs. Labels keep their natural width and the row scrolls
 * sideways when they don't fit (long languages, big text); a pill marks the active one.
 */
export function TripTabs({
  value,
  onChange,
  badges,
}: {
  value: TripTab;
  onChange: (tab: TripTab) => void;
  /** Small counters next to a label (e.g. expenses waiting to upload). */
  badges?: Partial<Record<TripTab, number>>;
}) {
  const { t } = useTranslation();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [slots, setSlots] = useState<Partial<Record<TripTab, Slot>>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const active = slots[value];

  useEffect(() => {
    if (!active) return;
    // First measure: jump there; afterwards, slide.
    if (width.get() === 0) {
      x.set(active.x);
      width.set(active.width);
    } else {
      x.set(withSpring(active.x, motion.spring.press));
      width.set(withSpring(active.width, motion.spring.press));
    }
    // Keep the active tab in view when the row scrolls.
    scroll.current?.scrollTo({ x: Math.max(0, active.x - spacing.xl), animated: true });
  }, [active, x, width]);

  // The pill is absolutely positioned and has no children: animating its width is cheap.
  const pill = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: x.get() }],
    opacity: width.get() > 0 ? 1 : 0,
  }));

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      <Animated.View style={[styles.pill, pill]} />
      {TRIP_TABS.map((tab) => {
        const selected = tab === value;
        const badge = badges?.[tab] ?? 0;
        return (
          <PressableScale
            key={tab}
            haptic="select"
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t(`trip.tabs.${tab}`)}
            onLayout={(event) => {
              const { x: left, width: size } = event.nativeEvent.layout;
              setSlots((current) =>
                current[tab]?.x === left && current[tab]?.width === size
                  ? current
                  : { ...current, [tab]: { x: left, width: size } },
              );
            }}
            onPress={() => {
              if (!selected) onChange(tab);
            }}
            style={styles.tab}
          >
            <Text variant="label" color={selected ? colors.textPrimary : colors.textSecondary}>
              {t(`trip.tabs.${tab}`)}
            </Text>
            {badge > 0 ? (
              <View style={styles.badge}>
                <Text variant="captionStrong" color={colors.onAccent}>
                  {badge > 9 ? '9+' : badge}
                </Text>
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.xl, gap: spacing.xs, alignItems: 'center' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.lg,
  },
  pill: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    backgroundColor: colors.glassPressed,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  badge: {
    minWidth: sizes.icon.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.full,
    alignItems: 'center',
    backgroundColor: colors.accent,
  },
});
