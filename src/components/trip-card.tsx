import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { ConvertedAmount } from '@/features/rates/converted-amount';
import type { TripSummary } from '@/features/trips/types';
import { formatDateRange } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { colors, isLight, motion, radius, shadows, sizes, spacing } from '@/theme';

import { AvatarStack } from './avatar';
import { Flag } from './flag';
import { PressableScale } from './pressable-scale';
import { ProgressBar } from './progress-bar';
import { Text } from './text';
import { TripCover } from './trip-cover';

/** Long enough not to fire while scrolling, short enough to feel responsive. */
const LONG_PRESS_MS = 450;

type Props = {
  trip: TripSummary;
  onPress?: () => void;
  /** Chosen on the globe: highlighted, and the next tap opens it. */
  selected?: boolean;
  /** Long press: delete (organiser) or leave (member). */
  onLongPress?: () => void;
};

export function TripCard({ trip, onPress, onLongPress, selected = false }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const money = (minor: number) => formatMoney(minor, trip.currency, locale, { compact: true });
  const dates = formatDateRange(trip.startDate, trip.endDate, locale);
  const progress = trip.budgetMinor > 0 ? trip.spentMinor / trip.budgetMinor : 0;
  const spentOf = t('trip.spentOf', {
    spent: money(trip.spentMinor),
    budget: money(trip.budgetMinor),
  });

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('trip.open', { name: trip.name })}
      accessibilityHint={`${dates}. ${spentOf}. ${t(trip.myRole === 'owner' ? 'trip.longPressDelete' : 'trip.longPressLeave')}`}
      accessibilityActions={[
        { name: 'longpress', label: t(trip.myRole === 'owner' ? 'trips.delete' : 'trip.leave') },
      ]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'longpress') onLongPress?.();
      }}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={LONG_PRESS_MS}
      accessibilityState={{ selected }}
      style={[styles.card, selected && styles.selected]}
    >
      <TripCover cover={trip.cover} style={styles.cover} />
      <View style={styles.top}>
        {/* Flags are content (the destination), not interface icons. */}
        <Flag code={trip.countryCode} size={sizes.flagLarge} />
        <View style={styles.titles}>
          <Text variant="headline" numberOfLines={1}>
            {trip.name}
          </Text>
          <Text variant="caption">
            {dates} · {t('trip.people', { count: trip.members.length })}
          </Text>
        </View>
        <AvatarStack people={trip.members} />
      </View>
      {trip.budgetMinor > 0 ? (
        <>
          <ProgressBar progress={progress} />
          <View style={styles.spentRow}>
            <Text variant="caption" color={colors.textPrimary}>
              {spentOf}
            </Text>
            <ConvertedAmount minor={trip.spentMinor} currency={trip.currency} compact />
          </View>
        </>
      ) : (
        <Text variant="caption" color={colors.textPrimary}>
          {t('trip.noBudgetYet')}
        </Text>
      )}
      {selected ? (
        <Animated.View
          entering={FadeIn.duration(motion.duration.base)}
          exiting={FadeOut.duration(motion.duration.fast)}
          style={styles.hint}
        >
          <Text variant="captionStrong" color={colors.onAccent}>
            {t('trip.tapAgain')}
          </Text>
        </Animated.View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  // The art stays in the background: text on top must keep its contrast.
  cover: { opacity: isLight ? 0.16 : 0.55 },
  selected: { borderColor: colors.accent, borderWidth: 2, boxShadow: shadows.glow },
  hint: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titles: { flex: 1, gap: 2 },
  spentRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
