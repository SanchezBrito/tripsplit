import { Share2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import type { Ref } from 'react';

import { Button } from '@/components/button';
import type { CardRef } from '@/features/history/share-card';
import { SharePreview } from '@/features/history/share-preview';

import { formatPercent } from './passport';
import { PassportShareCard } from './passport-share-card';
import { usePassport } from './use-passport';

/** The "Share" button at the end of the passport. */
export function PassportShareButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return <Button label={t('passport.share.button')} icon={Share2} onPress={onPress} />;
}

/** Story image of my passport, with the text version for where images can't go (web). */
export function PassportSharePreview({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { stats, level } = usePassport();
  const text = t('passport.share.text', {
    percent: t('passport.percent', { percent: formatPercent(stats.percent, i18n.language) }),
    level: t(`passport.levels.${level.id}`),
  });

  return (
    <SharePreview
      visible={visible}
      onClose={onClose}
      fallbackText={text}
      dialogTitle={t('passport.share.dialog')}
      Card={PassportImage}
    />
  );
}

/** My passport as the card to capture. */
function PassportImage({ width, ref }: { width: number; ref?: Ref<CardRef> }) {
  const { stats, level, achievements, completed } = usePassport();
  const places = completed.map((trip) => ({ lat: trip.lat, lng: trip.lng }));
  return (
    <PassportShareCard
      ref={ref}
      stats={stats}
      level={level}
      achievements={achievements}
      places={places}
      width={width}
    />
  );
}
