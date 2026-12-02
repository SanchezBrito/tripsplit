import { MessageCircle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { badgeLabel, useUnreadCount } from '@/features/chat/unread';
import { useDestinationPhoto } from '@/features/destinations/use-destination-photo';
import { ConvertedAmount } from '@/features/rates/converted-amount';
import type { TripSummary } from '@/features/trips/types';
import { formatDateRange } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { colors, motion, onPhoto, radius, shadows, sizes, spacing } from '@/theme';

import { AvatarStack } from './avatar';
import { Badge } from './badge';
import { DestinationBackdrop } from './destination-backdrop';
import { Flag } from './flag';
import { PressableScale } from './pressable-scale';
import { ProgressBar } from './progress-bar';
import { Text } from './text';

/** Long enough not to fire while scrolling, short enough to feel responsive. */
const LONG_PRESS_MS = 450;
/** Soft blur: the photo sets the mood, the text stays the protagonist. */
const CARD_BLUR = 3;
const CARD_HEIGHT = 196;

type Props = {
  trip: TripSummary;
  onPress?: () => void;
  /** Chosen on the globe: highlighted, and the next tap opens it. */
  selected?: boolean;
  /** Long press: delete (organiser) or leave (member). */
  onLongPress?: () => void;
};

/**
 * A trip as a postcard: the destination's emblematic photo, softly blurred, with the
 * trip's name, dates, people and budget on top.
 */
export function TripCard({ trip, onPress, onLongPress, selected = false }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { data: photo } = useDestinationPhoto({
    name: trip.destinationName,
    lat: trip.lat,
    lng: trip.lng,
  });
  const { data: unread = 0 } = useUnreadCount(trip.id);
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
      <DestinationBackdrop photo={photo} cover={trip.cover} blur={CARD_BLUR} />

      <View style={styles.top}>
        {/* Flags are content (the destination), not interface icons. */}
        <View style={styles.place}>
          <Flag code={trip.countryCode} size={sizes.flag} />
          <Text variant="captionStrong" color={onPhoto.text} numberOfLines={1}>
            {trip.destinationName}
          </Text>
        </View>
        <View style={styles.topRight}>
          {unread > 0 ? (
            <Badge
              label={badgeLabel(unread)}
              icon={MessageCircle}
              accessibilityLabel={t('chat.unread', { count: unread })}
            />
          ) : null}
          <AvatarStack people={trip.members} />
        </View>
      </View>

      <View style={styles.bottom}>
        <Text variant="title" color={onPhoto.text} numberOfLines={2}>
          {trip.name}
        </Text>
        <Text variant="caption" color={onPhoto.textSoft}>
          {dates} · {t('trip.people', { count: trip.members.length })}
        </Text>
        {trip.budgetMinor > 0 ? (
          <>
            <ProgressBar progress={progress} />
            <View style={styles.spentRow}>
              <Text variant="captionStrong" color={onPhoto.text}>
                {spentOf}
              </Text>
              <ConvertedAmount
                minor={trip.spentMinor}
                currency={trip.currency}
                color={onPhoto.textSoft}
                compact
              />
            </View>
          </>
        ) : (
          <Text variant="captionStrong" color={onPhoto.textSoft}>
            {t('trip.noBudgetYet')}
          </Text>
        )}
      </View>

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
    minHeight: CARD_HEIGHT,
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.backgroundDeep,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  selected: { borderColor: colors.accent, borderWidth: 2, boxShadow: shadows.glow },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  place: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: onPhoto.chip,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bottom: { gap: spacing.xs },
  spentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  hint: {
    position: 'absolute',
    top: spacing.lg + sizes.touchTarget,
    right: spacing.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
});
