import { useMutationState } from '@tanstack/react-query';
import { CloudOff, CloudUpload } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { mutationKeys, useIsOnline } from '@/lib/query-client';
import { colors, radius, sizes, spacing } from '@/theme';

const MAX_WIDTH = 520;

/**
 * Small pill at the bottom of every screen while there is no connection, or while
 * expenses saved offline are still being sent. Not tappable: it only informs.
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const online = useIsOnline();
  const waiting = useMutationState({
    filters: { mutationKey: mutationKeys.saveExpense, status: 'pending' },
  }).length;

  if (online && waiting === 0) return null;

  const Icon = online ? CloudUpload : CloudOff;
  const message = online
    ? t('offline.sending', { count: waiting })
    : waiting > 0
      ? t('offline.waiting', { count: waiting })
      : t('offline.noConnection');

  return (
    <View pointerEvents="none" style={[styles.layer, { bottom: insets.bottom + spacing.md }]}>
      <Animated.View
        entering={FadeInDown}
        exiting={FadeOutDown}
        style={styles.pill}
        accessibilityLiveRegion="polite"
        accessible
        accessibilityLabel={message}
      >
        <Icon size={sizes.icon.sm} color={colors.textPrimary} strokeWidth={sizes.iconStroke} />
        <Text variant="captionStrong" style={styles.text}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center' },
  pill: {
    maxWidth: MAX_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.surface,
  },
  text: { flexShrink: 1 },
});
