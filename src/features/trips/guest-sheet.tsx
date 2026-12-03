import { Check, Link2, UserMinus, UserPlus, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { displayNameSchema } from '@/features/auth/schemas';
import { confirmAction, confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { colors, radius, sizes, spacing } from '@/theme';

import { TripError } from './api';
import type { TripMember, TripSummary } from './types';
import { useAddGuest, useClaimGuest, useRemoveMember, useRenameGuest } from './use-trips';

/** i18n key of what went wrong: a bad name, or the server's answer. */
function errorKey(caught: unknown): string {
  return caught instanceof TripError ? caught.key : 'trips.errors.generic';
}

/** Name field shared by "add" and "rename": validated with the same rules as account names. */
function useGuestName(initial: string) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const validate = (): string | null => {
    const parsed = displayNameSchema.safeParse(name);
    if (parsed.success) return parsed.data;
    setError(parsed.error.issues[0]?.message ?? 'auth.errors.nameRequired');
    return null;
  };
  return { name, setName, error, setError, validate };
}

/** Any member adds someone who has no account (or doesn't want one) by name. */
export function AddGuestSheet({
  trip,
  visible,
  onClose,
}: {
  trip: TripSummary;
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const add = useAddGuest();
  const field = useGuestName('');

  const save = async () => {
    const name = field.validate();
    if (!name) return;
    try {
      await add.mutateAsync({ tripId: trip.id, name });
      haptics.success();
      onClose();
    } catch (caught) {
      field.setError(errorKey(caught));
    }
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('guests.addTitle')}
      subtitle={t('guests.addHint')}
    >
      <TextField
        label={t('guests.name')}
        icon={UserRound}
        value={field.name}
        onChangeText={field.setName}
        maxLength={50}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        error={field.error ? t(field.error as 'auth.errors.nameRequired') : undefined}
      />
      <Button
        label={t('guests.add')}
        icon={UserPlus}
        onPress={() => void save()}
        loading={add.isPending}
      />
    </CenteredSheet>
  );
}

/** A guest's options: fix the name, "that's me", or (organiser) remove. */
export function GuestSheet({
  trip,
  guest,
  visible,
  onClose,
}: {
  trip: TripSummary;
  guest: TripMember;
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const rename = useRenameGuest();
  const claim = useClaimGuest();
  const remove = useRemoveMember();
  const field = useGuestName(guest.name);

  const save = async () => {
    const name = field.validate();
    if (!name) return;
    try {
      await rename.mutateAsync({ guestId: guest.id, name });
      haptics.success();
      onClose();
    } catch (caught) {
      field.setError(errorKey(caught));
    }
  };

  const claimIt = async () => {
    const confirmed = await confirmAction({
      title: t('guests.claimTitle', { name: guest.name }),
      message: t('guests.claimBody'),
      confirmLabel: t('guests.claimConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    try {
      await claim.mutateAsync(guest.id);
      haptics.success();
      onClose();
    } catch (caught) {
      field.setError(errorKey(caught));
    }
  };

  const removeIt = async () => {
    const confirmed = await confirmDestructive({
      title: t('trip.removeTitle', { name: guest.name }),
      message: t('guests.removeBody'),
      confirmLabel: t('trip.removeConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    remove.mutate({ tripId: trip.id, userId: guest.id }, { onSuccess: onClose });
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={guest.name}
      subtitle={t('guests.guestHint')}
    >
      <TextField
        label={t('guests.name')}
        icon={UserRound}
        value={field.name}
        onChangeText={field.setName}
        maxLength={50}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        error={field.error ? t(field.error as 'auth.errors.nameRequired') : undefined}
      />
      <Button
        label={t('account.save')}
        icon={Check}
        onPress={() => void save()}
        loading={rename.isPending}
      />
      <Button
        label={t('guests.claim')}
        icon={Link2}
        variant="glass"
        onPress={() => void claimIt()}
        loading={claim.isPending}
      />
      {trip.myRole === 'owner' ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => void removeIt()}
          style={styles.remove}
        >
          <UserMinus size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="label" color={colors.danger}>
            {t('trip.removeMember', { name: guest.name })}
          </Text>
        </PressableScale>
      ) : null}
    </CenteredSheet>
  );
}

/**
 * Shown right after joining a trip that has guests: "Are you one of them?". Picking one
 * moves that guest's expenses to the new account.
 */
export function ClaimGuestSheet({
  guests,
  visible,
  onClose,
}: {
  guests: TripMember[];
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const claim = useClaimGuest();
  const [error, setError] = useState<string | null>(null);

  const pick = async (guest: TripMember) => {
    setError(null);
    try {
      await claim.mutateAsync(guest.id);
      haptics.success();
      onClose();
    } catch (caught) {
      setError(errorKey(caught));
    }
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('guests.whoTitle')}
      subtitle={t('guests.whoHint')}
      scroll
    >
      <View style={styles.list}>
        {guests.map((guest) => (
          <PressableScale
            key={guest.id}
            accessibilityRole="button"
            accessibilityLabel={t('guests.imGuest', { name: guest.name })}
            disabled={claim.isPending}
            onPress={() => void pick(guest)}
            style={styles.option}
          >
            <Avatar person={guest} size="sm" />
            <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
              {guest.name}
            </Text>
            <Link2
              size={sizes.icon.sm}
              color={colors.textSecondary}
              strokeWidth={sizes.iconStroke}
            />
          </PressableScale>
        ))}
      </View>
      {error ? (
        <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {t(error as 'trips.errors.generic')}
        </Text>
      ) : null}
      <Button label={t('guests.noneOfThem')} variant="glass" onPress={onClose} />
    </CenteredSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: spacing.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.glass,
  },
  remove: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
});
