import { router } from 'expo-router';
import { goBack } from '@/lib/navigation';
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
          onDismiss={() => goBack()}
        />
      }
      submitLabel={t('trips.create')}
      onSubmit={async (values) => {
        const id = await createTrip.mutateAsync(values);
        router.dismissTo({ pathname: '/', params: { created: id } });
      }}
    />
  );
}
