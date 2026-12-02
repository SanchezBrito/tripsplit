import { SendHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { haptics } from '@/lib/haptics';
import { colors, fonts, radius, sizes, spacing, typography } from '@/theme';

type Props = {
  onSend: (text: string) => void;
  /** Ready-made phrases about money, one tap to send. */
  quickReplies?: string[];
  autoFocus?: boolean;
};

const MAX_LENGTH = 500;

/** Text field + send button, with quick replies above it. */
export function ChatComposer({ onSend, quickReplies = [], autoFocus = false }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const canSend = text.trim().length > 0;

  const send = (value: string) => {
    if (!value.trim()) return;
    haptics.tap();
    onSend(value.trim());
    setText('');
  };

  return (
    <View style={styles.wrapper}>
      {quickReplies.length > 0 ? (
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
          autoFocus={autoFocus}
          style={styles.input}
        />
        <PressableScale
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel={t('chat.send')}
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={() => send(text)}
          style={[styles.send, !canSend && styles.sendDisabled]}
        >
          <SendHorizontal size={sizes.icon.md} color={colors.onAccent} strokeWidth={2} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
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
