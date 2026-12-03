import { Reply } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  useLongPressGesture,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import type { Person } from '@/features/trips/types';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, sizes, spacing } from '@/theme';

import type { ChatMessage } from './api';
import { groupReactions, QUICK_REACTION, type ChatColors, type Reaction } from './chat-themes';

type Props = {
  message: ChatMessage;
  author: Person;
  mine: boolean;
  me: string | undefined;
  /** First message of a group: shows the author's name and avatar. */
  showAuthor: boolean;
  time: string;
  /** The message this one answers, ready to show. */
  quoted: { author: string; body: string } | null;
  colors: ChatColors;
  onReact: (emoji: Reaction) => void;
  onOpenActions: () => void;
  onReply: () => void;
};

/** How far a swipe must go to reply (like Instagram, swipe right). */
const REPLY_DISTANCE = 56;
const MAX_SWIPE = 80;

/**
 * One chat message. Double tap: ❤️. Long press: actions (react, reply, edit, copy,
 * unsend). Swipe right: reply. Reactions sit under the bubble; tap yours to remove it.
 */
export function MessageBubble({
  message,
  author,
  mine,
  me,
  showAuthor,
  time,
  quoted,
  colors,
  onReact,
  onOpenActions,
  onReply,
}: Props) {
  const { t } = useTranslation();
  const pending = message.id.startsWith('pending-');
  const offset = useSharedValue(0);
  const reactions = groupReactions(message.reactions, me);

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    runOnJS: true,
    enabled: !pending,
    onActivate: () => {
      haptics.tap();
      onReact(QUICK_REACTION);
    },
  });
  const longPress = useLongPressGesture({
    minDuration: 350,
    runOnJS: true,
    enabled: !pending,
    onActivate: () => {
      haptics.select();
      onOpenActions();
    },
  });
  const swipe = usePanGesture({
    // Only a clear horizontal drag to the right; vertical scrolling keeps working.
    activeOffsetX: [-1000, 12],
    failOffsetY: [-12, 12],
    runOnJS: true,
    enabled: !pending,
    onUpdate: (event) => {
      offset.set(Math.max(0, Math.min(MAX_SWIPE, event.translationX)));
    },
    onDeactivate: () => {
      if (offset.get() >= REPLY_DISTANCE) {
        haptics.select();
        onReply();
      }
      offset.set(withSpring(0, motion.spring.press));
    },
  });
  const gestures = useSimultaneousGestures(swipe, useExclusiveGestures(doubleTap, longPress));

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  const replyHint = useAnimatedStyle(() => ({
    opacity: Math.min(1, offset.get() / REPLY_DISTANCE),
  }));

  return (
    <Animated.View
      entering={FadeInUp.duration(motion.duration.base)}
      style={[styles.row, mine && styles.rowMine, showAuthor && styles.groupStart]}
    >
      <Animated.View style={[styles.replyHint, replyHint]} pointerEvents="none">
        <Reply size={sizes.icon.md} color={colors.meta} strokeWidth={sizes.iconStroke} />
      </Animated.View>

      {!mine ? (
        <View style={styles.avatarSlot}>
          {showAuthor ? <Avatar person={author} size="sm" /> : null}
        </View>
      ) : null}

      <View style={[styles.column, mine && styles.columnMine]}>
        <GestureDetector gesture={gestures}>
          <Animated.View
            accessible
            accessibilityLabel={`${author.name}: ${message.body}. ${time}${message.editedAt ? `. ${t('chat.edited')}` : ''}`}
            accessibilityHint={t('chat.bubbleHint')}
            accessibilityActions={[
              { name: 'activate', label: t('chat.actions') },
              { name: 'longpress', label: t('chat.actions') },
            ]}
            onAccessibilityAction={() => onOpenActions()}
            style={[
              styles.bubble,
              mine ? styles.mine : styles.theirs,
              { backgroundColor: mine ? colors.mine : colors.theirs },
              pending && styles.pending,
              slide,
            ]}
          >
            {!mine && showAuthor ? (
              <Text variant="captionStrong" color={colors.onTheirs} style={styles.author}>
                {author.name}
              </Text>
            ) : null}

            {quoted ? (
              <View style={[styles.quote, { borderLeftColor: mine ? colors.onMine : colors.mine }]}>
                <Text variant="captionStrong" color={mine ? colors.onMine : colors.onTheirs}>
                  {quoted.author}
                </Text>
                <Text
                  variant="caption"
                  color={mine ? colors.onMine : colors.onTheirs}
                  numberOfLines={2}
                >
                  {quoted.body}
                </Text>
              </View>
            ) : null}

            <Text variant="body" color={mine ? colors.onMine : colors.onTheirs}>
              {message.body}
            </Text>
            <Text
              variant="caption"
              color={mine ? colors.onMine : colors.onTheirs}
              style={styles.time}
            >
              {message.editedAt ? `${t('chat.edited')} · ${time}` : time}
            </Text>
          </Animated.View>
        </GestureDetector>

        {reactions.length > 0 ? (
          <View style={[styles.reactions, mine && styles.reactionsMine]}>
            {reactions.map((reaction) => (
              <PressableScale
                key={reaction.emoji}
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel={t(reaction.mine ? 'chat.removeReaction' : 'chat.addReaction', {
                  emoji: reaction.emoji,
                  count: reaction.count,
                })}
                onPress={() => onReact(reaction.emoji)}
                style={[
                  styles.reaction,
                  { backgroundColor: colors.theirs },
                  reaction.mine && { borderColor: colors.mine },
                ]}
              >
                <Text variant="caption" color={colors.onTheirs}>
                  {reaction.count > 1 ? `${reaction.emoji} ${reaction.count}` : reaction.emoji}
                </Text>
              </PressableScale>
            ))}
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const MAX_BUBBLE_WIDTH = '80%';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  rowMine: { justifyContent: 'flex-end' },
  groupStart: { marginTop: spacing.md },
  replyHint: { position: 'absolute', left: 0, top: 0, bottom: 0, justifyContent: 'center' },
  avatarSlot: { width: sizes.avatar.sm },
  column: { maxWidth: MAX_BUBBLE_WIDTH, gap: 2, alignItems: 'flex-start' },
  columnMine: { alignItems: 'flex-end' },
  bubble: {
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  mine: { borderBottomRightRadius: radius.xs },
  theirs: {
    borderBottomLeftRadius: radius.xs,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  pending: { opacity: 0.6 },
  author: { marginBottom: 2 },
  quote: {
    gap: 1,
    marginBottom: spacing.xs,
    paddingLeft: spacing.sm,
    borderLeftWidth: 3,
    opacity: 0.85,
  },
  time: { alignSelf: 'flex-end', opacity: 0.75 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: -spacing.xs },
  reactionsMine: { justifyContent: 'flex-end' },
  reaction: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
});
