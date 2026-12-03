import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

import { useCreateSampleTrip } from './sample-trip-api';
import { tutorialSeen } from './tutorial-seen';

/** "Try a sample trip": creates Lisbon with a group and expenses, opens it and starts the tour. */
export function SampleTripButton() {
  const { t } = useTranslation();
  const create = useCreateSampleTrip();
  return (
    <>
      <Button
        label={create.isPending ? t('tutorial.sampleCreating') : t('tutorial.sample')}
        icon={Sparkles}
        variant="glass"
        loading={create.isPending}
        onPress={() =>
          create.mutate(undefined, {
            onSuccess: (tripId) => {
              haptics.success();
              // The tour shows on the sample trip even if it was seen before.
              tutorialSeen.reset();
              router.push({ pathname: '/trips/[id]', params: { id: tripId } });
            },
          })
        }
      />
      {create.isError ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {t('tutorial.sampleError')}
        </Text>
      ) : null}
    </>
  );
}
