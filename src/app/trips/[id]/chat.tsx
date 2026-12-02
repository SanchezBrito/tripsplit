import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { MessagesSquare } from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { ChatComposer } from '@/features/chat/chat-composer';
import { useChatState } from '@/features/chat/chat-state';
import { formatMessageTime, startsGroup } from '@/features/chat/format';
import { MessageBubble } from '@/features/chat/message-bubble';
import { useDeleteMessage, useMessages, useSendMessage } from '@/features/chat/use-chat';
import { TripError } from '@/features/trips/api';
import type { Person } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { confirmDestructive, showMessage } from '@/lib/confirm';
import { colors, screenPadding, sizes, spacing } from '@/theme';

export default function ChatScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { data: trip } = useTrip(id);
  const { data: messages, isPending } = useMessages(id);
  const send = useSendMessage(id);
  const remove = useDeleteMessage(id);
  const me = session?.user.id;
  const markRead = useChatState((state) => state.markRead);
  const setActiveTrip = useChatState((state) => state.setActiveTrip);

  // While this chat is on screen, new messages here don't need a banner.
  useFocusEffect(
    useCallback(() => {
      setActiveTrip(id);
      markRead(id);
      return () => {
        markRead(id);
        setActiveTrip(null);
      };
    }, [id, markRead, setActiveTrip]),
  );
  // Messages that arrive while it is open count as read.
  const newestId = messages?.[0]?.id;
  useEffect(() => {
    if (newestId) markRead(id);
  }, [newestId, id, markRead]);

  const people = new Map((trip?.members ?? []).map((member) => [member.id, member]));
  const author = (userId: string): Person =>
    people.get(userId) ?? { id: userId, name: t('expenses.formerMember') };
  // The list is drawn upside down (newest at the bottom); grouping needs oldest-first.
  const oldestFirst = [...(messages ?? [])].reverse();

  const onSend = (text: string) =>
    send.mutate(text, {
      onError: (error) =>
        showMessage(
          t('chat.title'),
          t(error instanceof TripError ? error.key : 'trips.errors.generic'),
        ),
    });

  const askDelete = async (messageId: string) => {
    const confirmed = await confirmDestructive({
      title: t('chat.deleteTitle'),
      message: t('chat.deleteBody'),
      confirmLabel: t('chat.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate(messageId);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <ScreenHeader
            title={t('chat.title')}
            dismiss="back"
            dismissLabel={t('trip.back')}
            onDismiss={() => router.back()}
          />
          {trip ? (
            <Text variant="caption" numberOfLines={1}>
              {trip.name} · {t('trip.people', { count: trip.members.length })}
            </Text>
          ) : null}
        </View>

        {isPending ? (
          <Skeleton>
            <View style={styles.loading}>
              <SkeletonBox width="60%" height={sizes.touchTarget} />
              <SkeletonBox width="45%" height={sizes.touchTarget} />
            </View>
          </Skeleton>
        ) : (
          <FlatList
            data={messages ?? []}
            inverted
            keyExtractor={(message) => message.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.empty}>
                <MessagesSquare
                  size={sizes.icon.lg}
                  color={colors.accentText}
                  strokeWidth={sizes.iconStroke}
                />
                <Text variant="body" color={colors.textSecondary} style={styles.center}>
                  {t('chat.empty')}
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const position = oldestFirst.length - 1 - index;
              const mine = item.userId === me;
              return (
                <MessageBubble
                  body={item.body}
                  time={formatMessageTime(item.createdAt, i18n.language)}
                  author={author(item.userId)}
                  mine={mine}
                  showAuthor={startsGroup(oldestFirst, position)}
                  pending={item.id.startsWith('pending-')}
                  onLongPress={
                    mine && !item.id.startsWith('pending-')
                      ? () => void askDelete(item.id)
                      : undefined
                  }
                />
              );
            }}
          />
        )}

        <View style={styles.composer}>
          <ChatComposer
            onSend={onSend}
            quickReplies={[
              t('chat.quick.budget'),
              t('chat.quick.paid'),
              t('chat.quick.next'),
              t('chat.quick.balances'),
            ]}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { paddingHorizontal: screenPadding, paddingTop: spacing.md, gap: spacing.xs },
  loading: { padding: screenPadding, gap: spacing.md },
  list: { flexGrow: 1, paddingHorizontal: screenPadding, paddingVertical: spacing.md },
  // The list is inverted, so "empty" content is flipped back by FlatList automatically.
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
  },
  center: { textAlign: 'center' },
  composer: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.glassBorder,
  },
});
