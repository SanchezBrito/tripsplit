import { router } from 'expo-router';
import { ChevronRight, MessagesSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/badge';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import type { TripSummary } from '@/features/trips/types';
import { colors, radius, sizes, spacing } from '@/theme';

import { formatMessageTime } from './format';
import { badgeLabel, useUnreadCount } from './unread';
import { useMessages } from './use-chat';

const PREVIEW_COUNT = 2;

/** Last messages of the trip chat on the trip screen; tapping opens the full chat. */
export function ChatPreview({ trip }: { trip: TripSummary }) {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { data: messages } = useMessages(trip.id);
  const { data: unread = 0 } = useUnreadCount(trip.id);
  const latest = (messages ?? []).slice(0, PREVIEW_COUNT).reverse();
  const names = new Map(trip.members.map((member) => [member.id, member.name]));
  const open = () => router.push({ pathname: '/trips/[id]/chat', params: { id: trip.id } });

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('chat.open')}
      onPress={open}
      style={styles.card}
    >
      <View style={styles.header}>
        <MessagesSquare
          size={sizes.icon.md}
          color={colors.accentText}
          strokeWidth={sizes.iconStroke}
        />
        <Text variant="headline" style={styles.flex}>
          {t('chat.title')}
        </Text>
        {unread > 0 ? (
          <Badge
            label={badgeLabel(unread)}
            accessibilityLabel={t('chat.unread', { count: unread })}
          />
        ) : null}
        <ChevronRight
          size={sizes.icon.md}
          color={colors.textSecondary}
          strokeWidth={sizes.iconStroke}
        />
      </View>

      {latest.length === 0 ? (
        <Text variant="body" color={colors.textSecondary}>
          {t('chat.previewEmpty')}
        </Text>
      ) : (
        latest.map((message) => {
          const name =
            message.userId === session?.user.id
              ? t('trip.you')
              : (names.get(message.userId) ?? t('expenses.formerMember'));
          return (
            <View key={message.id} style={styles.line}>
              <Text variant="body" numberOfLines={1} style={styles.flex}>
                <Text variant="bodyStrong">{name}: </Text>
                {message.body}
              </Text>
              <Text variant="caption">{formatMessageTime(message.createdAt, i18n.language)}</Text>
            </View>
          );
        })
      )}

      <View style={styles.fakeInput}>
        <Text variant="body" color={colors.textSecondary}>
          {t('chat.placeholder')}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fakeInput: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
});
