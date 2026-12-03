import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

import { TripError } from './api';
import { pickCoverPhoto, removeCoverPhoto, uploadCoverPhoto } from './cover-photo';
import type { TripSummary } from './types';
import { tripKeys } from './use-trips';

type Props = { trip: TripSummary; visible: boolean; onClose: () => void };

/** Organiser: choose an own cover photo, or go back to the automatic one. */
export function CoverSheet({ trip, visible, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<'pick' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: 'pick' | 'remove') => {
    setError(null);
    try {
      if (kind === 'pick') {
        const uri = await pickCoverPhoto();
        if (!uri) return;
        setBusy('pick');
        await uploadCoverPhoto(trip, uri);
      } else {
        setBusy('remove');
        await removeCoverPhoto(trip);
      }
      await queryClient.invalidateQueries({ queryKey: tripKeys.all });
      haptics.success();
      onClose();
    } catch (caught) {
      setError(caught instanceof TripError ? caught.key : 'trips.errors.generic');
    } finally {
      setBusy(null);
    }
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('cover.title')}
      subtitle={t('cover.hint')}
    >
      <Button
        label={t(trip.coverPhotoPath ? 'cover.change' : 'cover.choose')}
        icon={ImagePlus}
        loading={busy === 'pick'}
        onPress={() => void run('pick')}
      />
      {trip.coverPhotoPath ? (
        <Button
          label={t('cover.automatic')}
          icon={Sparkles}
          variant="glass"
          loading={busy === 'remove'}
          onPress={() => void run('remove')}
        />
      ) : null}
      {error ? (
        <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
          {t(error as 'trips.errors.generic')}
        </Text>
      ) : null}
    </CenteredSheet>
  );
}
