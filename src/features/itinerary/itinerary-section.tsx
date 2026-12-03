import { CalendarDays, Check, Clock, Plus, StickyNote, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { ChoiceChips } from '@/components/choice-chips';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { TripError } from '@/features/trips/api';
import type { TripSummary } from '@/features/trips/types';
import { confirmDestructive } from '@/lib/confirm';
import { daysBetween, today } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { colors, radius, sizes, spacing } from '@/theme';

import { groupByDay, planFormSchema, tripDays, type PlanItem } from './plan';
import { useDeletePlan, usePlan, useSavePlan } from './use-plan';

/** Trip screen: the plan, day by day. Any member adds and edits it. */
export function ItinerarySection({ trip }: { trip: TripSummary }) {
  const { t, i18n } = useTranslation();
  const { data: items, isPending } = usePlan(trip.id);
  // undefined = closed, null = new plan, PlanItem = editing that one.
  const [editing, setEditing] = useState<PlanItem | null | undefined>(undefined);
  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const dayLabel = (day: string) =>
    t('itinerary.dayLabel', {
      number: daysBetween(trip.startDate, day) + 1,
      date: dayFormat.format(new Date(`${day}T00:00:00Z`)),
    });

  if (isPending) {
    return (
      <Skeleton>
        <SkeletonBox height={sizes.row * 2} />
      </Skeleton>
    );
  }

  const { days, outside } = groupByDay(items ?? [], trip.startDate, trip.endDate);
  const groups = [
    ...days.map((group) => ({ key: group.day, title: dayLabel(group.day), items: group.items })),
    ...(outside.length > 0
      ? [{ key: 'outside', title: t('itinerary.outside'), items: outside }]
      : []),
  ];

  return (
    <>
      <ListGroup
        title={t('itinerary.title')}
        footer={groups.length === 0 ? t('itinerary.empty') : undefined}
      >
        {groups.map((group) => (
          <View key={group.key} style={styles.day}>
            <Text variant="captionStrong" color={colors.accentText}>
              {group.title}
            </Text>
            {group.items.map((item) => (
              <PressableScale
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={[item.startsAt, item.title, item.note]
                  .filter(Boolean)
                  .join(', ')}
                onPress={() => setEditing(item)}
                style={styles.item}
              >
                <Text variant="label" color={colors.textSecondary} style={styles.time}>
                  {item.startsAt ?? '·'}
                </Text>
                <View style={styles.flex}>
                  <Text variant="bodyStrong">{item.title}</Text>
                  {item.note ? <Text variant="caption">{item.note}</Text> : null}
                </View>
              </PressableScale>
            ))}
          </View>
        ))}
        <PressableScale
          accessibilityRole="button"
          onPress={() => setEditing(null)}
          style={styles.add}
        >
          <View style={styles.addCircle}>
            <Plus size={sizes.icon.sm} color={colors.onAccent} strokeWidth={2.5} />
          </View>
          <Text variant="bodyStrong" color={colors.accentText}>
            {t('itinerary.add')}
          </Text>
        </PressableScale>
      </ListGroup>
      {editing !== undefined ? (
        <PlanSheet
          key={editing?.id ?? 'new'}
          trip={trip}
          item={editing}
          dayLabel={dayLabel}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </>
  );
}

function PlanSheet({
  trip,
  item,
  dayLabel,
  onClose,
}: {
  trip: TripSummary;
  item: PlanItem | null;
  dayLabel: (day: string) => string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const save = useSavePlan(trip.id);
  const remove = useDeletePlan(trip.id);
  const days = tripDays(trip.startDate, trip.endDate);
  // A new plan starts on today if the trip is going on, otherwise on its first day.
  const now = today();
  const [day, setDay] = useState(
    item?.day ?? (days.includes(now) ? now : (days[0] ?? trip.startDate)),
  );
  const [time, setTime] = useState(item?.startsAt ?? '');
  const [title, setTitle] = useState(item?.title ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // A plan left on a day that is no longer in the trip can still be edited and moved.
  const dayOptions = [...(days.includes(day) ? [] : [day]), ...days].map((value) => ({
    value,
    label: dayLabel(value),
  }));

  const submit = async () => {
    const parsed = planFormSchema.safeParse({ day, startsAt: time, title, note });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        next[field] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    try {
      await save.mutateAsync({ id: item?.id, values: parsed.data });
      haptics.success();
      onClose();
    } catch (error) {
      setErrors({ form: error instanceof TripError ? error.key : 'trips.errors.generic' });
    }
  };

  const removeIt = async () => {
    if (!item) return;
    const confirmed = await confirmDestructive({
      title: t('itinerary.deleteTitle', { name: item.title }),
      message: t('itinerary.deleteBody'),
      confirmLabel: t('itinerary.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    remove.mutate(item.id, { onSuccess: onClose });
  };

  const message = (key: string | undefined) =>
    key ? t(key as 'itinerary.errors.title') : undefined;

  return (
    <CenteredSheet
      visible
      onClose={onClose}
      title={item ? t('itinerary.editTitle') : t('itinerary.newTitle')}
      scroll
    >
      <TextField
        label={t('itinerary.what')}
        icon={CalendarDays}
        value={title}
        onChangeText={setTitle}
        placeholder={t('itinerary.whatPlaceholder')}
        maxLength={80}
        autoFocus={!item}
        error={message(errors.title)}
      />
      <View style={styles.field}>
        <Text variant="captionStrong">{t('itinerary.day')}</Text>
        <ChoiceChips
          accessibilityLabel={t('itinerary.day')}
          options={dayOptions}
          value={day}
          onChange={setDay}
        />
      </View>
      <TextField
        label={t('itinerary.time')}
        icon={Clock}
        value={time}
        onChangeText={setTime}
        placeholder="10:00"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        error={message(errors.startsAt)}
      />
      <TextField
        label={t('itinerary.note')}
        icon={StickyNote}
        value={note}
        onChangeText={setNote}
        placeholder={t('itinerary.notePlaceholder')}
        maxLength={300}
        multiline
        error={message(errors.note)}
      />
      {errors.form ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {t(errors.form as 'trips.errors.generic')}
        </Text>
      ) : null}
      <Button
        label={t('itinerary.save')}
        icon={Check}
        onPress={() => void submit()}
        loading={save.isPending}
      />
      {item ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void removeIt()}
          style={styles.remove}
        >
          <Trash2 size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('itinerary.delete')}
          </Text>
        </PressableScale>
      ) : null}
    </CenteredSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  day: { gap: spacing.xs, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.xs,
  },
  time: { width: sizes.touchTarget, paddingTop: 2 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.md,
  },
  addCircle: {
    width: sizes.touchTarget - spacing.sm,
    height: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  field: { gap: spacing.sm },
  remove: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
