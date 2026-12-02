import type { LucideIcon } from 'lucide-react-native';
import { Copy, Pencil, Reply, Undo2 } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, onPhoto, radius, sizes, spacing } from '@/theme';

import type { ChatMessage } from './api';
import { REACTIONS, type Reaction } from './chat-themes';

type Props = {
  message: ChatMessage | null;
  mine: boolean;
  /** My current reaction to this message, highlighted. */
  myReaction: Reaction | null;
  onClose: () => void;
  onReact: (emoji: Reaction) => void;
  onReply: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onUnsend: () => void;
};

const SHEET_MAX_WIDTH = 440;

/** Long-press menu of a message: a row of reactions, then the actions. */
export function MessageActions({
  message,
  mine,
  myReaction,
  onClose,
  onReact,
  onReply,
  onEdit,
  onCopy,
  onUnsend,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Modal visible={message !== null} transparent animationType="fade" onRequestClose={onClose}>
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
          {message ? (
            <Text variant="body" numberOfLines={3} style={styles.preview}>
              {message.body}
            </Text>
          ) : null}

          <View style={styles.reactions} accessibilityRole="radiogroup">
            {REACTIONS.map((emoji, index) => {
              const selected = emoji === myReaction;
              return (
                <Animated.View key={emoji} entering={ZoomIn.delay(index * 25).springify()}>
                  <PressableScale
                    haptic="select"
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={emoji}
                    onPress={run(() => onReact(emoji))}
                    style={[styles.emoji, selected && styles.emojiOn]}
                  >
                    <Text variant="title">{emoji}</Text>
                  </PressableScale>
                </Animated.View>
              );
            })}
          </View>

          <View style={styles.actions}>
            <Action icon={Reply} label={t('chat.reply')} onPress={run(onReply)} />
            {mine ? <Action icon={Pencil} label={t('chat.edit')} onPress={run(onEdit)} /> : null}
            <Action icon={Copy} label={t('chat.copy')} onPress={run(onCopy)} />
            {mine ? (
              <Action icon={Undo2} label={t('chat.unsend')} onPress={run(onUnsend)} danger />
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Action({
  icon: Icon,
  label,
  onPress,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const tint = danger ? colors.danger : colors.textPrimary;
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Icon size={sizes.icon.md} color={tint} strokeWidth={sizes.iconStroke} />
      <Text variant="bodyStrong" color={tint}>
        {label}
      </Text>
    </PressableScale>
  );
}

const EMOJI_SIZE = 40;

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
  preview: { opacity: 0.8 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  emoji: {
    width: EMOJI_SIZE,
    height: EMOJI_SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOn: { backgroundColor: colors.glassPressed },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.glassBorder,
    paddingTop: spacing.sm,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.touchTarget,
  },
});
