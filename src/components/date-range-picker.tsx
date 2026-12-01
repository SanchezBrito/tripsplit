import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  addMonths,
  formatMonth,
  monthGrid,
  monthOf,
  today,
  weekdayNames,
  type CalendarMonth,
} from '@/lib/date';
import { colors, radius, sizes, spacing } from '@/theme';

import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type DayRange = { start: string | null; end: string | null };

type Props = {
  value: DayRange;
  onChange: (range: DayRange) => void;
  locale: string;
  labels: { previousMonth: string; nextMonth: string };
  /** 'single' picks one day (start = end), e.g. the date of an expense. */
  mode?: 'range' | 'single';
};

/**
 * Month calendar to pick a trip's dates: the first tap sets the start, the second the
 * end. Tapping again starts a new range. Days are "YYYY-MM-DD" strings (no time zones).
 */
export function DateRangePicker({ value, onChange, locale, labels, mode = 'range' }: Props) {
  const [visible, setVisible] = useState<CalendarMonth>(() => monthOf(value.start ?? today()));
  const weekdays = weekdayNames(locale);
  const dayFormat = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'full' });

  const pick = (day: string) => {
    if (mode === 'single') {
      onChange({ start: day, end: day });
      return;
    }
    const { start, end } = value;
    if (!start || end || day < start) onChange({ start: day, end: null });
    else onChange({ start, end: day });
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <MonthArrow
          label={labels.previousMonth}
          direction="previous"
          onPress={() => setVisible((month) => addMonths(month, -1))}
        />
        <Text variant="bodyStrong" style={styles.monthTitle} accessibilityLiveRegion="polite">
          {formatMonth(visible, locale)}
        </Text>
        <MonthArrow
          label={labels.nextMonth}
          direction="next"
          onPress={() => setVisible((month) => addMonths(month, 1))}
        />
      </View>

      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {weekdays.map((name, index) => (
          <Text key={index} variant="caption" style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>

      {monthGrid(visible).map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((day, column) => {
            if (!day) return <View key={column} style={styles.cell} />;
            const isStart = day === value.start;
            const isEnd = day === value.end;
            const inRange = Boolean(
              value.start && value.end && day > value.start && day < value.end,
            );
            const isEdge = isStart || isEnd;
            return (
              <View
                key={day}
                style={[
                  styles.cell,
                  inRange && styles.inRange,
                  mode === 'range' && isStart && value.end && styles.rangeStart,
                  mode === 'range' && isEnd && styles.rangeEnd,
                ]}
              >
                <PressableScale
                  haptic="select"
                  accessibilityRole="button"
                  accessibilityLabel={dayFormat.format(new Date(`${day}T00:00:00Z`))}
                  accessibilityState={{ selected: isEdge }}
                  onPress={() => pick(day)}
                  style={[styles.day, isEdge && styles.edge]}
                >
                  <Text
                    variant={isEdge ? 'bodyStrong' : 'body'}
                    color={isEdge ? colors.onAccent : colors.textPrimary}
                  >
                    {Number(day.slice(8))}
                  </Text>
                </PressableScale>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function MonthArrow({
  label,
  direction,
  onPress,
}: {
  label: string;
  direction: 'previous' | 'next';
  onPress: () => void;
}) {
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
  return (
    <PressableScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.arrow}
    >
      <Icon size={sizes.icon.md} color={colors.textPrimary} strokeWidth={sizes.iconStroke} />
    </PressableScale>
  );
}

const DAY = 40;

const styles = StyleSheet.create({
  calendar: { gap: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  monthTitle: { flex: 1, textAlign: 'center', textTransform: 'capitalize' },
  arrow: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: DAY, alignItems: 'center', justifyContent: 'center' },
  // The band behind the days between start and end.
  inRange: { backgroundColor: colors.glassPressed },
  rangeStart: {
    backgroundColor: colors.glassPressed,
    borderTopLeftRadius: radius.full,
    borderBottomLeftRadius: radius.full,
  },
  rangeEnd: {
    backgroundColor: colors.glassPressed,
    borderTopRightRadius: radius.full,
    borderBottomRightRadius: radius.full,
  },
  day: {
    width: DAY,
    height: DAY,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edge: { backgroundColor: colors.accent },
});
