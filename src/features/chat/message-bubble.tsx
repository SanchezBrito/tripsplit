import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import type { Person } from '@/features/trips/types';
import { colors, motion, radius, sizes, spacing } from '@/theme';

type Props = {
  body: string;
  time: string;
  author: Person;
  mine: boolean;
  /** First message of a group: shows the author's name and avatar. */
  showAuthor: boolean;
  pending?: boolean;
  onLongPress?: () => void;
};

/** One chat message. Mine go on the right in the accent color; the others on the left. */
export function MessageBubble({
  body,
  time,
  author,
  mine,
  showAuthor,
  pending,
  onLongPress,
}: Props) {
  return (
    <Animated.View
      entering={FadeInUp.duration(motion.duration.base)}
      style={[styles.row, mine ? styles.rowMine : null, showAuthor ? styles.groupStart : null]}
    >
      {!mine ? (
        <View style={styles.avatarSlot}>
          {showAuthor ? <Avatar person={author} size="sm" /> : null}
        </View>
      ) : null}
      <PressableScale
        haptic={false}
        disabled={!onLongPress}
        onLongPress={onLongPress}
        accessibilityLabel={`${author.name}: ${body}. ${time}`}
        style={[styles.bubble, mine ? styles.mine : styles.theirs, pending ? styles.pending : null]}
      >
        {!mine && showAuthor ? (
          <Text variant="captionStrong" color={colors.accentText}>
            {author.name}
          </Text>
        ) : null}
        <Text variant="body" color={mine ? colors.onAccent : colors.textPrimary} selectable>
          {body}
        </Text>
        <Text
          variant="caption"
          color={mine ? colors.onAccent : colors.textSecondary}
          style={styles.time}
        >
          {time}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

const MAX_BUBBLE_WIDTH = '80%';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  rowMine: { justifyContent: 'flex-end' },
  groupStart: { marginTop: spacing.md },
  avatarSlot: { width: sizes.avatar.sm },
  bubble: {
    maxWidth: MAX_BUBBLE_WIDTH,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  mine: { backgroundColor: colors.accent, borderBottomRightRadius: radius.xs },
  theirs: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderBottomLeftRadius: radius.xs,
  },
  pending: { opacity: 0.6 },
  time: { alignSelf: 'flex-end', opacity: 0.75 },
});
