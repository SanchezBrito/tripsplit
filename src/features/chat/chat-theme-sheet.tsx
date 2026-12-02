import { Check, X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, onPhoto, radius, sizes, spacing } from '@/theme';

import { CHAT_THEME_KEYS, chatColors, type ChatThemeKey } from './chat-themes';

type Props = {
  visible: boolean;
  current: ChatThemeKey;
  onPick: (theme: ChatThemeKey) => void;
  onClose: () => void;
};

const SHEET_MAX_WIDTH = 440;

/** Pick the chat theme of the trip: everyone in the trip sees the change. */
export function ChatThemeSheet({ visible, current, onPick, onClose }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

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
        <Animated.View entering={SlideInDown.springify().damping(20)} style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.flex}>
              <Text variant="headline">{t('chat.themeTitle')}</Text>
              <Text variant="caption">{t('chat.themeHint')}</Text>
            </View>
            <IconButton icon={X} accessibilityLabel={t('common.close')} onPress={onClose} />
          </View>

          <View style={styles.grid} accessibilityRole="radiogroup">
            {CHAT_THEME_KEYS.map((key) => {
              const palette = chatColors(key, colors);
              const selected = key === current;
              return (
                <PressableScale
                  key={key}
                  haptic="select"
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={t(`chat.themes.${key}`)}
                  onPress={() => onPick(key)}
                  style={[
                    styles.tile,
                    { backgroundColor: palette.background },
                    selected && styles.tileOn,
                  ]}
                >
                  <View style={[styles.bubbleTheirs, { backgroundColor: palette.theirs }]} />
                  <View style={[styles.bubbleMine, { backgroundColor: palette.mine }]}>
                    {selected ? (
                      <Check size={sizes.icon.sm} color={palette.onMine} strokeWidth={2.5} />
                    ) : null}
                  </View>
                  <Text variant="captionStrong" color={palette.meta} numberOfLines={1}>
                    {t(`chat.themes.${key}`)}
                  </Text>
                </PressableScale>
              );
            })}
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '23%',
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.glassBorder,
  },
  tileOn: { borderColor: colors.accent },
  bubbleTheirs: { width: '70%', height: 12, borderRadius: radius.full },
  bubbleMine: {
    alignSelf: 'flex-end',
    width: '70%',
    height: 18,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
