import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { TripCard } from '@/components/trip-card';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, spacing } from '@/theme';

import type { TripSummary } from './types';

type Props = {
  trips: TripSummary[];
  /** Width of the content column the carousel lives in. */
  width: number;
  /** The card in front changed: the globe turns to it. */
  onActiveChange: (trip: TripSummary) => void;
  onOpen: (trip: TripSummary) => void;
  onLongPress: (trip: TripSummary) => void;
  /** A trip that was just created: the carousel moves to it and the card blinks. */
  highlightId?: string | null;
};

/** Share of the width a card takes when there are several: the next one peeks in. */
const PEEK_RATIO = 0.86;
const GAP = spacing.md;

/**
 * Trips as a horizontal carousel under the globe: swipe to move between them (the globe
 * follows), tap to open. Cards snap into place; dots show where you are.
 */
export function TripCarousel({
  trips,
  width,
  onActiveChange,
  onOpen,
  onLongPress,
  highlightId,
}: Props) {
  const { t } = useTranslation();
  const list = useRef<FlatList<TripSummary>>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const single = trips.length === 1;
  const cardWidth = single ? width : Math.round(width * PEEK_RATIO);
  const interval = cardWidth + GAP;

  // Slide to the highlighted card and turn the globe to it. (The scroll itself updates
  // the dots; the globe is told directly in case the card was already in front.)
  useEffect(() => {
    if (!highlightId) return;
    const index = trips.findIndex((trip) => trip.id === highlightId);
    const trip = trips[index];
    if (!trip) return;
    list.current?.scrollToOffset({ offset: index * interval, animated: true });
    onActiveChange(trip);
    // Only when a new highlight arrives, not on every render of the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.min(
      trips.length - 1,
      Math.max(0, Math.round(event.nativeEvent.contentOffset.x / interval)),
    );
    if (index === activeRef.current) return;
    activeRef.current = index;
    setActive(index);
    haptics.select();
    const trip = trips[index];
    if (trip) onActiveChange(trip);
  };

  return (
    <View style={styles.wrapper}>
      <FlatList
        ref={list}
        horizontal
        data={trips}
        keyExtractor={(trip) => trip.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={interval}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={16}
        // Bleed to the screen edges so the next card peeks in from the side.
        style={styles.bleed}
        contentContainerStyle={styles.track}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        accessibilityLabel={t('home.carouselLabel', { count: trips.length })}
        renderItem={({ item }) => (
          <Blink active={item.id === highlightId} style={{ width: cardWidth }}>
            <TripCard
              trip={item}
              onPress={() => onOpen(item)}
              onLongPress={() => onLongPress(item)}
            />
          </Blink>
        )}
      />

      {!single ? (
        <View style={styles.dots} importantForAccessibility="no-hide-descendants">
          {trips.map((trip, index) => (
            <Animated.View
              key={trip.id}
              layout={LinearTransition.duration(motion.duration.fast)}
              style={[styles.dot, index === active && styles.dotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** How many times a new card blinks, and how dim it gets. */
const BLINKS = 3;
const BLINK_OPACITY = 0.35;

/** Fades the card in and out a few times when `active` turns on: "here is your new trip". */
function Blink({
  active,
  style,
  children,
}: {
  active: boolean;
  style: { width: number };
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!active || reduceMotion) return;
    const step = { duration: motion.duration.base };
    const blinks = Array.from({ length: BLINKS }, () => [
      withTiming(BLINK_OPACITY, step),
      withTiming(1, step),
    ]).flat();
    opacity.set(withSequence(...blinks));
  }, [active, reduceMotion, opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

const DOT = 6;

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  bleed: { marginHorizontal: -screenPadding },
  track: { paddingHorizontal: screenPadding },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  dot: { width: DOT, height: DOT, borderRadius: radius.full, backgroundColor: colors.track },
  dotActive: { width: DOT * 3, backgroundColor: colors.accent },
});
