import { ReceiptText } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { CATEGORY_ICONS } from '@/features/trips/category-icons';
import type { TripSummary } from '@/features/trips/types';
import { formatMoney } from '@/lib/money';
import { colors, radius, sizes, spacing } from '@/theme';

import { spendingByCategory, spendingByDay } from './spending';
import type { Expense } from './types';

/** Height of the tallest day bar. */
const DAY_CHART_HEIGHT = 96;

/**
 * Where the money went (per category) and when (per day). One series each, so a
 * single accent hue; amounts are written in text colors next to the bars.
 */
export function SpendingCharts({ trip, expenses }: { trip: TripSummary; expenses: Expense[] }) {
  const byCategory = spendingByCategory(expenses, trip.blocks);
  if (byCategory.length === 0) return null;
  return (
    <>
      <CategoryChart trip={trip} data={byCategory} />
      <DayChart trip={trip} expenses={expenses} />
    </>
  );
}

function CategoryChart({
  trip,
  data,
}: {
  trip: TripSummary;
  data: ReturnType<typeof spendingByCategory>;
}) {
  const { t, i18n } = useTranslation();
  const max = data[0]?.minor ?? 1;
  const total = data.reduce((sum, entry) => sum + entry.minor, 0);

  return (
    <ListGroup title={t('charts.byCategory')}>
      <View style={styles.categoryList}>
        {data.map((entry) => {
          const Icon = entry.category === 'none' ? ReceiptText : CATEGORY_ICONS[entry.category];
          const label =
            entry.category === 'none'
              ? t('charts.noCategory')
              : t(`blocks.categories.${entry.category}`);
          const amount = formatMoney(entry.minor, trip.currency, i18n.language);
          const percent = Math.round((entry.minor / total) * 100);
          return (
            <View
              key={entry.category}
              style={styles.categoryRow}
              accessible
              accessibilityLabel={`${label}: ${amount}, ${percent}%`}
            >
              <View style={styles.categoryHead}>
                <Icon
                  size={sizes.icon.sm}
                  color={colors.textSecondary}
                  strokeWidth={sizes.iconStroke}
                />
                <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                  {label}
                </Text>
                <Text variant="bodyStrong">{amount}</Text>
                <Text variant="caption" style={styles.percent}>
                  {percent}%
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.categoryBar, { width: `${(entry.minor / max) * 100}%` }]} />
              </View>
            </View>
          );
        })}
      </View>
    </ListGroup>
  );
}

function DayChart({ trip, expenses }: { trip: TripSummary; expenses: Expense[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const days = spendingByDay(expenses, trip.startDate, trip.endDate);
  const max = Math.max(...days.map((entry) => entry.minor), 1);
  const busiest = days.reduce((best, entry) => (entry.minor > best.minor ? entry : best), days[0]!);
  const [selected, setSelected] = useState<string | null>(null);
  const current = days.find((entry) => entry.day === selected) ?? busiest;

  const dayFormat = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const shortFormat = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });
  const format = (day: string, short = false) =>
    (short ? shortFormat : dayFormat).format(new Date(`${day}T00:00:00Z`));
  const money = (minor: number) => formatMoney(minor, trip.currency, locale);

  return (
    <ListGroup title={t('charts.byDay')} footer={t('charts.byDayHint')}>
      <View style={styles.dayChart}>
        {/* Readout of the selected bar (the busiest day until you tap another). */}
        <View style={styles.readout} accessibilityLiveRegion="polite">
          <Text variant="title">{money(current.minor)}</Text>
          <Text variant="caption">
            {format(current.day)}
            {current.day === busiest.day && busiest.minor > 0 ? ` · ${t('charts.busiest')}` : ''}
          </Text>
        </View>

        <View style={styles.bars}>
          {days.map((entry) => {
            const active = entry.day === current.day;
            const height =
              entry.minor > 0 ? Math.max((entry.minor / max) * DAY_CHART_HEIGHT, 4) : 2;
            return (
              <PressableScale
                key={entry.day}
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel={`${format(entry.day)}: ${money(entry.minor)}`}
                accessibilityState={{ selected: active }}
                onPress={() => setSelected(entry.day)}
                style={styles.barSlot}
              >
                <View
                  style={[
                    styles.dayBar,
                    { height },
                    entry.minor === 0 && styles.dayBarEmpty,
                    !active && entry.minor > 0 && styles.dayBarDim,
                  ]}
                />
              </PressableScale>
            );
          })}
        </View>
        <View style={styles.axis}>
          <Text variant="caption">{format(days[0]!.day, true)}</Text>
          <Text variant="caption">{format(days.at(-1)!.day, true)}</Text>
        </View>
      </View>
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  categoryList: { padding: spacing.lg, gap: spacing.md },
  categoryRow: { gap: spacing.xs },
  categoryHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  percent: { minWidth: 36, textAlign: 'right' },
  track: { height: 8, borderRadius: radius.full, backgroundColor: colors.track },
  categoryBar: { height: 8, borderRadius: radius.full, backgroundColor: colors.accent },
  dayChart: { padding: spacing.lg, gap: spacing.sm },
  readout: { gap: 2 },
  bars: {
    height: DAY_CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    // 2px of surface between bars.
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  // The touch area is the whole column, taller than the bar itself.
  barSlot: { flex: 1, height: DAY_CHART_HEIGHT, justifyContent: 'flex-end' },
  dayBar: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: colors.accent,
  },
  dayBarDim: { opacity: 0.45 },
  dayBarEmpty: { backgroundColor: colors.track },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
