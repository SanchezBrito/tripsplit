import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, MessagesSquare, Palette } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { AvatarStack } from '@/components/avatar';
import { Skeleton, SkeletonBox } from '@/components/skeleton';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import type { ChatMessage } from '@/features/chat/api';
import { ChatComposer } from '@/features/chat/chat-composer';
import { useChatState } from '@/features/chat/chat-state';
import { ChatThemeSheet } from '@/features/chat/chat-theme-sheet';
import { chatColors } from '@/features/chat/chat-themes';
import { formatMessageTime, startsGroup } from '@/features/chat/format';
import { MessageActions } from '@/features/chat/message-actions';
import { MessageBubble } from '@/features/chat/message-bubble';
import {
  useChatTheme,
  useDeleteMessage,
  useEditMessage,
  useMessages,
  useReact,
  useSendMessage,
  useSetChatTheme,
} from '@/features/chat/use-chat';
import { TripError } from '@/features/trips/api';
import type { Person } from '@/features/trips/types';
import { useTrip } from '@/features/trips/use-trips';
import { confirmDestructive, showMessage } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, screenPadding, sizes, spacing } from '@/theme';

export default function ChatScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;
  const { data: trip } = useTrip(id);
  const { data: messages, isPending } = useMessages(id);
  const { data: themeKey = 'classic' } = useChatTheme(id);
  const send = useSendMessage(id);
  const edit = useEditMessage(id);
  const remove = useDeleteMessage(id);
  const react = useReact(id);
  const setTheme = useSetChatTheme(id);
  const markRead = useChatState((state) => state.markRead);
  const setActiveTrip = useChatState((state) => state.setActiveTrip);

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [actionsFor, setActionsFor] = useState<ChatMessage | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);

  const palette = chatColors(themeKey, colors);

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
  const nameOf = (userId: string) => (userId === me ? t('trip.you') : author(userId).name);
  const byId = new Map((messages ?? []).map((message) => [message.id, message]));
  const quoteOf = (message: ChatMessage | null) =>
    message ? { author: nameOf(message.userId), body: message.body } : null;
  // The list is drawn upside down (newest at the bottom); grouping needs oldest-first.
  const oldestFirst = [...(messages ?? [])].reverse();

  const fail = (error: unknown) =>
    showMessage(
      t('chat.title'),
      t(error instanceof TripError ? error.key : 'trips.errors.generic'),
    );

  const onSend = (text: string) => {
    if (editing) {
      edit.mutate({ id: editing.id, body: text }, { onError: fail });
      setEditing(null);
      return;
    }
    send.mutate({ body: text, replyTo: replyTo?.id ?? null }, { onError: fail });
    setReplyTo(null);
  };

  const unsend = async (message: ChatMessage) => {
    const confirmed = await confirmDestructive({
      title: t('chat.deleteTitle'),
      message: t('chat.deleteBody'),
      confirmLabel: t('chat.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate(message.id, { onError: fail });
  };

  const myReactionTo = (message: ChatMessage | null) =>
    message?.reactions.find((reaction) => reaction.userId === me)?.emoji ?? null;

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: palette.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Slim bar: back, who is in the group, and the chat theme. */}
        <View style={styles.bar}>
          <IconButton
            icon={ChevronLeft}
            accessibilityLabel={t('trip.back')}
            onPress={() => router.back()}
          />
          <View style={styles.barTitle} accessible accessibilityRole="header">
            {trip ? <AvatarStack people={trip.members} /> : null}
            <View style={styles.flexShrink}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {trip?.name ?? t('chat.title')}
              </Text>
              {trip ? (
                <Text variant="caption" numberOfLines={1}>
                  {trip.members.map((member) => nameOf(member.id)).join(', ')}
                </Text>
              ) : null}
            </View>
          </View>
          <IconButton
            icon={Palette}
            accessibilityLabel={t('chat.themeTitle')}
            onPress={() => setThemeOpen(true)}
          />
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
                  color={palette.meta}
                  strokeWidth={sizes.iconStroke}
                />
                <Text variant="body" color={palette.meta} style={styles.center}>
                  {t('chat.empty')}
                </Text>
              </View>
            }
            renderItem={({ item, index }) => (
              <MessageBubble
                message={item}
                author={author(item.userId)}
                mine={item.userId === me}
                me={me}
                showAuthor={startsGroup(oldestFirst, oldestFirst.length - 1 - index)}
                time={formatMessageTime(item.createdAt, i18n.language)}
                quoted={quoteOf(item.replyTo ? (byId.get(item.replyTo) ?? null) : null)}
                colors={palette}
                onReact={(emoji) => react.mutate({ message: item, emoji }, { onError: fail })}
                onOpenActions={() => setActionsFor(item)}
                onReply={() => {
                  setEditing(null);
                  setReplyTo(item);
                }}
              />
            )}
          />
        )}

        <View style={styles.composer}>
          <ChatComposer
            key={editing?.id ?? 'new'}
            onSend={onSend}
            replyingTo={quoteOf(replyTo)}
            onCancelReply={() => setReplyTo(null)}
            editing={editing ? { body: editing.body } : null}
            onCancelEdit={() => setEditing(null)}
          />
        </View>
      </KeyboardAvoidingView>

      <MessageActions
        message={actionsFor}
        mine={actionsFor?.userId === me}
        myReaction={myReactionTo(actionsFor)}
        onClose={() => setActionsFor(null)}
        onReact={(emoji) => {
          if (actionsFor) react.mutate({ message: actionsFor, emoji }, { onError: fail });
        }}
        onReply={() => {
          setEditing(null);
          setReplyTo(actionsFor);
        }}
        onEdit={() => {
          setReplyTo(null);
          setEditing(actionsFor);
        }}
        onCopy={() => {
          if (!actionsFor) return;
          void Clipboard.setStringAsync(actionsFor.body);
          haptics.success();
        }}
        onUnsend={() => {
          if (actionsFor) void unsend(actionsFor);
        }}
      />

      <ChatThemeSheet
        visible={themeOpen}
        current={themeKey}
        onClose={() => setThemeOpen(false)}
        onPick={(theme) => {
          setTheme.mutate(theme, { onError: fail });
          setThemeOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  barTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flexShrink: { flexShrink: 1 },
  loading: { padding: screenPadding, gap: spacing.md },
  list: { flexGrow: 1, paddingHorizontal: screenPadding, paddingVertical: spacing.md },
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
    backgroundColor: colors.background,
  },
});
