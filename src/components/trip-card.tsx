import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { TripSummary } from '@/features/trips/types';
import { formatDateRange } from '@/lib/date';
import { countryCodeToFlag } from '@/lib/flag';
import { formatMoney } from '@/lib/money';
import { colors, radius, spacing } from '@/theme';

import { AvatarStack } from './avatar';
import { PressableScale } from './pressable-scale';
import { ProgressBar } from './progress-bar';
import { Text } from './text';

type Props = {
  trip: TripSummary;
  onPress?: () => void;
};

export function TripCard({ trip, onPress }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const money = (minor: number) => formatMoney(minor, trip.currency, locale, { compact: true });
  const flag = countryCodeToFlag(trip.countryCode);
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
      <View style={styles.top}>
        {/* Flags are content (the destination), not interface icons. */}
        {flag ? (
          <Text style={styles.flag} accessibilityElementsHidden importantForAccessibility="no">
            {flag}
          </Text>
        ) : null}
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
      <ProgressBar progress={progress} />
      <Text variant="caption">{spentOf}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  // Emoji glyph size: the flag is an image-like glyph, not a text style.
  flag: { fontSize: 28, lineHeight: 34 },
  titles: { flex: 1, gap: 2 },
});
