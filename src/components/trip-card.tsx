import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { TripSummary } from '@/features/trips/types';
import { ConvertedAmount } from '@/features/rates/converted-amount';
import { formatDateRange } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { colors, isLight, radius, sizes, spacing } from '@/theme';

import { AvatarStack } from './avatar';
import { Flag } from './flag';
import { PressableScale } from './pressable-scale';
import { ProgressBar } from './progress-bar';
import { Text } from './text';
import { TripCover } from './trip-cover';

type Props = {
  trip: TripSummary;
  onPress?: () => void;
};

export function TripCard({ trip, onPress }: Props) {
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
      accessibilityHint={`${dates}. ${spentOf}`}
      onPress={onPress}
      style={styles.card}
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
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titles: { flex: 1, gap: 2 },
  spentRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
