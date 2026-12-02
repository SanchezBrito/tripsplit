import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, sizes, spacing } from '@/theme';

import type { TripSummary } from './types';

/** How long the "Copied" confirmation stays visible. */
const COPIED_MS = 2000;

/** The trip's invite code: tap it (or "Copy") to put it on the clipboard, or share the message. */
export function InviteCard({ trip }: { trip: TripSummary }) {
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

  const share = () =>
    void Share.share({
      message: t('trip.inviteMessage', { name: trip.name, code: trip.inviteCode }),
    });

  return (
    <View style={styles.panel}>
      <Text variant="captionStrong" color={colors.textSecondary}>
        {t('trip.invite')}
      </Text>

      <PressableScale
        haptic={false}
        accessibilityRole="button"
        accessibilityLabel={t('trip.copyCodeLabel', { code: trip.inviteCode.split('').join(' ') })}
        onPress={() => void copy()}
        style={[styles.codeTile, copied && styles.codeTileCopied]}
      >
        <Text variant="display" style={styles.code} numberOfLines={1} adjustsFontSizeToFit>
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
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  codeTile: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
  },
  codeTileCopied: { borderStyle: 'solid', borderColor: colors.route },
  code: { letterSpacing: 4 },
  copiedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
