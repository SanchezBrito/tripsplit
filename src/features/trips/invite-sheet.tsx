import * as Clipboard from 'expo-clipboard';
import { Check, Copy, RefreshCw, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, radius, sizes, spacing } from '@/theme';

import type { TripSummary } from './types';
import { useRegenerateInviteCode } from './use-trips';

/** How long the "Copied" confirmation stays visible. */
const COPIED_MS = 2000;

type Props = {
  trip: TripSummary;
  visible: boolean;
  onClose: () => void;
};

/** Small pop-up to invite people: the code (tap to copy), "Copy" and "Share". */
export function InviteSheet({ trip, visible, onClose }: Props) {
  const { t } = useTranslation();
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

  const regenerate = useRegenerateInviteCode();
  const newCode = async () => {
    const confirmed = await confirmDestructive({
      title: t('trip.newCodeTitle'),
      message: t('trip.newCodeBody'),
      confirmLabel: t('trip.newCodeConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) regenerate.mutate(trip.id, { onSuccess: () => haptics.success() });
  };

  const share = () =>
    void Share.share({
      message: t('trip.inviteMessage', { name: trip.name, code: trip.inviteCode }),
    });

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('trip.inviteTitle')}
      subtitle={trip.name}
    >
      <PressableScale
        haptic={false}
        accessibilityRole="button"
        accessibilityLabel={t('trip.copyCodeLabel', { code: trip.inviteCode.split('').join(' ') })}
        onPress={() => void copy()}
        style={[styles.codeTile, copied && styles.codeTileCopied]}
      >
        <Text variant="title" style={styles.code}>
          {trip.inviteCode}
        </Text>
        {copied ? (
          <View style={styles.copiedRow} accessibilityLiveRegion="polite">
            <Check size={sizes.icon.sm} color={colors.route} strokeWidth={2.5} />
            <Text variant="captionStrong" color={colors.route}>
              {t('trip.copied')}
            </Text>
          </View>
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

      {trip.myRole === 'owner' ? (
        <PressableScale
          haptic="select"
          accessibilityRole="button"
          onPress={() => void newCode()}
          style={styles.newCode}
        >
          <RefreshCw
            size={sizes.icon.sm}
            color={colors.textSecondary}
            strokeWidth={sizes.iconStroke}
          />
          <Text variant="caption">{t('trip.newCode')}</Text>
        </PressableScale>
      ) : null}
    </CenteredSheet>
  );
}

const styles = StyleSheet.create({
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
  newCode: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
  },
});
