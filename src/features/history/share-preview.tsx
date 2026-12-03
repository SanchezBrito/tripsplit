import { Share2, X } from 'lucide-react-native';
import { useRef, useState, type ComponentType, type Ref } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { onPhoto, radius, sizes, spacing } from '@/theme';

import type { HistoryStats } from './recap';
import { CARD_RATIO, CARD_WIDTH, ShareCard, type CardRef } from './share-card';

import { shareCardImage, type ShareResult } from './share-image';

/** Any 9:16 card to share: it gets the width to draw at and the ref to capture. */
export type ShareableCard = ComponentType<{ width: number; ref?: Ref<CardRef> }>;

/** Room kept below the card for the share button and its message. */
const ACTIONS_HEIGHT = 140;

type Props = {
  /** The history "wrapped" card… */
  stats?: HistoryStats;
  /** …or any other 9:16 card (e.g. the passport). */
  Card?: ShareableCard;
  /** Title of the phone's share menu. Default: the history one. */
  dialogTitle?: string;
  visible: boolean;
  onClose: () => void;
  /** The text version, for where an image can't be shared (web). */
  fallbackText: string;
};

/** Shows the card as it will be shared, with one button to share it. */
export function SharePreview({ stats, Card, dialogTitle, visible, onClose, fallbackText }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const card = useRef<CardRef>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ShareResult | 'error' | null>(null);

  // The biggest card that fits the screen, keeping the 9:16 shape.
  const maxHeight = window.height - insets.top - insets.bottom - ACTIONS_HEIGHT;
  const width = Math.min(CARD_WIDTH, window.width - spacing.lg * 2, maxHeight / CARD_RATIO);

  const share = async () => {
    setBusy(true);
    setResult(null);
    try {
      setResult(
        await shareCardImage(card, {
          dialogTitle: dialogTitle ?? t('history.share'),
          fallbackText,
        }),
      );
      haptics.success();
    } catch (caught) {
      // Closing the browser's share menu without picking an app is not an error.
      if (!(caught instanceof Error && caught.name === 'AbortError')) setResult('error');
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setResult(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View
        style={[
          styles.layer,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
        ]}
        accessibilityViewIsModal
      >
        {Card ? (
          <Card ref={card} width={width} />
        ) : stats ? (
          <ShareCard ref={card} stats={stats} width={width} />
        ) : null}

        <View style={[styles.actions, { width }]}>
          <Button
            label={t('history.card.shareImage')}
            icon={Share2}
            onPress={() => void share()}
            loading={busy}
            style={styles.flex}
          />
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={close}
            style={styles.closeButton}
          >
            <X size={sizes.icon.md} color={onPhoto.text} strokeWidth={sizes.iconStroke} />
          </PressableScale>
        </View>

        {result === 'copied' || result === 'error' ? (
          <Text
            variant="caption"
            color={onPhoto.textSoft}
            style={[styles.message, { width }]}
            accessibilityLiveRegion="polite"
          >
            {t(result === 'copied' ? 'history.card.copied' : 'history.card.error')}
          </Text>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  layer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: onPhoto.scrim,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  closeButton: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: onPhoto.chip,
  },
  message: { textAlign: 'center' },
});
