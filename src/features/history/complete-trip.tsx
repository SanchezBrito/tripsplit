import { router } from 'expo-router';
import { CircleCheckBig, History, RotateCcw } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TripError } from '@/features/trips/api';
import type { TripSummary } from '@/features/trips/types';
import { useSetTripCompleted } from '@/features/trips/use-trips';
import { confirmAction, showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, radius, sizes, spacing } from '@/theme';

/**
 * Bottom of an active trip: the organiser closes it and it moves from the home
 * screen to the history.
 */
export function CompleteTripButton({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const setCompleted = useSetTripCompleted();
  if (trip.myRole !== 'owner' || trip.completedAt) return null;

  const complete = async () => {
    const confirmed = await confirmAction({
      title: t('history.completeTitle', { name: trip.name }),
      message: t('history.completeBody'),
      confirmLabel: t('history.completeConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    setCompleted.mutate(
      { id: trip.id, completed: true },
      {
        onSuccess: () => {
          haptics.success();
          // The stamp ceremony: the globe spins to the country and stamps the passport.
          router.replace({ pathname: '/passport', params: { stamp: trip.id } });
        },
        onError: (error) =>
          showMessage(
            trip.name,
            t(error instanceof TripError ? error.key : 'trips.errors.generic'),
          ),
      },
    );
  };

  return (
    <View style={styles.complete}>
      <Button
        label={t('history.complete')}
        icon={CircleCheckBig}
        variant="glass"
        loading={setCompleted.isPending}
        onPress={() => void complete()}
      />
      <Text variant="caption" style={styles.center}>
        {t('history.completeHint')}
      </Text>
    </View>
  );
}

/** Top of a completed trip: it lives in the history; the organiser can reopen it. */
export function CompletedBanner({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const setCompleted = useSetTripCompleted();
  if (!trip.completedAt) return null;

  return (
    <View style={styles.banner}>
      <CircleCheckBig size={sizes.icon.md} color={colors.route} strokeWidth={sizes.iconStroke} />
      <View style={styles.flex}>
        <Text variant="bodyStrong">{t('history.completedBanner')}</Text>
        <PressableScale
          haptic="select"
          accessibilityRole="link"
          onPress={() => router.push('/history')}
          style={styles.link}
        >
          <History size={sizes.icon.sm} color={colors.accentText} strokeWidth={sizes.iconStroke} />
          <Text variant="captionStrong" color={colors.accentText}>
            {t('history.seeHistory')}
          </Text>
        </PressableScale>
      </View>
      {trip.myRole === 'owner' ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('history.reopen')}
          onPress={() =>
            setCompleted.mutate(
              { id: trip.id, completed: false },
              { onSuccess: () => haptics.success() },
            )
          }
          style={styles.reopen}
        >
          <RotateCcw
            size={sizes.icon.sm}
            color={colors.textPrimary}
            strokeWidth={sizes.iconStroke}
          />
          <Text variant="captionStrong">{t('history.reopen')}</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  complete: { gap: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 28 },
  reopen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
});
