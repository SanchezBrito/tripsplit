import type { LucideIcon } from 'lucide-react-native';
import { Copy, Pencil, Reply, Undo2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { colors, radius, sizes, spacing } from '@/theme';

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
  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <CenteredSheet visible={message !== null} onClose={onClose}>
      {message ? (
        <Text variant="body" numberOfLines={3} style={styles.preview}>
          {message.body}
        </Text>
      ) : null}

      <View style={styles.reactions} accessibilityRole="radiogroup">
        {REACTIONS.map((emoji) => {
          const selected = emoji === myReaction;
          return (
            <PressableScale
              key={emoji}
              haptic="select"
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={emoji}
              onPress={run(() => onReact(emoji))}
              style={[styles.emoji, selected && styles.emojiOn]}
            >
              <Text variant="title">{emoji}</Text>
            </PressableScale>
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
    </CenteredSheet>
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
