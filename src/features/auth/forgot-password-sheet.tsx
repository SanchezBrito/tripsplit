import { Hash, KeyRound, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';
import { CenteredSheet } from '@/components/centered-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { haptics } from '@/lib/haptics';
import { colors, sizes } from '@/theme';

import { resetPasswordWithCode, sendPasswordReset, type AuthErrorKey } from './api';
import { emailSchema, newPasswordSchema, recoveryCodeSchema } from './schemas';

type Props = { visible: boolean; initialEmail: string; onClose: () => void };

/**
 * "Forgot password" in two steps, without leaving the app: ask for a code by email,
 * then type the code and the new password. Once saved you are signed in.
 */
export function ForgotPasswordSheet({ visible, initialEmail, onClose }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'auth.errors.invalidEmail');
      return;
    }
    setError(null);
    setBusy(true);
    const result = await sendPasswordReset(parsed.data);
    setBusy(false);
    if (!result.ok) {
      setError(result.errorKey);
      return;
    }
    setEmail(parsed.data);
    setStep('code');
  };

  const save = async () => {
    const parsedCode = recoveryCodeSchema.safeParse(code);
    const parsedPassword = newPasswordSchema.safeParse(password);
    if (!parsedCode.success || !parsedPassword.success) {
      const issue = !parsedCode.success ? parsedCode.error : parsedPassword.error;
      setError(issue?.issues[0]?.message ?? 'auth.errors.generic');
      return;
    }
    setError(null);
    setBusy(true);
    const result = await resetPasswordWithCode(email, parsedCode.data, parsedPassword.data);
    setBusy(false);
    if (!result.ok) {
      setError(result.errorKey);
      return;
    }
    // Signed in: the router leaves the sign-in screen by itself.
    haptics.success();
    onClose();
  };

  const message = error ? t(error as AuthErrorKey) : undefined;

  return (
    <CenteredSheet
      visible={visible}
      onClose={onClose}
      title={t('auth.forgot.title')}
      subtitle={
        step === 'email' ? t('auth.forgot.emailStep') : t('auth.forgot.codeStep', { email })
      }
    >
      {step === 'email' ? (
        <>
          <TextField
            label={t('auth.email')}
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => void send()}
            error={message}
          />
          <Button label={t('auth.forgot.send')} onPress={() => void send()} loading={busy} />
        </>
      ) : (
        <>
          <TextField
            label={t('auth.forgot.code')}
            icon={Hash}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={10}
          />
          <TextField
            label={t('account.newPassword')}
            icon={KeyRound}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={() => void save()}
            error={message}
          />
          <Button label={t('auth.forgot.save')} onPress={() => void save()} loading={busy} />
          <PressableScale
            haptic="select"
            accessibilityRole="button"
            onPress={() => {
              setStep('email');
              setError(null);
            }}
            style={styles.link}
          >
            <Text variant="captionStrong" color={colors.accentText}>
              {t('auth.forgot.resend')}
            </Text>
          </PressableScale>
        </>
      )}
    </CenteredSheet>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
