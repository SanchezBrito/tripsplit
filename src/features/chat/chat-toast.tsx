import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, radius, shadows, sizes, spacing } from '@/theme';

import { useChatState } from './chat-state';

/** How long a banner stays before sliding away on its own. */
const TOAST_MS = 4500;
const MAX_WIDTH = 520;

/** Banner at the top of the screen for a new chat message. Tap it to open that chat. */
export function ChatToast() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useChatState((state) => state.toast);
  const hideToast = useChatState((state) => state.hideToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  const author = toast.authorName || t('expenses.formerMember');
  const open = () => {
    hideToast();
    router.push({ pathname: '/trips/[id]/chat', params: { id: toast.tripId } });
  };

  return (
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + spacing.sm }]}>
      <Animated.View
        key={toast.id}
        entering={SlideInUp.springify().damping(18)}
        exiting={SlideOutUp}
      >
        <PressableScale
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityLabel={t('chat.toastLabel', {
            author,
            trip: toast.tripName,
            body: toast.body,
          })}
          onPress={open}
          style={styles.card}
        >
          <Avatar person={{ id: toast.authorId, name: author }} size="sm" />
          <View style={styles.text}>
            <Text variant="captionStrong" numberOfLines={1}>
              {toast.tripName ? `${author} · ${toast.tripName}` : author}
            </Text>
            <Text variant="body" numberOfLines={2}>
              {toast.body}
            </Text>
          </View>
          <PressableScale
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={spacing.sm}
            onPress={hideToast}
          >
            <X size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={sizes.iconStroke} />
          </PressableScale>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    boxShadow: shadows.glow,
  },
  text: { flex: 1, gap: 2 },
});
