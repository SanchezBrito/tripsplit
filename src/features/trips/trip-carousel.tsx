import { useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { LinearTransition } from 'react-native-reanimated';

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
};

/** Share of the width a card takes when there are several: the next one peeks in. */
const PEEK_RATIO = 0.86;
const GAP = spacing.md;

/**
 * Trips as a horizontal carousel under the globe: swipe to move between them (the globe
 * follows), tap to open. Cards snap into place; dots show where you are.
 */
export function TripCarousel({ trips, width, onActiveChange, onOpen, onLongPress }: Props) {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const single = trips.length === 1;
  const cardWidth = single ? width : Math.round(width * PEEK_RATIO);
  const interval = cardWidth + GAP;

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
          <View style={{ width: cardWidth }}>
            <TripCard
              trip={item}
              onPress={() => onOpen(item)}
              onLongPress={() => onLongPress(item)}
            />
          </View>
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

const DOT = 6;

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  bleed: { marginHorizontal: -screenPadding },
  track: { paddingHorizontal: screenPadding },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  dot: { width: DOT, height: DOT, borderRadius: radius.full, backgroundColor: colors.track },
  dotActive: { width: DOT * 3, backgroundColor: colors.accent },
});
