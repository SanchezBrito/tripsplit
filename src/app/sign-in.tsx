import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EdgeFade } from '@/components/edge-fade';
import { PressableScale } from '@/components/pressable-scale';
import { SegmentedControl } from '@/components/segmented-control';
import { Text } from '@/components/text';
import { TextField } from '@/components/text-field';
import { ForgotPasswordSheet } from '@/features/auth/forgot-password-sheet';
import { LegalLinks } from '@/features/legal/legal-links';
import { signIn, signUp, type AuthErrorKey } from '@/features/auth/api';
import { fieldErrors, signInSchema, signUpSchema } from '@/features/auth/schemas';
import { Globe } from '@/features/globe/globe';
import type { GlobePoint } from '@/features/globe/globe-html';
import { haptics } from '@/lib/haptics';
import { colors, motion, screenPadding, sizes, spacing } from '@/theme';

type Mode = 'signIn' | 'signUp';
type Errors = Partial<Record<'displayName' | 'email' | 'password' | 'form', string>>;

/** Destinations that glow on the welcome globe. The first one faces the camera. */
const SHOWCASE: GlobePoint[] = [
  { id: 'lisbon', lat: 38.72, lng: -9.14 },
  { id: 'marrakech', lat: 31.63, lng: -8.0 },
  { id: 'reykjavik', lat: 64.15, lng: -21.94 },
  { id: 'new-york', lat: 40.71, lng: -74.0 },
  { id: 'rio', lat: -22.91, lng: -43.17 },
  { id: 'rome', lat: 41.9, lng: 12.5 },
];

const MAX_WIDTH = 440;
/** Close camera: the Earth fills the top of the screen and its bottom melts away. */
const GLOBE_ALTITUDE = 1.35;

const ENTER = FadeInDown.duration(motion.duration.base);
const EXIT = FadeOut.duration(motion.duration.fast);
const LAYOUT = LinearTransition.duration(motion.duration.base);

export default function SignInScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<Mode>('signIn');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const isSignUp = mode === 'signUp';
  const globeSize = Math.min(width, MAX_WIDTH) * 1.1;
  const heroHeight = insets.top + globeSize * 0.78;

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

  const changeMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setNotice(null);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { height: heroHeight, paddingTop: insets.top }]}>
          <Globe
            points={SHOWCASE}
            focus={null}
            size={globeSize}
            altitude={GLOBE_ALTITUDE}
            accessibilityLabel={t('auth.globeLabel')}
          />
          <EdgeFade height={heroHeight * 0.5} />
        </View>

        <View style={styles.body}>
          <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={styles.brand}>
            <Text variant="hero" accessibilityRole="header">
              {t('common.appName')}
            </Text>
            <Text variant="body" color={colors.textSecondary}>
              {t('auth.tagline')}
            </Text>
          </Animated.View>

          <SegmentedControl
            accessibilityLabel={t('auth.modeLabel')}
            options={[
              { value: 'signIn', label: t('auth.signIn') },
              { value: 'signUp', label: t('auth.signUp') },
            ]}
            value={mode}
            onChange={changeMode}
          />

          <View style={styles.form}>
            {isSignUp ? (
              <Animated.View entering={ENTER} exiting={EXIT} layout={LAYOUT}>
                <TextField
                  label={t('auth.displayName')}
                  icon={UserRound}
                  value={displayName}
                  onChangeText={setDisplayName}
                  autoComplete="name"
                  textContentType="name"
                  maxLength={50}
                  returnKeyType="next"
                  error={translate(errors.displayName)}
                />
              </Animated.View>
            ) : null}

            <Animated.View layout={LAYOUT}>
              <TextField
                label={t('auth.email')}
                icon={Mail}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                error={translate(errors.email)}
              />
            </Animated.View>

            <Animated.View layout={LAYOUT}>
              <TextField
                label={t('auth.password')}
                icon={LockKeyhole}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                textContentType={isSignUp ? 'newPassword' : 'password'}
                returnKeyType="go"
                onSubmitEditing={submit}
                error={translate(errors.password)}
                trailing={
                  <PressableScale
                    haptic="select"
                    accessibilityRole="button"
                    accessibilityLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                    hitSlop={spacing.md}
                    onPress={() => setShowPassword((visible) => !visible)}
                    style={styles.eye}
                  >
                    {showPassword ? (
                      <EyeOff
                        size={sizes.icon.sm}
                        color={colors.textSecondary}
                        strokeWidth={sizes.iconStroke}
                      />
                    ) : (
                      <Eye
                        size={sizes.icon.sm}
                        color={colors.textSecondary}
                        strokeWidth={sizes.iconStroke}
                      />
                    )}
                  </PressableScale>
                }
              />
            </Animated.View>

            {errors.form ? (
              <Animated.View entering={ENTER} exiting={EXIT} layout={LAYOUT}>
                <Text variant="body" color={colors.danger} accessibilityLiveRegion="polite">
                  {translate(errors.form)}
                </Text>
              </Animated.View>
            ) : null}
            {notice ? (
              <Animated.View entering={ENTER} exiting={EXIT} layout={LAYOUT}>
                <Text variant="body" color={colors.route} accessibilityLiveRegion="polite">
                  {notice}
                </Text>
              </Animated.View>
            ) : null}

            {!isSignUp ? (
              <Animated.View layout={LAYOUT} style={styles.forgotRow}>
                <PressableScale
                  haptic="select"
                  accessibilityRole="button"
                  onPress={() => setForgotOpen(true)}
                  style={styles.forgot}
                >
                  <Text variant="captionStrong" color={colors.accentText}>
                    {t('auth.forgot.link')}
                  </Text>
                </PressableScale>
              </Animated.View>
            ) : null}

            <Animated.View layout={LAYOUT} style={styles.submit}>
              <Button
                label={t(isSignUp ? 'auth.signUp' : 'auth.signIn')}
                size="lg"
                onPress={submit}
                loading={submitting}
              />
            </Animated.View>
            {isSignUp ? (
              <Animated.View entering={ENTER} exiting={EXIT} layout={LAYOUT}>
                <Text variant="caption" style={styles.legalNotice}>
                  {t('legal.signUpNotice')}
                </Text>
              </Animated.View>
            ) : null}
            <Animated.View layout={LAYOUT}>
              <LegalLinks />
            </Animated.View>
          </View>
        </View>
      </ScrollView>
      <ForgotPasswordSheet
        key={String(forgotOpen)}
        visible={forgotOpen}
        initialEmail={email}
        onClose={() => setForgotOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  legalNotice: { textAlign: 'center' },
  forgotRow: { alignItems: 'flex-end', marginTop: -spacing.sm },
  forgot: { minHeight: sizes.touchTarget, justifyContent: 'center' },
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingBottom: spacing.xxl,
  },
  hero: { alignItems: 'center', overflow: 'hidden' },
  body: {
    // Pull the wordmark up onto the faded horizon of the globe.
    marginTop: -spacing.huge,
    paddingHorizontal: screenPadding,
    gap: spacing.xxl,
  },
  brand: { gap: spacing.xs },
  form: { gap: spacing.lg },
  eye: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    marginRight: -spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submit: { marginTop: spacing.sm },
});
