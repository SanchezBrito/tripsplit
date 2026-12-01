import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { signIn, signUp, type AuthErrorKey } from '@/features/auth/api';
import { fieldErrors, signInSchema, signUpSchema } from '@/features/auth/schemas';
import { haptics } from '@/lib/haptics';
import { colors, motion, radius, screenPadding, shadows, sizes, spacing } from '@/theme';

type Mode = 'signIn' | 'signUp';
type Errors = Partial<Record<'displayName' | 'email' | 'password' | 'form', string>>;

export default function SignInScreen() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('signIn');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignUp = mode === 'signUp';
  // Error values are i18n keys produced by the Zod schemas and the auth API.
  const translate = (key: string | undefined) => (key ? t(key as AuthErrorKey) : undefined);

  const submit = async () => {
    setNotice(null);
    const parsed = isSignUp
      ? signUpSchema.safeParse({ displayName, email, password })
      : signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    const result = isSignUp
      ? await signUp(parsed.data as Parameters<typeof signUp>[0])
      : await signIn(parsed.data);
    setSubmitting(false);

    if (!result.ok) {
      setErrors({ form: result.errorKey });
      return;
    }
    haptics.success();
    // On success the auth listener updates the session and the router leaves this screen.
    if (result.needsEmailConfirmation) {
      setNotice(t('auth.checkEmail', { email: parsed.data.email }));
      setMode('signIn');
      setPassword('');
    }
  };

  const switchMode = () => {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setErrors({});
    setNotice(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={styles.hero}>
            <View style={styles.planet} importantForAccessibility="no-hide-descendants">
              <View style={styles.light} />
            </View>
            <Text variant="display" accessibilityRole="header">
              {t('common.appName')}
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              {t('auth.tagline')}
            </Text>
          </Animated.View>

          <Animated.View
            key={mode}
            entering={FadeInDown.duration(motion.duration.base)}
            style={styles.form}
          >
            <Text variant="title">{t(isSignUp ? 'auth.signUpTitle' : 'auth.signInTitle')}</Text>

            {isSignUp ? (
              <TextField
                label={t('auth.displayName')}
                value={displayName}
                onChangeText={setDisplayName}
                autoComplete="name"
                textContentType="name"
                maxLength={50}
                error={translate(errors.displayName)}
              />
            ) : null}
            <TextField
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              error={translate(errors.email)}
            />
            <TextField
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              textContentType={isSignUp ? 'newPassword' : 'password'}
              onSubmitEditing={submit}
              error={translate(errors.password)}
            />

            {errors.form ? (
              <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
                {translate(errors.form)}
              </Text>
            ) : null}
            {notice ? (
              <Text variant="body" color={colors.route} accessibilityLiveRegion="polite">
                {notice}
              </Text>
            ) : null}

            <Button
              label={t(isSignUp ? 'auth.signUp' : 'auth.signIn')}
              size="lg"
              onPress={submit}
              disabled={submitting}
            />

            <PressableScale
              haptic="select"
              accessibilityRole="button"
              onPress={switchMode}
              style={styles.switch}
            >
              <Text variant="label" color={colors.accent}>
                {t(isSignUp ? 'auth.switchToSignIn' : 'auth.switchToSignUp')}
              </Text>
            </PressableScale>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const PLANET = 120;
const LIGHT = 12;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: screenPadding,
    gap: spacing.xxxl,
  },
  hero: { gap: spacing.sm },
  planet: {
    width: PLANET,
    height: PLANET,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    boxShadow: shadows.atmosphere,
    marginBottom: spacing.xl,
  },
  light: {
    position: 'absolute',
    top: PLANET * 0.3,
    left: PLANET * 0.28,
    width: LIGHT,
    height: LIGHT,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    boxShadow: shadows.glowTight,
  },
  form: { gap: spacing.lg },
  switch: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
