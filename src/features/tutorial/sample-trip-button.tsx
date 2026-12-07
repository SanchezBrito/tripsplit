import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

import { useCreateSampleTrip } from './sample-trip-api';
import { tutorialSeen } from './tutorial-seen';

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
