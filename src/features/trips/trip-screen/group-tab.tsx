import { router } from 'expo-router';
import { Crown, LogOut, Pencil, UserMinus, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-provider';
import { CompleteTripButton } from '@/features/history/complete-trip';
import { AddGuestSheet, GuestSheet } from '@/features/trips/guest-sheet';
import type { TripMember, TripSummary } from '@/features/trips/types';
import { useLeaveTrip, useRemoveMember, useTransferOwnership } from '@/features/trips/use-trips';
import { confirmAction, confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, radius, sizes, spacing } from '@/theme';

/** "Group" tab: who is in the trip, inviting, guests, and closing the trip. */
export function GroupTab({ trip, onInvite }: { trip: TripSummary; onInvite: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <Button label={t('trip.inviteTitle')} icon={UserPlus} onPress={onInvite} />
      <PeopleSection trip={trip} />
      <CompleteTripButton trip={trip} />
    </>
  );
}

function PeopleSection({ trip }: { trip: TripSummary }) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const leaveTrip = useLeaveTrip();
  const remove = useRemoveMember();
  const transfer = useTransferOwnership();
  const [addOpen, setAddOpen] = useState(false);
  const [guest, setGuest] = useState<TripMember | null>(null);

  const makeOwner = async (member: { id: string; name: string }) => {
    const confirmed = await confirmAction({
      title: t('trip.makeOwnerTitle', { name: member.name }),
      message: t('trip.makeOwnerBody'),
      confirmLabel: t('trip.makeOwnerConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) {
      transfer.mutate(
        { tripId: trip.id, userId: member.id },
        { onSuccess: () => haptics.success() },
      );
    }
  };

  const removeMember = async (member: { id: string; name: string }) => {
    const confirmed = await confirmDestructive({
      title: t('trip.removeTitle', { name: member.name }),
      message: t('trip.removeBody'),
      confirmLabel: t('trip.removeConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (confirmed) remove.mutate({ tripId: trip.id, userId: member.id });
  };

  const leave = async () => {
    const confirmed = await confirmDestructive({
      title: t('trip.leaveTitle', { name: trip.name }),
      message: t('trip.leaveBody'),
      confirmLabel: t('trip.leaveConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    await leaveTrip.mutateAsync(trip.id);
    router.dismissTo('/');
  };

  return (
    <>
      <ListGroup title={t('trip.members')}>
        {trip.members.map((member) => {
          const isMe = member.id === session?.user.id;
          return (
            <View key={member.id} style={styles.row}>
              <Avatar person={member} size="sm" />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {isMe ? `${member.name} (${t('trip.you')})` : member.name}
                </Text>
                {member.isGuest ? <Text variant="caption">{t('guests.noAccount')}</Text> : null}
              </View>
              {member.isGuest ? (
                <IconButton
                  icon={Pencil}
                  accessibilityLabel={t('guests.edit', { name: member.name })}
                  onPress={() => setGuest(member)}
                />
              ) : member.role === 'owner' ? (
                <View style={styles.tag}>
                  <Text variant="captionStrong" color={colors.route}>
                    {t('trip.owner')}
                  </Text>
                </View>
              ) : trip.myRole === 'owner' ? (
                <View style={styles.memberActions}>
                  <IconButton
                    icon={Crown}
                    accessibilityLabel={t('trip.makeOwner', { name: member.name })}
                    onPress={() => void makeOwner(member)}
                  />
                  <IconButton
                    icon={UserMinus}
                    accessibilityLabel={t('trip.removeMember', { name: member.name })}
                    onPress={() => void removeMember(member)}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
        <PressableScale
          accessibilityRole="button"
          onPress={() => setAddOpen(true)}
          style={styles.row}
        >
          <View style={styles.addIcon}>
            <UserPlus
              size={sizes.icon.md}
              color={colors.accentText}
              strokeWidth={sizes.iconStroke}
            />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong" color={colors.accentText}>
              {t('guests.addRow')}
            </Text>
            <Text variant="caption">{t('guests.addRowHint')}</Text>
          </View>
        </PressableScale>
      </ListGroup>

      <AddGuestSheet
        key={`add-${String(addOpen)}`}
        trip={trip}
        visible={addOpen}
        onClose={() => setAddOpen(false)}
      />
      {guest ? (
        <GuestSheet
          key={guest.id}
          trip={trip}
          guest={guest}
          visible
          onClose={() => setGuest(null)}
        />
      ) : null}

      {trip.myRole === 'member' ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void leave()}
          style={styles.leave}
        >
          <LogOut size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('trip.leave')}
          </Text>
        </PressableScale>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  amounts: { alignItems: 'flex-end' },
  blockProgress: { marginTop: spacing.xs },
  memberActions: { flexDirection: 'row', gap: spacing.xs },
  addIcon: {
    width: sizes.avatar.sm,
    height: sizes.avatar.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.accentText,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.row,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconCircle: {
    width: sizes.touchTarget - spacing.sm,
    height: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.glassPressed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCircle: { backgroundColor: colors.accent },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.route,
  },
  leave: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
