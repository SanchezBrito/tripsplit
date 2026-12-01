import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/screen-header';
import { TripForm } from '@/features/trips/trip-form';
import { useCreateTrip } from '@/features/trips/use-trips';

export default function NewTripScreen() {
  const { t } = useTranslation();
  const createTrip = useCreateTrip();

  return (
    <TripForm
      header={
        <ScreenHeader
          title={t('trips.newTitle')}
          dismiss="close"
          dismissLabel={t('common.close')}
          onDismiss={() => router.back()}
        />
      }
      submitLabel={t('trips.create')}
      onSubmit={async (values) => {
        const id = await createTrip.mutateAsync(values);
        router.replace({ pathname: '/trips/[id]', params: { id } });
      }}
    />
  );
}
