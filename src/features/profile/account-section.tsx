import {
  AtSign,
  Check,
  KeyRound,
  LogOut,
  Stamp,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { ListGroup } from '@/components/list-group';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { changePassword, deleteAccount, signOut } from '@/features/auth/api';
import { confirmDestructive, showMessage } from '@/lib/confirm';
import { useAuth } from '@/features/auth/auth-provider';
import { displayNameSchema, newPasswordSchema } from '@/features/auth/schemas';
import { haptics } from '@/lib/haptics';
import { colors, sizes, spacing } from '@/theme';

import { paypalUsernameSchema } from '@/features/expenses/paypal';

import { useSetPassportPublic } from '@/features/passport/ranking-api';

import { useProfile, useUpdateDisplayName, useUpdatePaypal } from './use-profile';

/** Settings > Account: my name, my password, and signing out. */
export function AccountSection() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { data: profile } = useProfile();
  const [nameOpen, setNameOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [paypalOpen, setPaypalOpen] = useState(false);
  const setPassportPublic = useSetPassportPublic();
  // While saving, show the new value; if it fails, the saved one comes back.
  const passportPublic = setPassportPublic.isPending
    ? setPassportPublic.variables
    : (profile?.passport_public ?? true);

  const removeAccount = async () => {
    const confirmed = await confirmDestructive({
      title: t('account.deleteTitle'),
      message: t('account.deleteBody'),
      confirmLabel: t('account.deleteConfirm'),
      cancelLabel: t('common.cancel'),
    });
    if (!confirmed) return;
    const result = await deleteAccount();
    if (!result.ok) showMessage(t('account.delete'), t(result.errorKey));
  };

  return (
    <>
      <ListGroup title={t('settings.account')}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('account.changeName')}
          onPress={() => setNameOpen(true)}
          style={styles.row}
        >
          <UserRound
            size={sizes.icon.md}
            color={colors.textPrimary}
            strokeWidth={sizes.iconStroke}
          />
          <View style={styles.flex}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {profile?.display_name ?? ''}
            </Text>
            <Text variant="caption" numberOfLines={1}>
              {session?.user.email}
            </Text>
          </View>
          <Text variant="label" color={colors.accentText}>
            {t('account.edit')}
          </Text>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          onPress={() => setPaypalOpen(true)}
          style={styles.row}
        >
          <Wallet size={sizes.icon.md} color={colors.textPrimary} strokeWidth={sizes.iconStroke} />
          <View style={styles.flex}>
            <Text variant="body">{t('paypal.title')}</Text>
            <Text variant="caption" numberOfLines={1}>
              {profile?.paypal_username
                ? `paypal.me/${profile.paypal_username}`
                : t('paypal.notSet')}
            </Text>
          </View>
        </PressableScale>
        <View style={styles.row}>
          <Stamp size={sizes.icon.md} color={colors.textPrimary} strokeWidth={sizes.iconStroke} />
          <View style={styles.flex}>
            <Text variant="body">{t('passport.ranking.setting')}</Text>
            <Text variant="caption">{t('passport.ranking.settingHint')}</Text>
          </View>
          <Switch
            value={passportPublic}
            onValueChange={(value) => {
              haptics.select();
              setPassportPublic.mutate(value, {
                onError: () =>
                  showMessage(
                    t('passport.ranking.saveErrorTitle'),
                    t('passport.ranking.saveError'),
                  ),
              });
            }}
            disabled={!profile}
            trackColor={{ true: colors.accent, false: colors.track }}
            accessibilityLabel={t('passport.ranking.setting')}
          />
        </View>
        <PressableScale
          accessibilityRole="button"
          onPress={() => setPasswordOpen(true)}
          style={styles.row}
        >
          <KeyRound
            size={sizes.icon.md}
            color={colors.textPrimary}
            strokeWidth={sizes.iconStroke}
          />
          <Text variant="body" style={styles.flex}>
            {t('account.changePassword')}
          </Text>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={styles.row}
        >
          <LogOut size={sizes.icon.md} color={colors.danger} strokeWidth={sizes.iconStroke} />
          <Text variant="bodyStrong" color={colors.danger}>
            {t('settings.signOut')}
          </Text>
        </PressableScale>
      </ListGroup>

      <PressableScale
        accessibilityRole="button"
        onPress={() => void removeAccount()}
        style={styles.deleteRow}
      >
        <Trash2 size={sizes.icon.sm} color={colors.danger} strokeWidth={sizes.iconStroke} />
        <Text variant="captionStrong" color={colors.danger}>
          {t('account.delete')}
        </Text>
      </PressableScale>

      <NameSheet
        key={`name-${nameOpen}`}
        visible={nameOpen}
        current={profile?.display_name ?? ''}
        onClose={() => setNameOpen(false)}
      />
      <PaypalSheet
        key={`paypal-${paypalOpen}`}
        visible={paypalOpen}
        current={profile?.paypal_username ?? ''}
        onClose={() => setPaypalOpen(false)}
      />
      <PasswordSheet
        key={`password-${passwordOpen}`}
        visible={passwordOpen}
        onClose={() => setPasswordOpen(false)}
      />
    </>
  );
}

/** My PayPal.me username: trip mates who owe me money get a "Pay with PayPal" button. */
function PaypalSheet({
  visible,
  current,
  onClose,
}: {
  visible: boolean;
  current: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const update = useUpdatePaypal();
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const parsed = paypalUsernameSchema.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'paypal.errors.invalid');
      return;
    }
    update.mutate(parsed.data === '' ? null : parsed.data, {
      onSuccess: () => {
        haptics.success();
        onClose();
      },
      onError: () => setError('trips.errors.generic'),
    });
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('paypal.title')}
      subtitle={t('paypal.hint')}
    >
      <TextField
        label={t('paypal.username')}
        icon={AtSign}
        value={value}
        onChangeText={setValue}
        placeholder="paypal.me/…"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
        error={error ? t(error as 'paypal.errors.invalid') : undefined}
      />
      <Button label={t('account.save')} icon={Check} onPress={save} loading={update.isPending} />
    </CenteredSheet>
  );
}

function NameSheet({
  visible,
  current,
  onClose,
}: {
  visible: boolean;
  current: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const update = useUpdateDisplayName();
  const [name, setName] = useState(current);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const parsed = displayNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'auth.errors.nameRequired');
      return;
    }
    update.mutate(parsed.data, {
      onSuccess: () => {
        haptics.success();
        onClose();
      },
      onError: () => setError('trips.errors.generic'),
    });
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('account.changeName')}
      subtitle={t('account.nameHint')}
    >
      <TextField
        label={t('auth.displayName')}
        icon={UserRound}
        value={name}
        onChangeText={setName}
        maxLength={50}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
        error={error ? t(error as 'auth.errors.nameRequired') : undefined}
      />
      <Button label={t('account.save')} icon={Check} onPress={save} loading={update.isPending} />
    </CenteredSheet>
  );
}

function PasswordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsed = newPasswordSchema.safeParse(password);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'auth.errors.passwordTooShort');
      return;
    }
    if (password !== repeat) {
      setError('account.passwordsDiffer');
      return;
    }
    setSaving(true);
    const result = await changePassword(parsed.data);
    setSaving(false);
    if (!result.ok) {
      setError(result.errorKey);
      return;
    }
    haptics.success();
    onClose();
  };

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('account.changePassword')}
      subtitle={t('account.passwordHint')}
    >
      <TextField
        label={t('account.newPassword')}
        icon={KeyRound}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label={t('account.repeatPassword')}
        icon={KeyRound}
        value={repeat}
        onChangeText={setRepeat}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        error={error ? t(error as 'account.passwordsDiffer') : undefined}
      />
      <Button label={t('account.save')} icon={Check} onPress={() => void save()} loading={saving} />
    </CenteredSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
  },
  row: {
    minHeight: sizes.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
