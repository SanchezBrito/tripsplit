import { Check, Pencil, Reply, SendHorizontal, X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors, fonts, motion, radius, sizes, spacing, typography } from '@/theme';

type Props = {
  onSend: (text: string) => void;
  /** Ready-made phrases about money, one tap to send. */
  quickReplies?: string[];
  /** Answering a message: shown above the field, with a cancel button. */
  replyingTo?: { author: string; body: string } | null;
  onCancelReply?: () => void;
  /** Editing one of my messages: the field starts with its text. */
  editing?: { body: string } | null;
  onCancelEdit?: () => void;
};

const MAX_LENGTH = 500;

/** Text field + send button, with quick replies, and reply / edit banners. */
export function ChatComposer({
  onSend,
  quickReplies = [],
  replyingTo = null,
  onCancelReply,
  editing = null,
  onCancelEdit,
}: Props) {
  const { t } = useTranslation();
  // Editing starts with the message text (the screen remounts this with a new key).
  const [text, setText] = useState(editing?.body ?? '');
  const canSend = text.trim().length > 0;

  const send = (value: string) => {
    if (!value.trim()) return;
    haptics.tap();
    onSend(value.trim());
    setText('');
  };

  const banner = editing
    ? { icon: Pencil, title: t('chat.editing'), body: editing.body, cancel: onCancelEdit }
    : replyingTo
      ? {
          icon: Reply,
          title: t('chat.replyingTo', { name: replyingTo.author }),
          body: replyingTo.body,
          cancel: onCancelReply,
        }
      : null;

  return (
    <View style={styles.wrapper}>
      {banner ? (
        <Animated.View
          entering={FadeInDown.duration(motion.duration.base)}
          exiting={FadeOut.duration(motion.duration.fast)}
          style={styles.banner}
        >
          <banner.icon
            size={sizes.icon.sm}
            color={colors.accentText}
            strokeWidth={sizes.iconStroke}
          />
          <View style={styles.flex}>
            <Text variant="captionStrong" color={colors.accentText}>
              {banner.title}
            </Text>
            <Text variant="caption" numberOfLines={1}>
              {banner.body}
            </Text>
          </View>
          <PressableScale
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            hitSlop={spacing.sm}
            onPress={() => {
              if (editing) setText('');
              banner.cancel?.();
            }}
          >
            <X size={sizes.icon.sm} color={colors.textSecondary} strokeWidth={sizes.iconStroke} />
          </PressableScale>
        </Animated.View>
      ) : quickReplies.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.quickRow}
        >
          {quickReplies.map((reply) => (
            <PressableScale
              key={reply}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={t('chat.sendQuick', { text: reply })}
              onPress={() => send(reply)}
              style={styles.quick}
            >
              <Text variant="captionStrong">{reply}</Text>
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.bar}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          accessibilityLabel={t('chat.placeholder')}
          maxLength={MAX_LENGTH}
          multiline
          style={styles.input}
        />
        <PressableScale
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel={t(editing ? 'chat.saveEdit' : 'chat.send')}
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={() => send(text)}
          style={[styles.send, !canSend && styles.sendDisabled]}
        >
          {editing ? (
            <Check size={sizes.icon.md} color={colors.onAccent} strokeWidth={2.4} />
          ) : (
            <SendHorizontal size={sizes.icon.md} color={colors.onAccent} strokeWidth={2} />
          )}
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  flex: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  quickRow: { gap: spacing.sm },
  quick: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: sizes.touchTarget,
    maxHeight: sizes.touchTarget * 3,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    color: colors.textPrimary,
    fontFamily: fonts.bodyMedium,
    fontSize: typography.body.fontSize,
  },
  send: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
});
