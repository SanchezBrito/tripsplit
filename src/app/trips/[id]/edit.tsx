import { router, useLocalSearchParams } from 'expo-router';
import { goBack, tripHref } from '@/lib/navigation';
import { Trash2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '@/components/pressable-scale';
import { ScreenHeader } from '@/components/screen-header';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { TripForm } from '@/features/trips/trip-form';
import { useDeleteTrip, useTrip, useUpdateTrip } from '@/features/trips/use-trips';
import { confirmDestructive } from '@/lib/confirm';
import { isSupportedCurrency } from '@/lib/currencies';
import { colors, screenPadding, sizes, spacing } from '@/theme';

export default function EditTripScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: trip } = useTrip(id);
  const updateTrip = useUpdateTrip(id);
  const deleteTrip = useDeleteTrip();

  const header = (
    <ScreenHeader
      title={t('trips.editTitle')}
      dismiss="close"
      dismissLabel={t('common.close')}
      onDismiss={() => goBack(tripHref(id))}
    />
  );

  if (!trip) {
    return (
      <View style={styles.loading}>
        {header}
        <Skeleton>
          <SkeletonBox height={sizes.inputHeight} />
        </Skeleton>
      </View>
    );
  }

  const remove = async () => {
    const confirmed = await confirmDestructive({
      title: t('trips.deleteTitle', { name: trip.name }),
      message: t('trips.deleteBody'),
      confirmLabel: t('trips.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    await deleteTrip.mutateAsync(trip.id);
    router.dismissTo('/');
  };

  return (
    <TripForm
      header={header}
      initial={{
        name: trip.name,
        destination: {
          name: trip.destinationName,
          countryCode: trip.countryCode,
          lat: trip.lat,
          lng: trip.lng,
        },
        startDate: trip.startDate,
        endDate: trip.endDate,
        currency: isSupportedCurrency(trip.currency) ? trip.currency : 'EUR',
        cover: trip.cover,
      }}
      submitLabel={t('trips.save')}
      onSubmit={async (values) => {
        await updateTrip.mutateAsync(values);
        goBack(tripHref(id));
      }}
      footer={
        trip.myRole === 'owner' ? (
          <PressableScale
            accessibilityRole="button"
            onPress={() => void remove()}
            style={styles.delete}
          >
            <Trash2 size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
            <Text variant="label" color={colors.danger}>
              {t('trips.delete')}
            </Text>
          </PressableScale>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    padding: screenPadding,
    paddingTop: spacing.xxxl,
    gap: spacing.xxl,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
