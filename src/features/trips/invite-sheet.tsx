import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Share2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors, motion, onPhoto, radius, sizes, spacing } from '@/theme';

import type { TripSummary } from './types';

/** How long the "Copied" confirmation stays visible. */
const COPIED_MS = 2000;
const SHEET_MAX_WIDTH = 440;

type Props = {
  trip: TripSummary;
  visible: boolean;
  onClose: () => void;
};

/**
 * Small pop-up to invite people: the code (tap to copy), "Copy" and "Share".
 * Slides up from the bottom; tapping outside closes it.
 */
export function InviteSheet({ trip, visible, onClose }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(trip.inviteCode);
    haptics.success();
    setCopied(true);
  };

  const share = () =>
    void Share.share({
      message: t('trip.inviteMessage', { name: trip.name, code: trip.inviteCode }),
    });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
      />
      <View
        style={[styles.anchor, { paddingBottom: insets.bottom + spacing.lg }]}
        pointerEvents="box-none"
      >
        <Animated.View
          entering={SlideInDown.springify().damping(20)}
          style={styles.sheet}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <View style={styles.flex}>
              <Text variant="headline">{t('trip.inviteTitle')}</Text>
              <Text variant="caption" numberOfLines={1}>
                {trip.name}
              </Text>
            </View>
            <IconButton icon={X} accessibilityLabel={t('common.close')} onPress={onClose} />
          </View>

          <PressableScale
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel={t('trip.copyCodeLabel', {
              code: trip.inviteCode.split('').join(' '),
            })}
            onPress={() => void copy()}
            style={[styles.codeTile, copied && styles.codeTileCopied]}
          >
            <Text variant="title" style={styles.code}>
              {trip.inviteCode}
            </Text>
            {copied ? (
              <Animated.View
                entering={FadeIn.duration(motion.duration.fast)}
                exiting={FadeOut.duration(motion.duration.fast)}
                style={styles.copiedRow}
                accessibilityLiveRegion="polite"
              >
                <Check size={sizes.icon.sm} color={colors.route} strokeWidth={2.5} />
                <Text variant="captionStrong" color={colors.route}>
                  {t('trip.copied')}
                </Text>
              </Animated.View>
            ) : (
              <Text variant="caption">{t('trip.tapToCopy')}</Text>
            )}
          </PressableScale>

          <Text variant="caption">{t('trip.inviteHint')}</Text>

          <View style={styles.actions}>
            <Button
              label={t(copied ? 'trip.copied' : 'trip.copy')}
              icon={copied ? Check : Copy}
              variant="glass"
              onPress={() => void copy()}
              style={styles.flex}
            />
            <Button label={t('trip.share')} icon={Share2} onPress={share} style={styles.flex} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: onPhoto.scrim,
  },
  anchor: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.lg },
  sheet: {
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    alignSelf: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  codeTile: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  codeTileCopied: { borderStyle: 'solid', borderColor: colors.route },
  code: { letterSpacing: 3 },
  copiedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
